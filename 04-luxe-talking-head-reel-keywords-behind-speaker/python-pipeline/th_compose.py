"""Stage C: compose the luxe talking-head reel (1080x1920, 30 fps) and mix its audio.
Layers per frame: plate (wall graded to cognac) -> keyword type + sparkles -> speaker cutout -> pills, captions
-> vignette, grain, whip blur, end card.  Usage: python th_compose.py [--snap t1,t2,...]"""
import json, sys, subprocess, math, numpy as np, cv2
sys.path.insert(0, '.')
import th_props
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FPS, W, H = 30, 1080, 1920
F_SERIF_I, F_SERIF, F_SANS, F_BRAND = 'fonts/Playfair-Italic.ttf', 'fonts/Playfair.ttf', 'fonts/Inter.ttf', __import__('os').environ.get('VE_FONT', '../re/fonts/Geist-SemiBold.ttf')
GOLD = [(247, 230, 182), (222, 186, 104), (160, 118, 50)]
IVORY = (247, 241, 230)
meta = json.load(open('th/pieces/meta.json'))
for m in meta: m['dur'] = m['out'] - m['in']
t0 = 0.0
for m in meta: m['t0'] = t0; t0 += m['dur']
TOTAL = t0
NF = int(round(TOTAL * FPS))

def out_t(ct):
    """close-camera time -> output time (first piece containing it)."""
    for m in meta:
        if m['in'] - 1e-6 <= ct <= m['out'] + 1e-6: return m['t0'] + ct - m['in']
    raise ValueError(ct)

def font(path, size, wght=None, opsz=None):
    f = ImageFont.truetype(path, size)
    try:
        axes = f.get_variation_axes(); vals = []
        for ax in axes:
            n = ax.get('name', b'')
            n = n.decode() if isinstance(n, bytes) else str(n)
            if 'eight' in n and wght: vals.append(wght)
            elif 'ptical' in n and opsz: vals.append(opsz)
            else: vals.append(ax.get('default', ax['minimum']))
        f.set_variation_by_axes(vals)
    except Exception: pass
    return f

# ---------- words / captions ----------
tx = json.load(open('tx_close.json'))
words = [dict(w=x['w'], s=x['s'], e=x['e']) for s in tx for x in s['words']]
def fix(ws):
    out = []
    for x in ws:
        if 108.40 <= x['s'] < 108.86 and x['w'] in ('it', 'turn', 'in'):     # misheard: "will determine your"
            if out and out[-1]['w'] == 'determine': out[-1]['e'] = x['e']; continue
            x = dict(x, w='determine')
        if x['w'] in ('%', '.5', '.5%') and out:                              # 20 % -> 20%, 3 .5 % -> 3.5%
            out[-1] = dict(out[-1], w=out[-1]['w'] + x['w'], e=x['e']); continue
        out.append(dict(x))
    return out
words = fix(words)

def caption_groups():
    groups = []
    for m in meta:
        end_voice = min(m['out'], 66.10) if m is meta[-1] else m['out']     # voice stops before the end card
        ws = [dict(x, s=max(x['s'], m['in'])) for x in words if m['in'] <= (x['s'] + x['e']) / 2 < end_voice]   # word belongs to the shot holding its midpoint
        cur = []
        for x in ws:
            cur.append(x)
            txt = ' '.join(c['w'] for c in cur)
            if len(cur) == 3 or len(txt) > 13 or x['w'][-1] in ',.?':
                groups.append(cur); cur = []
        if cur: groups.append(cur)
    out = []
    for i, g in enumerate(groups):
        s = out_t(g[0]['s']) - 0.03
        nxt = out_t(groups[i + 1][0]['s']) - 0.03 if i + 1 < len(groups) else 1e9
        e = min(nxt, out_t(g[-1]['e']) + 0.35)
        txt = ' '.join(x['w'] for x in g).rstrip(',.')
        steps = [(out_t(x['s']) - 0.03 if j else s, len(x['w']) and j + 1) for j, x in enumerate(g)]
        out.append((s, e, txt, steps))
    return out
CAPS = caption_groups()

def cap_words(txt, n):
    """Bare white bold caption with a soft dark shadow (no box); only the first n words drawn, laid out as the full phrase."""
    f = font(F_SANS, 68, wght=700, opsz=28)
    d = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    part = ' '.join(txt.split(' ')[:n])
    im = Image.new('RGBA', (r - l + 80, b - t + 80), (0, 0, 0, 0))
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text((40 - l, 40 - t), part, font=f, fill=255)
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 215), (0, 3), m.filter(ImageFilter.GaussianBlur(9)))
    sh.paste((0, 0, 0, 200), (0, 2), m.filter(ImageFilter.GaussianBlur(2.5)))
    im = Image.alpha_composite(im, sh); im.paste((255, 255, 255, 255), (0, 0), m)
    return (np.asarray(im, np.float32) / 255)[..., [2, 1, 0, 3]]

