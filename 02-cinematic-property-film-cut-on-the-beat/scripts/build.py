"""Daybreak Edit sample: cinematic property film, 16:9, ~52 s.
Footage: Alef Morais on Pexels (one house, Bahia, Brazil). Music: "Elegance at Sunrise" by Onkar_Music on Pixabay.
Cuts land on the music's beat (66 BPM). Frames are graded in numpy and piped to ffmpeg.
"""
import os, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
BEAT = 0.9056
SPEED = 0.8            # everything plays a little slow, for the floating feel
FONT = os.environ.get('VE_FONT', '../re/fonts/Geist-SemiBold.ttf')  # any variable .ttf with a weight axis

# (clip, source start s, beats on screen, slow push-in amount)
SHOTS = [
    ('39024341', 1.0, 6, .04),   # sky at dusk, title
    ('39024321', 0.5, 4, .03),   # aerial, the house
    ('39024323', 0.5, 4, .03),   # aerial, top down
    ('39024336', 1.0, 2, .02),
    ('39024328', 0.3, 4, .03),   # living room (music builds here)
    ('39024324', 0.3, 2, .02),   # pendant light
    ('39024329', 0.5, 4, .03),   # dining
    ('39024320', 0.5, 2, .02),   # stair detail
    ('39024325', 0.5, 4, .03),   # stairs and skylight
    ('39024330', 0.3, 2, .02),   # pillows
    ('39024331', 0.5, 4, .03),   # bedroom
    ('39024337', 0.5, 2, .02),   # window view
    ('39024327', 0.3, 2, .02),   # bathroom
    ('39024354', 0.5, 2, .02),   # curtains
    ('39024326', 0.5, 4, .03),   # pool through the window
    ('39024333', 0.5, 4, .03),   # pool  (enters with the grid)
    ('39024353', 0.5, 6, .05),   # closing aerial, wordmark
]
GRID_INTO = 15         # shot index that enters with the 3x3 grid
DISSOLVE_INTO = {1, 2, 3}

def font(size, weight=600):
    f = ImageFont.truetype(FONT, size); f.set_variation_by_axes([weight]); return f

