"""Spinning lending props for the talking-head reel, drawn in code (no stock art): house, gold coin,
approved mortgage document, house key. Each prop has a front and a back face; spin is a Y-axis turn."""
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SS = 2   # supersample

def _f(path, size, wght=None):
    f = ImageFont.truetype(path, size)
    if wght:
        try:
            axes = f.get_variation_axes(); f.set_variation_by_axes([wght if 'eight' in str(a.get('name')) else a.get('default', a['minimum']) for a in axes])
        except Exception: pass
    return f

def _grad(w, h, stops, vertical=True):
    t = np.linspace(0, 1, h if vertical else w)
    cols = np.array(stops, np.float32); xs = np.linspace(0, 1, len(stops))
    g = np.stack([np.interp(t, xs, cols[:, c]) for c in range(3)], -1)
    g = g[:, None, :].repeat(w, 1) if vertical else g[None, :, :].repeat(h, 0)
    return Image.fromarray(g.astype(np.uint8), 'RGB')

GOLDS = [(255, 238, 190), (232, 196, 110), (176, 128, 52), (226, 186, 100), (150, 104, 40)]

def _finish(im):
    """downsample, add a soft drop shadow, return BGRA float."""
    im = im.resize((im.width // SS, im.height // SS), Image.LANCZOS)
    pad = 40
    can = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    sh = Image.new('RGBA', can.size, (0, 0, 0, 0))
    a = im.split()[3].point(lambda v: int(v * .5))
    sh.paste((0, 0, 0, 255), (pad + 8, pad + 16), a)
    can = Image.alpha_composite(can, sh.filter(ImageFilter.GaussianBlur(14)))
    can.alpha_composite(im, (pad, pad))
    return (np.asarray(can, np.float32) / 255)[..., [2, 1, 0, 3]]

def coin(d=220, sym='$'):
    D = d * SS; im = Image.new('RGBA', (D, D), (0, 0, 0, 0))
    disc = _grad(D, D, GOLDS); m = Image.new('L', (D, D), 0); ImageDraw.Draw(m).ellipse((0, 0, D - 1, D - 1), fill=255)
    im.paste(disc, (0, 0), m)
    dr = ImageDraw.Draw(im)
    r = int(D * .08); dr.ellipse((r, r, D - r, D - r), outline=(150, 104, 40, 255), width=int(D * .025))
    dr.ellipse((r + 8, r + 8, D - r - 8, D - r - 8), outline=(255, 236, 180, 200), width=int(D * .01))
    f = _f('fonts/Playfair.ttf', int(D * .55), 800)
    l, t, rr, b = dr.textbbox((0, 0), sym, font=f)
    x, y = (D - (rr - l)) / 2 - l, (D - (b - t)) / 2 - t
    dr.text((x + 5, y + 5), sym, font=f, fill=(255, 240, 200, 220))
    dr.text((x, y), sym, font=f, fill=(120, 80, 26, 255))
    return _finish(im)

def house(w=250, back=False):
    Wd, Hh = w * SS, int(w * .95) * SS; im = Image.new('RGBA', (Wd, Hh), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    roof_h = int(Hh * .42); body_t = roof_h - int(Hh * .04)
    body = _grad(int(Wd * .76), Hh - body_t, [(255, 252, 246), (236, 228, 214)] if not back else [(236, 230, 218), (210, 200, 186)])
    im.paste(body, (int(Wd * .12), body_t))
    dr.rectangle((int(Wd * .66), int(Hh * .08), int(Wd * .76), roof_h), fill=(120, 84, 40, 255))          # chimney
    roof = Image.new('L', (Wd, Hh), 0); ImageDraw.Draw(roof).polygon([(0, roof_h), (Wd // 2, 0), (Wd, roof_h)], fill=255)
    im.paste(_grad(Wd, Hh, GOLDS[:3]), (0, 0), roof)
    dr.line([(0, roof_h), (Wd // 2, 0), (Wd, roof_h)], fill=(150, 104, 40, 255), width=int(SS * 5))
    def win(x0, y0, s): dr.rectangle((x0, y0, x0 + s, y0 + s), fill=(196, 222, 240, 255), outline=(150, 104, 40, 255), width=SS * 3); dr.line((x0 + s // 2, y0, x0 + s // 2, y0 + s), fill=(150, 104, 40, 255), width=SS * 2); dr.line((x0, y0 + s // 2, x0 + s, y0 + s // 2), fill=(150, 104, 40, 255), width=SS * 2)
    s = int(Wd * .17)
    if back:
        win(int(Wd * .22), int(Hh * .55), s); win(int(Wd * .61), int(Hh * .55), s)
    else:
        win(int(Wd * .2), int(Hh * .56), s)
        dw, dh = int(Wd * .2), int(Hh * .36)
        dr.rounded_rectangle((int(Wd * .55), Hh - dh, int(Wd * .55) + dw, Hh), SS * 6, fill=(74, 46, 26, 255))
        dr.ellipse((int(Wd * .55) + dw - SS * 16, Hh - dh // 2, int(Wd * .55) + dw - SS * 6, Hh - dh // 2 + SS * 10), fill=(236, 200, 120, 255))
    return _finish(im)

def key(w=300, flip=False):
    Wd, Hh = w * SS, int(w * .42) * SS; m = Image.new('L', (Wd, Hh), 0); dr = ImageDraw.Draw(m)
    R = Hh // 2 - SS * 4; cx, cy = R + SS * 4, Hh // 2
    dr.ellipse((cx - R, cy - R, cx + R, cy + R), fill=255)
    dr.ellipse((cx - R * .45, cy - R * .45, cx + R * .45, cy + R * .45), fill=0)
    sh = int(Hh * .16); dr.rectangle((cx + R * .8, cy - sh // 2, Wd - SS * 6, cy + sh // 2), fill=255)
    for x0, dep in [(.70, .2), (.80, .14), (.90, .22)]:
        dr.rectangle((int(Wd * x0), cy, int(Wd * x0) + int(Wd * .06), cy + sh // 2 + int(Hh * dep)), fill=255)
    im = Image.new('RGBA', (Wd, Hh), (0, 0, 0, 0)); im.paste(_grad(Wd, Hh, GOLDS), (0, 0), m)
    edge = m.filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v > 40 else 0)
    im.paste((150, 104, 40, 255), (0, 0), edge)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return _finish(im)

def document(w=210, back=False):
    Wd, Hh = w * SS, int(w * 1.3) * SS; im = Image.new('RGBA', (Wd, Hh), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    dr.rounded_rectangle((0, 0, Wd - 1, Hh - 1), SS * 14, fill=(252, 249, 242, 255), outline=(214, 196, 160, 255), width=SS * 2)
    if back:
        dr.rounded_rectangle((SS * 14, SS * 14, Wd - SS * 14, Hh - SS * 14), SS * 10, outline=(226, 206, 160, 255), width=SS * 2)
        return _finish(im)
    dr.rounded_rectangle((0, 0, Wd - 1, int(Hh * .17)), SS * 14, fill=(22, 30, 48, 255))
    dr.rectangle((0, int(Hh * .1), Wd - 1, int(Hh * .17)), fill=(22, 30, 48, 255))
    f = _f('fonts/Inter.ttf', int(Hh * .065), 700)
    dr.text((SS * 18, int(Hh * .045)), 'MORTGAGE', font=f, fill=(236, 205, 134, 255))
    for k in range(6):
        y = int(Hh * (.26 + k * .075)); dr.rounded_rectangle((SS * 18, y, int(Wd * (.85 if k % 3 else .6)), y + SS * 6), SS * 3, fill=(200, 196, 188, 255))
    dr.line((SS * 18, int(Hh * .86), int(Wd * .5), int(Hh * .86)), fill=(60, 60, 70, 255), width=SS * 2)
    dr.line((SS * 22, int(Hh * .84), int(Wd * .25), int(Hh * .80), ), fill=(40, 50, 90, 255), width=SS * 3)   # signature stroke
    dr.line((int(Wd * .25), int(Hh * .80), int(Wd * .4), int(Hh * .845)), fill=(40, 50, 90, 255), width=SS * 3)
    R = int(Wd * .17); cx, cy = int(Wd * .76), int(Hh * .8)
    seal = Image.new('L', (Wd, Hh), 0); ImageDraw.Draw(seal).ellipse((cx - R, cy - R, cx + R, cy + R), fill=255)
    im.paste(_grad(Wd, Hh, GOLDS), (0, 0), seal)
    dr.ellipse((cx - R * .78, cy - R * .78, cx + R * .78, cy + R * .78), outline=(150, 104, 40, 255), width=SS * 2)
    dr.line((cx - R * .35, cy, cx - R * .05, cy + R * .3), fill=(110, 72, 24, 255), width=SS * 5)
    dr.line((cx - R * .05, cy + R * .3, cx + R * .42, cy - R * .32), fill=(110, 72, 24, 255), width=SS * 5)
    return _finish(im)

def make():
    return {'house': (house(), house(back=True)), 'coin': (coin(sym='$'), coin(sym='%')),
            'doc': (document(), document(back=True)), 'key': (key(), key(flip=True))}

def spin(front, back, theta, thick=0.0):
    """Y-axis turn: squash horizontally by |cos|, show the back face past 90 degrees; optional rim for coins."""
    c = np.cos(theta); face = front if c >= 0 else back[:, ::-1]
    h, w = face.shape[:2]; nw = max(2, int(round(w * max(abs(c), .03))))
    img = cv2.resize(face, (nw, h), interpolation=cv2.INTER_AREA)
    if thick > 0:
        t = int(abs(np.sin(theta)) * thick)
        if t > 0:
            rim = img.copy(); rim[..., :3] = rim[..., :3] * .55
            can = np.zeros((h, nw + t, 4), np.float32)
            off = 0 if np.sin(theta) * c > 0 else t
            can[:, t - off:t - off + nw] = rim
            region = can[:, off:off + nw]
            a = img[..., 3:]
            can[:, off:off + nw] = region * (1 - a) + img * a
            img = can
    return img


# ---------- phone-screen props: a luxe loan-product app screen on a phone that spins in ----------
def _rounded_mask(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255); return m

def phone(product, pct, photo, w=230, back=False):
    Wd, Hh = w * SS, int(w * 2.05) * SS; R = int(Wd * .17)
    im = Image.new('RGBA', (Wd, Hh), (0, 0, 0, 0))
    frame = _grad(Wd, Hh, [(214, 210, 204), (150, 146, 140), (226, 222, 216), (120, 116, 112)], vertical=False)
    im.paste(frame, (0, 0), _rounded_mask(Wd, Hh, R))
    bz = int(Wd * .03)
    if back:
        body = _grad(Wd - 2 * bz, Hh - 2 * bz, [(70, 66, 62), (44, 42, 40), (62, 58, 54)])
        im.paste(body, (bz, bz), _rounded_mask(Wd - 2 * bz, Hh - 2 * bz, R - bz))
        dr = ImageDraw.Draw(im); cs = int(Wd * .38)
        dr.rounded_rectangle((bz * 3, bz * 3, bz * 3 + cs, bz * 3 + cs), int(cs * .25), fill=(58, 55, 52, 255), outline=(120, 116, 110, 255), width=SS * 2)
        for (fx, fy) in [(.28, .28), (.72, .28), (.28, .72)]:
            cx, cy, r = bz * 3 + cs * fx, bz * 3 + cs * fy, cs * .17
            dr.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(18, 18, 22, 255), outline=(90, 88, 84, 255), width=SS * 3)
            dr.ellipse((cx - r * .4, cy - r * .4, cx + r * .4, cy + r * .4), fill=(40, 46, 70, 255))
        return _finish(im)
    sw, sh = Wd - 2 * bz, Hh - 2 * bz
    scr = Image.new('RGBA', (sw, sh), (0, 0, 0, 255))
    scr.paste(_grad(sw, sh, [(26, 24, 22), (12, 12, 14)]), (0, 0))
    d = ImageDraw.Draw(scr)
    fS = _f('fonts/Inter.ttf', int(sw * .055), 600)
    d.text((int(sw * .1), int(sh * .025)), '9:41', font=fS, fill=(240, 240, 240, 255))
    d.rounded_rectangle((int(sw * .36), int(sh * .02), int(sw * .64), int(sh * .055)), int(sh * .02), fill=(0, 0, 0, 255))   # island
    # listing photo
    ph = Image.open(photo).convert('RGB'); pw_, ph_ = int(sw * .86), int(sh * .3)
    s_ = max(pw_ / ph.width, ph_ / ph.height); ph = ph.resize((int(ph.width * s_) + 1, int(ph.height * s_) + 1), Image.LANCZOS)
    ph = ph.crop(((ph.width - pw_) // 2, (ph.height - ph_) // 2, (ph.width - pw_) // 2 + pw_, (ph.height - ph_) // 2 + ph_))
    scr.paste(ph, (int(sw * .07), int(sh * .09)), _rounded_mask(pw_, ph_, int(sw * .06)))
    y = int(sh * .42)
    fL = _f('fonts/Inter.ttf', int(sw * .048), 600); fP = _f('fonts/Inter.ttf', int(sw * .098), 700)
    fD = _f('fonts/Inter.ttf', int(sw * .052), 500); fN = _f('fonts/Playfair.ttf', int(sw * .25), 700)
    x0 = int(sw * .08)
    d.text((x0, y), 'L O A N   P R O D U C T', font=fL, fill=(214, 182, 112, 255)); y += int(sh * .045)
    d.text((x0, y), product, font=fP, fill=(255, 255, 255, 255)); y += int(sh * .085)
    d.text((x0, y), 'Down payment from', font=fD, fill=(170, 166, 160, 255)); y += int(sh * .04)
    num = Image.new('L', (sw, int(sh * .16)), 0); ImageDraw.Draw(num).text((x0, -int(sh * .02)), pct, font=fN, fill=255)
    scr.paste(_grad(sw, int(sh * .16), GOLDS[:3]), (0, y), num); y += int(sh * .165)
    bw = int(sw * .84); d.rounded_rectangle((x0, y, x0 + bw, y + int(sh * .016)), int(sh * .008), fill=(60, 58, 56, 255))
    frac = max(.04, float(pct.rstrip('%')) / 20)
    d.rounded_rectangle((x0, y, x0 + int(bw * frac), y + int(sh * .016)), int(sh * .008), fill=(226, 186, 100, 255)); y += int(sh * .03)
    d.text((x0, y), 'of 20% many think you need', font=_f('fonts/Inter.ttf', int(sw * .042), 400), fill=(140, 136, 130, 255))
    by = int(sh * .86); d.rounded_rectangle((x0, by, x0 + bw, by + int(sh * .075)), int(sh * .0375), fill=(226, 190, 104, 255))
    fB = _f('fonts/Inter.ttf', int(sw * .055), 700); t = 'See if you qualify'
    tw = d.textlength(t, font=fB); d.text((x0 + (bw - tw) / 2, by + int(sh * .017)), t, font=fB, fill=(24, 20, 14, 255))
    im.paste(scr, (bz, bz), _rounded_mask(sw, sh, R - bz))
    return _finish(im)

def make_phones():
    specs = [('Conventional', '3%', 'th/house_9.jpg'), ('FHA', '3.5%', 'th/house_13.jpg'), ('USDA', '0%', 'th/house_41.jpg'), ('VA', '0%', 'th/house_30.jpg'), ('Conventional', '3%', 'th/house_41.jpg'), ('FHA', '3.5%', 'th/house_30.jpg'), ('USDA', '0%', 'th/house_9.jpg'), ('VA', '0%', 'th/house_13.jpg')]
    return [(phone(p, n, f), phone(p, n, f, back=True)) for p, n, f in specs]
