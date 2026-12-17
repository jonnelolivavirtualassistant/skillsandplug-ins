#!/usr/bin/env node
// Checks every skill in this folder against the Agent Skills spec (agentskills.io/specification)
// plus a few portability rules, so the skills load the same way in Claude Code, Codex, Cursor,
// Gemini CLI, GitHub Copilot and other agents.
//   node validate.mjs            all skills
//   node validate.mjs 04         only folders starting with 04
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const only = process.argv[2];
const dirs = readdirSync(root).filter((d) => statSync(join(root, d)).isDirectory() && existsSync(join(root, d, "SKILL.md")))
  .filter((d) => !only || d.startsWith(only)).sort();

// Minimal YAML reader for the flat frontmatter these skills use (scalars + one string map).
function frontmatter(text) {
  if (!text.startsWith("---\n") && !text.startsWith("---\r\n")) throw new Error("SKILL.md must start with --- on line 1");
  const end = text.indexOf("\n---", 4);
  if (end < 0) throw new Error("frontmatter has no closing ---");
  const fm = {}; let map = null;
  for (const line of text.slice(4, end).split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = line.match(/^(\s*)([A-Za-z][\w-]*):\s*(.*)$/);
    if (!m) throw new Error(`unreadable frontmatter line: ${line}`);
    const [, ind, k, raw] = m, v = raw.replace(/^"(.*)"$/, "$1");
    if (ind) { if (!map) throw new Error(`indented key with no parent: ${k}`); fm[map][k] = v; continue; }
    if (raw === "") { fm[k] = {}; map = k; } else { fm[k] = v; map = null; }
  }
  return { fm, body: text.slice(text.indexOf("\n", end + 4) + 1) };
}

let errors = 0, warnings = 0;
const err = (d, m) => { errors++; console.log(`  ERROR ${m}`); };
const warn = (d, m) => { warnings++; console.log(`  warn  ${m}`); };

for (const d of dirs) {
  console.log(d);
  const text = readFileSync(join(root, d, "SKILL.md"), "utf8");
  let fm, body;
  try { ({ fm, body } = frontmatter(text)); } catch (e) { err(d, e.message); continue; }
  const installName = d.replace(/^\d+-/, "");
  const allowed = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
  for (const k of Object.keys(fm)) if (!allowed.has(k)) warn(d, `non-standard frontmatter key "${k}" (other agents ignore it)`);
  const n = fm.name ?? "";
  if (!n) err(d, "name is missing");
  if (n.length > 64) err(d, "name is over 64 characters");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) err(d, "name must be lowercase a-z, 0-9 and single hyphens, not starting or ending with a hyphen");
  if (n !== installName) err(d, `name "${n}" must equal the folder name without its number ("${installName}")`);
  const desc = fm.description ?? "";
  if (!desc) err(d, "description is missing");
  if (desc.length > 1024) err(d, `description is ${desc.length} characters (max 1024)`);
  if (!/use when/i.test(desc)) warn(d, 'description should say when to use it ("Use when ...")');
  if (fm.compatibility !== undefined && (fm.compatibility.length < 1 || fm.compatibility.length > 500)) err(d, "compatibility must be 1-500 characters");
  if (fm.metadata !== undefined && typeof fm.metadata !== "object") err(d, "metadata must be a key: value map");
  const lines = text.split("\n").length;
  if (lines > 500) err(d, `SKILL.md is ${lines} lines (keep it under 500; move detail to references/)`);
  const words = body.split(/\s+/).length;
  if (words > 3500) warn(d, `body is ${words} words (about ${Math.round(words * 1.4)} tokens; aim under 5000 tokens)`);

  // Relative files mentioned in the instructions must exist.
  for (const m of body.matchAll(/`((?:scripts|references|templates|python-pipeline|assets)\/[\w.\-/]+)`/g)) {
    if (m[1].includes("<") || existsSync(join(root, d, m[1]))) continue;
    warn(d, `mentions ${m[1]}, which is not in the skill folder (fine if it is created in the project at run time)`);
  }
  // Machine-specific paths belong only in the History section.
  const run = body.split(/\n## History/)[0];
  for (const m of run.matchAll(/(?:[A-Z]:[\\/][^\s`]+|\/Users\/[^\s`]+|~\/\.claude\/[^\s`]+)/g)) err(d, `machine-specific path in the instructions: ${m[0]}`);
  if (/\b(built-in browser|Claude in Chrome|the Skill tool|claude\.ai)\b/i.test(run)) err(d, "agent-specific wording in the instructions");
}
console.log(`\n${dirs.length} skills, ${errors} errors, ${warnings} warnings`);
process.exit(errors ? 1 : 0);
