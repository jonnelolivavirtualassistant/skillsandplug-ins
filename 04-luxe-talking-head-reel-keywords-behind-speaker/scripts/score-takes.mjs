#!/usr/bin/env node
// score-takes.mjs - analyse a folder of raw talking-head clips, line them up against a script,
// score every take and propose the best take per line.
//
// Usage:
//   node score-takes.mjs --clips <dir> [--script script.txt] [--transcripts <dir>] [--out <dir>]
//                        [--format A|B] [--thumbs]
//
//   --clips        folder with raw videos (.mp4 .mov .m4v .mkv)
//   --script       plain-text script, one line/sentence per line (optional; without it each
//                  transcribed sentence becomes a "line" and takes are grouped by similarity)
//   --transcripts  folder with word-level transcripts named <clip-basename>.json
//                  (array of {text|word, start, end} or {words:[...]}, e.g. from
//                  `npx hyperframes transcribe <clip> --model small.en`)
//   --out          output folder (default: <clips>/../selects)
//   --format       A (walk-and-talk) or B (seated); changes framing/motion expectations
//   --thumbs       write 3 thumbnails per take (start/middle/end) for a visual check
//
// Writes:  <out>/takes.json    every clip with technical + transcript metrics
//          <out>/selects.json  best take (+ alternates) per script line, with in/out points
//          <out>/selects.md    human-readable table for approval
// Requires ffmpeg + ffprobe on PATH. No network access.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve, dirname } from "node:path";
import { parseArgs } from "node:util";

const { values: a } = parseArgs({
  options: {
    clips: { type: "string" }, script: { type: "string" }, transcripts: { type: "string" },
    out: { type: "string" }, format: { type: "string", default: "A" }, thumbs: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  }, strict: true,
});
if (a.help || !a.clips) { console.log(readFileSync(new URL(import.meta.url)).toString().split("\n").slice(1, 24).join("\n")); process.exit(a.help ? 0 : 1); }

const CLIPS = resolve(a.clips);
const OUT = resolve(a.out || join(dirname(CLIPS), "selects"));
mkdirSync(OUT, { recursive: true });
const VIDEO_EXT = new Set([".mp4", ".mov", ".m4v", ".mkv"]);
const FILLERS = new Set(["um", "uh", "erm", "er", "ah", "hmm", "mm", "like", "basically", "actually", "literally"]);

const run = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const num = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x) ? null : +(+x).toFixed(d));

function probe(file) {
  const r = run("ffprobe", ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]);
  const j = JSON.parse(r.stdout || "{}");
  const v = (j.streams || []).find((s) => s.codec_type === "video") || {};
  const au = (j.streams || []).find((s) => s.codec_type === "audio");
  const [fn, fd] = (v.avg_frame_rate || "0/1").split("/").map(Number);
  let rot = 0;
  for (const sd of v.side_data_list || []) if (sd.rotation !== undefined) rot = Math.abs(+sd.rotation);
  if (v.tags?.rotate) rot = Math.abs(+v.tags.rotate);
  let w = v.width, h = v.height;
  if (rot === 90 || rot === 270) [w, h] = [h, w];
  return { duration: num(+j.format?.duration), width: w, height: h, fps: fd ? num(fn / fd) : null, hasAudio: !!au,
           orientation: w && h ? (h > w ? "portrait" : w > h ? "landscape" : "square") : null };
}

function videoStats(file) {
  // 2 fps, downscaled: blur (lower = sharper), luma mean, scene-change score (shake / motion proxy)
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-an", "-vf",
    "fps=2,scale=480:-2,blurdetect=block_width=32:block_height=32,signalstats,scdet=threshold=100,metadata=mode=print:file=-",
    "-f", "null", "-"]);
  const txt = (r.stdout || "") + (r.stderr || "");
  const blur = [...txt.matchAll(/lavfi\.blur=([\d.]+)/g)].map((m) => +m[1]);
  const yavg = [...txt.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)].map((m) => +m[1]);
  const ylow = [...txt.matchAll(/lavfi\.signalstats\.YLOW=([\d.]+)/g)].map((m) => +m[1]);
  const yhigh = [...txt.matchAll(/lavfi\.signalstats\.YHIGH=([\d.]+)/g)].map((m) => +m[1]);
  const sc = [...txt.matchAll(/lavfi\.scd\.score=([\d.]+)/g)].map((m) => +m[1]);
  const mean = (x) => (x.length ? x.reduce((p, c) => p + c, 0) / x.length : null);
  const pct = (x, p) => { if (!x.length) return null; const s = [...x].sort((m, n) => m - n); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  return { blurMean: num(mean(blur)), blurP90: num(pct(blur, 0.9)), lumaMean: num(mean(yavg), 1),
           lumaLowP10: num(pct(ylow, 0.1), 1), lumaHighP90: num(pct(yhigh, 0.9), 1),
           motionMean: num(mean(sc)), motionP90: num(pct(sc, 0.9)) };
}

