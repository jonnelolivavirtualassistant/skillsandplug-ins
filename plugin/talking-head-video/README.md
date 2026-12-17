# talking-head-video

Talking-head video editing for Reels, Shorts and TikTok: luxury-style reels with keywords behind the speaker, and fast portfolio reels with captions and a motion graphic for every sentence.

Part of Nel's video-editing plugins (real-estate-video, talking-head-video, reel-style-and-rebrand, animated-explainers). Version 2.0.0.

| Skill | Name |
|---|---|
| Luxe Talking-Head Reels | luxe-talking-head-reel-keywords-behind-speaker |
| Captioned talking-head portfolio reel with motion graphics | captioned-talking-head-portfolio-reel-with-motion-graphics |

## Install

- **Claude desktop app:** open `talking-head-video.plugin` and press the install button.
- **Claude Code:** `/plugin marketplace add "D:\claude skills\Video editing"`, then
  `/plugin install talking-head-video@nel-video-skills`.

## What the skills need

ffmpeg, plus Python 3.9+ or Node 22+; some use HyperFrames and Chrome. Each skill checks its own tools first and asks
before installing anything, downloading a model, or using a paid service. Keys stay in environment variables and are
never stored in the plugin.

## Other AI apps

The same skills work in Codex, Cursor, Gemini CLI and GitHub Copilot without a plugin: run `node install.mjs` in
`D:\claude skills\Video editing`.
