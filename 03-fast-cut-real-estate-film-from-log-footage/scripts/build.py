"""Daybreak Edit real estate film from the client's own shoot (Sony S-Log3 4K50 + DJI drone).
Cuts on the beat of 'Im Ready' (Tiko Tiko): 16-beat intro with dissolves, hard cuts from the drop.
Usage: python build_re.py  (run from scratchpad/drv)"""
import subprocess, os, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BEAT, DROP = 0.96, 31.19                 # song: 62.5 BPM, bass drop at 31.19 s (fitted to bass onsets)
INTRO_BEATS = 6
SONG_START = DROP - INTRO_BEATS * BEAT   # so the drop lands on the first cut after the intro
FPS = 25
SONG = [f for f in os.listdir('src/song')][0]

# fast cut: hard cuts on every beat or half-beat, real-time speed (drone a touch slower)
SHOTS = [  # (clip, beats)
 ('drone/DJI_0224', 2), ('drone/DJI_0216', 1), ('ext/C0167', 1), ('ext/C0173', 1), ('ext/C0165', 1),   # build-up
 ('ext/C0177', 1), ('ext/C0178', 1), ('ext/C0163', 1), ('ext/C0174', 1), ('ext/C0207', 1), ('ext/C0205', 1),  # drop
 ('int/C0196', 1), ('int/C0197', .5), ('int/C0198', .5), ('int/C0199', 1), ('int/C0201', 1), ('int/C0202', 1),
 ('int/C0203', .5), ('int/C0208', .5), ('int/C0130', 1), ('int/C0131', 1), ('int/C0121', .5), ('int/C0125', .5),
 ('int/C0122', .5), ('int/C0142', .5), ('int/C0120', 1), ('int/C0123', .5), ('int/C0126', .5), ('int/C0114', 1),
 ('int/C0127', 1), ('int/C0139', 1), ('int/C0116', .5), ('int/C0119', .5), ('int/C0132', 1), ('int/C0140', 1),
 ('int/C0129', .5), ('int/C0117', .5), ('int/C0118', 1), ('int/C0135', .5), ('int/C0182', .5),
 ('int/C0192', 1), ('int/C0194', 1), ('int/C0143', .5), ('int/C0153', .5), ('int/C0147', 1), ('int/C0195', 1), ('int/C0145', 1),
 ('int/C0183', 1), ('int/C0184', 1), ('int/C0148', .5), ('int/C0149', .5), ('int/C0185', 1), ('int/C0186', 1),
 ('int/C0187', .5), ('int/C0152', .5), ('int/C0188', 1), ('int/C0155', 1), ('int/C0189', .5), ('int/C0150', .5),
 ('int/C0190', 1), ('int/C0151', 1), ('int/C0156', 1), ('int/C0161', 1), ('int/C0181', 1),
 ('int/C0128', 2), ('drone/DJI_0219', 2), ('drone/DJI_0241', 6)]

GRADE = ("curves=master='0/0 0.06/0.045 0.25/0.24 0.55/0.6 0.85/0.9 1/0.98',"
         "colorbalance=rs=0.02:bs=-0.03:rm=0.03:bm=-0.03:rh=0.01:bh=-0.01,eq=saturation=1.12:brightness={b}")

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                          '-of', 'csv=p=0', p]).decode())

def render(i, clip, out_len, speed, frac):
    src = f'src/{clip}.MP4'
    need = out_len * speed
    total = dur(src)
    st = min(max(0.6, (total - need) * frac), max(0, total - need - 0.3))
    lut = '' if clip.startswith('drone') else 'lut3d=slog3.cube,'
    bright = 0.0 if clip.startswith('drone') else (0.035 if clip.startswith('int') else 0.02)
    vf = (f"{lut}scale=1920:1080:flags=lanczos,{GRADE.format(b=bright)},"
          f"setpts=PTS/{speed},fps={FPS},trim=duration={out_len:.4f},setpts=PTS-STARTPTS,format=yuv420p")
    out = f'shots/s{i:02d}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{st:.3f}', '-i', src, '-an', '-vf', vf,
                    '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', out], check=True)
    return out

def text_png(path, lines, W=1920, H=1080):
    """lines: [(text, size, weight, tracking, y)] -> RGBA png with a soft shadow."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for text, size, weight, track, y in lines:
        f = ImageFont.truetype(os.environ.get('VE_FONT', '../re/fonts/Geist-SemiBold.ttf'), size)
        try: f.set_variation_by_axes([weight])
        except Exception: pass
        widths = [d.textlength(ch, font=f) for ch in text]
        tw = sum(widths) + track * (len(text) - 1)
        x = (W - tw) / 2
        for ch, w in zip(text, widths):
            d.text((x, y), ch, font=f, fill=(255, 255, 255, 255)); x += w + track
    a = layer.split()[3].filter(ImageFilter.GaussianBlur(14))
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); shadow.putalpha(a.point(lambda v: min(255, int(v * 1.1))))
    Image.alpha_composite(shadow, layer).save(path)

os.makedirs('shots', exist_ok=True)
files, t_beats, frames_done = [], 0.0, 0
for i, (c, b) in enumerate(SHOTS):
    t_beats += b
    end_f = round(t_beats * BEAT * FPS)               # frame-accurate cut on the beat grid, no drift
    nf = end_f - frames_done; frames_done = end_f
    sp = .8 if c.startswith('drone') else 1.0
    files.append(render(i, c, nf / FPS, sp, .45))
total = frames_done / FPS
print('shots', len(files), 'total', total, 'drop at', INTRO_BEATS * BEAT)
text_png('title.png', [('daybreak edit', 112, 560, 2, 430), ('SAMPLE PROPERTY FILM', 30, 600, 9, 585)])
inputs = sum([['-i', f] for f in files], [])
fc = [f"{''.join(f'[{k}:v]' for k in range(len(files)))}concat=n={len(files)}:v=1:a=0[cut]"]
card_in = total - 4 * BEAT
fc.append(f"[{len(files)}:v]format=rgba,fade=t=in:st={card_in:.3f}:d=0.6:alpha=1[ttl]")
fc.append(f"[cut][ttl]overlay=0:0:shortest=1,fade=t=in:st=0:d=0.5,fade=t=out:st={total - 1.0:.3f}:d=1.0,format=yuv420p[v]")
fc.append(f"[{len(files) + 1}:a]atrim=start={SONG_START:.3f}:duration={total:.3f},asetpts=PTS-STARTPTS,"
          f"afade=t=in:d=0.3,afade=t=out:st={total - 2.5:.3f}:d=2.5,loudnorm=I=-14:TP=-1.0:LRA=11,aresample=48000[a]")
os.makedirs('out', exist_ok=True)
cmd = (['ffmpeg', '-v', 'error', '-y'] + inputs + ['-loop', '1', '-framerate', str(FPS), '-t', f'{total:.3f}', '-i', 'title.png',
       '-i', f'src/song/{SONG}', '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]',
       '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', f'{total:.3f}', 'out/daybreak-real-estate-film.mp4'])
subprocess.run(cmd, check=True)
print('done')