function audioStats(file) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af",
    "ebur128=peak=true,astats=measure_overall=Peak_level+Number_of_samples:measure_perchannel=0,silencedetect=noise=-38dB:d=0.25",
    "-f", "null", "-"]);
  const t = r.stderr || "";
  const I = t.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()?.match(/-?[\d.]+/)?.[0];
  const LRA = t.match(/LRA:\s+([\d.]+) LU/g)?.pop()?.match(/[\d.]+/)?.[0];
  const peak = t.match(/Peak:\s+(-?[\d.inf]+) dBFS/g)?.pop()?.match(/-?[\d.]+|-inf/)?.[0];
  const sil = [];
  let cur = null;
  for (const line of t.split("\n")) {
    const s = line.match(/silence_start: (-?[\d.]+)/); if (s) cur = { start: +s[1] };
    const e = line.match(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/); if (e) { sil.push({ start: cur?.start ?? +e[1] - +e[2], end: +e[1], dur: +e[2] }); cur = null; }
  }
  if (cur) sil.push({ start: cur.start, end: null, dur: null });
  return { lufs: num(I !== undefined ? +I : null, 1), lra: num(LRA !== undefined ? +LRA : null, 1),
           truePeak: peak === "-inf" ? null : num(peak !== undefined ? +peak : null, 1), silences: sil };
}

function loadWords(clipBase) {
  if (!a.transcripts) return null;
  const f = join(resolve(a.transcripts), clipBase + ".json");
  if (!existsSync(f)) return null;
  const j = JSON.parse(readFileSync(f, "utf8"));
  const arr = Array.isArray(j) ? j : j.words || j.segments?.flatMap((s) => s.words || []) || [];
  return arr.map((w) => ({ text: String(w.text ?? w.word ?? "").trim(), start: +w.start, end: +w.end }))
            .filter((w) => w.text && Number.isFinite(w.start));
}

const norm = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9$%\s]/g, " ").split(/\s+/).filter(Boolean);

function speechMetrics(words) {
  if (!words?.length) return null;
  const toks = words.map((w) => norm(w.text)[0] || "");
  const fillers = toks.filter((t) => FILLERS.has(t)).length;
  let repeats = 0;           // "I I", "the the", or a 2-gram restart ("we are we are")
  for (let i = 1; i < toks.length; i++) {
    if (toks[i] && toks[i] === toks[i - 1]) repeats++;
    if (i >= 3 && toks[i] === toks[i - 2] && toks[i - 1] === toks[i - 3]) repeats++;
  }
  const gaps = [];
  for (let i = 1; i < words.length; i++) gaps.push(words[i].start - words[i - 1].end);
  const dur = words.at(-1).end - words[0].start;
  return { words: words.length, wpm: num((words.length / Math.max(dur, 0.1)) * 60, 0), fillers, restarts: repeats,
           longestGap: num(Math.max(0, ...gaps)), speechStart: num(words[0].start), speechEnd: num(words.at(-1).end) };
}

