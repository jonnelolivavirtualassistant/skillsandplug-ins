#!/usr/bin/env node
// Extend a short music track to the reel length by looping on a strong bar downbeat.
//   node loop-bed.mjs --in .media/audio/bgm/bgm_001.wav --dur 51.133 --out assets/audio/bed.wav
// 1. estimates tempo (onset autocorrelation on <200 Hz) and the first downbeat,
// 2. picks the strongest onset near a whole bar between 55-85 % of the track,
// 3. plays [0, that bar] then jumps back to the first downbeat (80 ms crossfade), trims to --dur.
// Prints bpm + loop point so you can sanity-check by ear in the Studio preview.
import { execFileSync } from 'child_process';
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const IN = arg('--in'), DUR = +arg('--dur'), OUT = arg('--out') || 'assets/audio/bed.wav';
if (!IN || !DUR) { console.error('need --in and --dur'); process.exit(1); }
const len = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', IN], { encoding: 'utf8' });
const sr = 11025, buf = execFileSync('ffmpeg', ['-v', 'error', '-i', IN, '-ac', '1', '-ar', '' + sr, '-af', 'lowpass=f=200', '-f', 's16le', '-'], { maxBuffer: 1e9 });
const s = new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2);
const hop = 110, fps = sr / hop, env = [];
for (let i = 0; i + hop < s.length; i += hop) { let e = 0; for (let j = 0; j < hop; j++) e += Math.abs(s[i + j]); env.push(e); }
const on = env.map((v, i) => Math.max(0, v - (env[i - 1] || 0)));
let best = [0, 0];
for (let bpm = 70; bpm <= 150; bpm += 0.25) { const lag = fps * 60 / bpm; let c = 0; for (let i = 0; i + lag * 2 < on.length; i++) c += on[i] * on[Math.round(i + lag)]; if (c > best[1]) best = [bpm, c]; }
const bpm = best[0], bar = 240 / bpm;
let m = 0; on.forEach(v => m = Math.max(m, v));
const first = on.findIndex(v => v > m * 0.35) / fps;
const peakNear = t => { let bi = 0, bv = -1; for (let i = Math.round((t - 0.15) * fps); i <= Math.round((t + 0.15) * fps); i++) if (on[i] > bv) { bv = on[i]; bi = i; } return [bi / fps, bv / m]; };
let loop = null;
for (let k = 1; first + k * bar < len - 1; k++) {
  const t = first + k * bar; if (t < len * 0.55 || t > len * 0.85) continue;
  const [pt, str] = peakNear(t); if (!loop || str > loop[1]) loop = [pt, str];
}
if (!loop) loop = [first + Math.floor((len * 0.8 - first) / bar) * bar, 0];
const tailNeeded = DUR - loop[0];
if (len >= DUR) { console.log('track already long enough; trimming only'); }
if (first + tailNeeded > len) console.warn(`warning: one loop is not enough (needs ${tailNeeded.toFixed(1)} s after the jump); run again on the output to loop twice`);
const x = 0.04;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', IN, '-i', IN, '-filter_complex',
  len >= DUR ? `[0:a]atrim=0:${DUR},aresample=48000[o]`
    : `[0:a]atrim=0:${(loop[0] + x).toFixed(3)},asetpts=PTS-STARTPTS[a];[1:a]atrim=${(first - x).toFixed(3)}:${len},asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.08:c1=tri:c2=tri,atrim=0:${DUR},aresample=48000[o]`,
  '-map', '[o]', '-ar', '48000', OUT]);
console.log(`bpm ${bpm} (bar ${bar.toFixed(3)} s), first downbeat ${first.toFixed(3)} s, loop at ${loop[0].toFixed(3)} s (strength ${loop[1].toFixed(2)}) -> ${OUT}`);
