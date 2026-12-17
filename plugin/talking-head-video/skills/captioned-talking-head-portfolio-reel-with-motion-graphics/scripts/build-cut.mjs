// Reviewed cut across all six clips, in story order, rendered in one pass.
// Islands come from clips/*.islands.json plus silencedetect; every cut sits in real silence.
import { writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const FPS = 30, PRE = 0.05, POST = 0.09, TARGET = -18;

// Story order: portfolio 1, 2, 5, 3, last port, 6.
const order = ["c2", "c3", "c5", "c4", "c6", "c1"];
const names = { c1: "portfolio 6", c2: "portfolio 1", c3: "portfolio 2", c4: "portfolio 3", c5: "portfolio 5", c6: "last port" };

// [clip, sourceStart, sourceEnd, words]
const islands = [
  ["c2", 2.48, 3.07, "Hi,"],
  ["c2", 3.32, 4.00, "my name is Nell."],
  ["c2", 4.58, 7.63, "What if you can run your business with more time, less stress,"],
  ["c2", 7.92, 9.30, "and someone handling the details?"],
  ["c3", 0.23, 2.86, "Want to start your day clear and not overwhelmed?"],
  ["c3", 3.01, 4.06, "I'll organize your email,"],
  ["c3", 4.83, 5.57, "invoices,"],
  ["c3", 6.04, 6.73, "and schedules."],
  ["c3", 7.56, 9.64, "So you'll only have to deal with what matters."],
  ["c5", 0.97, 4.73, "Do you want your clients and finances to stay on track without chasing them?"],
  ["c5", 5.94, 7.04, "Let me handle CRM."],
  ["c5", 8.57, 9.92, "Whether it's QuickBooks,"],
  ["c5", 11.18, 11.84, "Xero,"],
  ["c5", 12.47, 13.18, "or HighLevel,"],
  ["c5", 13.96, 14.76, "I can help you with that."],
  ["c4", 0.00, 1.96, "Instead of repeating the same task every day,"],
  ["c4", 2.79, 4.53, "let's automate the simple workflows."],
  ["c4", 5.74, 7.28, "Workflows that can handle your"],
  ["c4", 8.11, 8.82, "follow-ups,"],
  ["c4", 9.39, 9.94, "alerts,"],
  ["c4", 10.87, 11.93, "and your teamwork"],
  ["c4", 13.17, 14.72, "to significantly reduce"],
  ["c4", 15.16, 15.87, "your workload."],
  ["c6", 1.33, 3.44, "Do you want more customers to notice your business?"],
  ["c6", 4.26, 6.18, "I can also help you edit videos"],
  ["c6", 12.95, 14.37, "to attract more customers"],
  ["c6", 16.62, 17.51, "and convert them"],
  ["c6", 19.13, 19.91, "into results."],
  ["c1", 0.79, 1.09, "So,"],
  ["c1", 1.59, 3.59, "let me handle the behind the scenes of your business"],
  ["c1", 3.91, 4.90, "while you focus on growth."],
  ["c1", 6.08, 7.65, "Message me now and let's get started."],
];

const removals = [
  ["c2", 0, 2.43, "silent lead-in"],
  ["c2", 9.39, 11.27, "tail with a stray noise at 9.85"],
  ["c3", 4.15, 4.78, "quiet breath or hmm at 4.26"],
  ["c3", 5.66, 5.99, "pause after invoices"],
  ["c5", 5.64, 5.78, "quiet hmm before 'Let me handle CRM'"],
  ["c4", 12.02, 13.12, "false start at 12.58 before 'to significantly'"],
  ["c6", 6.27, 12.90, "6.7 s pause with two stray noises"],
  ["c6", 14.46, 16.57, "2.1 s pause"],
  ["c6", 17.60, 19.08, "1.5 s pause"],
  ["c1", 7.74, 9.13, "tail with a stray noise at 8.51"],
];

const q = (t) => Math.round(t * FPS) / FPS;
const durationOf = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }));

// Even out the voice between clips before anything is joined.
const gain = {};
for (const id of order) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", join(dir, "clips", `${id}.mp4`), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], { encoding: "utf8" });
  const m = [...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  gain[id] = +(TARGET - Number(m[1])).toFixed(2);
}

const keeps = islands.map(([clip, s, e, words]) => ({
  clip, source: names[clip], sourceStart: q(Math.max(0, s - PRE)), sourceEnd: q(Math.min(e + POST, durationOf(join(dir, "clips", `${clip}.mp4`)))), words,
}));
let t = 0;
for (const k of keeps) { k.start = q(t); t += k.sourceEnd - k.sourceStart; k.end = q(t); }
const duration = q(t);

writeFileSync(join(dir, "edit-decisions.json"), JSON.stringify({
  duration, fps: FPS, order: order.map((c) => names[c]), voiceGainDb: gain, keeps,
  removals: removals.map(([clip, sourceStart, sourceEnd, reason]) => ({ clip, source: names[clip], sourceStart, sourceEnd, reason })),
}, null, 2));

const idx = Object.fromEntries(order.map((c, i) => [c, i]));
// Exact frame numbers, so the join times in edit-decisions.json are true to the frame.
const counts = {};
keeps.forEach((k) => { counts[k.clip] = (counts[k.clip] || 0) + 1; });
const heads = order.map((c) => {
  const outs = keeps.map((k, i) => (k.clip === c ? `[s${i}]` : "")).join("");
  return `[${idx[c]}:v]fps=${FPS},scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p,split=${counts[c]}${outs};`;
}).join("\n");
const parts = keeps.map((k, i) => {
  const n = idx[k.clip], f0 = Math.round(k.sourceStart * FPS), f1 = Math.round(k.sourceEnd * FPS), len = (f1 - f0) / FPS;
  return `[s${i}]trim=start_frame=${f0}:end_frame=${f1},setpts=PTS-STARTPTS[v${i}];` +
    `[${n}:a]atrim=start=${(f0 / FPS).toFixed(5)}:end=${(f1 / FPS).toFixed(5)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,volume=${gain[k.clip]}dB,afade=t=in:d=0.012,afade=t=out:st=${(len - 0.02).toFixed(4)}:d=0.02[a${i}];`;
}).join("\n");
const filter = heads + "\n" + parts + "\n" + keeps.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${keeps.length}:v=1:a=1[v][a]`;
const filterPath = join(dir, "cut-filter.txt");
writeFileSync(filterPath, filter);

if (process.argv.includes("--apply")) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...order.flatMap((c) => ["-i", join(dir, "clips", `${c}.mp4`)]),
    "-/filter_complex", filterPath, "-map", "[v]", "-map", "[a]", "-r", String(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "16",
    "-c:a", "aac", "-b:a", "256k", "-ar", "48000", join(dir, "edited.mp4")], { stdio: "inherit" });
}
console.log(JSON.stringify({ keeps: keeps.length, duration, gain }));
