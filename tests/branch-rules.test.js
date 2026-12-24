const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { classifyTarget, isFinalBranch, nextPartialNumber, readPrTarget } = require('../src/branch-rules');

describe('classifyTarget', () => {
  const regular = ['development', 'develop', 'main', 'master', 'production', 'release/v1.2.3', 'release/v10.0.12'];
  const partial = ['feat/checkout', 'fix/login', 'hotfix/login', 'release/checkout', 'release/v1.2', 'staging', 'chore/ci'];

  for (const target of regular) {
    it(`treats a PR into ${target} as regular`, () => {
      assert.strictEqual(classifyTarget(target), 'regular');
    });
  }
  for (const target of partial) {
    it(`treats a PR into ${target} as partial`, () => {
      assert.strictEqual(classifyTarget(target), 'partial');
    });
  }

  it('treats a custom development branch as regular', () => {
    assert.strictEqual(classifyTarget('staging', { dev: 'staging' }), 'regular');
  });

  it('requires a target', () => {
    assert.throws(() => classifyTarget(''), /target branch is required/);
  });
});

describe('isFinalBranch', () => {
  for (const name of ['feat/checkout-api-final', 'feat/checkout_FINAL', 'fix/x-Final']) {
    it(`treats ${name} as the last partial PR`, () => assert.strictEqual(isFinalBranch(name), true));
  }
  for (const name of ['feat/finalize-checkout', 'feat/final-api', 'feat/checkout', '', undefined]) {
    it(`does not treat ${JSON.stringify(name)} as the last partial PR`, () => assert.strictEqual(isFinalBranch(name), false));
  }
});

describe('nextPartialNumber', () => {
  it('starts at 1 with no partial PR entries', () => {
    assert.strictEqual(nextPartialNumber('- 2026 [pr-created] PR opened: x'), 1);
  });
  it('counts one entry', () => {
    assert.strictEqual(nextPartialNumber('- t [pr-created] partial PR 1 opened: a'), 2);
  });
  it('counts three entries and ignores the final entry', () => {
    const log = [
      '- t [pr-created] partial PR 1 opened: a',
      '- t [implementing] partial PR 1 opened, more to come: archive at the last partial PR',
      '- t [pr-created] partial PR 2 opened: b',
      '- t [pr-created] partial PR 3 opened: c',
      '- t [done] final partial PR: 3 c',
    ].join('\n');
    // The "opened, more to come" line is the same PR, not a new one.
    assert.strictEqual(nextPartialNumber(log), 4);
  });
});

describe('readPrTarget', () => {
  function withConfig(content, fn) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-config-'));
    try {
      if (content !== null) fs.writeFileSync(path.join(dir, '.srsp-config.md'), content);
      fn(dir);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  it('reads pr-target from frontmatter', () => {
    withConfig('---\npr-target: staging\n---\n', (dir) => assert.strictEqual(readPrTarget(dir), 'staging'));
  });
  it('reads a "- pr-target:" line', () => {
    withConfig('---\nspec: x\n---\n\n- pr-target: "develop"\n', (dir) => assert.strictEqual(readPrTarget(dir), 'develop'));
  });
  it('returns empty without a config file', () => {
    withConfig(null, (dir) => assert.strictEqual(readPrTarget(dir), ''));
  });
});
