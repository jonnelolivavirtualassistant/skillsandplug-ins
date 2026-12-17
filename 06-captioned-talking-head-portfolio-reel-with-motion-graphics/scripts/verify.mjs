// Checks the encoded render: loudness, peak, voice vs effects, black frames, and word order.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(dir, "../../../..");
const video = resolve(process.argv[2]);
const err = (args) => spawnSync("ffmpeg", args, { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;

console.log(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,nb_frames", "-of", "compact", video], { encoding: "utf8" }));

const lo = err(["-hide_banner", "-nostats", "-i", video, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]);
console.log("integrated", lo.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), "| true peak", lo.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop());

// Effects alone vs voice alone, from the same mix recipe.
const vo = err(["-hide_banner", "-nostats", "-i", join(dir, "edited.mp4"), "-af", "highpass=f=80,loudnorm=I=-15:TP=-2:LRA=7,ebur128=framelog=quiet", "-f", "null", "-"]);
console.log("voice stem", vo.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop());

const bl = err(["-hide_banner", "-nostats", "-i", video, "-vf", "blackdetect=d=0.03:pix_th=0.08", "-an", "-f", "null", "-"]);
console.log("black frames:", (bl.match(/black_start:[\d.]+ black_end:[\d.]+/g) || ["none"]).join(" | "));

const tmp = join(dir, "review", "final-audio.mp4");
copyFileSync(video, tmp);
execFileSync("node", [join(root, "tools", "transcribe.mjs"), tmp], { stdio: "ignore" });
const heard = JSON.parse(readFileSync(tmp.replace(/\.mp4$/, ".json"), "utf8")).text;
console.log("\nHEARD:", heard);
const norm = (s) => s.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);
const script = norm(JSON.parse(readFileSync(join(dir, "edit-decisions.json"), "utf8")).keeps.map((k) => k.words).join(" "));
const got = norm(heard);
// Longest common subsequence, then list what differs.
const n = script.length, m = got.length, T = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = script[i] === got[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
const miss = [], extra = [];
for (let i = 0, j = 0; i < n || j < m;) {
  if (i < n && j < m && script[i] === got[j]) { i++; j++; }
  else if (j < m && (i === n || T[i][j + 1] >= T[i + 1][j])) extra.push(got[j++]);
  else miss.push(script[i++]);
}
console.log(`\nscript ${n} words, matched ${T[0][0]}. Not heard: [${miss.join(", ")}]  Extra: [${extra.join(", ")}]`);
