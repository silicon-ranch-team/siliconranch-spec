const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tempDir, runScript } = require('../helpers/repo');

const specs = require('../../.github/scripts/validate-specs');
const config = require('../../.github/scripts/validate-srsp-config');
const release = require('../../.github/scripts/validate-release');

const FIXTURES = path.join(__dirname, '..', 'fixtures');
const fixture = (...parts) => path.join(FIXTURES, ...parts);

describe('validate-specs.js', () => {
  it('accepts a spec with every required field', () => {
    assert.doesNotThrow(() => specs.validateSpec(fixture('specs', 'good', 'valid', 'spec.md')));
  });

  it('names the missing field', () => {
    assert.throws(() => specs.validateSpec(fixture('specs', 'bad', 'missing-title', 'spec.md')),
      /missing required frontmatter field 'title'/);
  });

  it('fails a spec with no frontmatter', () => {
    assert.throws(() => specs.validateSpec(fixture('specs', 'bad', 'no-frontmatter', 'spec.md')),
      /missing or invalid YAML frontmatter/);
  });

  it('finds Markdown files in nested folders', () => {
    const found = specs.findMarkdownFiles(fixture('specs', 'good')).map((f) => path.basename(f)).sort();
    assert.deepStrictEqual(found, ['proposal.md', 'spec.md']);
  });

  it('checks only spec.md files and counts the errors', () => {
    assert.strictEqual(specs.main(fixture('specs', 'good')), 0);
    assert.strictEqual(specs.main(fixture('specs', 'bad')), 2);
  });

  it('exits 1 from the command line when a spec is bad', () => {
    const dir = tempDir();
    fs.cpSync(fixture('specs', 'bad'), path.join(dir, '.claude', 'specs'), { recursive: true });
    const r = runScript(dir, '.github/scripts/validate-specs.js');
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /missing required frontmatter field 'title'/);
  });

  it('exits 0 from the command line when every spec is good', () => {
    const dir = tempDir();
    fs.cpSync(fixture('specs', 'good'), path.join(dir, '.claude', 'specs'), { recursive: true });
    const r = runScript(dir, '.github/scripts/validate-specs.js');
    assert.strictEqual(r.code, 0, r.out);
  });
});

describe('validate-srsp-config.js', () => {
  it('accepts known keys', () => {
    const r = config.validateConfig(fixture('configs', 'good.srsp-config.md'));
    assert.strictEqual(r.ok, true);
    assert.deepStrictEqual(r.warnings, []);
  });

  it('accepts a documentation-only file with no frontmatter', () => {
    assert.strictEqual(config.validateConfig(fixture('configs', 'docs-only.srsp-config.md')).ok, true);
  });

  it('warns on an unknown key and names it', () => {
    const r = config.validateConfig(fixture('configs', 'unknown-key.srsp-config.md'));
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.warnings.length, 1);
    assert.match(r.warnings[0], /unknown key 'spec'/);
  });

  it('fails a file that is neither frontmatter nor documentation', () => {
    const r = config.validateConfig(fixture('configs', 'no-frontmatter.srsp-config.md'));
    assert.strictEqual(r.ok, false);
    assert.match(r.errors[0], /missing YAML frontmatter/);
  });

  it('exits 1 from the command line on a bad project config', () => {
    const dir = tempDir();
    fs.copyFileSync(fixture('configs', 'no-frontmatter.srsp-config.md'), path.join(dir, '.srsp-config.md'));
    const r = runScript(dir, '.github/scripts/validate-srsp-config.js');
    assert.strictEqual(r.code, 1, r.out);
  });

  it('exits 0 with a warning from the command line on an unknown key in a spec config', () => {
    const dir = tempDir();
    const specDir = path.join(dir, '.claude', 'specs', 'x');
    fs.mkdirSync(specDir, { recursive: true });
    fs.copyFileSync(fixture('configs', 'unknown-key.srsp-config.md'), path.join(specDir, '.srsp-config.md'));
    const r = runScript(dir, '.github/scripts/validate-srsp-config.js');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /unknown key 'spec'/);
  });
});

describe('validate-release.js', () => {
  it('isSemver accepts X.Y.Z only', () => {
    assert.ok(release.isSemver('1.2.3'));
    for (const bad of ['1.2', 'v1.2.3', '1.2.3-beta', '', undefined]) assert.ok(!release.isSemver(bad), String(bad));
  });

  it('branchVersion reads release/vX.Y.Z and nothing else', () => {
    assert.strictEqual(release.branchVersion('release/v0.3.0'), '0.3.0');
    for (const bad of ['release/0.3.0', 'release/checkout', 'main', '', undefined]) {
      assert.strictEqual(release.branchVersion(bad), null, String(bad));
    }
  });

  it('hasChangelogEntry finds a version heading', () => {
    const text = fs.readFileSync(fixture('changelog', 'CHANGELOG.md'), 'utf-8');
    assert.ok(release.hasChangelogEntry(text, '1.2.3'));
    assert.ok(!release.hasChangelogEntry(text, '1.2.4'));
  });
});
