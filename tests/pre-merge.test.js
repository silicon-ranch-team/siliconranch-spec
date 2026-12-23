const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const CLI = path.resolve(__dirname, '..', 'bin', 'srsp.js');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function srsp(cwd, ...args) {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf-8' });
  return { code: result.status, out: result.stdout + result.stderr };
}

function writeSpec(repo, name, { status = 'active', stage = 'submitted' } = {}, dir = name) {
  const specDir = path.join(repo, '.claude', 'specs', dir);
  fs.mkdirSync(specDir, { recursive: true });
  fs.writeFileSync(path.join(specDir, 'spec.md'), [
    '---',
    `spec: ${name}`,
    `title: ${name}`,
    'author: engineer',
    `status: ${status}`,
    `stage: ${stage}`,
    'created: 2026-12-19',
    'updated: 2026-12-19',
    'trace:',
    '  stage: not-a-real-stage',
    '---',
    '',
    `# Spec: ${name}`,
    '',
  ].join('\n'));
}

function commitAll(repo, message) {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', message);
}

function newRepo() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-pre-merge-'));
  git(repo, 'init', '-q', '-b', 'development');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'commit.gpgsign', 'false');
  fs.writeFileSync(path.join(repo, 'README.md'), 'test\n');
  commitAll(repo, 'initial');
  git(repo, 'switch', '-q', '-c', 'feature/x');
  return repo;
}

describe('srsp pre-merge', () => {
  let repo;
  beforeEach(() => { repo = newRepo(); });
  afterEach(() => { fs.rmSync(repo, { recursive: true, force: true }); });

  it('passes when no spec changed', () => {
    fs.writeFileSync(path.join(repo, 'code.js'), '// change\n');
    commitAll(repo, 'code');
    const r = srsp(repo, 'pre-merge');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /No spec changes/);
  });

  for (const stage of ['implementing', 'verified', 'review-approved', 'committed', 'pr-created', 'applied']) {
    it(`fails for an active spec at stage ${stage}`, () => {
      writeSpec(repo, 'login', { stage });
      commitAll(repo, 'spec');
      const r = srsp(repo, 'pre-merge');
      assert.strictEqual(r.code, 1, r.out);
      assert.match(r.out, /Spec "login" is still in progress/);
      assert.match(r.out, /\/srsp-archive/);
    });
  }

  it('passes for a draft spec', () => {
    writeSpec(repo, 'login', { stage: 'proposal-draft' });
    commitAll(repo, 'spec');
    const r = srsp(repo, 'pre-merge');
    assert.strictEqual(r.code, 0, r.out);
  });

  it('passes for done and cancelled specs', () => {
    writeSpec(repo, 'a', { status: 'done', stage: 'done' });
    writeSpec(repo, 'b', { status: 'cancelled', stage: 'cancelled' });
    commitAll(repo, 'specs');
    const r = srsp(repo, 'pre-merge');
    assert.strictEqual(r.code, 0, r.out);
  });

  it('passes once the spec is archived on the branch', () => {
    writeSpec(repo, 'login', { stage: 'pr-created' });
    commitAll(repo, 'spec');
    assert.strictEqual(srsp(repo, 'pre-merge').code, 1);

    const archiveDir = path.join(repo, '.claude', 'specs', 'archive');
    fs.mkdirSync(archiveDir, { recursive: true });
    git(repo, 'mv', '.claude/specs/login', '.claude/specs/archive/login');
    writeSpec(repo, 'login', { status: 'archived', stage: 'archived' }, 'archive/login');
    commitAll(repo, 'archive');

    const r = srsp(repo, 'pre-merge');
    assert.strictEqual(r.code, 0, r.out);
  });

  it('ignores specs named with --ignore', () => {
    writeSpec(repo, 'example', { stage: 'review-approved' });
    writeSpec(repo, 'other', { stage: 'applied' });
    commitAll(repo, 'specs');
    assert.strictEqual(srsp(repo, 'pre-merge', '--ignore', 'example').code, 1);
    const r = srsp(repo, 'pre-merge', '--ignore', 'example,other');
    assert.strictEqual(r.code, 0, r.out);
  });

  it('uses origin/<base> when the local base branch is missing', () => {
    writeSpec(repo, 'login', { stage: 'applied' });
    commitAll(repo, 'spec');
    const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-bare-'));
    try {
      git(bare, 'init', '-q', '--bare');
      git(repo, 'remote', 'add', 'origin', bare);
      git(repo, 'push', '-q', 'origin', 'development');
      git(repo, 'fetch', '-q', 'origin');
      git(repo, 'branch', '-D', 'development');
      const r = srsp(repo, 'pre-merge', '--base', 'development');
      assert.strictEqual(r.code, 1, r.out);
      assert.match(r.out, /still in progress/);
    } finally {
      fs.rmSync(bare, { recursive: true, force: true });
    }
  });

  it('fails with a clear message when the base branch does not exist', () => {
    const r = srsp(repo, 'pre-merge', '--base', 'nope');
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /Base branch not found: nope/);
  });

  it('rejects unknown options', () => {
    const r = srsp(repo, 'pre-merge', '--wat');
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /Unknown option: --wat/);
  });
});

describe('srsp doctor', () => {
  it('explains when no spec is active after archiving', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-doctor-'));
    try {
      fs.mkdirSync(path.join(dir, '.claude', 'specs'), { recursive: true });
      fs.writeFileSync(path.join(dir, '.claude', 'specs', 'active-spec.txt'), '\n');
      const r = srsp(dir, 'doctor');
      assert.strictEqual(r.code, 1, r.out);
      assert.match(r.out, /No active spec/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
