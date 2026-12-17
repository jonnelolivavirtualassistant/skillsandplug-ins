// Scans the text that actually exists on the page in each video, with scripts stripped out.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const base = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_PATH || [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.");
for (const v of ["01-lead-capture", "02-discovery-call-booking", "03-follow-ups-and-offer"]) {
  const dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--virtual-time-budget=4000", "--dump-dom", pathToFileURL(join(base, "videos", v, "index.html")).href], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
  const text = dom.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<pre[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const bad = ["{{", "}}", "[[", "]]", "undefined", "null", "NaN", "4.8", "Recorded", "Nell"].filter((k) => text.includes(k));
  console.log(v, "| words:", text.split(" ").length, "| banned on screen:", bad.length ? bad : "none");
}