// best-matching window of transcript words for a script line (token LCS ratio)
function lcs(x, y) {
  const m = x.length, n = y.length; if (!m || !n) return 0;
  let prev = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) { const cur = new Array(n + 1).fill(0);
    for (let j = 1; j <= n; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur; }
  return prev[n];
}
function matchLine(lineToks, words) {
  if (!words?.length || !lineToks.length) return null;
  const wt = words.map((w) => norm(w.text)[0] || "");
  const L = lineToks.length; let best = null;
  for (let len = Math.max(1, Math.floor(L * 0.6)); len <= Math.ceil(L * 1.6) + 2; len++) {
    for (let s = 0; s + len <= wt.length; s++) {
      const win = wt.slice(s, s + len); const c = lcs(lineToks, win);
      const recall = c / L, precision = c / len, f = (2 * recall * precision) / Math.max(recall + precision, 1e-9);
      if (!best || f > best.f) best = { f, recall, precision, s, e: s + len - 1 };
    }
  }
  if (!best) return null;
  const seg = words.slice(best.s, best.e + 1);
  const segToks = wt.slice(best.s, best.e + 1);
  const restartsInSeg = segToks.filter((t, i) => i && t === segToks[i - 1]).length;
  const fillersInSeg = segToks.filter((t) => FILLERS.has(t)).length;
  const lastWordComplete = best.e + 1 >= wt.length || (words[best.e + 1].start - words[best.e].end) > 0.15;
  return { match: num(best.f), recall: num(best.recall), in: num(seg[0].start), out: num(seg.at(-1).end),
           restartsInSeg, fillersInSeg, cleanEnd: lastWordComplete, said: seg.map((w) => w.text).join(" ") };
}

// ---------- scoring ----------
function techScore(p, v, au, fmt) {
  const flags = []; let s = 100;
  if (p.orientation === "landscape") { s -= 10; flags.push("landscape source - will be cropped to 9:16"); }
  if (p.height && Math.max(p.width, p.height) < 1920) { s -= 10; flags.push("below 1080p"); }
  if (fmt === "B" && p.height && Math.max(p.width, p.height) < 3840) flags.push("not 4K - tight punch-ins will soften");
  if (v.blurMean !== null) { const b = v.blurMean; if (b > 8) { s -= 25; flags.push("soft / out of focus"); } else if (b > 5.5) { s -= 10; flags.push("slightly soft"); } }
  if (v.lumaMean !== null) { if (v.lumaMean < 60) { s -= 15; flags.push("underexposed"); } else if (v.lumaMean > 190) { s -= 15; flags.push("overexposed"); } }
  if (v.lumaHighP90 !== null && v.lumaHighP90 >= 250) { s -= 5; flags.push("clipped highlights"); }
  if (fmt === "A" && v.motionP90 !== null && v.motionP90 > 12) { s -= 10; flags.push("shaky / jerky walk"); }
  if (fmt === "B" && v.motionP90 !== null && v.motionP90 > 6) { s -= 10; flags.push("camera moves (tripod expected)"); }
  if (!p.hasAudio) { s -= 40; flags.push("no audio track"); }
  if (au.truePeak !== null && au.truePeak > -0.3) { s -= 15; flags.push("audio clipping"); }
  if (au.lufs !== null && au.lufs < -35) { s -= 15; flags.push("very quiet audio"); }
  return { score: Math.max(0, s), flags };
}
function lineScore(m, sp, tech) {
  if (!m) return { score: tech.score * 0.3, flags: ["no transcript"] };
  let s = 0; const flags = [];
  s += m.recall * 45 + m.match * 15;                  // says the line, and only the line
  s -= m.restartsInSeg * 12 + m.fillersInSeg * 6;      // stumbles inside the line
  if (!m.cleanEnd) { s -= 10; flags.push("last word runs into the next"); }
  if (m.recall < 0.85) flags.push(`only ${Math.round(m.recall * 100)}% of the line`);
  if (m.restartsInSeg) flags.push(`${m.restartsInSeg} restart(s)`);
  if (m.fillersInSeg) flags.push(`${m.fillersInSeg} filler(s)`);
  s += tech.score * 0.4;
  return { score: num(Math.max(0, s), 1), flags };
}

