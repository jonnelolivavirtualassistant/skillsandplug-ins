# animated-explainers

Animated explainer videos: voiceless LinkedIn showcases of real n8n workflows, and narrated explainers with a lip-synced cartoon presenter in 16:9 and 9:16.

Part of Nel's video-editing plugins (real-estate-video, talking-head-video, reel-style-and-rebrand, animated-explainers). Version 2.0.0.

| Skill | Name |
|---|---|
| n8n workflow showcase videos | n8n-workflow-showcase-videos-animated-from-real-workflows |
| Narrated explainer with a lip-synced cartoon presenter | narrated-explainer-with-lip-synced-cartoon-presenter |

## Install

- **Claude desktop app:** open `animated-explainers.plugin` and press the install button.
- **Claude Code:** `/plugin marketplace add "D:\claude skills\Video editing"`, then
  `/plugin install animated-explainers@nel-video-skills`.

## What the skills need

ffmpeg, plus Python 3.9+ or Node 22+; some use HyperFrames and Chrome. Each skill checks its own tools first and asks
before installing anything, downloading a model, or using a paid service. Keys stay in environment variables and are
never stored in the plugin.

## Other AI apps

The same skills work in Codex, Cursor, Gemini CLI and GitHub Copilot without a plugin: run `node install.mjs` in
`D:\claude skills\Video editing`.
