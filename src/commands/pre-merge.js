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
  for (const file of output.split(/\r?\n/)) {
    const parts = file.split('/');
    // .claude/specs/<name>/<file>
    if (parts.length >= 4 && !SKIPPED_DIRS.has(parts[2])) names.add(parts[2]);
  }
  return [...names].sort();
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
  const names = changedSpecNames(baseRef, cwd);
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
      blocking.push({ name, stage: fm.stage });
      console.log(`- ${name}: in progress (stage: ${fm.stage})`);
    } else {
      console.log(`- ${name}: OK (status: ${fm.status || 'unknown'}, stage: ${fm.stage || 'unknown'})`);
    }
  }

  if (names.length === 0) {
    console.log(`No spec changes compared with ${baseRef}.`);
  }

  if (blocking.length > 0) {
    console.error();
    console.error(`Not ready to merge into ${options.base}:`);
    for (const b of blocking) {
      console.error(`  - Spec "${b.name}" is still in progress (stage: ${b.stage}).`);
    }
    console.error('Archive each spec on this branch with /srsp-archive, commit and push the change, then run this check again.');
    process.exit(1);
  }

  console.log(`Ready to merge into ${options.base}.`);
}

module.exports = { preMerge, IN_PROGRESS_STAGES };
