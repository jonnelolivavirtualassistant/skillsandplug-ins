"""Generate the Orbit Scene brand kit: palette, mark, wordmark lockups, end card."""
import math, json, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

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

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

PAL = {
    "orbit_amber":   "#FF8A3D",  # primary
    "nebula_violet": "#7C6CF2",  # secondary
    "moon_cream":    "#F7F2EA",  # neutral light
    "deep_space":    "#0D1228",  # neutral dark
}
def rgb(h, a=255):
    h = h.lstrip("#"); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (a,)

FONT_BOLD = find_font("BRAND_FONT_BOLD", ["segoeuib.ttf", "Inter-Bold.ttf", "DejaVuSans-Bold.ttf"])
FONT_LIGHT = find_font("BRAND_FONT_LIGHT", ["segoeuil.ttf", "Inter-Light.ttf", "DejaVuSans.ttf"])

def mark(size, planet=PAL["orbit_amber"], ring=PAL["nebula_violet"], moon=PAL["moon_cream"]):
    """Planet with a tilted orbit ring and a satellite. Drawn at 4x then downsampled."""
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    cx = cy = S / 2
    r = S * 0.24
    tilt = math.radians(-22)
    a_, b_ = S * 0.46, S * 0.15
    w = S * 0.035

    def ring_layer(front):
        lay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        pts = []
        for i in range(721):
            t = math.radians(i / 2)
            x, y = a_ * math.cos(t), b_ * math.sin(t)
            X = cx + x * math.cos(tilt) - y * math.sin(tilt)
            Y = cy + x * math.sin(tilt) + y * math.cos(tilt)
            is_front = math.sin(t) > 0
            pts.append((X, Y, is_front))
        for (x1, y1, f1), (x2, y2, _) in zip(pts, pts[1:]):
            if f1 == front:
                d.line([(x1, y1), (x2, y2)], fill=rgb(ring), width=int(w))
        return lay, pts

    back, pts = ring_layer(False)
    front, _ = ring_layer(True)
    img.alpha_composite(back)
    d = ImageDraw.Draw(img)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgb(planet))
    # subtle terminator shade on the planet
    shade = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.ellipse([cx - r * 0.55, cy - r * 1.2, cx + r * 1.7, cy + r * 1.3], fill=(0, 0, 0, 55))
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    planet_shade = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    planet_shade.paste(shade, (0, 0), mask)
    img.alpha_composite(planet_shade)
    img.alpha_composite(front)
    # satellite on the front of the ring
    X, Y, _ = pts[int(len(pts) * 0.17)]
    mr = S * 0.055
    d = ImageDraw.Draw(img)
    d.ellipse([X - mr, Y - mr, X + mr, Y + mr], fill=rgb(moon))
    return img.resize((size, size), Image.LANCZOS)

def text_img(txt, font, fill, tracking=0):
    f = font
    widths = [f.getbbox(c)[2] - f.getbbox(c)[0] if c != " " else f.size * 0.3 for c in txt]
    asc, desc = f.getmetrics()
    W = int(sum(f.getlength(c) for c in txt) + tracking * (len(txt) - 1)) + 4
    img = Image.new("RGBA", (W, asc + desc), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x = 0
    for c in txt:
        d.text((x, 0), c, font=f, fill=fill)
        x += f.getlength(c) + tracking
    return img.crop(img.getbbox())

def lockup(height, word_color, sub_color):
    m = mark(height)
    fb = ImageFont.truetype(FONT_BOLD, int(height * 0.42))
    fl = ImageFont.truetype(FONT_LIGHT, int(height * 0.42))
    w1 = text_img("ORBIT", fb, rgb(word_color), tracking=height * 0.03)
    w2 = text_img("SCENE", fl, rgb(sub_color), tracking=height * 0.03)
    gap = int(height * 0.14)
    W = height + gap + w1.width + int(height * 0.1) + w2.width + 8
    img = Image.new("RGBA", (W, height), (0, 0, 0, 0))
    img.alpha_composite(m, (0, 0))
    y = (height - w1.height) // 2
    img.alpha_composite(w1, (height + gap, y))
    img.alpha_composite(w2, (height + gap + w1.width + int(height * 0.1), y + (w1.height - w2.height)))
    return img

# 1. marks
mark(1024).save(f"{OUT}/orbit-scene-mark.png")
mark(1024, planet=PAL["moon_cream"], ring=PAL["moon_cream"], moon=PAL["orbit_amber"]).save(f"{OUT}/orbit-scene-mark-mono-light.png")
# 2. lockups
lockup(240, PAL["moon_cream"], PAL["moon_cream"]).save(f"{OUT}/orbit-scene-logo-light.png")
lockup(240, PAL["deep_space"], PAL["deep_space"]).save(f"{OUT}/orbit-scene-logo-dark.png")
# 3. bug for video corner (mark only, light)
mark(220).save(f"{OUT}/orbit-scene-bug.png")

# 4. palette sheet
sheet = Image.new("RGBA", (1600, 900), rgb(PAL["deep_space"]))
d = ImageDraw.Draw(sheet)
logo = lockup(170, PAL["moon_cream"], PAL["moon_cream"])
sheet.alpha_composite(logo, ((1600 - logo.width) // 2, 90))
fb = ImageFont.truetype(FONT_BOLD, 34); fl = ImageFont.truetype(FONT_LIGHT, 28)
names = [("Orbit Amber", "orbit_amber", "Primary"), ("Nebula Violet", "nebula_violet", "Secondary"),
         ("Moon Cream", "moon_cream", "Neutral light"), ("Deep Space", "deep_space", "Neutral dark")]
for i, (n, k, role) in enumerate(names):
    x = 100 + i * 360
    d.rounded_rectangle([x, 380, x + 320, 640], 28, fill=rgb(PAL[k]), outline=rgb(PAL["moon_cream"]), width=3)
    d.text((x, 670), n, font=fb, fill=rgb(PAL["moon_cream"]))
    d.text((x, 715), f"{PAL[k].upper()} · {role}", font=fl, fill=rgb(PAL["moon_cream"], 200))
d.text((100, 810), "Type: Segoe UI Bold (headlines, captions) · Segoe UI Light (secondary)", font=fl, fill=rgb(PAL["moon_cream"], 180))
sheet.convert("RGB").save(f"{OUT}/orbit-scene-brand-sheet.png")

json.dump(PAL, open(f"{OUT}/palette.json", "w"), indent=2)
print("brand kit written to", OUT)