def rounded_box(txt):
    f = font(F_SANS, 54, wght=700, opsz=28)
    d = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    pw, ph = r - l + 52, 84
    im = Image.new('RGBA', (pw + 40, ph + 40), (0, 0, 0, 0))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((20, 24, 20 + pw, 24 + ph), 22, fill=(0, 0, 0, 110))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(9)))
    dd = ImageDraw.Draw(im)
    dd.rounded_rectangle((20, 20, 20 + pw, 20 + ph), 22, fill=(14, 13, 12, 212), outline=(212, 175, 55, 120), width=2)
    dd.text((20 + 26 - l, 20 + (ph - (b - t)) / 2 - t - 2), txt, font=f, fill=(255, 255, 255, 255))
    return (np.asarray(im, np.float32) / 255)[..., [2, 1, 0, 3]]

# ---------- type ----------
def text_rgba(txt, path, size, fill='gold', wght=None, opsz=None, track=0, outline=None, glow=None):
    f = font(path, size, wght, opsz)
    d = ImageDraw.Draw(Image.new('L', (10, 10)))
    widths = [d.textlength(ch, font=f) for ch in txt]
    tw = int(sum(widths) + track * (len(txt) - 1)) + 40
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    th = b - t + 40
    mask = Image.new('L', (tw + 80, th + 80), 0); md = ImageDraw.Draw(mask)
    x = 60
    for ch, w in zip(txt, widths): md.text((x, 60 - t), ch, font=f, fill=255); x += w + track
    m = np.asarray(mask, np.float32) / 255
    hh, ww = m.shape
    if fill == 'gold': fill = GOLD
    if isinstance(fill, list):
        yy = np.linspace(0, 1, hh)[:, None]
        top, mid, bot = [np.array(c, np.float32) / 255 for c in fill]
        col = np.where(yy < .52, top + (mid - top) * (yy / .52), mid + (bot - mid) * ((yy - .52) / .48))
        col = np.broadcast_to(col[:, :, :] if col.ndim == 3 else col[:, None, :], (hh, ww, 3)).copy()
        band = np.exp(-((yy - .5) / .035) ** 2)[..., None] * .25         # thin specular line
        col = np.clip(col + band, 0, 1)
    else:
        col = np.broadcast_to(np.array(fill, np.float32) / 255, (hh, ww, 3)).copy()
    rgba = np.dstack([col, m])
    if outline:
        o = cv2.dilate(m, np.ones((5, 5), np.uint8)) - m
        oc = np.array(outline, np.float32) / 255
        rgba[..., :3] = rgba[..., :3] * m[..., None] + oc * (1 - m[..., None]); rgba[..., 3] = np.maximum(m, o * .9)
    if glow is not None:   # soft dark halo for contrast on any background, with a faint glow of the word's own colour
        dark = np.clip(cv2.GaussianBlur(m, (0, 0), 20) * 1.1 + cv2.GaussianBlur(m, (0, 0), 5) * .5, 0, .62)
        tint = np.clip(cv2.GaussianBlur(m, (0, 0), 10) * .35, 0, .3)
        gc = np.array(glow, np.float32) / 255
        sa = tint + dark * (1 - tint)
        scol = (gc * tint[..., None] + 0 * dark[..., None] * (1 - tint[..., None])) / np.maximum(sa[..., None], 1e-4)
        shadow = np.dstack([scol, sa])
    else:
        sh = cv2.GaussianBlur(m, (0, 0), 16) * .55
        shadow = np.dstack([np.zeros((hh, ww, 3), np.float32), sh])
    a = rgba[..., 3:] + shadow[..., 3:] * (1 - rgba[..., 3:])
    c = (rgba[..., :3] * rgba[..., 3:] + shadow[..., :3] * shadow[..., 3:] * (1 - rgba[..., 3:])) / np.maximum(a, 1e-4)
    out = np.dstack([c, a])
    ys, xs = np.where(out[..., 3] > .02)
    out = out[..., [2, 1, 0, 3]]                                   # RGB -> BGR (frames are BGR)
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (60 - xs.min(), 60 - t - ys.min())

