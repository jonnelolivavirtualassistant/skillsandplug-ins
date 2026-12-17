#!/usr/bin/env node
// One command installs everything:
//   - Claude Code / Claude desktop: the four plugins (real-estate-video, talking-head-video, 
//     reel-style-and-rebrand, animated-explainers), through the `claude` command.
//   - Every other AI app found on this computer (Codex, Cursor, Gemini CLI, Copilot, Antigravity,
//     OpenCode, and the shared ~/.agents/skills): the nine skills, each "NN-name" folder copied as "name".
// If the `claude` command isn't installed, Claude gets the skills copied into ~/.claude/skills instead.
//
//   node install.mjs                      everything, for every app found   (Windows: double-click install.cmd)
//   node install.mjs --agent claude,codex only these apps
//   node install.mjs --all                every app in the list, found or not
//   node install.mjs --no-plugins         copy skills into Claude too, instead of plugins
//   node install.mjs --project <folder>   only for one project: <folder>/.agents/skills and <folder>/.claude/skills
//   node install.mjs --only 04,06         just some skills (skills only, no plugins)
//   node install.mjs --plugin real-estate-video   just one plugin (and its skills for the other apps)
//                                         also saves your niche/topic, so the first use plans that series straight away
//   node install.mjs --dry-run            show what would happen, change nothing
//   node install.mjs --uninstall          remove the skills and the plugins again
//
// Restart your AI apps afterwards: they read skills at startup.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const home = homedir();
const AGENTS = {
  claude:      { label: "Claude Code",    dir: join(home, ".claude", "skills"),                detect: join(home, ".claude") },
  agents:      { label: "Shared .agents (Codex, Cursor, Gemini CLI, Copilot, Amp, Cline and others)", dir: join(home, ".agents", "skills"), detect: null },
  codex:       { label: "OpenAI Codex",   dir: join(process.env.CODEX_HOME || join(home, ".codex"), "skills"), detect: process.env.CODEX_HOME || join(home, ".codex") },
  cursor:      { label: "Cursor",         dir: join(home, ".cursor", "skills"),                detect: join(home, ".cursor") },
  gemini:      { label: "Gemini CLI",     dir: join(home, ".gemini", "skills"),                detect: join(home, ".gemini") },
  copilot:     { label: "GitHub Copilot", dir: join(home, ".copilot", "skills"),               detect: join(home, ".copilot") },
  antigravity: { label: "Antigravity",    dir: join(home, ".gemini", "antigravity", "skills"), detect: join(home, ".gemini", "antigravity") },
  opencode:    { label: "OpenCode",       dir: join(home, ".config", "opencode", "skills"),    detect: join(home, ".config", "opencode") },
};

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const dry = flag("--dry-run"), uninstall = flag("--uninstall");
if (flag("--help") || flag("-h")) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
  process.exit(0);
}

// ---- which skills -------------------------------------------------------------------------------
const meta = existsSync(join(here, "plugin-meta.json")) ? JSON.parse(readFileSync(join(here, "plugin-meta.json"), "utf8")) : null;
const pick = val("--plugin");
const chosen = pick ? meta?.plugins.filter((p) => p.name === pick) : meta?.plugins;
if (pick && !chosen?.length) { console.error(`Unknown plugin "${pick}". Choose from: ${meta?.plugins.map((p) => p.name).join(", ")}`); process.exit(1); }
const onlyList = val("--only")?.split(",").map((s) => s.trim()) || (pick ? chosen[0].skills : undefined);
const skills = readdirSync(here)
  .filter((d) => /^\d+-[a-z0-9-]+$/.test(d) && existsSync(join(here, d, "SKILL.md")) && statSync(join(here, d)).isDirectory())
  .filter((d) => !onlyList || onlyList.some((o) => d.startsWith(o)))
  .sort();
if (!skills.length) { console.error("No skills matched."); process.exit(1); }

// ---- where --------------------------------------------------------------------------------------
let targets;
if (val("--project")) {
  const p = resolve(val("--project"));
  targets = [{ key: "project", label: "project (shared)", dir: join(p, ".agents", "skills") },
             { key: "project-claude", label: "project (Claude Code)", dir: join(p, ".claude", "skills") }];
} else if (val("--agent")) {
  targets = val("--agent").split(",").map((k) => {
    k = k.trim();
    if (!AGENTS[k]) { console.error(`Unknown app "${k}". Choose from: ${Object.keys(AGENTS).join(", ")}`); process.exit(1); }
    return { key: k, ...AGENTS[k] };
  });
} else {
  targets = Object.entries(AGENTS).map(([key, a]) => ({ key, ...a }))
    .filter((a) => flag("--all") || a.detect === null || existsSync(a.detect) || (a.key === "claude" && hasClaude()));
}

