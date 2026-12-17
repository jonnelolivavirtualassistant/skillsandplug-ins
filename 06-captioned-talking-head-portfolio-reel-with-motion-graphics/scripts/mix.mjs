// Cleans the voice and lays the sound effects under it. The voice stays on top:
// effects are short, quiet, and sit at least ~10 dB below the speech.
import { execFileSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const SFX_GAIN = Number(process.env.SFX_GAIN ?? 0.3);
const sfx = (n) => join(dir, "sfx", `${n}.wav`);
const synth = (name, src, af) => {
  if (existsSync(sfx(name))) return;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", src, "-af", af, "-ar", "48000", "-ac", "1", sfx(name)]);
};
// Soft, dry extra sounds. No lasers or zaps.
synth("ding", "sine=f=1320:d=0.5", "afade=t=out:st=0.02:d=0.46,volume=0.7");
synth("stamp", "anoisesrc=d=0.14:c=brown:a=0.9", "lowpass=f=500,afade=t=out:st=0.01:d=0.12");
synth("swish", "anoisesrc=d=0.26:c=pink:a=0.5", "highpass=f=900,lowpass=f=6000,afade=t=in:d=0.1,afade=t=out:st=0.1:d=0.16");

// [time, sound, level, what it follows]
export const events = [
  [0.00, "impact", .45, "hook lands"], [0.30, "swish", .5, "second line slides in"], [0.75, "tap", .5, "name tag"],
  [3.02, "pop", .5, "more time"], [3.94, "pop", .5, "less stress"], [5.20, "ding", .3, "details handled"], [6.08, "whoosh", .4, "hook leaves"],
  [6.30, "swish", .5, "day panel drops"], [7.14, "whoosh", .55, "tasks fly off"], [7.56, "ding", .35, "clear day"],
  [9.08, "tap", .6, "gmail lands"], [9.32, "click", .5, "mail row"], [9.50, "click", .45, "mail row"], [9.68, "click", .5, "mail row"],
  [10.24, "swish", .4, "invoice"], [10.72, "stamp", .9, "paid stamp"], [11.14, "tap", .6, "calendly lands"], [11.43, "click", .55, "day picked"], [11.58, "ding", .3, "booked"],
  [13.12, "swish", .35, "spotlight"], [13.22, "pop", .45, "what matters"],
  [14.22, "swish", .5, "track panel"], [14.74, "pop", .45, "clients"], [15.30, "pop", .45, "finances"], [16.50, "ding", .35, "on track"], [17.26, "stamp", .6, "no chasing"],
  [18.10, "swish", .4, "crm panel"], [18.34, "click", .5, "card moves"], [18.66, "click", .45, "card moves"], [18.98, "click", .5, "card moves"],
  [20.04, "impact", .3, "quickbooks"], [20.83, "impact", .28, "xero"], [21.71, "impact", .3, "highlevel"],
  [22.47, "pop", .4, "logo row"], [22.59, "pop", .35, "logo row"], [22.71, "pop", .4, "logo row"], [23.26, "swish", .35, "logos leave"],
  [23.52, "click", .4, "day"], [23.62, "click", .35, "day"], [23.72, "click", .4, "day"], [23.82, "click", .35, "day"], [23.92, "click", .4, "day"],
  [25.43, "whoosh", .5, "n8n canvas"], [25.52, "tap", .55, "n8n logo"], [26.46, "pop", .45, "trigger node"], [26.64, "click", .4, "outline"], [26.80, "click", .35, "outline"], [26.96, "click", .4, "outline"], [27.42, "swish", .3, "wires draw"],
  [29.06, "pop", .5, "gmail node"], [29.90, "pop", .5, "slack node"], [30.96, "pop", .5, "clickup node"],
  [31.82, "click", .5, "check"], [32.02, "click", .45, "check"], [32.26, "click", .5, "check"], [32.40, "ding", .35, "workflow done"],
  [32.77, "tap", .4, "bar off"], [32.93, "tap", .35, "bar off"], [33.09, "tap", .4, "bar off"], [33.25, "tap", .35, "bar off"], [33.41, "tap", .4, "bar off"],
  [34.68, "pop", .35, "people"], [35.28, "tap", .5, "your business"],
  [36.53, "whoosh", .45, "edit suite"], [36.62, "tap", .55, "premiere logo"], [37.52, "stamp", .4, "razor cut"], [37.82, "click", .5, "clip snaps"],
  [38.60, "swish", .4, "after effects"], [38.72, "click", .35, "keyframe"], [39.06, "click", .35, "keyframe"], [39.40, "click", .35, "keyframe"], [39.74, "click", .35, "keyframe"],
  [40.20, "whoosh", .4, "funnel"], [40.22, "tap", .4, "viewers"], [40.74, "pop", .45, "customers"], [41.26, "swish", .35, "bars rise"], [41.68, "ding", .35, "results"],
  [43.0, "swish", .4, "panel drops"], [43.14, "whoosh", .5, "curtains open"], [45.40, "whoosh", .4, "growth line"], [45.70, "ding", .3, "growth arrow"],
  [45.85, "tap", .55, "message card"], [46.22, "pop", .4, "more time"], [46.40, "pop", .4, "less stress"], [46.92, "whoosh", .4, "plane leaves"],
];

const inputs = ["-i", join(dir, "edited.mp4")];
const chains = [];
events.forEach(([t, file, level], i) => {
  inputs.push("-i", sfx(file));
  const ms = Math.round(t * 1000);
  chains.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${(level * SFX_GAIN).toFixed(3)},adelay=${ms}|${ms}[s${i}]`);
});
const filter = [
  // Light noise cleanup, less room mud, a little presence, even level.
  `[0:a]aresample=48000,highpass=f=80,afftdn=nr=10:nf=-42,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=1:g=2.5,acompressor=threshold=-24dB:ratio=3:attack=8:release=120,loudnorm=I=-15:TP=-2:LRA=7,aformat=channel_layouts=stereo[voice]`,
  ...chains,
  `${events.map((_, i) => `[s${i}]`).join("")}amix=inputs=${events.length}:normalize=0[sfx]`,
  `[voice][sfx]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.84:level=false[out]`,
].join(";\n");
const filterPath = join(dir, "mix-filter.txt");
writeFileSync(filterPath, filter);
execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-/filter_complex", filterPath, "-map", "[out]", "-ar", "48000", join(dir, "mix.wav")], { stdio: "inherit" });
console.log(`mixed ${events.length} cues`);
