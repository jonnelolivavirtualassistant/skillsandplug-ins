"""Frame sheets for studying a reference video's editing.

Overview sheets at 5 fps (0.2 s apart), plus 30 fps strips of chosen moments so you can count
frames for entrances, holds and exits.

  python -I frame_sheets.py ref.mp4 out_dir
  python -I frame_sheets.py ref.mp4 out_dir --strip 10.2:1.0  --strip 6.5:1.5:0,420,720,1000

A strip is start_seconds:length_seconds[:x0,y0,x1,y1 crop]. Each tile is stamped with its time
(and frame number on strips).
"""
import sys, os, cv2, numpy as np

def stamp(img, text):
    cv2.rectangle(img, (0, 0), (8 + 9 * len(text), 18), (0, 0, 0), -1)
    cv2.putText(img, text, (3, 13), cv2.FONT_HERSHEY_SIMPLEX, .42, (0, 255, 255), 1, cv2.LINE_AA)
    return img

def overview(cap, out, fps=5, tile_w=180, per_sheet=40, cols=10):
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); src_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    times = np.arange(0, n / src_fps, 1 / fps)
    tiles = []
    for t in times:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, f = cap.read()
        if not ok: break
        f = cv2.resize(f, (tile_w, int(f.shape[0] * tile_w / f.shape[1])))
        tiles.append(stamp(f, f'{t:.1f}'))
    for k in range(0, len(tiles), per_sheet):
        ch = tiles[k:k + per_sheet]
        while len(ch) % cols: ch.append(np.zeros_like(ch[0]))
        rows = [np.hstack(ch[i:i + cols]) for i in range(0, len(ch), cols)]
        cv2.imwrite(os.path.join(out, f'sheet_{k // per_sheet}.jpg'), np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85])

def strip(cap, out, start, length, crop=None, tile_w=240, cols=10):
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    f0, n = int(round(start * fps)), int(round(length * fps))
    tiles = []
    for fr in range(f0, f0 + n):
        cap.set(cv2.CAP_PROP_POS_FRAMES, fr); ok, f = cap.read()
        if not ok: break
        if crop: x0, y0, x1, y1 = crop; f = f[y0:y1, x0:x1]
        f = cv2.resize(f, (tile_w, int(f.shape[0] * tile_w / f.shape[1])))
        tiles.append(stamp(f, f'{fr} {fr / fps:.2f}'))
    while len(tiles) % cols: tiles.append(np.zeros_like(tiles[0]))
    rows = [np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)]
    cv2.imwrite(os.path.join(out, f'strip_{start:.2f}.jpg'), np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    cap = cv2.VideoCapture(src)
    strips = [a for i, a in enumerate(sys.argv) if i > 0 and sys.argv[i - 1] == '--strip']
    if not strips: overview(cap, out)
    for s in strips:
        parts = s.split(':')
        crop = tuple(int(v) for v in parts[2].split(',')) if len(parts) > 2 else None
        strip(cap, out, float(parts[0]), float(parts[1]), crop)
    print('written to', out)
