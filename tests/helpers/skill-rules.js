// Structure rules for .claude/skills/<name>/SKILL.md files.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

// Stages documented in docs/state-machine.md (the table before "Allowed Transitions").
function documentedStages(root = ROOT) {
  const text = fs.readFileSync(path.join(root, 'docs', 'state-machine.md'), 'utf-8');
  const table = text.split('## Allowed Transitions')[0];
  return new Set([...table.matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]));
}

// proposal.md, design.md, and tasks.md carry their own `stage:` value.
const ARTIFACT_STAGES = new Set(['proposal', 'design', 'tasks']);

function readSkillFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx > 0) data[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return data;
}

// `/srsp-<name>` mentions, ignoring file names such as srsp-report-<timestamp>.md.
function mentionedCommands(content) {
  return new Set([...content.matchAll(/(?<![\w.])\/(srsp-[a-z]+(?:-[a-z]+)*)(?![\w-])/g)].map((m) => m[1]));
}

// Stage values the skill sets: `stage: <x>` and "stage to `<x>`".
function mentionedStages(content) {
  const found = new Set();
  for (const m of content.matchAll(/\bstage: `?([a-z][a-z-]*)`?/g)) found.add(m[1]);
  for (const m of content.matchAll(/\bstage to `([a-z][a-z-]*)`/g)) found.add(m[1]);
  return found;
}

// Returns a list of problems for one skill; empty when it follows every rule.
function checkSkill(dirName, content, { commands, stages }) {
  const errors = [];
  const fm = readSkillFrontmatter(content);
  if (!fm) {
    errors.push(`${dirName}: missing frontmatter (--- name/description ---)`);
  } else {
    if (fm.name !== dirName) errors.push(`${dirName}: name is "${fm.name || ''}", but the folder is "${dirName}"`);
    if (!fm.description) errors.push(`${dirName}: missing description`);
  }
  for (const command of mentionedCommands(content)) {
    if (!commands.has(command)) errors.push(`${dirName}: mentions /${command}, which is not a skill`);
  }
  for (const stage of mentionedStages(content)) {
    if (!stages.has(stage) && !ARTIFACT_STAGES.has(stage)) {
      errors.push(`${dirName}: uses stage "${stage}", which is not in docs/state-machine.md`);
    }
  }
  if (/co-authored-by/i.test(content)) {
    errors.push(`${dirName}: adds a Co-Authored-By line; commits and PRs never credit Claude`);
  }
  return errors;
}

// Every skill folder in `skillsDir`, as { dirName, content }.
function loadSkills(skillsDir) {
  return fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ({ dirName: e.name, content: fs.readFileSync(path.join(skillsDir, e.name, 'SKILL.md'), 'utf-8') }));
}

module.exports = { documentedStages, mentionedCommands, mentionedStages, checkSkill, loadSkills, ARTIFACT_STAGES };
