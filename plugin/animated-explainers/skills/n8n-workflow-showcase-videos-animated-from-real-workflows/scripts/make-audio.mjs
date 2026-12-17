// Original score and sound design, synthesized from nothing. No samples, no downloads.
// Music sits on a 100 BPM grid; every scene in the video starts on a bar line.
// Reads cues.json (exported from the timeline) so each effect lands on its animation.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const SR = 48000, DUR = 19.2, TAIL = 0, VID = process.argv[2] || 'lead', KEY = { lead: 0, book: 2, follow: -3 }[VID], N = Math.round((DUR + TAIL) * SR);
const BEAT = 0.6, BAR = 2.4, TAU = Math.PI * 2;
let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const L = new Float32Array(N), R = new Float32Array(N);       // music bus
const FL = new Float32Array(N), FR = new Float32Array(N);     // effects bus
const add = (bl, br, s, i, g, pan = 0) => { if (i >= 0 && i < N) { bl[i] += s * g * (1 - Math.max(0, pan)); br[i] += s * g * (1 + Math.min(0, pan)); } };

// Scene map, in bars. Intensity shapes the arrangement.
const S = [0, 1.2, 16.8, 19.2];
const inScene = (t) => (t < 1.2 ? 0 : t < 16.8 ? 2 : 4);
// Am9, Fmaj7, Cmaj7, G6: two bars each
const CH = [[45, 57, 60, 64, 67, 71], [41, 53, 57, 60, 64, 67], [48, 55, 59, 60, 64, 67], [43, 55, 59, 62, 64, 69]].map((c) => c.map((n) => n + KEY));
const START = { lead: 0, book: 1, follow: 2 }[VID];
const chordAt = (t) => CH[(Math.floor(t / (BAR * 2)) + START) % 4];

// ---- pad: detuned saws through a slow low-pass
function pad() {
  const voices = 6 * 3, ph = new Float64Array(voices);
  let lpL = 0, lpR = 0, lp2L = 0, lp2R = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, c = chordAt(t), sc = inScene(t);
    const open = 480 + 380 * Math.sin(t * .21) ** 2 + (sc === 4 ? 500 : sc === 0 ? -160 : 130 * sc);
    const a = 1 - Math.exp(-2 * Math.PI * open / SR);
    const within = (t % (BAR * 2)) / (BAR * 2);
    const swell = .72 + .28 * Math.sin(within * Math.PI);
    let l = 0, r = 0;
    for (let n = 0; n < 6; n++) for (let d = 0; d < 3; d++) {
      const v = n * 3 + d, f = mtof(c[n]) * (1 + (d - 1) * .0034);
      ph[v] = (ph[v] + f / SR) % 1;
      const s = (ph[v] * 2 - 1) * (n === 0 ? .55 : 1);
      if (d === 0) l += s; else if (d === 2) r += s; else { l += s * .5; r += s * .5; }
    }
    lpL += a * (l - lpL); lpR += a * (r - lpR); lp2L += a * (lpL - lp2L); lp2R += a * (lpR - lp2R);
    add(L, R, lp2L, i, .021 * swell); R[i] += (lp2R - lp2L) * .021 * swell;
  }
}

// ---- pulse bass, kick, hat, arp
function hit(fn, t, len, bl, br, g, pan = 0) {
  const i0 = Math.round(t * SR), n = Math.round(len * SR);
  for (let i = 0; i < n; i++) add(bl, br, fn(i / SR, i / n), i0 + i, g, pan);
}
const kick = (t) => { let p = 0; return (x) => { p += (46 + 120 * Math.exp(-x * 42)) / SR; return Math.sin(TAU * p) * Math.exp(-x * 11); }; };
const hat = () => { let h = 0, z = 0; return (x) => { const n = rnd(); h = n - z; z = n; return h * Math.exp(-x * 90); }; };
const bass = (f) => { let p = 0; return (x, u) => { p += f / SR; return (Math.sin(TAU * p) + .25 * Math.sin(TAU * p * 2)) * Math.min(1, x * 60) * (1 - u) ** 1.6; }; };
const pluck = (f) => { let p = 0; return (x) => { p += f / SR; return (Math.sin(TAU * p) + .3 * Math.sin(TAU * p * 3) * Math.exp(-x * 30)) * Math.exp(-x * 9); }; };

