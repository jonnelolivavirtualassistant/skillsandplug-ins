"""Restyle the outbox video with the reference reel's look + Orbit Scene branding.

render.py <ffmpeg> <src.mp4> <brand_dir> <out.mp4> [--preview START DUR]
"""
import sys, subprocess, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def find_font(env, names):
    """Font from an env var, else the first one found in common font folders, else DejaVu."""
    import os, glob
    if os.environ.get(env):
        return os.environ[env]
    dirs = ["C:/Windows/Fonts", os.path.expanduser("~/Library/Fonts"), "/Library/Fonts",
            "/System/Library/Fonts/Supplemental", "/usr/share/fonts", os.path.expanduser("~/.local/share/fonts")]
    for n in names:
        for d in dirs:
            hit = glob.glob(f"{d}/**/{n}", recursive=True)
            if hit:
                return hit[0]
    raise SystemExit(f"No font found for {env}. Set {env} to a .ttf file path.")

FF, SRC, BRAND, OUT = sys.argv[1:5]
PREVIEW = None
if "--preview" in sys.argv:
    i = sys.argv.index("--preview"); PREVIEW = (float(sys.argv[i + 1]), float(sys.argv[i + 2]))

W, H, FPS = 1080, 1920, 30
SRC_DUR = 47.533
END_DUR = 2.2
PAL = json.load(open(f"{BRAND}/palette.json"))
def hexrgb(h): h = h.lstrip("#"); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32)
NAVY, AMBER, CREAM, VIOLET = (hexrgb(PAL[k]) for k in ("deep_space", "orbit_amber", "moon_cream", "nebula_violet"))

# shot boundaries from scene detection (seconds)
CUTS = [0, 6.3, 9.067, 12, 14.2, 18.1, 22.433, 25.433, 34.3, 36.533, 40.167, 42.133, 43, 45.833, SRC_DUR]

# ---- 1. grade (ffmpeg side): warm, airy, soft contrast, lifted blacks, soft bloom ----
GRADE = (
    "eq=contrast=0.94:saturation=1.05:gamma=1.04,"
    "colorbalance=rs=0.035:gs=0.008:bs=-0.04:rm=0.025:gm=0.005:bm=-0.03:rh=0.015:bh=-0.02,"
    "curves=all='0/0.04 0.25/0.27 0.75/0.775 1/0.975',"
    "split[a][b];[b]gblur=sigma=22[bl];[a][bl]blend=all_mode=screen:all_opacity=0.10,format=rgb24"
)

# ---- 2. brand recolor: the source's teal UI -> Deep Space navy ----
navy_unit = NAVY / NAVY.max()
def recolor(fr):
    f = fr.astype(np.float32) / 255.0
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    mx = f.max(-1); mn = f.min(-1)
    s = np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0)
    # teal: blue/green well above red, blue >= green-ish; hue ~180-210
    cand = (b > r + 0.06) & (g > r + 0.03) & (np.abs(b - g) < 0.12)
    w = np.clip((s - 0.28) / 0.2, 0, 1) * np.clip((0.62 - mx) / 0.12, 0, 1) * cand
    if not w.any():
        return fr
    tgt = mx[..., None] * (1 - s[..., None] * (1 - navy_unit))
    out = f * (1 - w[..., None]) + tgt * w[..., None]
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)

# ---- 3. slow gimbal-style push-in inside every shot ----
def zoom_at(t):
    for a, b in zip(CUTS, CUTS[1:]):
        if a <= t < b:
            p = (t - a) / max(b - a, 1e-3)
            p = 0.5 - 0.5 * math.cos(math.pi * p)  # ease in-out
            return 1.0 + 0.045 * p
    return 1.0

def apply_zoom(img, z):
    if z <= 1.0005:
        return img
    cw, ch = W / z, H / z
    x0, y0 = (W - cw) / 2, (H - ch) * 0.42  # anchor slightly above centre (face)
    return img.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))

# ---- 4. logo bug ----
bug = Image.open(f"{BRAND}/orbit-scene-mark.png").convert("RGBA").resize((104, 104), Image.LANCZOS)
a = np.asarray(bug).copy(); a[..., 3] = (a[..., 3] * 0.88).astype(np.uint8); bug = Image.fromarray(a)
BUG_POS = (W - 104 - 30, 34)

