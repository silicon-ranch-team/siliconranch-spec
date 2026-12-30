const { describe, it } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, tempDir } = require('../helpers/repo');
const fs = require('fs');
const { releaseVersionFromRef, releaseVersionFromRefs, tagState, enforceMessages } = require('../../.github/scripts/release-tag');
const { backMergeTitle, backMergeBody } = require('../../.github/scripts/back-merge');
const { changelogSection } = require('../../.github/scripts/extract-changelog');

describe('releaseVersionFromRef (FR7, FR17)', () => {
  it('reads the version of a release branch', () => {
    assert.strictEqual(releaseVersionFromRef('release/v0.3.0'), '0.3.0');
    assert.strictEqual(releaseVersionFromRef('release/v10.2.33'), '10.2.33');
  });

  for (const ref of ['release/0.3.0', 'release/v0.3', 'release/v0.3.0-rc1', 'feat/release/v0.3.0', 'hotfix/v0.3.1', 'main', '', undefined]) {
    it(`returns null for ${JSON.stringify(ref)}`, () => assert.strictEqual(releaseVersionFromRef(ref), null));
  }

  it('finds the release branch among several merged PRs', () => {
    assert.strictEqual(releaseVersionFromRefs(['feat/x', 'release/v0.3.0']), '0.3.0');
    assert.strictEqual(releaseVersionFromRefs(['feat/x', 'hotfix/y']), null);
    assert.strictEqual(releaseVersionFromRefs([]), null);
  });
});

describe('tagState (FR17)', () => {
  it('is missing when the tag does not exist', () => assert.strictEqual(tagState('', 'abc'), 'missing'));
  it('matches when the tag points to the commit', () => assert.strictEqual(tagState('abc', 'abc'), 'matches'));
  it('is a conflict when the tag points elsewhere', () => assert.strictEqual(tagState('def', 'abc'), 'conflict'));
});

describe('enforceMessages (FR17)', () => {
  it('passes when the tag matches', () => assert.deepStrictEqual(enforceMessages('matches', 'v0.3.0', 'abc', 'abc'), []));

  it('gives the commands to create a missing tag', () => {
    const [message] = enforceMessages('missing', 'v0.3.0', 'abc', '');
    assert.match(message, /^Release tag rule: v0\.3\.0 is missing/);
    assert.match(message, /git tag -a v0\.3\.0 -m "Release v0\.3\.0"/);
    assert.match(message, /git push origin v0\.3\.0/);
  });

  it('names both commits on a conflict', () => {
    const [message] = enforceMessages('conflict', 'v0.3.0', 'abc', 'def');
    assert.match(message, /points to def, not the merged main commit abc/);
  });
});

describe('release-tag.js entry (FR17)', () => {
  it('stops with usage help when the mode or environment is missing', () => {
    const result = spawnSync(process.execPath, [path.join(ROOT, '.github', 'scripts', 'release-tag.js'), 'publish'], {
      encoding: 'utf-8',
      env: { ...process.env, REPO: '', COMMIT_SHA: '' },
    });
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /Usage:/);
  });
});

describe('back-merge PR text (FR7)', () => {
  it('has a title that passes the naming check', () => {
    const { checkTitle } = require('../../.github/scripts/check-pr-naming');
    assert.strictEqual(backMergeTitle('0.3.0'), 'chore(release): back-merge v0.3.0 into development');
    assert.deepStrictEqual(checkTitle(backMergeTitle('0.3.0')), []);
  });

  it('says to merge with a merge commit, and that nothing merges automatically', () => {
    const body = backMergeBody('0.3.0');
    assert.match(body, /\*\*Create a merge commit\*\*, not rebase/);
    assert.match(body, /Nothing is merged automatically/);
  });

  it('does nothing without a release version', () => {
    const result = spawnSync(process.execPath, [path.join(ROOT, '.github', 'scripts', 'back-merge.js')], {
      encoding: 'utf-8',
      env: { ...process.env, RELEASE_VERSION: '' },
    });
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Not a release merge/);
  });
});

const CHANGELOG = [
  '# Changelog',
  '',
  '## [Unreleased]',
  '- Next.',
  '',
  '## [0.3.0] - 2027-01-05',
  '',
  '### What changes for you',
  '- Node 22 or newer.',
  '',
  '## [0.2.3] - 2026-07-31',
  '- Old.',
  '',
].join('\n');

describe('changelogSection (FR8)', () => {
  it('returns the text of one version up to the next version', () => {
    assert.strictEqual(changelogSection(CHANGELOG, '0.3.0'), '### What changes for you\n- Node 22 or newer.');
  });

  it('returns the last version up to the end', () => {
    assert.strictEqual(changelogSection(CHANGELOG, '0.2.3'), '- Old.');
  });

  it('returns null when the version is missing, and does not match a longer version', () => {
    assert.strictEqual(changelogSection(CHANGELOG, '0.4.0'), null);
    assert.strictEqual(changelogSection('## [0.3.10]\n- x\n', '0.3.1'), null);
  });

  it('reads Windows line endings', () => {
    assert.strictEqual(changelogSection(CHANGELOG.replace(/\n/g, '\r\n'), '0.2.3'), '- Old.');
  });

  it('prints the section from the command line, and fails for a missing version', () => {
    const file = path.join(tempDir(), 'CHANGELOG.md');
    fs.writeFileSync(file, CHANGELOG);
    const script = path.join(ROOT, '.github', 'scripts', 'extract-changelog.js');
    const ok = spawnSync(process.execPath, [script, '0.3.0', file], { encoding: 'utf-8' });
    assert.strictEqual(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /Node 22 or newer/);
    const missing = spawnSync(process.execPath, [script, '9.9.9', file], { encoding: 'utf-8' });
    assert.strictEqual(missing.status, 1);
    assert.match(missing.stderr, /no "## \[9\.9\.9\]" section/);
  });
});

describe('hasDocsVersion (docs-docusaurus FR7)', () => {
  const { hasDocsVersion } = require('../../.github/scripts/validate-release');

  it('is true when versions.json lists the version', () => {
    assert.strictEqual(hasDocsVersion('["0.4.0", "0.3.0"]', '0.3.0'), true);
  });

  it('is false when the version is missing', () => {
    assert.strictEqual(hasDocsVersion('["0.3.0"]', '0.4.0'), false);
  });

  it('is false for invalid JSON, an empty file, or a non-array', () => {
    assert.strictEqual(hasDocsVersion('not json', '0.3.0'), false);
    assert.strictEqual(hasDocsVersion('', '0.3.0'), false);
    assert.strictEqual(hasDocsVersion('{"0.3.0": true}', '0.3.0'), false);
  });

  it('passes for this repo: website/versions.json lists the package.json version', () => {
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8')).version;
    const versions = fs.readFileSync(path.join(ROOT, 'website', 'versions.json'), 'utf-8');
    assert.strictEqual(hasDocsVersion(versions, version), true);
  });
});
