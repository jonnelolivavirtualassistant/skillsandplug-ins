// Builds and renders the three standalone videos from the one template.
//   node assets/build-variants.mjs draft|high [lead book follow]
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), base = resolve(here, "..");
const [quality = "draft", ...only] = process.argv.slice(2);
const V = { lead: "01-lead-capture", book: "02-discovery-call-booking", follow: "03-follow-ups-and-offer" };
const chrome = process.env.CHROME_PATH || [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.");
const npx = (dir, args) => {
  const r = spawnSync("npx", args, { cwd: dir, shell: true, encoding: "utf8", maxBuffer: 1 << 26 });
  return (r.stdout || "") + (r.stderr || "");
};
for (const key of only.length ? only : Object.keys(V)) {
  const dir = join(base, "videos", V[key]);
  rmSync(join(dir, "assets"), { recursive: true, force: true });
  mkdirSync(join(dir, "renders"), { recursive: true });
  for (const p of ["logos", "fonts", "audio"]) cpSync(join(here, p), join(dir, "assets", p), { recursive: true });
  for (const p of ["gsap.min.js", "workflow-data.js"]) cpSync(join(here, p), join(dir, "assets", p));
  cpSync(join(base, "hyperframes.json"), join(dir, "hyperframes.json"));
  writeFileSync(join(dir, "meta.json"), JSON.stringify({ id: "main", name: V[key], width: 1920, height: 1080, fps: 30 }));
  writeFileSync(join(dir, "index.html"), readFileSync(join(base, "index.html"), "utf8").replace("__SHOW__", key));

  // Effects come from the real timeline, so they always match the animation.
  const dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--virtual-time-budget=4000", "--dump-dom", pathToFileURL(join(dir, "index.html")).href], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
  const cues = dom.match(/<pre id="cues"[^>]*>(.*?)<\/pre>/s)?.[1];
  if (!cues || cues.length < 50) throw new Error(key + ": timeline failed to build");
  writeFileSync(join(dir, "assets", "audio", "cues.json"), cues);
  execFileSync("node", [join(dir, "assets", "audio", "make-audio.mjs"), key], { stdio: "inherit" });
  rmSync(join(dir, "assets", "audio", "mix.raw.pcm"), { force: true });

  const lint = npx(dir, ["hyperframes", "lint"]).trim().split("\n").pop();
  const out = npx(dir, ["hyperframes", "render", "--quality", quality, "--output", `renders/${quality}.mp4`]);
  console.log(V[key], "|", lint, "|", existsSync(join(dir, "renders", `${quality}.mp4`)) ? out.trim().split("\n").pop().trim() : "RENDER FAILED\n" + out.slice(-800));
}
