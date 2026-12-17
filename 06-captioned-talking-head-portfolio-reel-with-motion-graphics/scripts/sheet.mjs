// node sheet.mjs <video> <out.jpg> <cols> t1 t2 t3 ...  Frames at exact times, tiled.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [video, out, cols, ...times] = process.argv.slice(2);
const t = mkdtempSync(join(tmpdir(), "sheet-"));
times.forEach((s, i) => execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", s, "-i", video, "-frames:v", "1", "-vf",
  `scale=300:-2,drawtext=text='${s}':x=8:y=8:fontsize=26:fontcolor=yellow:box=1:boxcolor=black@0.7`, join(t, `f${String(i).padStart(3, "0")}.png`)]));
const rows = Math.ceil(times.length / Number(cols));
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "1", "-i", join(t, "f%03d.png"), "-vf", `tile=${cols}x${rows}:padding=4`, "-frames:v", "1", "-q:v", "3", out]);
rmSync(t, { recursive: true, force: true });
