const fs = require('fs');
const path = require('path');

// Branches that never receive partial PRs. A PR into one of them is regular.
const DEVELOPMENT_BRANCHES = ['development', 'develop'];
const PRODUCTION_BRANCHES = ['main', 'master', 'production'];
const RELEASE_BRANCH_RE = /^release\/v\d+\.\d+\.\d+$/;

// A source branch ending in -final or _final marks the last partial PR.
const FINAL_BRANCH_RE = /[-_]final$/i;

function isReleaseBranch(branch) {
  return RELEASE_BRANCH_RE.test(branch);
}

// Returns 'regular' when the target is the development, production, or a
// release branch; any other target is a parent branch, so the PR is 'partial'.
function classifyTarget(target, { dev } = {}) {
  if (!target) throw new Error('A target branch is required.');
  const devBranches = dev ? [dev, ...DEVELOPMENT_BRANCHES] : DEVELOPMENT_BRANCHES;
  if (devBranches.includes(target)) return 'regular';
  if (PRODUCTION_BRANCHES.includes(target)) return 'regular';
  if (isReleaseBranch(target)) return 'regular';
  return 'partial';
}

function isFinalBranch(source) {
  return Boolean(source) && FINAL_BRANCH_RE.test(source);
}

// Next partial PR number: the "[pr-created] partial PR <n> opened: <url>"
// entries already logged, plus 1. Other lines that mention the same PR
// (such as "opened, more to come") are not counted.
function nextPartialNumber(decisionLog) {
  const matches = (decisionLog || '').match(/\[pr-created\] partial PR \d+ opened:/g);
  return (matches ? matches.length : 0) + 1;
}

// Reads pr-target from .srsp-config.md: frontmatter first, then a
// "- pr-target: value" line (the format `srsp start` writes).
function readPrTarget(cwd) {
  const configPath = path.join(cwd, '.srsp-config.md');
  if (!fs.existsSync(configPath)) return '';
  const content = fs.readFileSync(configPath, 'utf-8');
  const unquote = (v) => v.trim().replace(/^["']|["']$/g, '');

  const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) {
    const line = fm[1].split(/\r?\n/).find((l) => /^pr-target\s*:/.test(l));
    if (line) return unquote(line.slice(line.indexOf(':') + 1));
  }
  const bullet = content.match(/^-\s*pr-target\s*:\s*(.*)$/m);
  return bullet ? unquote(bullet[1]) : '';
}

module.exports = {
  DEVELOPMENT_BRANCHES,
  PRODUCTION_BRANCHES,
  classifyTarget,
  isFinalBranch,
  isReleaseBranch,
  nextPartialNumber,
  readPrTarget,
};