// ---------- main ----------
const files = readdirSync(CLIPS).filter((f) => VIDEO_EXT.has(extname(f).toLowerCase())).sort();
if (!files.length) { console.error(`No video files in ${CLIPS}`); process.exit(1); }
const takes = [];
for (const f of files) {
  const file = join(CLIPS, f); const base = basename(f, extname(f));
  process.stderr.write(`analysing ${f} ...\n`);
  const p = probe(file), v = videoStats(file), au = audioStats(file);
  const words = loadWords(base); const sp = speechMetrics(words);
  const tech = techScore(p, v, au, a.format.toUpperCase());
  if (sp && sp.fillers) tech.flags.push(`${sp.fillers} filler word(s) in clip`);
  if (sp && sp.restarts) tech.flags.push(`${sp.restarts} restart(s) in clip`);
  const t = { clip: f, base, probe: p, video: v, audio: au, speech: sp, tech, words };
  if (a.thumbs && p.duration) {
    const td = join(OUT, "thumbs"); mkdirSync(td, { recursive: true });
    [0.15, 0.5, 0.85].forEach((k, i) => run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", String(p.duration * k), "-i", file,
      "-frames:v", "1", "-vf", "scale=360:-2", join(td, `${base}_${i}.jpg`)]));
    t.thumbs = [0, 1, 2].map((i) => `thumbs/${base}_${i}.jpg`);
  }
  takes.push(t);
}

let lines = [];
if (a.script && existsSync(a.script)) {
  lines = readFileSync(a.script, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}
const selects = [];
if (lines.length) {
  lines.forEach((line, i) => {
    const lt = norm(line);
    const cands = takes.map((t) => { const m = matchLine(lt, t.words); const ls = lineScore(m, t.speech, t.tech);
      return { clip: t.clip, ...(m || {}), score: ls.score, flags: [...ls.flags, ...t.tech.flags] }; })
      .filter((c) => (c.recall ?? 0) >= 0.5).sort((x, y) => y.score - x.score);
    selects.push({ line: i + 1, text: line, pick: cands[0] || null, alternates: cands.slice(1, 3),
                   status: !cands.length ? "MISSING - reshoot" : (cands[0].recall < 0.85 || cands[0].score < 60) ? "WEAK - review" : "ok" });
  });
} else {
  // no script: one entry per clip, ranked by technical + fluency
  takes.forEach((t) => {
    const sp = t.speech; let s = t.tech.score;
    if (sp) s -= sp.fillers * 4 + sp.restarts * 8;
    selects.push({ line: null, text: sp ? t.words.map((w) => w.text).join(" ").slice(0, 160) : "(no transcript)",
      pick: { clip: t.clip, in: sp?.speechStart ?? 0, out: sp?.speechEnd ?? t.probe.duration, score: num(Math.max(0, s), 1), flags: t.tech.flags },
      alternates: [], status: s >= 60 ? "ok" : "WEAK - review" });
  });
  selects.sort((x, y) => y.pick.score - x.pick.score);
}

// handles: start 0.15 s before the first word, end 0.20 s after the last (walk already in motion)
for (const s of selects) if (s.pick && s.pick.in !== undefined) {
  s.pick.trimIn = num(Math.max(0, s.pick.in - 0.15)); s.pick.trimOut = num(s.pick.out + 0.2);
}
// adjacent-location check (format A): same clip prefix twice in a row
if (a.format.toUpperCase() === "A") for (let i = 1; i < selects.length; i++) {
  const p = selects[i - 1].pick?.clip, c = selects[i].pick?.clip;
  if (p && c && p.split(/[_\-\s]/)[0] === c.split(/[_\-\s]/)[0]) (selects[i].pick.flags ||= []).push("same location as previous line?");
}

writeFileSync(join(OUT, "takes.json"), JSON.stringify(takes.map(({ words, ...t }) => t), null, 2));
writeFileSync(join(OUT, "selects.json"), JSON.stringify(selects, null, 2));
const md = ["| # | Line | Pick | In-Out (s) | Score | Status | Notes | Alternates |", "|---|---|---|---|---|---|---|---|",
  ...selects.map((s) => `| ${s.line ?? "-"} | ${s.text.replace(/\|/g, "/")} | ${s.pick?.clip ?? "-"} | ${s.pick?.trimIn ?? "-"}-${s.pick?.trimOut ?? "-"} | ${s.pick?.score ?? "-"} | ${s.status} | ${(s.pick?.flags || []).join("; ")} | ${s.alternates.map((x) => `${x.clip} (${x.score})`).join(", ")} |`)];
writeFileSync(join(OUT, "selects.md"), md.join("\n") + "\n");
console.log(JSON.stringify({ out: OUT, clips: takes.length, lines: selects.length,
  missing: selects.filter((s) => s.status.startsWith("MISSING")).length,
  weak: selects.filter((s) => s.status.startsWith("WEAK")).length }, null, 2));
