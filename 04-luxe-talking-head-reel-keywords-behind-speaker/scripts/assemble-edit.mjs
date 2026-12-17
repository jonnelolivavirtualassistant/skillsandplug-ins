#!/usr/bin/env node
// Assemble approved selects into ONE frame-accurate edit (picture + voice) with pauses tightened.
//   node assemble-edit.mjs --config edit.json [--out work/edit] [--dry]
// edit.json:
// { "footage": "footage", "maxGap": 0.45, "keepHead": 0.18, "keepTail": 0.14,
//   "clips": [ { "name": "portfolio 1", "in": 2.36, "out": 9.45, "cut": [] },
//              { "name": "portfolio 3", "in": 0.27, "out": 15.95, "cut": [[3.81,5.72],[12.10,13.12]] } ] }
// - "in"/"out" = speech start - ~0.12 s / speech end + ~0.15 s (handles), in source seconds.
// - "cut" = hand cuts for stumbles/false starts; place them with env.mjs (energy dips), never on word
//   timestamps alone (Parakeet/Whisper word ends run into the next word).
// - Every pause longer than maxGap is cut down to keepHead + keepTail (0.32 s) - format B allows <= 0.7 s.
// Writes edl.json (segments with timeline start) and edit.mov (1080x1920, 30 fps CFR, GOP 30, PCM mono 48k).
// Rotated phone files (1920x1080 + rotation tag, VFR yuvj420p) are handled: autorotate + fps=30 + scale.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const cfgPath = arg('--config'); if (!cfgPath) { console.error('need --config edit.json'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const OUT = path.resolve(arg('--out') || 'work/edit'); fs.mkdirSync(OUT, { recursive: true });
const MAXGAP = cfg.maxGap ?? 0.45, HEAD = cfg.keepHead ?? 0.18, TAIL = cfg.keepTail ?? 0.14;
const F = n => Math.round(n * 30) / 30;
const src = n => path.resolve(cfg.footage || 'footage', `${n}.mp4`);

import { spawnSync } from 'child_process';
function silencesOf(file) {   // ffmpeg prints silencedetect to stderr
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'highpass=f=80,silencedetect=noise=-42dB:d=0.12', '-f', 'null', '-'], { encoding: 'utf8' });
  const log = (r.stderr || '') + (r.stdout || '');
  const s = [...log.matchAll(/silence_start: ([\d.]+)/g)].map(m => +m[1]);
  const e = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  return s.map((a, i) => [a, e[i] ?? 1e9]);
}

const segs = [];
for (const c of cfg.clips) {
  const sil = c.sil || silencesOf(src(c.name)).filter(([a, b]) => a > c.in && b < c.out);
  const holes = [...(c.cut || [])];
  for (const [a, b] of sil) if (b - a > MAXGAP) holes.push([a + HEAD, b - TAIL]);
  holes.sort((x, y) => x[0] - y[0]);
  let t = c.in;
  for (const [a, b] of holes) { if (a > t) segs.push({ clip: c.name, in: F(t), out: F(a) }); t = Math.max(t, b); }
  segs.push({ clip: c.name, in: F(t), out: F(c.out) });
}
let T = 0; for (const s of segs) { s.start = +T.toFixed(4); s.dur = +(s.out - s.in).toFixed(4); T += s.dur; }
fs.writeFileSync(path.join(OUT, 'edl.json'), JSON.stringify(segs, null, 1));
console.log(segs.map((s, i) => `${i} ${s.clip} ${s.in.toFixed(2)}-${s.out.toFixed(2)} @${s.start.toFixed(2)} (${s.dur.toFixed(2)})`).join('\n'));
console.log('TOTAL', T.toFixed(2));
if (process.argv.includes('--dry')) process.exit(0);

const names = [...new Set(segs.map(s => s.clip))];
const inputs = names.flatMap(n => ['-i', src(n)]);
const fc = [];
segs.forEach((s, i) => {
  const k = names.indexOf(s.clip);
  fc.push(`[${k}:v]trim=start=${s.in}:end=${s.out + 0.2},setpts=PTS-STARTPTS,fps=30,trim=end_frame=${Math.round(s.dur * 30)},scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p[v${i}]`);
  fc.push(`[${k}:a]atrim=start=${s.in}:end=${s.out},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,afade=t=in:d=0.012,afade=t=out:st=${(s.dur - 0.012).toFixed(3)}:d=0.012[a${i}]`);
});
fc.push(segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${segs.length}:v=1:a=1[v][a]`);
const fcFile = path.join(OUT, 'fc.txt'); fs.writeFileSync(fcFile, fc.join(';\n'));
// ffmpeg >= 7 reads a filtergraph file with -/filter_complex (the old -filter_complex_script was removed)
execFileSync('ffmpeg', ['-y', '-hide_banner', '-v', 'error', ...inputs, '-/filter_complex', fcFile, '-map', '[v]', '-map', '[a]',
  '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-g', '30', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'pcm_s16le', '-ar', '48000', path.join(OUT, 'edit.mov')], { stdio: 'inherit' });
console.log('wrote', path.join(OUT, 'edit.mov'));