function groove() {
  for (let b = 0; b * BEAT < DUR; b++) {
    const t = b * BEAT, sc = inScene(t), bar = Math.floor(t / BAR), inBar = b % 4;
    const c = chordAt(t), root = mtof(c[0] - 12);
    if (t >= 16.2 && t < 16.8) continue;                            // short lift before the end card
    if (sc >= 1 && sc <= 3) {
      if (inBar === 0 || inBar === 2) hit(kick(), t, .3, L, R, .34);
      hit(bass(root), t, .5, L, R, .17);
      hit(bass(root), t + BEAT * .75, .22, L, R, .1);
      hit(hat(), t + BEAT / 2, .07, L, R, .05, .25);
      if (sc >= 2) hit(hat(), t + BEAT * .25, .04, L, R, .022, -.25);
      // arpeggio, sixteenths, up the chord
      for (let k = 0; k < 4; k++) {
        const nt = c[1 + ((b * 4 + k) * 3) % 5] + 12, on = (b * 4 + k) % 8 < (t < 8 ? 3 : 5);
        if (on) hit(pluck(mtof(nt)), t + k * BEAT / 4, .34, L, R, .036, ((b + k) % 2 ? .5 : -.5));
      }
    } else if (sc === 0 && inBar === 0) {
      hit(bass(root), t, 1.3, L, R, .2);
    }
  }
}

// ---- space: multi-tap delay plus a small Schroeder reverb
function space(inL, inR, wet, roomSec = 2.2) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((n) => n * 2), ap = [225 * 2, 556 * 2];
  const run = (src, off) => {
    const out = new Float32Array(N);
    for (const d0 of combs) {
      const d = d0 + off, buf = new Float32Array(d), fb = 10 ** (-3 * (d / SR) / roomSec); let p = 0, damp = 0;
      for (let i = 0; i < N; i++) { const y = buf[p]; damp += .35 * (y - damp); buf[p] = src[i] + damp * fb; p = (p + 1) % d; out[i] += y / combs.length; }
    }
    for (const d of ap) {
      const buf = new Float32Array(d); let p = 0;
      for (let i = 0; i < N; i++) { const v = buf[p], x = out[i]; const y = -x + v; buf[p] = x + v * .5; p = (p + 1) % d; out[i] = y; }
    }
    return out;
  };
  const wl = run(inL, 0), wr = run(inR, 46);
  for (let i = 0; i < N; i++) { inL[i] += wl[i] * wet; inR[i] += wr[i] * wet; }
}

