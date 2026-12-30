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

describe('required checks guide in docs/cli.md (FR26)', () => {
  const yaml = require('js-yaml');
  const guide = fs.readFileSync(path.join(ROOT, 'docs', 'cli.md'), 'utf-8');
  const block = guide.split('<!-- required-checks:start -->')[1].split('<!-- required-checks:end -->')[0];
  const listed = [...block.matchAll(/^- `([^`]+)`$/gm)].map((m) => m[1]);

  // The check names GitHub shows: each job's name, with the test matrix filled in.
  function jobNames(file) {
    const wf = yaml.load(fs.readFileSync(path.join(ROOT, '.github', 'workflows', file), 'utf-8'));
    const names = [];
    for (const [id, job] of Object.entries(wf.jobs)) {
      const name = job.name || id;
      const matrix = job.strategy && job.strategy.matrix;
      if (!matrix) {
        names.push(name);
        continue;
      }
      for (const os of matrix.os) {
        for (const node of matrix.node) {
          names.push(name.replace('${{ matrix.os }}', os).replace('${{ matrix.node }}', node));
        }
      }
    }
    return names;
  }
  const actual = [...jobNames('validate.yml'), ...jobNames('pr-rules.yml')];

  it('lists every job of validate.yml and pr-rules.yml', () => {
    for (const name of actual) assert.ok(listed.includes(name), `guide is missing ${name}`);
  });

  it('lists no job that does not exist', () => {
    for (const name of listed) assert.ok(actual.includes(name), `guide lists ${name}, which no workflow has`);
  });
});

describe('.github/dependabot.yml (FR10)', () => {
  const yaml = require('js-yaml');
  const { checkTitle } = require('../.github/scripts/check-pr-naming');
  const config = yaml.load(fs.readFileSync(path.join(ROOT, '.github', 'dependabot.yml'), 'utf-8'));

  it('updates GitHub Actions and npm, weekly, into development', () => {
    assert.strictEqual(config.version, 2);
    assert.deepStrictEqual(config.updates.map((u) => `${u['package-ecosystem']} ${u.directory}`).sort(), ['github-actions /', 'npm /', 'npm /website']);
    for (const update of config.updates) {
      assert.strictEqual(update.schedule.interval, 'weekly');
      assert.strictEqual(update['target-branch'], 'development');
    }
  });

  it('updates the docs site packages, with all @docusaurus/* packages in one PR (docs-docusaurus FR12)', () => {
    const website = config.updates.find((u) => u.directory === '/website');
    assert.deepStrictEqual(website.groups, { docusaurus: { patterns: ['@docusaurus/*'] } });
  });

  it('gives its PRs titles that pass the naming check (FR5)', () => {
    for (const update of config.updates) {
      assert.strictEqual(update['commit-message'].prefix, 'chore');
      assert.strictEqual(update['commit-message'].include, 'scope');
    }
    for (const title of ['chore(deps): bump actions/checkout from 4 to 5', 'chore(deps-dev): bump js-yaml from 5.2.2 to 5.3.0']) {
      assert.deepStrictEqual(checkTitle(title), [], title);
    }
  });
});