def text_layer(lines):
    """lines: (text, size, weight, tracking px, y center, alpha 0..1)"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for text, size, wt, track, yc, a in lines:
        f = font(size, wt)
        widths = [d.textlength(ch, font=f) for ch in text]
        total = sum(widths) + track * (len(text) - 1)
        x = (W - total) / 2
        for ch, w in zip(text, widths):
            d.text((x, yc - size * .62), ch, font=f, fill=(255, 255, 255, int(255 * a)))
            x += w + track
    return np.asarray(im).astype(np.float32) / 255

TITLE = text_layer([('daybreak edit', 46, 560, 6, H / 2, 1.0)])
END = text_layer([('daybreak edit', 46, 560, 6, H / 2 - 18, 1.0),
                  ('SAMPLE PROPERTY FILM', 15, 500, 7, H / 2 + 40, .8)])

# grade: soft filmic curve, warm highlights, slightly teal shadows, gentle desaturation
xs = np.linspace(0, 1, 256, dtype=np.float32)
curve = .035 + .93 * (xs ** .92 * (3 - 2 * xs ** .92) * .55 + xs * .45)
LUT = np.clip(np.stack([curve * 1.035 - .004, curve * 1.0, curve * .955 + .012], 1), 0, 1)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - .28 * (((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .7)) ** 2)).clip(.55, 1)[..., None]
rng = np.random.default_rng(7)

def grade(f):
    f = f.astype(np.float32) / 255
    idx = np.clip(f * 255, 0, 255).astype(np.uint8)
    g = np.stack([LUT[idx[..., c], c] for c in range(3)], -1)
    l = g @ np.array([.2126, .7152, .0722], np.float32)
    g = l[..., None] + (g - l[..., None]) * .9
    sh = np.clip(1 - l * 2.2, 0, 1)[..., None]          # teal only in the deep shadows
    g = g + sh * np.array([-.012, .004, .016], np.float32)
    g = g * VIG
    return g

class Clip:
    def __init__(self, name):
        self.cap = cv2.VideoCapture(f'raw/{name}.mp4'); self.cache = {}
    def frame(self, t):
        i = int(round(t * 30))
        if i not in self.cache:
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, i); ok, f = self.cap.read()
            if not ok: f = self.last
            self.last = f; self.cache = {i: f}
        return cv2.cvtColor(self.cache[i], cv2.COLOR_BGR2RGB)

clips = {n: Clip(n) for n in {s[0] for s in SHOTS}}
starts = np.cumsum([0] + [s[2] * BEAT for s in SHOTS])
TOTAL = starts[-1]

def shot_frame(k, t_local):
    name, src0, beats, push = SHOTS[k]
    dur = beats * BEAT
    f = clips[name].frame(src0 + t_local * SPEED)
    z = 1 + push * (t_local / dur)                    # slow push-in
    M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, z)
    f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return grade(f)

def ease(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

def grid_mix(a, b, p):
    """3x3 grid: tiles of the new shot pop in one by one with thin gaps, then the gaps close."""
    out = a * (1 - ease(p * 3) * .55)                  # old shot dims as the tiles arrive
    tw, th = W / 3, H / 3
    order = [4, 0, 8, 2, 6, 1, 7, 3, 5]
    gap = 10 * (1 - ease((p - .75) / .25))
    for n, cell in enumerate(order):
        r, c = divmod(cell, 3)
        q = ease((p - n * .07) / .3)
        if q <= 0: continue
        x0, y0, x1, y1 = int(c * tw + gap), int(r * th + gap), int((c + 1) * tw - gap), int((r + 1) * th - gap)
        s = .9 + .1 * q
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        X0, X1 = int(cx - (x1 - x0) / 2 * s), int(cx + (x1 - x0) / 2 * s)
        Y0, Y1 = int(cy - (y1 - y0) / 2 * s), int(cy + (y1 - y0) / 2 * s)
        out[Y0:Y1, X0:X1] = out[Y0:Y1, X0:X1] * (1 - q) + b[Y0:Y1, X0:X1] * q
    return out

SHADOW = {}
def over(base, layer, a):
    key = id(layer)
    if key not in SHADOW:   # soft dark halo so white type reads on bright walls and sky
        SHADOW[key] = np.clip(cv2.GaussianBlur(layer[..., 3], (0, 0), 14) * 2.2, 0, 1)[..., None] * .5
    base = base * (1 - SHADOW[key] * a)
    al = layer[..., 3:4] * a
    return base * (1 - al) + layer[..., :3] * al

os.makedirs('out', exist_ok=True)
nframes = int(round(TOTAL * FPS))
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-ss', '0', '-t', f'{TOTAL:.3f}', '-i', 'music/elegance.mp3',
                       '-filter_complex', f'[1:a]afade=t=in:d=1.5,afade=t=out:st={TOTAL - 4.5:.2f}:d=4.5,loudnorm=I=-15:TP=-1.5:LRA=9[a]',
                       '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                       '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', 'out/property-film.mp4'], stdin=subprocess.PIPE)
XD = 0.6   # dissolve length
for i in range(nframes):
    t = i / FPS
    k = int(np.searchsorted(starts, t, side='right') - 1); k = min(k, len(SHOTS) - 1)
    tl = t - starts[k]
    f = shot_frame(k, tl)
    if k in DISSOLVE_INTO and tl < XD:                 # cross-dissolve from the previous aerial
        prev = shot_frame(k - 1, starts[k] - starts[k - 1] + tl)
        f = prev * (1 - ease(tl / XD)) + f * ease(tl / XD)
    GD = 4 * BEAT * .5
    if k == GRID_INTO - 1 and tl > SHOTS[k][2] * BEAT - GD:   # grid builds over the last half of the window shot
        p = (tl - (SHOTS[k][2] * BEAT - GD)) / GD
        f = grid_mix(f, shot_frame(GRID_INTO, 0), p)
    if k == 0:                                          # fade up from black, title
        f = f * ease(t / 1.6)
        a = ease((t - 1.0) / .8) * (1 - ease((t - 4.3) / .7))
        f = over(f, TITLE, a)
    if k == len(SHOTS) - 1:
        a = ease((tl - 1.2) / 1.0)
        f = f * (1 - .38 * a)                           # the shot dims as the wordmark comes up
        f = over(f, END, a)
        f = f * (1 - ease((t - (TOTAL - 1.4)) / 1.4))
    f = f + rng.normal(0, .012, (H // 2, W // 2)).repeat(2, 0).repeat(2, 1)[..., None]   # fine film grain
    ff.stdin.write((np.clip(f, 0, 1) * 255 + .5).astype(np.uint8).tobytes())
    if i % 150 == 0: print(f'{t:5.1f}s / {TOTAL:.1f}s', flush=True)
ff.stdin.close(); ff.wait()
print('done', TOTAL)
