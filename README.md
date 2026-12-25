# nightwiing-skills

My personal skills for Claude Code and other AI agents, grouped by category.

| Category | Skills |
| --- | --- |
| `development` | `general-frontend`, `js-ts`, `tailwind`, `vue-nuxt` |
| `video` | `card-stack-travel-reel`, `chalkboard-video` |

## 1. Install

```bash
npx nightwiing-skills@latest                      # everything
npx nightwiing-skills@latest development          # one category
npx nightwiing-skills@latest tailwind             # one skill
npx nightwiing-skills@latest tailwind js-ts       # any mix of skills and categories
npx nightwiing-skills@latest --list               # see what's available
```

This copies the skills to `~/.claude/skills` (available in every project). Add `--project` to install them only for the current project (`./.claude/skills`):

```bash
npx nightwiing-skills@latest development --project
```

Restart Claude Code after installing. Run the same command again any time to get the latest version.

`card-stack-travel-reel` is Claude-specific: it was created in Claude chat and may not work with other agents. It needs Python 3 and [ffmpeg](https://ffmpeg.org).

`chalkboard-video` needs Node 20+ and Google Chrome or Edge. It installs everything else, including ffmpeg, on first use.

### Use with any other agent (Codex, Cursor, Copilot, Gemini CLI, …)

If your agent loads skills from a folder, copy them there:

```bash
npx nightwiing-skills@latest development --dir ~/.codex/skills
```

Otherwise, most agents read an `AGENTS.md` file in the project root. Run this inside your project to add the skills to it:

```bash
npx nightwiing-skills@latest --agents-md              # the development category
npx nightwiing-skills@latest tailwind --agents-md     # only what you name
```

Existing content is kept. Re-running replaces the skills section with the new selection. Skills that ship scripts or other files are skipped here; use `--dir` for those.

## 2. Add a skill

Create `skills/<category>/<skill-name>/SKILL.md`, with any scripts or assets next to it. A new category is just a new folder; the installer picks it up automatically.

- Skill and category names must be unique across the repo, because skills are installed side by side without the category folder.
- `name` in the `SKILL.md` frontmatter should match the folder name.
- Add the skill to the table above.

## 3. Publish

```bash
npm version minor   # new skills; use patch for small edits
npm publish
```

Run `npm login` once before your first publish. Users get the update by re-running the install command.
