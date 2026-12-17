// Measures the finished files: format, loudness, black frames, logo color and shape, leaked private text in the source.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const base = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const V = ["01-lead-capture", "02-discovery-call-booking", "03-follow-ups-and-offer"];
const err = (a) => spawnSync("ffmpeg", a, { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
for (const v of V) {
  const f = join(base, "videos", v, "renders", "high.mp4");
  console.log("\n==", v);
  console.log(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,bit_rate:stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_frames,channels", "-of", "compact", f], { encoding: "utf8" }).trim());
  const lo = err(["-hide_banner", "-nostats", "-i", f, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]);
  console.log(lo.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), "|", lo.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop());
  const bl = err(["-hide_banner", "-nostats", "-i", f, "-vf", "blackdetect=d=0.1:pix_th=0.04", "-an", "-f", "null", "-"]);
  console.log("black:", (bl.match(/black_start:[\d.]+ black_end:[\d.]+/g) || ["none"]).join(" | "));
  // Logo on the end card: find pink pixels in the logo band and measure them.
  const W = 1920, H = 1080;
  const raw = execFileSync("ffmpeg", ["-v", "error", "-ss", "18.8", "-i", f, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 26 });
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, r = 0, g = 0, b = 0, n = 0, wx1 = -1;
  for (let y = 180; y < 340; y++) for (let x = 500; x < 1420; x++) {
    const i = (y * W + x) * 3, R = raw[i], G = raw[i + 1], B = raw[i + 2];
    if (R > 235 && G > 110 && G < 175 && B > 140 && B < 205) { n++; r += R; g += G; b += B; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (R > 225 && G > 225 && B > 225) wx1 = Math.max(wx1, x);
  }
  const hex = (v) => Math.round(v / n).toString(16).padStart(2, "0").toUpperCase();
  console.log(`logo symbol ${x1 - x0 + 1}x${y1 - y0 + 1} px, ratio ${((x1 - x0 + 1) / (y1 - y0 + 1)).toFixed(2)} (official 2.50), mean color #${hex(r)}${hex(g)}${hex(b)} (official #FF91AC), lockup ratio ${((wx1 - x0 + 1) / (y1 - y0 + 1)).toFixed(2)} (official 5.00)`);
}
const src = readFileSync(join(base, "index.html"), "utf8") + readFileSync(join(base, "assets", "workflow-data.js"), "utf8");
const mails = [...new Set(src.match(/[a-z.]+@[a-z.]+/g) || [])];
console.log("emails in video:", mails.join(", "));
// Private strings (your handles, workflow IDs, prices) live in private-strings.txt next to this file,
// one per line. That file is git-ignored so it never gets published.
const privPath = join(dirname(fileURLToPath(import.meta.url)), "private-strings.txt");
const priv = existsSync(privPath) ? readFileSync(privPath, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];
const bad = [...priv, "{{", "[[", "4.8 s", "Recorded run"].filter((k) => src.includes(k));
console.log("\nprivate or banned strings found in source:", bad.length ? bad : "none");
