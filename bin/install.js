#!/usr/bin/env node
// Installs skills from ../skills/<category>/<skill>.
//
//   nskills [names...] [target]
//
// names: any mix of categories and skills; none means everything.
// Run with --list to see them, --help for the targets.
//
// Categories only organise this repo: agents look for skills one level deep,
// so skills are always installed as <target>/<skill>.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parseArgs } = require("node:util");

const sourceSkillsDirectory = path.join(__dirname, "..", "skills");
// Markers keep the old package name so existing AGENTS.md files are still updated in place.
const agentsMdStartMarker = "<!-- nightwiing-skills:start -->";
const agentsMdEndMarker = "<!-- nightwiing-skills:end -->";
// AGENTS.md is read in full on every task, so it only gets coding rules by default.
const agentsMdDefaultCategory = "development";

const usage = `Usage: npx nskills@latest [names...] [target]

names    categories and/or skills to install (default: all)

target   (none)         ~/.claude/skills      Claude Code, all projects
         --project      ./.claude/skills      Claude Code, this project
         --dir <path>   <path>/<skill>        any agent that reads a skills folder
         --agents-md    ./AGENTS.md           any agent that reads AGENTS.md (default: ${agentsMdDefaultCategory})

other    --list         show available categories and skills
         --help         show this help`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function listDirectories(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function loadSkills() {
  const skills = listDirectories(sourceSkillsDirectory).flatMap((category) =>
    listDirectories(path.join(sourceSkillsDirectory, category))
      .map((name) => ({ name, category, directory: path.join(sourceSkillsDirectory, category, name) }))
      .filter((skill) => fs.existsSync(path.join(skill.directory, "SKILL.md"))),
  );

  // Skills install side by side and share one namespace with categories on the command line.
  const usedNames = new Set(skills.map((skill) => skill.category));
  for (const skill of skills) {
    if (usedNames.has(skill.name)) fail(`Duplicate name "${skill.name}": skill and category names must be unique.`);
    usedNames.add(skill.name);
  }
  return skills;
}

function formatSkillList(skills) {
  const categories = [...new Set(skills.map((skill) => skill.category))];
  return categories
    .map((category) => {
      const names = skills.filter((skill) => skill.category === category).map((skill) => `  ${skill.name}`);
      return [category, ...names].join("\n");
    })
    .join("\n\n");
}

function selectSkills(skills, requestedNames) {
  if (requestedNames.length === 0) return skills;

  const unknownNames = requestedNames.filter(
    (name) => !skills.some((skill) => skill.name === name || skill.category === name),
  );
  if (unknownNames.length > 0) {
    fail(`Unknown skill or category: ${unknownNames.join(", ")}\n\nAvailable:\n\n${formatSkillList(skills)}`);
  }
  return skills.filter((skill) => requestedNames.includes(skill.name) || requestedNames.includes(skill.category));
}

function readSkillWithoutFrontmatter(skill) {
  const skillContent = fs.readFileSync(path.join(skill.directory, "SKILL.md"), "utf8");
  return skillContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
}

function installIntoAgentsMd(selectedSkills) {
  // Only SKILL.md text fits in AGENTS.md; a skill with scripts or assets would point at missing files.
  const hasOnlySkillFile = (skill) => fs.readdirSync(skill.directory).every((file) => file === "SKILL.md" || file === ".DS_Store");
  const skills = selectedSkills.filter(hasOnlySkillFile);
  for (const skill of selectedSkills) {
    if (!skills.includes(skill)) console.warn(`Skipped ${skill.name}: it needs its extra files, use --dir instead.`);
  }
  if (skills.length === 0) fail("Nothing to write to AGENTS.md.");

  const agentsMdPath = path.join(process.cwd(), "AGENTS.md");
  const rulesSection = [
    agentsMdStartMarker,
    "# Skills (nskills)",
    ...skills.map(readSkillWithoutFrontmatter),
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
  console.log(`Wrote ${skills.map((skill) => skill.name).join(", ")} to ${agentsMdPath}`);
}

function installIntoSkillsDirectory(skills, targetSkillsDirectory) {
  fs.mkdirSync(targetSkillsDirectory, { recursive: true });
  for (const skill of skills) {
    const destination = path.join(targetSkillsDirectory, skill.name);
    fs.rmSync(destination, { recursive: true, force: true });
    fs.cpSync(skill.directory, destination, { recursive: true });
    console.log(`✔ ${skill.name}`);
  }
  console.log(`\nInstalled ${skills.length} skill(s) to ${targetSkillsDirectory}`);
  console.log("Restart your agent to load them.");
}

function parseCommandLine() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        project: { type: "boolean" },
        dir: { type: "string" },
        "agents-md": { type: "boolean" },
        list: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    return fail(`${error.message}\n\n${usage}`);
  }
}

const { values: options, positionals: requestedNames } = parseCommandLine();
const targetCount = [options.project, options.dir !== undefined, options["agents-md"]].filter(Boolean).length;

if (options.help) {
  console.log(usage);
} else if (options.list) {
  console.log(formatSkillList(loadSkills()));
} else if (targetCount > 1) {
  fail("Use only one of --project, --dir and --agents-md.");
} else if (options.dir === "") {
  fail(`--dir needs a path.\n\n${usage}`);
} else if (options["agents-md"]) {
  installIntoAgentsMd(selectSkills(loadSkills(), requestedNames.length > 0 ? requestedNames : [agentsMdDefaultCategory]));
} else {
  const skills = selectSkills(loadSkills(), requestedNames);
  const targetSkillsDirectory = options.dir
    ? path.resolve(options.dir.replace(/^~(?=$|\/)/, os.homedir()))
    : path.join(options.project ? process.cwd() : os.homedir(), ".claude", "skills");
  installIntoSkillsDirectory(skills, targetSkillsDirectory);
}