def pill(label, value):
    f1, f2 = font(F_SANS, 36, 700, 28), font(F_SANS, 36, 500, 28)
    d = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    w1, w2 = d.textlength(label, font=f1), d.textlength(value, font=f2)
    pw, ph = int(w1 + w2 + 26 + 60), 80
    im = Image.new('RGBA', (pw + 60, ph + 60), (0, 0, 0, 0))
    glow = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).rounded_rectangle((30, 30, 30 + pw, 30 + ph), ph // 2, outline=(226, 186, 92, 255), width=6)
    im = Image.alpha_composite(im, glow.filter(ImageFilter.GaussianBlur(10)))
    dd = ImageDraw.Draw(im)
    dd.rounded_rectangle((30, 30, 30 + pw, 30 + ph), ph // 2, fill=(14, 13, 12, 225), outline=(226, 190, 104, 255), width=3)
    dd.text((30 + 30, 30 + 19), label, font=f1, fill=(255, 255, 255, 255))
    dd.text((30 + 30 + w1 + 26, 30 + 19), value, font=f2, fill=(236, 205, 134, 255))
    return (np.asarray(im, np.float32) / 255)[..., [2, 1, 0, 3]]

# ---------- beat sheet (close-camera times) ----------
# keyword: text, style, start, end, layer ('behind' | 'front'), size
PAL = {   # light matte tints on a dark halo: high contrast, colour-blind-safe (no red/green pairs), every keyword different
    'ivory':    (242, 230, 204),   # cream
    'blush':    (236, 186, 220),   # light orchid
    'gold':     (244, 212, 116),   # butter yellow
    'crimson':  (246, 160, 96),    # soft orange  (NOT TRUE)
    'emerald':  (128, 212, 196),   # light teal
    'sapphire': (140, 196, 242),   # sky blue
    'amethyst': (184, 176, 244),   # periwinkle
    'rosegold': (246, 196, 170),   # peach
    'platinum': (222, 226, 232),   # light grey
}
def lift(c, k=.2): return tuple(int(v + (255 - v) * k) for v in c)
# lead word, KEYWORD, tail word, font, colour, lead time, keyword time, tail time, out, size  (close-camera times)
KW = [
    ('how much',     'down payment?', None,          'serif_i', 'ivory',    44.16, 44.40, None,  46.24, 150),
    ('a common',     'misconception', None,          'serif_i', 'blush',    46.98, 47.40, None,  48.56, 138),
    ('you must put', '20%',           'down',        'serif',   'gold',     49.18, 49.84, 50.80, 51.30, 330),
    ('that is',      'NOT TRUE',      None,          'sans',    'crimson',  52.84, 53.28, None,  53.96, 178),
    ('as little as', '0%',            'down',        'serif',   'emerald',  79.16, 79.38, 80.04, 80.48, 380),
    ('at least',     '3%',            'down',        'serif',   'sapphire', 82.34, 82.80, 83.76, 84.26, 360),
    ('a minimum',    '3.5%',          'down',        'serif',   'amethyst', 87.62, 88.20, 89.40, 89.86, 300),
    ('depending on', 'the product',   None,          'serif_i', 'rosegold', 106.64, 107.40, None, 108.36, 160),
    ('that',         '20%',           'is required', 'serif',   'platinum', 64.28, 64.78, 65.38, 66.45, 330),
]
assert len(set(k[4] for k in KW)) == len(KW), 'colours must not repeat'
STRIKE = (65.56, 66.45)          # line through the last 20% on "required"
PILLS = [('USDA', '0% down', 76.20), ('VA', '0% down', 77.28), ('Conventional', '3% down', 80.84), ('FHA', '3.5% down', 86.90)]
PILLS_OUT = 89.86
SPARKLE = (79.38, 81.0)
BOOM = 53.28
END_CARD = 66.20

def darker(c): c = c[2] if isinstance(c, list) else c; return tuple(int(v * .35) for v in c)
kw_img = []
for lead, txt, tail, fnt, col, _l, a, _t, b, size in KW:
    fill = PAL[col]; g = lift(fill)
    sz = int(size * (.82 if fnt != 'sans' else 1.0)) if txt[0].isdigit() else int(size * (.95 if fnt != 'sans' else 1.0))
    img, _ = text_rgba(txt, F_SANS, sz, fill, wght=800, opsz=32, track=-2, glow=g)    # bold sans: easiest to read
    if img.shape[1] > 960:
        s_ = 960 / img.shape[1]; img = cv2.resize(img, None, fx=s_, fy=s_, interpolation=cv2.INTER_AREA)
    kw_img.append(img)
def small_word(t):
    return text_rgba(t, F_SANS, 68, (255, 255, 255), wght=700, opsz=24, track=0, glow=(255, 255, 255))[0] if t else None
kw_small = [(small_word(k[0]), small_word(k[2])) for k in KW]
pill_img = [pill(l, v) for l, v, _ in PILLS]
cap_img = {}

# ---------- head tops from the matte ----------
alphas, heads = {}, {}
for m in meta:
    if m['kind'] != 'speaker': continue
    a = np.load(f"th/pieces/a{m['i']:02d}.npy"); alphas[m['i']] = a
    tops = []
    for fr in a[::3]:
        rows = np.where((fr[:, 135:405] > 128).any(1))[0]
        if len(rows): tops.append(rows[0] * 2)
    heads[m['i']] = float(np.percentile(tops, 10)) if tops else 500.0
print('head tops', {k: int(v) for k, v in heads.items()})

# face box per shot (full width): top of the topmost blob, head width a little below it, face ~1.45 head widths tall
FACE = {}
for i, a in alphas.items():
    bx = []
    for fr in a[::4]:
        m_ = fr > 128
        rows = np.where(m_.any(1))[0]
        if not len(rows): continue
        top = rows[0]
        r = min(top + 45, m_.shape[0] - 1)                  # ~90 px below the crown at full res
        cols = np.where(m_[r])[0]
        if not len(cols): continue
        # keep the run of columns around the head (first blob only)
        runs = np.split(cols, np.where(np.diff(cols) > 3)[0] + 1); run = max(runs, key=len)
        x0, x1 = run[0] * 2, run[-1] * 2; w = x1 - x0
        bx.append((x0, top * 2, x1, top * 2 + 1.45 * w))
    b = np.array(bx)
    FACE[i] = (b[:, 0].min() - 30, np.percentile(b[:, 1], 10) - 20, b[:, 2].max() + 30, b[:, 3].max() + 20)
    heads[i] = FACE[i][1] + 20
print('face boxes', {k: tuple(int(v) for v in f) for k, f in FACE.items()})


def ease_back(x):
    c1 = 1.70158; c3 = c1 + 1; x = min(max(x, 0), 1)
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2

def paste(dst, rgba, cx, cy, scale=1.0, alpha=1.0, blur=0):
    if alpha <= 0.003: return
    img = rgba
    if abs(scale - 1) > 1e-3: img = cv2.resize(rgba, None, fx=scale, fy=scale, interpolation=cv2.INTER_LINEAR)
    if blur > 0.3: img = cv2.GaussianBlur(img, (0, 0), blur)
    h, w = img.shape[:2]
    x0, y0 = int(round(cx - w / 2)), int(round(cy - h / 2))
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
    if xa >= xb or ya >= yb: return
    sub = img[ya - y0:yb - y0, xa - x0:xb - x0]
    a = sub[..., 3:] * alpha
    dst[ya:yb, xa:xb] = dst[ya:yb, xa:xb] * (1 - a) + sub[..., :3] * a

rng = np.random.default_rng(7)
SPK = [(rng.uniform(140, 940), rng.uniform(260, 900), rng.uniform(0, 1), rng.uniform(2, 6), rng.uniform(.6, 1.6)) for _ in range(70)]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - .22 * np.clip(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .58)) ** 2, 0, 1.4))[..., None]
brand = text_rgba('daybreak edit', F_BRAND, 104, IVORY)[0]
brand_sub = text_rgba('SAMPLE TALKING-HEAD REEL', F_SANS, 30, (226, 196, 128), wght=600, opsz=14, track=7)[0]