// ---- effects
const fx = {
  click(t, g) { hit((x) => (rnd() * .6 + Math.sin(TAU * 2300 * x)) * Math.exp(-x * 420), t, .03, FL, FR, .26 * g); },
  tick(t, g) { hit((x) => Math.sin(TAU * 3400 * x) * Math.exp(-x * 520), t, .02, FL, FR, .16 * g, .2); },
  keys(t, g) { for (let k = 0; k < 3; k++) hit((x) => rnd() * Math.exp(-x * 500), t + k * .06, .02, FL, FR, .12 * g, k % 2 ? .3 : -.3); },
  blip(t, g) { const f = 1500 + (Math.abs(rnd()) * 900); hit((x) => Math.sin(TAU * f * x) * Math.exp(-x * 120), t, .05, FL, FR, .09 * g, rnd() * .5); },
  data(t, g) { for (let k = 0; k < 7; k++) { const f = 900 + k * 210; hit((x) => Math.sin(TAU * f * x) * Math.exp(-x * 130), t + k * .045, .04, FL, FR, .075 * g, (k / 3 - 1) * .6); } },
  panel(t, g) { let lp = 0; hit((x, u) => { const n = rnd(); lp += (.05 + .3 * u) * (n - lp); return lp * Math.sin(Math.PI * u); }, t, .24, FL, FR, .34 * g); fx.click(t + .16, .4 * g); },
  clunk(t, g) { let p = 0; hit((x) => { p += (150 * Math.exp(-x * 26) + 62) / SR; return Math.sin(TAU * p) * Math.exp(-x * 26) + .35 * rnd() * Math.exp(-x * 240); }, t, .22, FL, FR, .34 * g); hit((x) => Math.sin(TAU * 1760 * x) * Math.exp(-x * 60), t + .012, .1, FL, FR, .04 * g); },
  mech(t, g) { hit((x) => (rnd() * .7 + Math.sin(TAU * 900 * x)) * Math.exp(-x * 200), t, .06, FL, FR, .24 * g); hit((x) => rnd() * Math.exp(-x * 300), t + .05, .03, FL, FR, .14 * g); },
  stamp(t, g) { let lp = 0; hit((x) => { lp += .1 * (rnd() - lp); return (lp * 3 + Math.sin(TAU * 110 * x)) * Math.exp(-x * 30); }, t, .16, FL, FR, .3 * g); },
  reject(t, g) { hit((x) => Math.sin(TAU * (240 - 90 * x * 6) * x) * Math.exp(-x * 16), t, .2, FL, FR, .16 * g); },
  send(t, g) { let lp = 0; hit((x, u) => { lp += (.04 + .5 * u) * (rnd() - lp); return lp * Math.sin(Math.PI * u) * 1.4 + .25 * Math.sin(TAU * (700 + 1100 * u) * x) * Math.sin(Math.PI * u); }, t, .3, FL, FR, .24 * g); },
  fan(t, g) { [0, 1, 2, 3].forEach((k) => fx.data(t + k * .03, .7 * g)); fx.whoosh(t, .4 * g); },
  whoosh(t, g) { let lp = 0, hp = 0; hit((x, u) => { const e = Math.sin(Math.PI * u) ** 2; const c = .02 + .5 * u ** 2; lp += c * (rnd() - lp); hp += .1 * (lp - hp); return (lp - hp) * e * 2.2; }, t, .62, FL, FR, .34 * g); },
  sweepdown(t, g) { let lp = 0; hit((x, u) => { lp += (.45 * (1 - u) ** 2 + .01) * (rnd() - lp); return lp * (1 - u) ** 2; }, t, .9, FL, FR, .2 * g); },
  impact(t, g) { let p = 0; hit((x) => { p += (34 + 70 * Math.exp(-x * 18)) / SR; return Math.sin(TAU * p) * Math.exp(-x * 4.5); }, t, 1, FL, FR, .5 * g); hit((x) => rnd() * Math.exp(-x * 34), t, .14, FL, FR, .16 * g); },
  chime(t, g) { [[1046.5, 1], [1568, .6], [2093, .35]].forEach(([f, a]) => hit((x) => Math.sin(TAU * f * x) * Math.exp(-x * 3.4) * Math.min(1, x * 300), t, 1.1, FL, FR, .05 * a * g)); },
  final(t, g) { fx.impact(t, 1 * g); [[220, 1], [329.6, .8], [440, .7], [659.3, .5], [880, .3]].forEach(([f, a], k) => hit((x, u) => Math.sin(TAU * f * x) * Math.min(1, x * 8) * (1 - u) ** 1.5, t + k * .05, 2.2, FL, FR, .05 * a * g, (k % 2 ? .3 : -.3))); },
};

pad(); groove();
space(L, R, .32);
const cues = JSON.parse(readFileSync(join(dir, "cues.json"), "utf8"));
let unknown = new Set();
for (const [t, name, lvl] of cues) (fx[name] ? fx[name](t, lvl) : unknown.add(name));
if (unknown.size) throw new Error("unknown cue " + [...unknown]);
space(FL, FR, .14, 1.1);

// Duck the score a little under effects so they read as crisp, then end cleanly.
let env = 0;
const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  const t = i / SR, lev = Math.abs(FL[i]) + Math.abs(FR[i]);
  env = Math.max(lev, env * .99985);
  const duck = 1 - Math.min(.3, env * .5);
  const fadeIn = Math.min(1, t / .02), fadeOut = t > DUR - 1.1 ? Math.max(0, (DUR - t) / 1.1) ** 1.3 : 1;
  const l = (L[i] * duck * 1.7 + FL[i]) * fadeIn * fadeOut, r = (R[i] * duck * 1.7 + FR[i]) * fadeIn * fadeOut;
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(l * 1.05))) * 32000), i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(r * 1.05))) * 32000), i * 4 + 2);
}
const raw = join(dir, "mix.raw.pcm");
writeFileSync(raw, out);
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "s16le", "-ar", String(SR), "-ac", "2", "-i", raw, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000", "-ar", "48000", join(dir, "..", "mix.wav")], { stdio: "inherit" });
console.log(`cues ${cues.length}, ${DUR}s written`);
