// Reads the subject matte and writes assets/cutouts/heads.json: hair-top y and head-centre x
// (source frame px, 1080x1920) every 0.1 s. build.mjs places keywords from it.
import { execFileSync } from 'child_process';
import fs from 'fs';
const W = 270, H = 480, K = 1080 / W;          // analyse at quarter size
const buf = execFileSync('ffmpeg', ['-v', 'error', '-c:v', 'libvpx-vp9', '-i', 'assets/cutouts/subject.webm',
  '-vf', `fps=10,alphaextract,scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 30 });
const n = Math.floor(buf.length / (W * H));
const out = [];
for (let f = 0; f < n; f++) {
  const o = f * W * H;
  let top = -1;
  for (let y = 0; y < H && top < 0; y++) {
    let c = 0; for (let x = 0; x < W; x++) if (buf[o + y * W + x] > 128) c++;
    if (c >= 10) top = y;                      // ~40 px wide run of subject = hair, not a stray hand pixel
  }
  let sx = 0, sc = 0;
  if (top >= 0) for (let y = top; y < Math.min(H, top + 25); y++) for (let x = 0; x < W; x++) if (buf[o + y * W + x] > 128) { sx += x; sc++; }
  out.push({ t: +(f / 10).toFixed(2), top: top < 0 ? null : Math.round(top * K), x: sc ? Math.round(sx / sc * K) : null });
}
fs.writeFileSync('assets/cutouts/heads.json', JSON.stringify(out));
console.log('frames', n, 'sample', out.filter((_, i) => i % 50 === 0).map(h => `${h.t}:${h.top}/${h.x}`).join(' '));
