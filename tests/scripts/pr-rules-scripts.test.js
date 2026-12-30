const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, newRepo, git, commitAll } = require('../helpers/repo');
const { findWatermarks } = require('../../.github/scripts/check-watermark');
const { checkBranch, checkTitle, BRANCH_PREFIXES } = require('../../.github/scripts/check-pr-naming');
const {
  needsChangelog,
  unreleasedLines,
  addedUnreleasedLines,
  checkChangelog,
} = require('../../.github/scripts/check-changelog');

// Runs a .github/scripts/ entry in `cwd` with extra environment variables.
function run(cwd, script, env) {
  const result = spawnSync(process.execPath, [path.join(ROOT, '.github', 'scripts', script)], {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, ...env },
  });
  return { code: result.status, out: (result.stdout || '') + (result.stderr || '') };
}

// A repo on a PR branch, with origin/development pointing at the base commit.
function prRepo(branch) {
  const repo = newRepo({ branch: 'development' });
  git(repo, 'update-ref', 'refs/remotes/origin/development', 'HEAD');
  git(repo, 'switch', '-q', '-c', branch);
  return repo;
}

// Built at run time so this file itself never holds a watermark line.
const COAUTHOR = ['Co-Authored', 'By: Claude <noreply@anthropic.com>'].join('-');
const GENERATED = '🤖 Generated with [Claude ' + 'Code](https://claude.com/claude-code)';

describe('findWatermarks (FR4)', () => {
  it('finds a co-author line in a commit message', () => {
    const hits = findWatermarks([{ source: 'commit abc1234', text: `feat: x\n\n${COAUTHOR}` }]);
    assert.deepStrictEqual(hits, [{ source: 'commit abc1234', line: COAUTHOR }]);
  });

  it('finds a "Generated with Claude Code" line in the PR description', () => {
    const hits = findWatermarks([{ source: 'PR description', text: `Summary\n\n${GENERATED}\n` }]);
    assert.strictEqual(hits.length, 1);
    assert.strictEqual(hits[0].source, 'PR description');
  });

  it('ignores case', () => {
    assert.strictEqual(findWatermarks([{ source: 'x', text: COAUTHOR.toLowerCase() }]).length, 1);
    assert.strictEqual(findWatermarks([{ source: 'x', text: 'generated with claude ' + 'code' }]).length, 1);
  });

  it('passes clean text, including other co-authors and an empty description', () => {
    const texts = [
      { source: 'commit a', text: 'fix: y\n\nCo-Authored-By: Dana <dana@example.com>' },
      { source: 'PR description', text: 'We use Claude for drafts.' },
      { source: 'PR description', text: null },
    ];
    assert.deepStrictEqual(findWatermarks(texts), []);
  });
});

describe('check-watermark.js on a repo (FR4)', () => {
  it('fails when one of the PR commits has a co-author line, and names the commit', () => {
    const repo = prRepo('feat/x');
    fs.writeFileSync(path.join(repo, 'a.txt'), 'a\n');
    commitAll(repo, `feat: add a\n\n${COAUTHOR}`);
    const result = run(repo, 'check-watermark.js', { BASE_REF: 'development', PR_BODY: 'clean' });
    assert.strictEqual(result.code, 1, result.out);
    assert.match(result.out, /No-watermark rule: commit [0-9a-f]+ has/);
    assert.match(result.out, /Fix:/);
  });

  it('fails on the PR description', () => {
    const repo = prRepo('feat/x');
    const result = run(repo, 'check-watermark.js', { BASE_REF: 'development', PR_BODY: GENERATED });
    assert.strictEqual(result.code, 1, result.out);
    assert.match(result.out, /PR description has/);
  });

  it('passes a clean PR, and does not check commits already on the base', () => {
    const repo = newRepo({ branch: 'development' });
    fs.writeFileSync(path.join(repo, 'old.txt'), 'old\n');
    commitAll(repo, `chore: old\n\n${COAUTHOR}`);
    git(repo, 'update-ref', 'refs/remotes/origin/development', 'HEAD');
    git(repo, 'switch', '-q', '-c', 'feat/x');
    fs.writeFileSync(path.join(repo, 'b.txt'), 'b\n');
    commitAll(repo, 'feat: add b');
    const result = run(repo, 'check-watermark.js', { BASE_REF: 'development', PR_BODY: '' });
    assert.strictEqual(result.code, 0, result.out);
  });
});

