// Finds speech islands from a 10 ms RMS envelope (catches quiet "hmm"s that
// silencedetect and Whisper miss), then re-transcribes each island on its own
// with a prompt that keeps fillers. Writes clips/<id>.islands.json.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(dir, "../../../..");
try { process.loadEnvFile(join(root, ".env")); } catch {}
const KEY = process.env.GROQ_API_KEY;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["c2", "c3", "c5", "c4", "c6", "c1"];
const SR = 16000, WIN = 160; // 10 ms
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function envelope(file) {
  const buf = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(SR), "-af", "highpass=f=90", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  const n = Math.floor(buf.length / 2 / WIN), db = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < WIN; j++) { const v = buf.readInt16LE((i * WIN + j) * 2) / 32768; s += v * v; }
    db[i] = 10 * Math.log10(s / WIN + 1e-12);
  }
  return db;
}

function islands(db) {
  const sorted = [...db].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const peak = sorted[Math.floor(sorted.length * 0.98)];
  const thr = Math.max(floor + 9, peak - 38);
  const on = Array.from(db, (v) => v > thr);
  const out = [];
  let i = 0;
  while (i < on.length) {
    if (!on[i]) { i++; continue; }
    let j = i;
    while (j < on.length) {
      if (on[j]) { j++; continue; }
      let k = j;
      while (k < on.length && !on[k]) k++;
      if (k - j >= 12 || k === on.length) break; // 120 ms gap splits islands
      j = k;
    }
    if (j - i >= 5) {
      let m = -200;
      for (let q = i; q < j; q++) m = Math.max(m, db[q]);
      out.push({ start: i / 100, end: j / 100, peakDb: +m.toFixed(1) });
    }
    i = j + 1;
  }
  return { floor: +floor.toFixed(1), peak: +peak.toFixed(1), thr: +thr.toFixed(1), islands: out };
}

async function transcribe(file) {
  const form = new FormData();
  form.append("file", new Blob([readFileSync(file)], { type: "audio/wav" }), "seg.wav");
  form.append("model", "whisper-large-v3");
  form.append("language", "en");
  form.append("temperature", "0");
  form.append("response_format", "json");
  form.append("prompt", "Umm, hmm, uh, ah, mmm. So, uh, hmm, let me, um, I mean, hmm. Xero, QuickBooks, HighLevel, CRM, invoices, inboxes.");
  for (let a = 0; a < 5; a++) {
    const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${KEY}` }, body: form });
    if (r.status === 429) { await sleep(8000 * (a + 1)); continue; }
    if (!r.ok) return `<<error ${r.status}>>`;
    return (await r.json()).text.trim();
  }
  return "<<rate limited>>";
}

const tmp = join(dir, "review", "seg");
mkdirSync(tmp, { recursive: true });
for (const id of ids) {
  const file = join(dir, "clips", `${id}.mp4`);
  const res = islands(envelope(file));
  console.log(`\n=== ${id} floor ${res.floor} peak ${res.peak} thr ${res.thr}`);
  for (const [n, isl] of res.islands.entries()) {
    const seg = join(tmp, `${id}-${n}.wav`);
    const s = Math.max(0, isl.start - 0.08), d = isl.end - isl.start + 0.16;
    // Pad with real silence so very short bursts still reach the model cleanly.
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", s.toFixed(3), "-t", d.toFixed(3), "-i", file, "-ac", "1", "-ar", "16000", "-af", "adelay=300:all=1,apad=pad_dur=0.3", seg]);
    isl.text = await transcribe(seg);
    console.log(`${isl.start.toFixed(2)}-${isl.end.toFixed(2)} (${(isl.end - isl.start).toFixed(2)}s, ${isl.peakDb} dB) ${isl.text}`);
    await sleep(3100);
  }
  writeFileSync(join(dir, "clips", `${id}.islands.json`), JSON.stringify(res, null, 2));
}
rmSync(tmp, { recursive: true, force: true });
