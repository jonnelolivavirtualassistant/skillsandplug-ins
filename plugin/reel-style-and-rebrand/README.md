# reel-style-and-rebrand

Copy a reference reel: measure its editing timing frame by frame, break down why it works, and restyle a finished video with its look plus a new brand kit and end card.

Part of Nel's video-editing plugins (real-estate-video, talking-head-video, reel-style-and-rebrand, animated-explainers). Version 2.0.0.

| Skill | Name |
|---|---|
| Copy a reference reel's editing style | copy-a-reference-reels-editing-style |
| Restyle a finished reel with a reference grade and a new brand | restyle-finished-reel-with-reference-grade-and-new-brand |

## Install

- **Claude desktop app:** open `reel-style-and-rebrand.plugin` and press the install button.
- **Claude Code:** `/plugin marketplace add "D:\claude skills\Video editing"`, then
  `/plugin install reel-style-and-rebrand@nel-video-skills`.

## What the skills need

ffmpeg, plus Python 3.9+ or Node 22+; some use HyperFrames and Chrome. Each skill checks its own tools first and asks
before installing anything, downloading a model, or using a paid service. Keys stay in environment variables and are
never stored in the plugin.

## Other AI apps

The same skills work in Codex, Cursor, Gemini CLI and GitHub Copilot without a plugin: run `node install.mjs` in
`D:\claude skills\Video editing`.
