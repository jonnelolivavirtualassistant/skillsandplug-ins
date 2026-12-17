"""Daybreak Edit sample: 30 s real estate listing reel.
Footage: Kindel Media on Pexels. Music: "The Luxury - Real Estate" by danyvin on Pixabay.
Usage: python build.py h   (16:9, 1920x1080)
       python build.py v   (9:16, 1080x1920, cropped from the 2560x1440 sources)
"""
import subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont

os.chdir(os.path.dirname(os.path.abspath(__file__)))
MODE = sys.argv[1] if len(sys.argv) > 1 else 'h'
V = MODE == 'v'
W, H = (1080, 1920) if V else (1920, 1080)
FPS, SPEED, XF = 30, 1.1, 0.35
FONT = os.environ.get('VE_FONT', 'fonts/Geist-SemiBold.ttf')  # any variable .ttf with a weight axis
MUSIC = 'music/luxury.mp3'
AMBER = (230, 159, 0, 255)
BD = f'build_{MODE}'

def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([weight])
    return f

# (file, source start, source length, title, subtitle, crop centre for the vertical cut 0..1)
SHOTS = [
    ('ext',     0.3, 3.6, None, None, 0.50),
    ('7578540', 0.6, 3.6, 'Chef\'s kitchen', 'Marble island, pro range', 0.30),
    ('7578549', 9.0, 3.3, 'Wet bar', 'Second island for hosting', 0.42),
    ('7578545', 3.8, 3.6, 'Living room', 'Linear fireplace', 0.55),
    ('7578546', 15.5, 3.6, None, None, 0.42),
    ('7578552', 1.5, 3.6, 'Dining', 'Glass table, sculptural chandelier', 0.60),
    ('7578544', 4.5, 3.6, 'Open staircase', 'Skylight above', 0.55),
    ('7578542', 5.0, 3.6, 'Indoor-outdoor living', 'Opens to the covered patio', 0.45),
    ('7578555', 3.0, 3.6, 'Backyard', 'Lawn, lounge, outdoor kitchen', 0.45),
    ('ext',     6.0, 4.6, None, None, 0.50),
]

GRADE = ('eq=contrast=1.07:saturation=1.12:gamma=0.97,'
         'colorbalance=rs=0.015:bs=-0.02:rm=0.02:bm=-0.015:rh=0.01:bh=-0.01,'
         'unsharp=5:5:0.45')

os.makedirs(BD, exist_ok=True)

def centered(d, text, f, y, fill):
    d.text(((W - d.textlength(text, font=f)) / 2, y), text, font=f, fill=fill)