describe('checkBranch (FR5)', () => {
  for (const prefix of BRANCH_PREFIXES) {
    it(`allows ${prefix}<name>`, () => assert.deepStrictEqual(checkBranch(`${prefix}thing`), []));
  }
  for (const name of ['main', 'dependabot/npm_and_yarn/js-yaml-5.3.0', 'patch-1', 'patch-12']) {
    it(`allows ${name}`, () => assert.deepStrictEqual(checkBranch(name), []));
  }
  for (const name of ['my-stuff', 'feat/', 'Feature/x', 'development', 'features/x', '', 'patch-x', 'patch-', 'patch-1-x']) {
    it(`rejects ${JSON.stringify(name)} with a message naming the rule`, () => {
      const errors = checkBranch(name);
      assert.strictEqual(errors.length, 1);
      assert.match(errors[0], /^Branch name rule:/);
      assert.match(errors[0], /Fix:/);
    });
  }
});

describe('checkTitle (FR5)', () => {
  for (const title of [
    'feat(ci-hardening): add PR rules',
    'fix: handle empty spec',
    'chore(release): back-merge v0.3.0 into development',
    'feat(srsp-apply)!: drop Node 20',
    'docs(cli/guide): required checks',
  ]) {
    it(`allows "${title}"`, () => assert.deepStrictEqual(checkTitle(title), []));
  }
  for (const title of ['Add PR rules', 'feat add rules', 'feat(): x', 'Feat: x', 'feat(Scope): x', 'feat:', '']) {
    it(`rejects "${title}" with a message naming the rule`, () => {
      const errors = checkTitle(title);
      assert.strictEqual(errors.length, 1);
      assert.match(errors[0], /^PR title rule:/);
      assert.match(errors[0], /Fix:/);
    });
  }
});

describe('check-pr-naming.js (FR5)', () => {
  it('fails a bad branch and a bad title, with one message each', () => {
    const result = run(ROOT, 'check-pr-naming.js', { HEAD_REF: 'my-stuff', PR_TITLE: 'Add stuff' });
    assert.strictEqual(result.code, 1);
    assert.match(result.out, /Branch name rule/);
    assert.match(result.out, /PR title rule/);
  });

  it('passes a good branch and title', () => {
    const result = run(ROOT, 'check-pr-naming.js', { HEAD_REF: 'feat/ci-hardening-rules', PR_TITLE: 'ci(ci-hardening): add PR rules' });
    assert.strictEqual(result.code, 0, result.out);
  });
});

const BASE_CHANGELOG = '# Changelog\n\n## [Unreleased]\n\n### Added\n- Old line.\n\n## [0.2.3] - 2026-07-31\n- Released.\n';
const withUnreleased = (line) => BASE_CHANGELOG.replace('- Old line.\n', `- Old line.\n${line}\n`);

describe('changelog helpers (FR16)', () => {
  it('needs a changelog line only for src/, bin/, and .claude/skills/ changes', () => {
    assert.strictEqual(needsChangelog(['src/cli.js']), true);
    assert.strictEqual(needsChangelog(['bin/srsp.js']), true);
    assert.strictEqual(needsChangelog(['.claude/skills/srsp-apply/SKILL.md']), true);
    assert.strictEqual(needsChangelog(['docs/cli.md', 'tests/a.test.js', '.github/workflows/x.yml', '.claude/specs/a/spec.md']), false);
  });

  it('reads the Unreleased section up to the next version heading', () => {
    assert.deepStrictEqual(unreleasedLines(BASE_CHANGELOG), ['### Added', '- Old line.']);
    assert.deepStrictEqual(unreleasedLines('# Changelog\n## [0.1.0]\n- x\n'), []);
  });

  it('counts only new lines inside Unreleased', () => {
    assert.strictEqual(addedUnreleasedLines(BASE_CHANGELOG, withUnreleased('- New line.')), 1);
    assert.strictEqual(addedUnreleasedLines(BASE_CHANGELOG, BASE_CHANGELOG.replace('- Released.', '- Released.\n- Late fix.')), 0);
    assert.strictEqual(addedUnreleasedLines(BASE_CHANGELOG, BASE_CHANGELOG), 0);
  });
});