def ease_out(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3

def smooth(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

def wall_grade(img, a):
    """Orange wall -> deep cognac. Keyed on colour over the whole frame, so hair and edges get exactly the wall's
    treatment (no cut-out seam). The matte only guards the inside of the body (eroded far from any edge)."""
    hsv = cv2.cvtColor(np.clip(img * 255, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s_, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    w = smooth(s_, 120, 190) * smooth(v, 120, 175) * (1 - smooth(h, 26, 32)) * (1 - smooth(h, 160, 170) * (h < 170))
    guard = cv2.GaussianBlur(cv2.erode(a, np.ones((31, 31), np.uint8)), (0, 0), 8)
    w = cv2.GaussianBlur(w * (1 - guard), (0, 0), 1.5)
    hsv2 = np.dstack([np.full_like(h, 12), .2 * s_ + .8 * 160, .25 * v + .75 * 122])
    g = cv2.cvtColor(np.clip(hsv2, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32) / 255
    return img * (1 - w[..., None]) + g * w[..., None]

def subject_stats(i):
    cap = cv2.VideoCapture(f'th/pieces/p{i:02d}.mp4'); n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); px = []
    for k in np.linspace(2, n - 3, 6).astype(int):
        cap.set(cv2.CAP_PROP_POS_FRAMES, k); ok, f = cap.read()
        if not ok: continue
        a = cv2.resize(alphas[i][min(k, len(alphas[i]) - 1)], (W, H)) > 235
        lab = cv2.cvtColor(f.astype(np.float32) / 255, cv2.COLOR_BGR2Lab)
        px.append(lab[a][::7])
    px = np.concatenate(px)
    return px.mean(0), px.std(0)
STATS = {m['i']: subject_stats(m['i']) for m in meta}
_ref = [STATS[m['i']] for m in meta if m['state'] == 'C']
T_MEAN, T_STD = np.mean([r[0] for r in _ref], 0), np.mean([r[1] for r in _ref], 0)
print('levelling', {i: (np.round(STATS[i][0], 1).tolist()) for i in STATS}, 'target', np.round(T_MEAN, 1).tolist())

def level(img, i):
    """Match each shot's speaker (skin + shirt) to the close-camera average: same exposure, contrast and white balance."""
    mu, sd = STATS[i]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2Lab)
    k = np.clip(T_STD[0] / max(sd[0], 1e-3), .88, 1.12)
    lab[..., 0] = (lab[..., 0] - mu[0]) * k + T_MEAN[0]
    lab[..., 1] += T_MEAN[1] - mu[1]; lab[..., 2] += T_MEAN[2] - mu[2]
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_Lab2BGR), 0, 1)

def masked(img, mk, e, q):
    """Mask reveal: e = entrance progress 0..1, q = exit progress 0..1."""
    h, w = img.shape[:2]; out = img.copy(); F = 70.0
    if mk in ('rise', 'drop'):
        sgn = 1 if mk == 'rise' else -1
        dy = int(round((1 - e) * h * .95)) * sgn - int(round(q * h * .95)) * sgn
        out = np.zeros_like(img)
        if dy >= 0: out[dy:] = img[:h - dy] if dy < h else out[dy:]
        else: out[:h + dy] = img[-dy:] if -dy < h else out[:h + dy]
        return out
    x = np.arange(w, dtype=np.float32)
    if mk == 'wipe':
        vis = np.clip(((e * (w + F)) - x) / F, 0, 1) * np.clip((x - (q * (w + F) - F)) / F, 0, 1)
    else:   # split: opens from the centre, closes back to it
        d = np.abs(x - w / 2)
        vis = np.clip((e * (w / 2 + F) - d) / F, 0, 1) * np.clip(((1 - q) * (w / 2 + F) - d) / F, 0, 1)
    out[..., 3] *= vis[None, :]
    return out

def tinted(img, k):
    if k <= 0.01: return img
    o = img.copy(); o[..., :3] = o[..., :3] * (1 - k) + .88 * k; return o

KW_POS = {}
def draw_keywords(out, m, ct, layer):
    """layer 'back' = behind the speaker, 'front' = after the cutout (small words always; keyword on tight shots)."""
    for kw, img, (limg, timg) in zip(KW, kw_img, kw_small):
        lead, txt, tail, fnt, col, tl, a0, tt_, a1, size = kw
        tl = max(tl, a0 - 3 / FPS)                # lead word lands ~3 frames before its keyword, as in the reference
        if not (tl - .01 <= ct <= a1 + .25): continue
        if not (m['in'] - .01 <= a0 <= m['out'] + .01): continue
        tight = False                              # never in front of the face
        q = ease_out(max(0, (ct - a1) * FPS / 4))
        if q >= 1: continue
        ht = heads.get(m['i'], 520)
        fx0, fy0, fx1, fy1 = FACE.get(m['i'], (0, ht, W, ht + 400))
        top_lim = 240 + (40 if lead else 0)
        cx = 540
        over_face = not (cx + img.shape[1] / 2 < fx0 or cx - img.shape[1] / 2 > fx1)
        bottom_lim = fy0 + 25 if over_face else 1100        # may only touch the top of the hair, never the face
        room = bottom_lim - top_lim
        if img.shape[0] > room and room >= .7 * img.shape[0]:
            k_ = room / img.shape[0]; img = cv2.resize(img, None, fx=k_, fy=k_, interpolation=cv2.INTER_AREA)
        elif img.shape[0] > room:
            # no room above the head: use the open space beside it instead
            lw, rw = fx0 - 40, W - 40 - fx1
            col = max(lw, rw)
            cx = (40 + fx0) / 2 if lw > rw else (fx1 + W - 40) / 2
            k_ = min(1, (col - 10) / img.shape[1]); img = cv2.resize(img, None, fx=k_, fy=k_, interpolation=cv2.INTER_AREA)
            bottom_lim = fy1
        cy = min(max(top_lim + img.shape[0] / 2, ht + 80 - img.shape[0] / 2), bottom_lim - img.shape[0] / 2)
        kh, kw_ = img.shape[:2]
        key_vis = ct >= a0
        if key_vis and (layer == 'front') == tight:
            fr = (ct - a0) * FPS; p = fr / 6; e = ease_out(p)
            sc = 1.12 - .12 * e
            dy = -28 * (1 - e) + 12 * q
            bl = 10 * (1 - e) + 8 * q
            al = (.5 + .5 * min(1, p)) * (1 - q)
            if 6.5 <= fr < 7.5 or 8.5 <= fr < 9.5: al = 0          # the reference's double blink as it lands
            paste(out, tinted(img, .75 * (1 - e) + .6 * q), cx, cy + dy, sc, al, blur=bl)
            if (txt, a0) == ('20%', 64.78) and ct >= STRIKE[0]:
                r = min(1, (ct - STRIKE[0]) * FPS / 8)
                x0 = cx - kw_ / 2 - 20; x1 = x0 + (kw_ + 40) * r; yl = int(cy + 10)
                lay = np.zeros((H, W, 4), np.float32)
                cv2.line(lay, (int(x0), yl + 8), (int(x1), yl - 8), (0.2, 0.18, 0.78, 1), 16, cv2.LINE_AA)
                paste(out, lay, W / 2, H / 2, alpha=1 - q)
        if layer != 'front': continue
        for wimg, t0, where in ((limg, tl, 'lead'), (timg, tt_, 'tail')):
            if wimg is None or ct < t0: continue
            p = (ct - t0) * FPS / (3 if where == 'lead' else .01); e = ease_out(p)
            h, w = wimg.shape[:2]
            # solid-text box of the keyword (halo excluded), so small words never overlap it
            solid = img[..., 3] > .6
            rr, cc = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
            tt0, tb0 = cy - kh / 2 + rr[0], cy - kh / 2 + rr[-1]
            tl0, tr0 = cx - kw_ / 2 + cc[0], cx - kw_ / 2 + cc[-1]
            ws_ = wimg[..., 3] > .6; wr, wc = np.where(ws_.any(1))[0], np.where(ws_.any(0))[0]
            th_, tw_ = wr[-1] - wr[0], wc[-1] - wc[0]
            if where == 'lead':   # just above the keyword, left-aligned with it
                x = tl0 + tw_ / 2 - (wc[0] + wc[-1] - w) / 2 / 1; y = tt0 - 10 - th_ / 2 - (wr[0] + wr[-1] - h) / 2
            else:                 # to the right of the keyword on its baseline, or below it if there's no room
                if tr0 + 16 + tw_ < W - 40:
                    x = tr0 + 16 + tw_ / 2 - (wc[0] + wc[-1] - w) / 2; y = tb0 - th_ / 2 - (wr[0] + wr[-1] - h) / 2
                else:
                    x = tr0 - tw_ / 2 - (wc[0] + wc[-1] - w) / 2; y = tb0 + 14 + th_ / 2 - (wr[0] + wr[-1] - h) / 2
            x = min(max(x, w / 2 + 40), W - w / 2 - 40)
            paste(out, wimg, x, y + 12 * q, 1.0, min(1, p) * (1 - q), blur=6 * q)
    return out

# ---------- spinning lending props (on "depending on the product will determine your down payment") ----------
PHONES = th_props.make_phones()
RING_T0, RING_T1 = 106.50, 109.45
PROPS = [dict(t=RING_T0)]
RING = dict(R=340, cy=1050, f=1500, card_h=330, w=1.35)

def ring_cards(ct, cx):
    """3D cylinder of cards facing outward, perspective-projected. Returns list of (z, img, x0, y0)."""
    t = ct - RING_T0
    e = ease_out(t * FPS / 12); q = min(1, max(0, (ct - (RING_T1 - 15 / FPS)) * FPS / 15)); q = q * q
    R = RING['R'] * (1.8 - .8 * e) * (1 + 1.4 * q); f = RING['f']; cy = RING['cy']
    th = -RING['w'] * t - 2.2 * e          # quick spin-up on entry, then a steady orbit
    n = len(PHONES); res = []
    for i, (front, back) in enumerate(PHONES):
        ph = th + 2 * math.pi * i / n
        sn, cs = math.sin(ph), math.cos(ph)
        img = front if cs > -0.05 else back
        h0, w0 = img.shape[:2]
        k = RING['card_h'] * (.45 + .55 * e) * (1 - .45 * q) / h0
        hw, hh = w0 * k / 2, h0 * k / 2
        C = np.array([cx + R * sn, cy, R * cs]); T = np.array([cs, 0, -sn])
        pts3 = [C - T * hw - [0, hh, 0], C + T * hw - [0, hh, 0], C + T * hw + [0, hh, 0], C - T * hw + [0, hh, 0]]
        if cs <= -0.05: pts3 = [pts3[1], pts3[0], pts3[3], pts3[2]]
        dst = np.float32([[cx + (P[0] - cx) * f / (f - P[2]), cy + (P[1] - cy) * f / (f - P[2])] for P in pts3])
        x0, y0 = np.floor(dst.min(0)).astype(int); x1, y1 = np.ceil(dst.max(0)).astype(int)
        if x1 - x0 < 3: continue
        src = np.float32([[0, 0], [w0, 0], [w0, h0], [0, h0]])
        Mh = cv2.getPerspectiveTransform(src, (dst - np.float32([x0, y0])).astype(np.float32))
        warped = cv2.warpPerspective(img, Mh, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
        shade = .5 + .5 * (cs + 1) / 2
        warped[..., :3] *= shade
        warped[..., 3] *= min(1, t * FPS / 3) * (1 - max(0, q - .6) / .4)
        res.append((R * cs, warped, x0, y0))
    return sorted(res, key=lambda r: r[0])

def blit(out, img, x0, y0):
    h, w = img.shape[:2]
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
    if xa >= xb or ya >= yb: return
    sub = img[ya - y0:yb - y0, xa - x0:xb - x0]; al = sub[..., 3:]
    out[ya:yb, xa:xb] = out[ya:yb, xa:xb] * (1 - al) + sub[..., :3] * al

def torso_x(a):
    band = a[900:1150]; col = band.sum(0)
    return float((col * np.arange(W)).sum() / max(col.sum(), 1)) if col.sum() > 50 else 600.0

def frame(fi, caps):
    t = fi / FPS
    m = next(x for x in meta if x['t0'] - 1e-6 <= t < x['t0'] + x['dur'] - 1e-6) if t < TOTAL - 1e-6 else meta[-1]
    lt = t - m['t0']; ct = m['in'] + lt
    k = min(int(round(lt * FPS)), int(m['dur'] * FPS) - 1)
    cap = caps[m['i']]
    cap.set(cv2.CAP_PROP_POS_FRAMES, k) if cap.get(cv2.CAP_PROP_POS_FRAMES) != k else None
    ok, f = cap.read()
    if not ok: f = caps.get(('last', m['i']), np.zeros((H, W, 3), np.uint8))
    caps[('last', m['i'])] = f
    base = f.astype(np.float32) / 255
    push = 1 + .035 * (lt / m['dur'])
    M = cv2.getRotationMatrix2D((540, 820), 0, push)
    base = cv2.warpAffine(base, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    a = alphas[m['i']][min(k, len(alphas[m['i']]) - 1)].astype(np.float32) / 255
    a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)
    a = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR)
    a = np.clip((a - .1) / .8, 0, 1)
    base = wall_grade(level(base, m['i']), a)           # one grade for every pixel: no seam around the speaker
    # soft background blur, like the reference: sharp speaker, defocused room (masked blur, so no halo)
    ab = cv2.GaussianBlur(a, (0, 0), 1.2); inv = (1 - ab)[..., None]
    SIG = 30.0
    num = cv2.GaussianBlur(base * inv, (0, 0), SIG); den = cv2.GaussianBlur(inv, (0, 0), SIG)[..., None]
    bg = np.where(den > .03, num / np.maximum(den, 1e-3), cv2.GaussianBlur(base, (0, 0), SIG))
    out = bg.copy()
    in_ring = RING_T0 <= ct <= RING_T1
    if in_ring:
        cards = ring_cards(ct, torso_x(a))
        for z, im, x0, y0 in cards:
            if z < 0: blit(out, im, x0, y0)
    # sparkles behind the speaker
    if SPARKLE[0] <= ct <= SPARKLE[1]:
        p = (ct - SPARKLE[0]) / (SPARKLE[1] - SPARKLE[0])
        for (x, y, ph, r, sp) in SPK:
            tw = max(0, math.sin((p * sp * 6 + ph) * math.pi)) * min(1, p * 5) * (1 - max(0, p - .8) * 5)
            yy0 = int(y - p * 120 * sp)
            if tw > .05 and 0 <= yy0 < H:
                cv2.circle(out, (int(x), yy0), int(r * 3), (0.45, 0.72, 0.9), -1, cv2.LINE_AA) if False else None
                glow = np.zeros((int(r * 8) * 2 + 1, int(r * 8) * 2 + 1, 4), np.float32)
                c = glow.shape[0] // 2
                cv2.circle(glow, (c, c), int(r), (0.62, 0.86, 0.98, 1), -1, cv2.LINE_AA)
                glow = cv2.GaussianBlur(glow, (0, 0), r * 1.2)
                glow[..., 3] = np.clip(glow[..., 3] * 2.2, 0, 1)
                paste(out, glow, x, yy0, alpha=tw)
    # keywords: behind the speaker on wide shots; on tight shots the head is too big, so drawn in front after the cutout
    out = draw_keywords(out, m, ct, 'back')
    # speaker on top
    out = out * (1 - ab[..., None]) + base * ab[..., None]
    if in_ring:
        for z, im, x0, y0 in cards:
            if z >= 0: blit(out, im, x0, y0)
    out = draw_keywords(out, m, ct, 'front')
    # pills
    if PILLS[0][2] <= ct <= PILLS_OUT + .2:
        for j, ((l, v, s), img) in enumerate(zip(PILLS, pill_img)):
            if ct < s: continue
            fi = (ct - s) * FPS; po = min(1, max(0, (ct - PILLS_OUT) * FPS / 7))
            wk = max(0, 1 - fi / 3) * .95 + .8 * po
            im2 = img.copy(); im2[..., :3] = im2[..., :3] * (1 - wk) + wk
            fx0, fy0, fx1, fy1 = FACE.get(m['i'], (540, 0, 540, 0))
            left = (fx0 + fx1) / 2 > 540                    # face on the right -> pills on the left, and vice versa
            px = (60 + img.shape[1] / 2 - 30) if left else (W - 60 - img.shape[1] / 2 + 30)
            py = 760 + j * 96
            free = (fx0 - 50) if left else (W - 50 - fx1)          # width of open space beside the face
            vis_w = max(int((pi_[..., 3] > .5).any(0).sum()) for pi_ in pill_img)   # visible pill width, glow excluded
            ks = min(1, free / vis_w)                                              # one size for the whole stack
            pad = (img.shape[1] - vis_w) / 2 * ks
            w2 = img.shape[1] * ks
            px = (30 + w2 / 2 - pad) if left else (W - 30 - w2 / 2 + pad)
            paste(out, im2, px + (40 if left else -40) * po, py, ks * (1 - .08 * po), 1 - po, blur=8 * po)
    # captions
    for ci, (s, e, txt, steps) in enumerate(CAPS):
        nxt = CAPS[ci + 1][0] if ci + 1 < len(CAPS) else 1e9
        gap = nxt - e > .1
        if s <= t < e + (4 / FPS if gap else 0):
            n = max(k for st, k in steps if st <= t) if any(st <= t for st, _ in steps) else 1
            key = (txt, n)
            if key not in cap_img: cap_img[key] = cap_words(txt, n)
            q = max(0, (t - e) * FPS / 4) if gap else 0        # exit: 4 frames of blur + fade, drifting down
            y = 1320 if in_ring else 1190
            paste(out, cap_img[key], 540, y + 12 * q, 1.0, 1 - q, blur=7 * q)
    # end card
    if ct >= END_CARD and m is meta[-1]:
        p = min(1, (ct - END_CARD) / .5)
        out = cv2.GaussianBlur(out, (0, 0), 1 + 17 * p) * (1 - .45 * p)
        q = min(1, max(0, (ct - END_CARD - .25) / .45))
        paste(out, brand, 540, 900, .96 + .04 * q, q)
        paste(out, brand_sub, 540, 1000, 1, q)
    out = out * VIG
    out += rng.normal(0, .008, (H // 2, W // 2, 1)).repeat(2, 0).repeat(2, 1).astype(np.float32)
    return np.clip(out * 255, 0, 255).astype(np.uint8)

def open_caps():
    return {m['i']: cv2.VideoCapture(f"th/pieces/p{m['i']:02d}.mp4") for m in meta}

# ---------- audio ----------
def build_audio():
    sr = 48000
    def dec(src, extra=[]):
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', src] + extra + ['-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        return np.frombuffer(b, np.float32).reshape(-1, 2)
    v = dec('interview/CTP30232.MP4')
    parts = []
    for m in meta:
        a, b = m['in'], m['out']
        seg = v[int(a * sr):int(b * sr)].copy()
        if m is meta[-1]:
            cut = int((66.15 - a) * sr); seg[cut:] = 0; seg[cut - 2400:cut] *= np.linspace(1, 0, 2400)[:, None]
        fd = int(.008 * sr); seg[:fd] *= np.linspace(0, 1, fd)[:, None]; seg[-fd:] *= np.linspace(1, 0, fd)[:, None]
        parts.append(seg)
    voice = np.concatenate(parts)
    voice.astype(np.float32).tofile('th/voice_raw.f32')
    chain = ("highpass=f=80,afftdn=nf=-30:nr=8,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=2,"
             "acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-2:LRA=7")
    voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', 'th/voice_raw.f32',
                          '-af', chain, '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    n = int(round(TOTAL * sr)); voice = np.pad(voice, ((0, max(0, n - len(voice))), (0, 0)))[:n]
    bed = dec('th/music/until-the-stars.mp3', ['-ss', '48', '-t', f'{TOTAL + 1:.2f}', '-af', 'loudnorm=I=-33:TP=-6'])[:n]
    bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))
    tt = np.arange(n) / sr
    lane = np.ones(n, np.float32)
    lane += .35 * np.clip(1 - np.abs(tt - 1.0) / 1.0, 0, 1)                         # swell under the hook
    b0, b1 = meta[8]['t0'], meta[9]['t0']
    lane += .3 * np.clip(np.minimum(tt - b0 + .2, b1 + .2 - tt) / .2, 0, 1)           # lift under the spinning props
    e0 = out_t(END_CARD); lane += .9 * np.clip((tt - e0) / .4, 0, 1)                   # end card
    lane *= np.clip((TOTAL - tt) / .7, 0, 1)                                           # fade out
    mix = voice + bed * lane[:, None]
    def add(at, snd, g):
        i = int(at * sr); j = min(n, i + len(snd)); mix[i:j] += snd[:j - i, None] * g
    tb = np.arange(int(1.4 * sr)) / sr                                                # sub boom on "NOT TRUE"
    boom = np.sin(2 * np.pi * (58 * tb - 9 * tb ** 2)) * np.exp(-tb * 2.6) * (1 - np.exp(-tb * 200))
    add(out_t(BOOM) - .03, boom, .55)
    tp = np.arange(int(.09 * sr)) / sr                                                  # soft pop per pill
    pop = np.sin(2 * np.pi * (900 * tp - 2500 * tp ** 2)) * np.exp(-tp * 45)
    for _, _, s in PILLS: add(out_t(s), pop, .16)
    for pr in PROPS: add(out_t(pr['t']), pop, .14)
    ts = np.arange(int(1.2 * sr)) / sr                                                  # shimmer on the 0% sparkles
    shim = sum(np.sin(2 * np.pi * f0 * ts) for f0 in (2093, 2637, 3136)) / 3 * np.exp(-ts * 3) * (1 - np.exp(-ts * 30))
    add(out_t(SPARKLE[0]), shim, .05)
    mix.astype(np.float32).tofile('th/mix.f32')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', 'th/mix.f32',
                    '-af', 'loudnorm=I=-12.5:TP=-1.2:LRA=9,aresample=48000', '-c:a', 'pcm_s16le', 'th/mix.wav'], check=True)

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--snap':
        caps = open_caps()
        ts = [float(x) for x in sys.argv[2].split(',')]
        ims = [cv2.resize(frame(int(t * FPS), caps), (360, 640)) for t in ts]
        rows = [np.hstack(ims[i:i + 6] + [np.zeros((640, 360, 3), np.uint8)] * (6 - len(ims[i:i + 6]))) for i in range(0, len(ims), 6)]
        cv2.imwrite('th/snap.jpg', np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85]); print('total', TOTAL)
        sys.exit()
    build_audio()
    caps = open_caps()
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-i', 'th/mix.wav', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                          '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', 'out/daybreak-talking-head-reel.mp4'],
                         stdin=subprocess.PIPE)
    for fi in range(NF):
        p.stdin.write(frame(fi, caps).tobytes())
        if fi % 150 == 0: print('frame', fi, '/', NF, flush=True)
    p.stdin.close(); p.wait(); print('done', TOTAL)
