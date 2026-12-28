const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { newRepo, git } = require('./helpers/repo');

const ROOT = path.resolve(__dirname, '..');

describe('.gitignore', () => {
  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf-8');

  it('ignores session notes in .claude/sessions/ (FR25)', () => {
    assert.match(gitignore, /^\.claude\/sessions\/$/m);
  });

  it('keeps a new file in .claude/sessions/ out of git status (FR25)', () => {
    const repo = newRepo();
    fs.copyFileSync(path.join(ROOT, '.gitignore'), path.join(repo, '.gitignore'));
    fs.mkdirSync(path.join(repo, '.claude', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(repo, '.claude', 'sessions', 'ANCHOR.md'), '# notes\n');
    const status = git(repo, 'status', '--porcelain', '--untracked-files=all');
    assert.doesNotMatch(status, /\.claude\/sessions\//);
    assert.match(status, /\.gitignore/);
  });
});