// ---- Claude plugins (through the `claude` command) ------------------------------------------------
function hasClaude() {
  const r = spawnSync("claude", ["--version"], { encoding: "utf8", shell: process.platform === "win32" });
  return r.status === 0;
}
function claude(cmdArgs) {
  console.log(`  $ claude ${cmdArgs.join(" ")}`);
  if (dry) return { ok: true, out: "" };
  // Windows runs `claude` through the shell, so quote arguments with spaces (this folder's path has some).
  const win = process.platform === "win32";
  const r = spawnSync(win ? `claude ${cmdArgs.map((x) => (/\s/.test(x) ? `"${x}"` : x)).join(" ")}` : "claude", win ? [] : cmdArgs,
    { encoding: "utf8", shell: win });
  return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}`.trim() };
}
const pluginsBuilt = meta && chosen.every((p) => existsSync(join(here, "plugin", p.name, ".claude-plugin", "plugin.json")));
const wantPlugins = targets.some((t) => t.key === "claude") && !flag("--no-plugins") && (!val("--only")) && meta;
let claudeDone = false;

if (wantPlugins) {
  console.log("\nClaude plugins");
  if (!hasClaude()) {
    console.log("  The `claude` command isn't installed, so Claude gets the skills copied instead (below).");
  } else if (!pluginsBuilt && !uninstall) {
    console.log("  The plugin folders are missing. Run `node build-plugin.mjs` first, or use --no-plugins.");
    process.exit(1);
  } else if (uninstall) {
    for (const p of chosen) {
      const r = claude(["plugin", "uninstall", `${p.name}@${meta.marketplace}`]);
      console.log(r.ok ? `  removed ${p.name}` : `  ${p.name}: not installed`);
    }
    claude(["plugin", "marketplace", "remove", meta.marketplace]);
    claudeDone = true;
  } else {
    // Add (or refresh) the marketplace that lists the plugins, then install each.
    let r = claude(["plugin", "marketplace", "add", here]);
    if (!r.ok && /already/i.test(r.out)) r = claude(["plugin", "marketplace", "update", meta.marketplace]);
    if (!r.ok) { console.log(`  Could not add the marketplace:\n  ${r.out.split("\n").join("\n  ")}`); }
    else {
      let all = true;
      for (const p of chosen) {
        const i = claude(["plugin", "install", `${p.name}@${meta.marketplace}`, "--scope", "user"]);
        const fine = i.ok || /already installed/i.test(i.out);
        all &&= fine;
        console.log(fine ? `  installed ${p.name}` : `  ${p.name} failed:\n    ${i.out.split("\n").join("\n    ")}`);
      }
      claudeDone = all;
      if (!all) console.log("  Some plugins failed, so Claude also gets the skills copied (below).");
    }
  }
}

// ---- copy skills ----------------------------------------------------------------------------------
for (const t of targets) {
  // Claude already has them as plugins: remove any older copied skills so nothing shows twice.
  const asPlugins = t.key === "claude" && claudeDone;
  console.log(`\n${t.label}: ${t.dir}${asPlugins ? "  (using the plugins instead)" : ""}`);
  for (const d of skills) {
    const name = d.replace(/^\d+-/, ""), dest = join(t.dir, name);
    if (uninstall || asPlugins) {
      if (existsSync(dest)) { console.log(`  remove ${name}`); if (!dry) rmSync(dest, { recursive: true, force: true }); }
      continue;
    }
    console.log(`  ${existsSync(dest) ? "update" : "add   "} ${name}`);
    if (dry) continue;
    mkdirSync(t.dir, { recursive: true });
    rmSync(dest, { recursive: true, force: true });  // replace, so removed files don't linger
    cpSync(join(here, d), dest, { recursive: true, filter: (s) => !/(__pycache__|\.pyc$|node_modules)/.test(s) });
  }
}
console.log(`\n${dry ? "Dry run: nothing changed." : "Done."}${uninstall || dry ? "" : " Restart your AI apps so they pick the skills up."}`);
