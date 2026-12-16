# nightwiing-skills

Coding skills for Claude Code and other AI agents: `general`, `js-ts`, `tailwind`, `vue-nuxt`.

## 1. Install

```bash
npx nightwiing-skills@latest
```

This copies the skills to `~/.claude/skills` (available in every project). To install them only for the current project (`./.claude/skills`), run:

```bash
npx nightwiing-skills@latest --project
```

Restart Claude Code after installing. Run the same command again any time to get the latest version.

### Use with any other agent (Codex, Cursor, Copilot, Gemini CLI, …)

Most agents read an `AGENTS.md` file in the project root. Run this inside your project to add all the skills to it (existing content is kept; re-running updates the section instead of duplicating it):

```bash
npx nightwiing-skills@latest --agents-md
```

If your agent loads skills from a folder, copy them there instead:

```bash
npx nightwiing-skills@latest --dir ~/.codex/skills
```

## 2. After updating the skills — publish

Edit the files in `skills/<name>/SKILL.md`, then from this folder run:

```bash
npm version patch   # bumps the version (1.0.0 -> 1.0.1)
npm publish
```

Run `npm login` once before your first publish. Users get the update by re-running `npx nightwiing-skills@latest`.
