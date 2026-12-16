#!/usr/bin/env node
// Installs the skills in ../skills.
//   (no flag)        -> ~/.claude/skills            (Claude Code, all projects)
//   --project        -> ./.claude/skills            (Claude Code, current project)
//   --dir <path>     -> <path>/<skill>/SKILL.md     (any agent that reads a skills folder)
//   --agents-md      -> ./AGENTS.md                 (any agent that reads AGENTS.md: Codex, Cursor, Copilot, Gemini CLI, ...)
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const commandLineArguments = process.argv.slice(2);
const sourceSkillsDirectory = path.join(__dirname, "..", "skills");
const agentsMdStartMarker = "<!-- nightwiing-skills:start -->";
const agentsMdEndMarker = "<!-- nightwiing-skills:end -->";

const skillNames = fs
  .readdirSync(sourceSkillsDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

function readSkillWithoutFrontmatter(skillName) {
  const skillContent = fs.readFileSync(path.join(sourceSkillsDirectory, skillName, "SKILL.md"), "utf8");
  return skillContent.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
}

function installIntoAgentsMd() {
  const agentsMdPath = path.join(process.cwd(), "AGENTS.md");
  const rulesSection = [
    agentsMdStartMarker,
    "# Coding conventions (nightwiing-skills)",
    ...skillNames.map(readSkillWithoutFrontmatter),
    agentsMdEndMarker,
  ].join("\n\n");

  const existingContent = fs.existsSync(agentsMdPath) ? fs.readFileSync(agentsMdPath, "utf8") : "";
  const startIndex = existingContent.indexOf(agentsMdStartMarker);
  const endIndex = existingContent.indexOf(agentsMdEndMarker);

  const updatedContent =
    startIndex !== -1 && endIndex !== -1
      ? existingContent.slice(0, startIndex) + rulesSection + existingContent.slice(endIndex + agentsMdEndMarker.length)
      : (existingContent ? existingContent.trimEnd() + "\n\n" : "") + rulesSection + "\n";

  fs.writeFileSync(agentsMdPath, updatedContent);
  console.log(`Wrote ${skillNames.length} skills to ${agentsMdPath}`);
}

function installIntoSkillsDirectory(targetSkillsDirectory) {
  fs.mkdirSync(targetSkillsDirectory, { recursive: true });
  for (const skillName of skillNames) {
    const destination = path.join(targetSkillsDirectory, skillName);
    fs.rmSync(destination, { recursive: true, force: true });
    fs.cpSync(path.join(sourceSkillsDirectory, skillName), destination, { recursive: true });
    console.log(`✔ ${skillName}`);
  }
  console.log(`\nInstalled ${skillNames.length} skills to ${targetSkillsDirectory}`);
  console.log("Restart your agent to load them.");
}

if (commandLineArguments.includes("--agents-md")) {
  installIntoAgentsMd();
} else if (commandLineArguments.includes("--dir")) {
  const customDirectory = commandLineArguments[commandLineArguments.indexOf("--dir") + 1];
  if (!customDirectory) {
    console.error("Usage: npx nightwiing-skills@latest --dir <path>");
    process.exit(1);
  }
  installIntoSkillsDirectory(path.resolve(customDirectory.replace(/^~(?=$|\/)/, os.homedir())));
} else if (commandLineArguments.includes("--project")) {
  installIntoSkillsDirectory(path.join(process.cwd(), ".claude", "skills"));
} else {
  installIntoSkillsDirectory(path.join(os.homedir(), ".claude", "skills"));
}