def lower_third(title, sub, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    gh = 620 if V else 360
    gy = 900 if V else H - gh
    grad = Image.new('L', (W, gh), 0)
    gd = ImageDraw.Draw(grad)
    for y in range(gh):
        a = (y / (gh - 1))
        if V:  # band that fades in and out, so it sits above the app's caption area
            a = 1 - abs(a - 0.55) / 0.55
        gd.line([(0, y), (W, y)], fill=int(175 * max(a, 0) ** 1.4))
    shade = Image.new('RGBA', (W, gh), (10, 10, 12, 255)); shade.putalpha(grad)
    im.alpha_composite(shade, (0, gy))
    if V:
        x, y, ts, ss = 72, 1180, 76, 40
    else:
        x, y, ts, ss = 96, H - 210, 64, 36
    d.rectangle([x, y, x + 46, y + 5], fill=AMBER)
    d.text((x, y + 22), title, font=font(ts, 620), fill=(255, 255, 255, 255))
    d.text((x, y + 30 + ts * 1.18), sub, font=font(ss, 440), fill=(240, 237, 231, 240))
    im.save(path)

def opener(path):
    im = Image.new('RGBA', (W, H), (8, 8, 10, 135))
    d = ImageDraw.Draw(im)
    if V:
        f1, f2, y = font(38, 560), font(112, 660), 760
        centered(d, 'NOW SHOWING', f1, y, AMBER)
        centered(d, 'Modern', f2, y + 56, (255, 255, 255, 255))
        centered(d, 'home tour', f2, y + 186, (255, 255, 255, 255))
        d.rectangle([W / 2 - 23, y + 340, W / 2 + 23, y + 345], fill=AMBER)
    else:
        f1, f2 = font(34, 560), font(104, 660)
        centered(d, 'NOW SHOWING', f1, 420, AMBER)
        centered(d, 'Modern home tour', f2, 466, (255, 255, 255, 255))
        d.rectangle([W / 2 - 23, 600, W / 2 + 23, 605], fill=AMBER)
    im.save(path)

def endcard(path):
    im = Image.new('RGBA', (W, H), (8, 8, 10, 150))
    d = ImageDraw.Draw(im)
    if V:
        y = 700
        centered(d, 'Daybreak Edit', font(104, 660), y, (255, 255, 255, 255))
        centered(d, 'Your listing video,', font(44, 440), y + 140, (240, 236, 228, 255))
        centered(d, 'edited overnight.', font(44, 440), y + 198, (240, 236, 228, 255))
        d.rectangle([W / 2 - 23, y + 290, W / 2 + 23, y + 295], fill=AMBER)
        f3 = font(28, 420)
        centered(d, 'Sample edit', f3, y + 340, (200, 196, 188, 230))
        centered(d, 'Footage: Kindel Media on Pexels', f3, y + 380, (200, 196, 188, 230))
        centered(d, 'Music: danyvin on Pixabay', f3, y + 420, (200, 196, 188, 230))
    else:
        centered(d, 'Daybreak Edit', font(84, 660), 390, (255, 255, 255, 255))
        centered(d, 'Your listing video, edited overnight.', font(34, 440), 500, (240, 236, 228, 255))
        d.rectangle([W / 2 - 23, 578, W / 2 + 23, 583], fill=AMBER)
        f3 = font(24, 420)
        centered(d, 'Sample edit  ·  Footage: Kindel Media on Pexels  ·  Music: danyvin on Pixabay',
                 f3, 630, (200, 196, 188, 230))
    im.save(path)

# 1. graded, sped-up segments with their overlays baked in
seg_files, durs = [], []
for i, (src, ss, ln, title, sub, cx) in enumerate(SHOTS):
    out = f'{BD}/seg{i:02d}.mp4'
    dur = ln / SPEED
    if V:
        # 2560x1440 source: take a 810x1440 column around cx, scale to 1080x1920
        path = f'raw/{src}.mp4' if src == 'ext' else f'raw/u{src}.mp4'
        cw = 810
        x0 = int(min(max(cx * 2560 - cw / 2, 0), 2560 - cw))
        geo = f'crop={cw}:1440:{x0}:0,scale={W}:{H}:flags=lanczos'
    else:
        path = f'raw/{src}.mp4'
        geo = f'scale={W}:{H}:flags=lanczos'
    vf = (f'{geo},fps={FPS},setpts=PTS/{SPEED},{GRADE},'
          f'trim=duration={dur:.3f},setpts=PTS-STARTPTS,format=yuv420p')
    inputs = ['-ss', str(ss), '-t', f'{ln + 0.2}', '-i', path]
    ov = None
    if title:
        ov = f'{BD}/lt{i:02d}.png'; lower_third(title, sub, ov)
        fin, fout = 0.45, dur - 0.55
    elif i == 0:
        ov = f'{BD}/open.png'; opener(ov); fin, fout = 0.15, dur - 0.5
    elif i == len(SHOTS) - 1:
        ov = f'{BD}/end.png'; endcard(ov); fin, fout = 0.6, None
    if ov:
        inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', ov]
        fades = f'fade=in:st={fin}:d=0.35:alpha=1'
        if fout: fades += f',fade=out:st={fout:.3f}:d=0.35:alpha=1'
        fc = f'[0:v]{vf}[b];[1:v]format=rgba,{fades}[o];[b][o]overlay=0:0:format=auto,format=yuv420p[v]'
        cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[v]']
    else:
        cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-vf', vf]
    cmd += ['-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', out]
    subprocess.run(cmd, check=True)
    seg_files.append(out); durs.append(dur)
    print('seg', i, src, f'{dur:.2f}s')

# 2. join with short dissolves, fade picture in/out, lay the music under it
inputs, chain, last, t = [], [], '[0:v]', durs[0]
for f in seg_files: inputs += ['-i', f]
for i in range(1, len(seg_files)):
    off = t - XF
    tag = f'[x{i}]'
    chain.append(f'{last}[{i}:v]xfade=transition=fade:duration={XF}:offset={off:.3f}{tag}')
    last, t = tag, off + durs[i]
chain.append(f'{last}fade=in:st=0:d=0.5,fade=out:st={t - 0.7:.3f}:d=0.7,format=yuv420p[v]')
m = len(seg_files)
inputs += ['-i', MUSIC]
chain.append(f'[{m}:a]atrim=0:{t:.3f},asetpts=PTS-STARTPTS,afade=in:st=0:d=0.3,'
             f'afade=out:st={t - 2.6:.3f}:d=2.6,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]')
out = 'daybreak-real-estate-sample.mp4' if not V else 'daybreak-real-estate-sample-vertical.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(chain),
                '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
                '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
print('done', out, f'{t:.2f}s')
