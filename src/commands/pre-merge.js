const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// Stages where implementation has started but the spec is not finished yet.
const IN_PROGRESS_STAGES = new Set([
  'implementing', 'verified', 'review-approved', 'committed', 'pr-created', 'applied',
]);

const SKIPPED_DIRS = new Set(['archive', 'templates']);

function readFrontmatter(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    // Skip indented lines that belong to a nested block (e.g. trace:).
    if (!line || line[0] === ' ' || line[0] === '\t') continue;
    const idx = line.indexOf(':');
    if (idx > 0) {
      let value = line.slice(idx + 1).trim();
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      data[line.slice(0, idx).trim()] = value;
    }
  }
  return data;
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function resolveBase(base, cwd) {
  for (const ref of [base, `origin/${base}`]) {
    try {
      git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], cwd);
      return ref;
    } catch (err) {
      // Try the next candidate.
    }
  }
  return null;
}

function parseArgs(args) {
  let base = 'development';
  const ignore = new Set();
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--base') {
      base = args[++i];
    } else if (args[i] === '--ignore') {
      for (const name of (args[++i] || '').split(',')) {
        if (name.trim()) ignore.add(name.trim());
      }
    } else {
      throw new Error(`Unknown option: ${args[i]}\nUsage: srsp pre-merge [--base <branch>] [--ignore <spec>[,<spec>]]`);
    }
  }
  if (!base) throw new Error('Missing value for --base.');
  return { base, ignore };
}

function changedSpecNames(baseRef, cwd) {
  const output = git(['diff', '--name-only', `${baseRef}...HEAD`, '--', '.claude/specs'], cwd);
  const names = new Set();
  const archived = new Set();
  for (const file of output.split(/\r?\n/)) {
    const parts = file.split('/');
    // .claude/specs/archive/<name>/<file>
    if (parts.length >= 5 && parts[2] === 'archive') archived.add(parts[3]);
    // .claude/specs/<name>/<file>
    else if (parts.length >= 4 && !SKIPPED_DIRS.has(parts[2])) names.add(parts[2]);
  }
  return { names: [...names].sort(), archived: [...archived].sort() };
}

// An archived spec must have a [done] Decision Log entry before its last
// [archived] entry: a spec is Done first, then Archived.
function doneBeforeArchived(specMd) {
  const lines = fs.readFileSync(specMd, 'utf-8').split(/\r?\n/);
  const isEntry = (line, tag) => new RegExp(`^\\s*-\\s+\\S+\\s+\\[${tag}\\]`).test(line);
  let lastArchived = -1;
  lines.forEach((line, i) => { if (isEntry(line, 'archived')) lastArchived = i; });
  if (lastArchived < 0) return false;
  return lines.slice(0, lastArchived).some((line) => isEntry(line, 'done'));
}

function checkArchived(name, cwd) {
  const specMd = path.join(cwd, '.claude', 'specs', 'archive', name, 'spec.md');
  if (!fs.existsSync(specMd)) return null;
  const fm = readFrontmatter(specMd);
  if (fm.status === 'cancelled') {
    return 'is cancelled but was moved to archive/. Cancelled specs stay in .claude/specs/.';
  }
  if (!doneBeforeArchived(specMd)) {
    return 'was archived without being Done first. Mark it Done, then Archive it, with /srsp-archive.';
  }
  return '';
}

function preMerge(args, { cwd }) {
  let options;
  try {
    options = parseArgs(args);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const baseRef = resolveBase(options.base, cwd);
  if (!baseRef) {
    console.error(`Base branch not found: ${options.base} (also tried origin/${options.base}).`);
    console.error('Fetch it first, for example: git fetch origin ' + options.base);
    process.exit(1);
  }

  const blocking = [];
  const { names, archived } = changedSpecNames(baseRef, cwd);
  for (const name of names) {
    if (options.ignore.has(name)) {
      console.log(`- ${name}: ignored`);
      continue;
    }
    const specMd = path.join(cwd, '.claude', 'specs', name, 'spec.md');
    if (!fs.existsSync(specMd)) {
      console.log(`- ${name}: moved or removed on this branch`);
      continue;
    }
    const fm = readFrontmatter(specMd);
    if (fm.status === 'active' && IN_PROGRESS_STAGES.has(fm.stage)) {
      blocking.push({ name, reason: `is still in progress (stage: ${fm.stage}).` });
      console.log(`- ${name}: in progress (stage: ${fm.stage})`);
    } else if (fm.status === 'done') {
      blocking.push({ name, reason: 'is Done but not archived. A spec is finished only once it is archived.' });
      console.log(`- ${name}: done but not archived`);
    } else {
      console.log(`- ${name}: OK (status: ${fm.status || 'unknown'}, stage: ${fm.stage || 'unknown'})`);
    }
  }

  for (const name of archived) {
    if (options.ignore.has(name)) continue;
    const problem = checkArchived(name, cwd);
    if (problem === null) continue;
    if (problem) {
      blocking.push({ name, reason: problem });
      console.log(`- ${name}: archive problem`);
    } else {
      console.log(`- ${name}: archived (done first)`);
    }
  }

  if (names.length === 0 && archived.length === 0) {
    console.log(`No spec changes compared with ${baseRef}.`);
  }

  if (blocking.length > 0) {
    console.error();
    console.error(`Not ready to merge into ${options.base}:`);
    for (const b of blocking) {
      console.error(`  - Spec "${b.name}" ${b.reason}`);
    }
    console.error('Archive each spec on this branch with /srsp-archive, commit and push the change, then run this check again.');
    process.exit(1);
  }

  console.log(`Ready to merge into ${options.base}.`);
}

module.exports = { preMerge, IN_PROGRESS_STAGES, doneBeforeArchived, parseArgs, readFrontmatter };