describe('checkChangelog (FR16)', () => {
  const src = ['src/cli.js'];

  it('fails a src/ change without an Unreleased line, naming the rule and the fix', () => {
    const errors = checkChangelog({ changedFiles: src, baseChangelog: BASE_CHANGELOG, headChangelog: BASE_CHANGELOG });
    assert.strictEqual(errors.length, 1);
    assert.match(errors[0], /^Changelog rule:/);
    assert.match(errors[0], /no-changelog/);
  });

  it('passes a src/ change with an Unreleased line', () => {
    assert.deepStrictEqual(checkChangelog({ changedFiles: src, baseChangelog: BASE_CHANGELOG, headChangelog: withUnreleased('- New.') }), []);
  });

  it('passes with the no-changelog label', () => {
    assert.deepStrictEqual(checkChangelog({ changedFiles: src, baseChangelog: BASE_CHANGELOG, headChangelog: BASE_CHANGELOG, labels: ['ci', 'no-changelog'] }), []);
  });

  it('passes a docs-only change', () => {
    assert.deepStrictEqual(checkChangelog({ changedFiles: ['docs/cli.md'], baseChangelog: BASE_CHANGELOG, headChangelog: BASE_CHANGELOG }), []);
  });

  it('skips release PRs and the back-merge PR from main', () => {
    for (const headRef of ['release/v0.3.0', 'main']) {
      assert.deepStrictEqual(checkChangelog({ changedFiles: src, baseChangelog: BASE_CHANGELOG, headChangelog: BASE_CHANGELOG, headRef }), [], headRef);
    }
    assert.strictEqual(checkChangelog({ changedFiles: src, baseChangelog: BASE_CHANGELOG, headChangelog: BASE_CHANGELOG, headRef: 'release/next' }).length, 1);
  });
});

describe('check-changelog.js on a repo (FR16)', () => {
  function repoWithSrcChange(changelogLine) {
    const repo = newRepo({ branch: 'development' });
    fs.writeFileSync(path.join(repo, 'CHANGELOG.md'), BASE_CHANGELOG);
    commitAll(repo, 'chore: changelog');
    git(repo, 'update-ref', 'refs/remotes/origin/development', 'HEAD');
    git(repo, 'switch', '-q', '-c', 'feat/x');
    fs.mkdirSync(path.join(repo, 'src'));
    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'module.exports = 1;\n');
    if (changelogLine) fs.writeFileSync(path.join(repo, 'CHANGELOG.md'), withUnreleased(changelogLine));
    commitAll(repo, 'feat: add a');
    return repo;
  }

  it('fails without a line', () => {
    const result = run(repoWithSrcChange(null), 'check-changelog.js', { BASE_REF: 'development', HEAD_REF: 'feat/x', PR_LABELS: '' });
    assert.strictEqual(result.code, 1, result.out);
    assert.match(result.out, /Changelog rule/);
  });

  it('passes with a line, and with the label', () => {
    const withLine = run(repoWithSrcChange('- Adds a.'), 'check-changelog.js', { BASE_REF: 'development', HEAD_REF: 'feat/x' });
    assert.strictEqual(withLine.code, 0, withLine.out);
    const labeled = run(repoWithSrcChange(null), 'check-changelog.js', { BASE_REF: 'development', HEAD_REF: 'feat/x', PR_LABELS: 'no-changelog' });
    assert.strictEqual(labeled.code, 0, labeled.out);
  });
});
