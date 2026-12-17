---
name: n8n-workflow-showcase-videos-animated-from-real-workflows
description: Turns real n8n workflows into short, voiceless 16:9 LinkedIn showcase videos (19.2 s each): reads each workflow read-only, rebuilds its exact nodes and connections as an animated canvas where the camera follows the data, fills forms and emails with made-up sample data, scores original music and effects from code, and renders several videos from one HyperFrames template. Use when asked to make a video of an n8n workflow, showcase automations, a LinkedIn video for a workflow, or to animate any node-based automation.
compatibility: Requires Node 22+, ffmpeg, Chrome or Chromium (set CHROME_PATH if not found) and npx hyperframes. Read-only access to the n8n instance.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# n8n workflow showcase videos

Voiceless 19.2 s workflow videos built from the real workflow structure, never from screen recordings. Proven on three videos; v2 after two notes was accepted.

Read `references/design-and-storyboard.md` before building.

## Before you start

**Needs:**
- Node 22+, ffmpeg, `npx hyperframes`
- Chrome or Chromium (auto-found, or set `CHROME_PATH`)
- Read-only access to the n8n workflows (API, MCP connector, or exported JSON)

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- Which workflows, and the hook line for each
- The name and website for the closing frame
- Which private strings must never appear (emails, IDs, prices) for `qc.mjs`

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Steps

1. **Read the workflows, read-only.** Use the published version of each. Copy node names, order, positions and connections exactly into a sanitized `workflow-data.js` (example in `scripts/`). Never change a workflow.
2. **Strip private data.** Never show real leads, the owner's email, sheet IDs, webhook paths, the instance address, credentials or prices. Fill every field with made-up people and `example.com` emails. Email subjects are the real templates with sample names filled in.
3. **One template, many videos.** `scripts/index.html` holds all three. `__SHOW__` picks the variant. `scripts/build-variants.mjs draft|high [lead book follow]` copies assets, builds, lints and renders each.
4. **Structure (19.2 s, 30 fps, 1920x1080):**
   | Time | Beat |
   |---|---|
   | 0-1.6 s | Hook on screen from frame 1, with the connected apps |
   | 1.6-16.8 s | The workflow runs: real nodes, graph builds node by node as data arrives, camera follows the data |
   | 16.8-19.2 s | Closing frame: n8n logo, workflow name, node count, name, website |
5. **Identity.** One signature pink `#FF91AC` on neutrals (guidelines.n8n.design). Official "Pink + White" lockup unmodified, clear space of one symbol height. Dot grid from the canvas. Atkinson Hyperlegible.
6. **Sound from code.** Chrome headless dumps the timeline's cue list (`<pre id="cues">`), then `scripts/make-audio.mjs` synthesizes the score (100 BPM, scenes start on bar lines, its own key per video) and drops each effect on its animation. No samples.
7. **QC.** `scripts/qc.mjs` checks format, loudness (landed −15.4/−14.9/−15.4 LUFS, peaks about −1.5 dBFS), black frames, the logo's shape ratio and colour on the end card, and private strings in the source. `scripts/textcheck.mjs` scans the rendered page text for `{{`, `[[`, `undefined`. `scripts/package.mjs` assembles the delivery folder (videos, thumbnails, audio, source, README with SHA-256).

## Rules

- Form, calendar, inbox and sheet cards are illustrations of what each node does, not screen recordings. Say so in the README. Calendar busy blocks are decorative.
- Credit every icon source (n8n design system and repo, Wikimedia for Meet) and the font licence.
- Not done in the session: a real-time listen. Audio was checked with meters only.

## History (paths are on Nel's PC, not needed to run)

Session `n8n-showcase-2026-11-05` (free247editor, Herk Edit Kit + HyperFrames). Three finals in `D:\outbox\n8n-showcase-2026-11-05\videos`:
Lead Capture (9 nodes), Discovery Call Booking (16 nodes, 2 triggers), Follow-ups and Offer (5 nodes, schedule trigger).

**How it went:** draft a/b, then the user gave two notes, which became rules: "use made up names and e-mails, no {{}} [[]] or blanks", and "use the actual logos on this image" (n8n's real node icons and canvas colours). v2 after the notes was accepted. Design and storyboard: `references/design-and-storyboard.md`.

## Done when

- [ ] `qc.mjs`: 1920x1080, 30 fps, 576 frames, about -15 LUFS, no black frames, logo ratio correct, no private strings
- [ ] `textcheck.mjs`: no `{{`, `[[`, `undefined` or blanks on screen
- [ ] No workflow was changed

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