# ---- 5. end card ----
lock = Image.open(f"{BRAND}/orbit-scene-logo-light.png").convert("RGBA")
lock = lock.resize((860, int(lock.height * 860 / lock.width)), Image.LANCZOS)
fb = ImageFont.truetype(find_font("BRAND_FONT_BOLD", ["segoeuib.ttf", "Inter-Bold.ttf", "DejaVuSans-Bold.ttf"]), 64)
fl = ImageFont.truetype(find_font("BRAND_FONT_LIGHT", ["segoeuil.ttf", "Inter-Light.ttf", "DejaVuSans.ttf"]), 46)

def end_card(t, last):
    """t: seconds into the end card. last: final source frame (PIL RGB)."""
    bg = Image.new("RGB", (W, H), tuple(int(c) for c in NAVY))
    # soft violet/amber glow behind the logo
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    for i in range(40, 0, -1):
        rr = 30 + i * 14; al = int(3.2 * (41 - i) / 41 * 10)
        gd.ellipse([W / 2 - rr, 830 - rr * 0.7, W / 2 + rr, 830 + rr * 0.7], fill=tuple(int(c) for c in VIOLET) + (max(al // 6, 1),))
    bg = Image.alpha_composite(bg.convert("RGBA"), glow)
    fade = min(t / 0.45, 1.0)
    base = Image.blend(last.convert("RGBA"), bg, fade)
    # logo: scale 0.92 -> 1 and fade in
    p = min(max((t - 0.25) / 0.6, 0), 1); e = 1 - (1 - p) ** 3
    sc = 0.92 + 0.08 * e
    L = lock.resize((int(lock.width * sc), int(lock.height * sc)), Image.LANCZOS)
    la = np.asarray(L).copy(); la[..., 3] = (la[..., 3] * e).astype(np.uint8); L = Image.fromarray(la)
    base.alpha_composite(L, ((W - L.width) // 2, 830 - L.height // 2))
    # tagline + CTA
    q = min(max((t - 0.7) / 0.5, 0), 1)
    d = ImageDraw.Draw(base)
    def ctext(y, txt, font, col, alpha):
        tw = d.textlength(txt, font=font)
        d.text(((W - tw) / 2, y), txt, font=font, fill=tuple(int(c) for c in col) + (int(255 * alpha),))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    ctext(1010 + 20 * (1 - q), "MORE TIME. LESS STRESS.", fb, AMBER, q)
    q2 = min(max((t - 1.0) / 0.5, 0), 1)
    ctext(1110 + 20 * (1 - q2), "Message me to get started", fl, CREAM, q2 * 0.9)
    base.alpha_composite(ov)
    return base.convert("RGB")

# ---- pipeline ----
start, dur = (PREVIEW if PREVIEW else (0.0, SRC_DUR))
dec_cmd = [FF, "-v", "error", "-ss", str(start), "-t", str(dur), "-i", SRC,
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
total = dur + (END_DUR if not PREVIEW or start + dur >= SRC_DUR - 0.05 else 0)
enc_cmd = [FF, "-v", "error", "-y",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-ss", str(start), "-t", str(dur), "-i", SRC,
           "-filter_complex",
           f"[0:v]{GRADE},noise=alls=3:allf=t,format=yuv420p[v];[1:a]afade=t=out:st={max(dur - 0.25, 0)}:d=0.25,apad=whole_dur={total}[a]",
           "-map", "[v]", "-map", "[a]", "-t", str(total),
           "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-profile:v", "high", "-pix_fmt", "yuv420p",
           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT]

dec = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
enc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)
fsz = W * H * 3
n = 0; last = None
while True:
    buf = dec.stdout.read(fsz)
    if len(buf) < fsz:
        break
    t = start + n / FPS
    fr = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    fr = recolor(fr)
    img = apply_zoom(Image.fromarray(fr), zoom_at(t)).convert("RGBA")
    img.alpha_composite(bug, BUG_POS)
    last = img.convert("RGB")
    enc.stdin.write(last.tobytes())
    n += 1
    if n % 150 == 0:
        print(f"frame {n}  t={t:.1f}s", flush=True)
if total > dur:
    for k in range(int(round(END_DUR * FPS))):
        enc.stdin.write(end_card(k / FPS, last).tobytes())
enc.stdin.close(); enc.wait(); dec.wait()
print("done", n, "source frames ->", OUT, "exit", enc.returncode)
