#!/usr/bin/env node
// Builds one Claude plugin per editing category from the numbered skill folders here.
// Categories and which skills go in each are set in plugin-meta.json.
// The numbered folders stay the single source of truth: edit them, then run this again.
//
//   node build-plugin.mjs              all plugins
//   node build-plugin.mjs 2.1.0        all plugins, with that version number
//
// Output: plugin/<name>/ folders, <name>.plugin files, and .claude-plugin/marketplace.json.
// Install: open a .plugin file in the Claude desktop app, or in Claude Code run
//   /plugin marketplace add "<this folder>"   then   /plugin install <name>@nel-video-skills
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const meta = JSON.parse(readFileSync(join(here, "plugin-meta.json"), "utf8"));
const version = process.argv[2] || meta.version;

// 1. Check the skills first. A broken skill must not ship.
execFileSync(process.execPath, [join(here, "validate.mjs")], { stdio: "inherit" });

const folders = readdirSync(here).filter((d) => /^\d+-[a-z0-9-]+$/.test(d) && existsSync(join(here, d, "SKILL.md")) && statSync(join(here, d)).isDirectory()).sort();
const byNum = Object.fromEntries(folders.map((d) => [d.slice(0, d.indexOf("-")), d]));

// Every skill must be in exactly one plugin.
const used = meta.plugins.flatMap((p) => p.skills);
const missing = Object.keys(byNum).filter((n) => !used.includes(n));
const dupes = used.filter((n, i) => used.indexOf(n) !== i);
const unknown = used.filter((n) => !byNum[n]);
if (missing.length || dupes.length || unknown.length) {
  console.error(`plugin-meta.json: not in any plugin: ${missing.join(", ") || "-"} | in two plugins: ${dupes.join(", ") || "-"} | no such skill: ${unknown.join(", ") || "-"}`);
  process.exit(1);
}

rmSync(join(here, "plugin"), { recursive: true, force: true });
for (const p of meta.plugins) {
  const out = join(here, "plugin", p.name);
  mkdirSync(join(out, ".claude-plugin"), { recursive: true });
  const rows = [];
  for (const n of p.skills) {
    const d = byNum[n], name = d.replace(/^\d+-/, "");
    cpSync(join(here, d), join(out, "skills", name), { recursive: true, filter: (s) => !/(__pycache__|\.pyc$|node_modules|\.DS_Store|private-strings\.txt)/.test(s) });
    const title = (readFileSync(join(here, d, "SKILL.md"), "utf8").match(/^# (.+)$/m) || [, name])[1];
    rows.push(`| ${title} | ${name} |`);
  }
  writeFileSync(join(out, ".claude-plugin", "plugin.json"), JSON.stringify({
    name: p.name, version, description: p.description, author: meta.author, keywords: p.keywords, license: meta.license,
  }, null, 2) + "\n");
  writeFileSync(join(out, "README.md"), `# ${p.name}

${p.description}

Part of ${meta.author.name}'s video-editing plugins (${meta.plugins.map((x) => x.name).join(", ")}). Version ${version}.

| Skill | Name |
|---|---|
${rows.join("\n")}

## Install

- **Claude desktop app:** open \`${p.name}.plugin\` and press the install button.
- **Claude Code:** \`/plugin marketplace add "D:\\claude skills\\Video editing"\`, then
  \`/plugin install ${p.name}@${meta.marketplace}\`.

## What the skills need

ffmpeg, plus Python 3.9+ or Node 22+; some use HyperFrames and Chrome. Each skill checks its own tools first and asks
before installing anything, downloading a model, or using a paid service. Keys stay in environment variables and are
never stored in the plugin.

## Other AI apps

The same skills work in Codex, Cursor, Gemini CLI and GitHub Copilot without a plugin: run \`node install.mjs\` in
\`D:\\claude skills\\Video editing\`.
`);
  // Zip as <name>.plugin (zip on macOS/Linux, PowerShell on Windows).
  const zipPath = join(here, `${p.name}.plugin`);
  rmSync(zipPath, { force: true });
  if (process.platform === "win32") {
    execFileSync("powershell", ["-NoProfile", "-Command",
      `Compress-Archive -Path '${out}\\*','${out}\\.claude-plugin' -DestinationPath '${zipPath}.zip' -Force; Move-Item -Force '${zipPath}.zip' '${zipPath}'`]);
  } else {
    execFileSync("zip", ["-qr", zipPath, ".", "-x", "*.DS_Store"], { cwd: out });
  }
  console.log(`built ${p.name} ${version}: ${p.skills.length} skills -> ${p.name}.plugin`);
}

// Marketplace listing all category plugins, so Claude Code can install them from this folder.
mkdirSync(join(here, ".claude-plugin"), { recursive: true });
writeFileSync(join(here, ".claude-plugin", "marketplace.json"), JSON.stringify({
  name: meta.marketplace,
  owner: { name: meta.author.name },
  description: "Nel's video-editing skills, one plugin per kind of edit.",
  plugins: meta.plugins.map((p) => ({ name: p.name, source: `./plugin/${p.name}`, description: p.description, version })),
}, null, 2) + "\n");
console.log(`marketplace ${meta.marketplace}: ${meta.plugins.length} plugins`);
