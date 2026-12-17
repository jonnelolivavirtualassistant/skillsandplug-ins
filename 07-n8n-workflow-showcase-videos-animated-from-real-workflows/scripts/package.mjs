// Assembles the delivery folder in outbox/. Remuxes for fast start on upload; no re-encode.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync, createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const base = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(base, "../../..");
const out = join(root, "outbox", "n8n-showcase-2026-11-05");
const V = ["01-lead-capture", "02-discovery-call-booking", "03-follow-ups-and-offer"];
rmSync(out, { recursive: true, force: true });
for (const d of ["videos", "thumbnails", "audio", "source/logos", "source/fonts"]) mkdirSync(join(out, d), { recursive: true });
const sha = (f) => new Promise((ok) => { const h = createHash("sha256"); createReadStream(f).on("data", (d) => h.update(d)).on("end", () => ok(h.digest("hex"))); });
const sums = [];
for (const v of V) {
  const src = join(base, "videos", v), dst = join(out, "videos", v + ".mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(src, "renders", "high.mp4"), "-c", "copy", "-movflags", "+faststart", dst]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "0.5", "-i", dst, "-frames:v", "1", join(out, "thumbnails", v + "-opening.png")]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "18.8", "-i", dst, "-frames:v", "1", join(out, "thumbnails", v + "-closing.png")]);
  cpSync(join(src, "assets", "mix.wav"), join(out, "audio", v + ".wav"));
  sums.push(`${await sha(dst)}  videos/${v}.mp4`);
}
for (const f of ["index.html", "DESIGN.md"]) cpSync(join(base, f), join(out, "source", f));
for (const f of ["workflow-data.js", "build-variants.mjs", "qc.mjs", "logo-checksums.txt"]) cpSync(join(base, "assets", f), join(out, "source", f));
cpSync(join(base, "assets", "audio", "make-audio.mjs"), join(out, "source", "make-audio.mjs"));
cpSync(join(base, "assets", "logos"), join(out, "source", "logos"), { recursive: true });
cpSync(join(base, "assets", "fonts"), join(out, "source", "fonts"), { recursive: true });
writeFileSync(join(out, "README.md"), `# n8n workflow showcase videos

Three standalone LinkedIn videos, 1920x1080, 30 fps, H.264 and AAC, 19.2 s each. No voice.

| File | Workflow | Hook |
| --- | --- | --- |
| videos/01-lead-capture.mp4 | Lead Capture, 9 nodes, 1 trigger | New lead? Handled. |
| videos/02-discovery-call-booking.mp4 | Discovery Call Booking, 16 nodes, 2 triggers | From free slot to booked call. |
| videos/03-follow-ups-and-offer.mp4 | Follow-ups and Offer, 5 nodes, 1 trigger | Four times a day. |

## Folders
- videos: the finals
- thumbnails: an opening and a closing frame per video
- audio: each video's original music and effects mix
- source: the template, sanitized workflow data, build scripts, logos and fonts

## Where the details came from
Read-only inspection of the n8n instance on 2026-11-05, using each workflow's published version. Node names, order, positions and connections are exact.

## Illustrative parts
The form, calendar, inbox and sheet cards are original animations of what each node does, not screen recordings. Busy blocks on the calendar are decorative.

## Sample data
Every person, business, email and date shown is made up: Maya Reyes (Brightleaf Studio), Daniel Cruz (Cruz Bakery), Sofia Tan, Liam Garcia and Ana Lim. Emails use example.com, which is reserved for examples and reaches nobody. No real lead data appears.

## Sources
- n8n logo: guidelines.n8n.design, "Pink + White" lockup, unmodified
- Webhook, Edit Fields, If, Schedule and Respond to Webhook icons: n8n's design system, colored to match the n8n canvas
- Gmail, Google Sheets, Google Calendar and Code icons: n8n's public repository
- Google Meet icon: Wikimedia Commons
- Font: Atkinson Hyperlegible (SIL Open Font License)
- Music and effects: synthesized from code for these videos, no samples

## SHA-256
${sums.join("\n")}
`);
console.log(out);
