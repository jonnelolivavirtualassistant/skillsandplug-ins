# Video editing skills: guide for AI agents

This folder holds 9 video-editing skills in the open Agent Skills format (`SKILL.md` + scripts).
They work in any agent that reads Agent Skills: Claude Code, OpenAI Codex, Cursor, Gemini CLI,
GitHub Copilot, Antigravity, OpenCode and others.

## If your agent loads skills by itself

Install them once with `node install.mjs` (see README.md), restart the agent, and it picks the
right skill from each description.

## If your agent does not load skills

Pick the skill from this table, open its `SKILL.md`, and follow it. Paths inside a skill are
relative to that skill's folder.

| When the user wants | Open |
|---|---|
| a 30 s property tour with room names, 16:9 and 9:16 | `01-real-estate-listing-video-with-room-titles/SKILL.md` |
| a slow, cinematic house film cut on the beat | `02-cinematic-property-film-cut-on-the-beat/SKILL.md` |
| a 1-minute fast cut from raw log + drone footage | `03-fast-cut-real-estate-film-from-log-footage/SKILL.md` |
| a talking-head reel with keywords behind the speaker | `04-luxe-talking-head-reel-keywords-behind-speaker/SKILL.md` |
| to copy a reference reel's timing and style | `05-copy-a-reference-reels-editing-style/SKILL.md` |
| a hire-me / portfolio reel with motion graphics per sentence | `06-captioned-talking-head-portfolio-reel-with-motion-graphics/SKILL.md` |
| videos of n8n workflows for LinkedIn | `07-n8n-workflow-showcase-videos-animated-from-real-workflows/SKILL.md` |
| a reference reel's look and a new brand on a finished video | `08-restyle-finished-reel-with-reference-grade-and-new-brand/SKILL.md` |
| a narrated explainer with a lip-synced cartoon presenter | `09-narrated-explainer-with-lip-synced-cartoon-presenter/SKILL.md` |

If two fit, ask the user which one. If none fits, say so and use the closest one's shared rules.

## Working rules for every skill

- Check the tools a skill needs before starting, and ask before installing anything.
- Ask before slow, paid or large steps (model downloads, matting, paid APIs, multi-GB downloads).
- Work on copies of the user's footage. Never overwrite their originals.
- Show a beat sheet or shot list before a long build, and stills before a full render.
- Never invent numbers, results or quotes. Use made-up sample data on screens and forms.
- When done, say what you checked and what you did not.
- To change a skill, edit its `SKILL.md`, then run `node validate.mjs` (it must show 0 errors).
