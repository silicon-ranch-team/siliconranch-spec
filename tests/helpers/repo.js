// Shared helpers for CLI integration tests: temporary folders and Git repos,
// spec files, and running the srsp command.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const CLI = path.join(ROOT, 'bin', 'srsp.js');

const created = [];
process.on('exit', () => {
  for (const dir of created) fs.rmSync(dir, { recursive: true, force: true });
});

// A temporary folder, removed when the test process exits.
function tempDir(prefix = 'srsp-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  created.push(dir);
  return dir;
}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function commitAll(repo, message) {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', message);
}

// A Git repo on `branch` with one commit, and a local identity so commits work anywhere.
function newRepo({ branch = 'development', prefix = 'srsp-repo-' } = {}) {
  const repo = tempDir(prefix);
  git(repo, 'init', '-q', '-b', branch);
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'commit.gpgsign', 'false');
  fs.writeFileSync(path.join(repo, 'README.md'), 'test\n');
  commitAll(repo, 'initial');
  return repo;
}

// Runs `srsp <args>` in `cwd`. `out` joins stdout and stderr, with Windows line endings removed.
function srsp(cwd, ...args) {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf-8' });
  const clean = (text) => (text || '').replace(/\r\n/g, '\n');
  return {
    code: result.status,
    stdout: clean(result.stdout),
    stderr: clean(result.stderr),
    out: clean(result.stdout) + clean(result.stderr),
  };
}

// Runs a Node script (for example a validator in .github/scripts/) in `cwd`.
function runScript(cwd, script, ...args) {
  const result = spawnSync(process.execPath, [path.join(ROOT, script), ...args], { cwd, encoding: 'utf-8' });
  const clean = (text) => (text || '').replace(/\r\n/g, '\n');
  return { code: result.status, out: clean(result.stdout) + clean(result.stderr) };
}

// Writes .claude/specs/<dir>/spec.md with valid frontmatter. `fields` override or add frontmatter keys.
function writeSpec(repo, name, fields = {}, { dir = name, log = [] } = {}) {
  const specDir = path.join(repo, '.claude', 'specs', dir);
  fs.mkdirSync(specDir, { recursive: true });
  const fm = {
    spec: name,
    title: name,
    author: 'engineer',
    status: 'active',
    stage: 'submitted',
    created: '2026-12-19',
    updated: '2026-12-19',
    ...fields,
  };
  const lines = ['---'];
  for (const [key, value] of Object.entries(fm)) {
    if (value !== undefined) lines.push(`${key}: ${value}`);
  }
  lines.push('---', '', `# Spec: ${name}`, '', '## Decision Log');
  for (const entry of log) lines.push(`- 2026-12-23T00:00:00Z ${entry}`);
  lines.push('');
  fs.writeFileSync(path.join(specDir, 'spec.md'), lines.join('\n'));
  return specDir;
}

function setActive(repo, name) {
  const specsDir = path.join(repo, '.claude', 'specs');
  fs.mkdirSync(specsDir, { recursive: true });
  fs.writeFileSync(path.join(specsDir, 'active-spec.txt'), name);
}

module.exports = { ROOT, CLI, tempDir, git, commitAll, newRepo, srsp, runScript, writeSpec, setActive };
