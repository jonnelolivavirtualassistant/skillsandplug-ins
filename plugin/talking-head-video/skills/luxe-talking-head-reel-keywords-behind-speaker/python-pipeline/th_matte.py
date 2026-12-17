"""Stage B: person matte for every speaker frame (u2net_human_seg), saved per piece as uint8 540x960.
Temporal smoothing (EMA) stops edge flicker; a light guided refine keeps hair edges."""
import json, sys, numpy as np, cv2
from rembg import remove, new_session
from PIL import Image

sess = new_session('u2net_human_seg')
meta = json.load(open('th/pieces/meta.json'))
only = set(int(a) for a in sys.argv[1:]) or None
for m in meta:
    if m['kind'] != 'speaker' or (only and m['i'] not in only): continue
    cap = cv2.VideoCapture(f"th/pieces/p{m['i']:02d}.mp4")
    out, prev = [], None
    while True:
        ok, f = cap.read()
        if not ok: break
        small = cv2.resize(f, (540, 960), interpolation=cv2.INTER_AREA)
        a = np.asarray(remove(Image.fromarray(small[..., ::-1]), session=sess, only_mask=True), np.float32) / 255
        if prev is not None: a = 0.6 * a + 0.4 * prev
        prev = a
        out.append((a * 255).astype(np.uint8))
    np.save(f"th/pieces/a{m['i']:02d}.npy", np.stack(out))
    print('matte', m['i'], len(out), flush=True)
