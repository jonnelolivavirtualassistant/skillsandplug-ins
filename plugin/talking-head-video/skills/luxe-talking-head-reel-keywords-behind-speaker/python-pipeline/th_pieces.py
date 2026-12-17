"""Stage A of the talking-head reel: cut and frame every shot to 1080x1920 30 fps, graded.
All times are close-camera times (the voice comes from that camera). Wide = close - OFF."""
import subprocess, json, os

OFF = 36.2514
FPS = 30
GRADE = ("curves=master='0/0 0.06/0.05 0.25/0.245 0.55/0.6 0.85/0.9 1/0.98',"
         "colorbalance=rs=0.015:bs=-0.02:rm=0.02:bm=-0.025:rh=0.012:bh=-0.012,eq=saturation=1.06")
CLOSE_GRADE = ("curves=master='0/0.01 0.25/0.25 0.55/0.57 0.85/0.88 1/0.98',"
               "colorbalance=rm=0.01:bm=-0.015,eq=saturation=1.0")
# framing states: (camera, crop on the upright source as x0,y0,w,h)
STATES = {
    'W1': ('wide', (1952, 0, 1215, 2160)),          # full seated shot
    'W2': ('wide', (2141, 330, 838, 1490)),         # tight, 1.45x
    'C':  ('close', (0, 0, 1080, 1920)),            # close camera, upright
    'C2': ('close', (249, 113, 831, 1477)),         # close camera punch-in, 1.3x
}
# (state or broll clip, close-time in, close-time out)  -- b-roll keeps the voice running underneath
SHOTS = [
    ('C', 44.06, 46.24),                     # How much do I need for a down payment?
    ('W1', 46.48, 48.56),                    # There is a common misconception
    ('W2', 48.56, 51.30),                    # that you must put 20% down
    ('C', 51.30, 52.70),                     # for down payment.
    ('C2', 52.70, 53.96),                    # That is not true.
    ('W1', 75.68, 80.48),                    # we have USDA and VA loans ... 0% down
    ('C', 80.74, 84.26),                     # Conventional loans take at least 3% down
    ('W1', 86.78, 89.86),                    # FHA, a minimum 3.5% down
    ('C', 106.36, 109.56),                   # So depending on the product will determine your down payment
    ('W1', 62.30, 64.30),                    # So don't let the misconception fool you
    ('C', 64.30, 67.80),                     # that 20% is required. (+ held tail for the end card)
]

def run(args): subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args, check=True)

os.makedirs('th/pieces', exist_ok=True)
meta = []
for i, (st, a, b) in enumerate(SHOTS):
    d = b - a
    out = f'th/pieces/p{i:02d}.mp4'
    if st.startswith('broll'):
        _, clip, ss = st.split(':')
        src = f'th/broll/{clip}.MP4'
        lut = '' if clip.startswith('DJI') else 'lut3d=slog3.cube,'
        # 16:9 4K -> centre 9:16 crop, played slightly slowed (50 fps source at 0.8x)
        vf = (f"{lut}crop=1215:2160:1312:0,scale=1080:1920:flags=lanczos,{GRADE},eq=brightness=0.03,"
              f"setpts=PTS/0.8,fps={FPS},trim=duration={d:.4f},setpts=PTS-STARTPTS,format=yuv420p")
        run(['-ss', ss, '-i', src, '-an', '-vf', vf, '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', out])
        meta.append({'i': i, 'kind': 'broll', 'in': a, 'out': b})
        continue
    cam, (x, y, w, h) = STATES[st]
    if cam == 'wide':
        src, ss, pre, gr = 'interview/R61_0269-037.MP4', a - OFF, 'lut3d=slog3.cube,', GRADE + ',colorbalance=rm=-0.035:gm=0.01:rs=-0.02,eq=saturation=0.86:brightness=0.02'
    else:
        src, ss, pre, gr = 'interview/CTP30232.MP4', a, 'transpose=2,', CLOSE_GRADE
    vf = (f"{pre}crop={w}:{h}:{x}:{y},scale=1080:1920:flags=lanczos,{gr},"
          f"fps={FPS},trim=duration={d:.4f},setpts=PTS-STARTPTS,format=yuv420p")
    run(['-ss', f'{ss:.4f}', '-i', src, '-an', '-vf', vf, '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', out])
    meta.append({'i': i, 'kind': 'speaker', 'state': st, 'in': a, 'out': b})
json.dump(meta, open('th/pieces/meta.json', 'w'), indent=1)
print('pieces', len(meta))
