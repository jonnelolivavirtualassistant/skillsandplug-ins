# real-estate-video

Real estate video editing: a 30 s listing tour with room titles (16:9 and 9:16), a slow cinematic property film cut on the beat, and a 1-minute fast cut from raw log and drone footage.

Part of Nel's video-editing plugins (real-estate-video, talking-head-video, reel-style-and-rebrand, animated-explainers). Version 2.0.0.

| Skill | Name |
|---|---|
| Real estate listing video with room titles | real-estate-listing-video-with-room-titles |
| Cinematic property film, cut on the beat | cinematic-property-film-cut-on-the-beat |
| Fast-cut real estate film from log footage | fast-cut-real-estate-film-from-log-footage |

## Install

- **Claude desktop app:** open `real-estate-video.plugin` and press the install button.
- **Claude Code:** `/plugin marketplace add "D:\claude skills\Video editing"`, then
  `/plugin install real-estate-video@nel-video-skills`.

## What the skills need

ffmpeg, plus Python 3.9+ or Node 22+; some use HyperFrames and Chrome. Each skill checks its own tools first and asks
before installing anything, downloading a model, or using a paid service. Keys stay in environment variables and are
never stored in the plugin.

## Other AI apps

The same skills work in Codex, Cursor, Gemini CLI and GitHub Copilot without a plugin: run `node install.mjs` in
`D:\claude skills\Video editing`.
