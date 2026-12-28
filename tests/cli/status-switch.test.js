const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tempDir, srsp, writeSpec, setActive } = require('../helpers/repo');

describe('srsp status', () => {
  it('says there are no specs when .claude/specs is missing', () => {
    const r = srsp(tempDir(), 'status');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /No specs found/);
  });

  it('lists specs, marks the active one, and skips archive and templates', () => {
    const dir = tempDir();
    writeSpec(dir, 'one', { stage: 'implementing' });
    writeSpec(dir, 'two');
    writeSpec(dir, 'old', { status: 'archived', stage: 'archived' }, { dir: 'archive/old' });
    writeSpec(dir, 'tpl', {}, { dir: 'templates/tpl' });
    setActive(dir, 'one');

    const r = srsp(dir, 'status');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Active spec: one/);
    assert.match(r.out, /\| \* one \| one \| implementing \| active \|/);
    assert.match(r.out, /\| two \| two \| submitted \| active \|/);
    assert.doesNotMatch(r.out, /\| old \|/);
    assert.doesNotMatch(r.out, /\| tpl \|/);
  });

  it('shows (none) when no spec is active', () => {
    const dir = tempDir();
    writeSpec(dir, 'one');
    const r = srsp(dir, 'status');
    assert.match(r.out, /Active spec: \(none\)/);
  });
});

describe('srsp switch', () => {
  it('switches the active spec', () => {
    const dir = tempDir();
    writeSpec(dir, 'one');
    writeSpec(dir, 'two');
    setActive(dir, 'one');
    const r = srsp(dir, 'switch', 'two');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Active spec switched to: two/);
    assert.strictEqual(fs.readFileSync(path.join(dir, '.claude', 'specs', 'active-spec.txt'), 'utf-8'), 'two');
  });

  it('fails without a name', () => {
    const r = srsp(tempDir(), 'switch');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Usage: srsp switch <spec-name>/);
  });

  it('fails on a spec that does not exist', () => {
    const dir = tempDir();
    writeSpec(dir, 'one');
    const r = srsp(dir, 'switch', 'ghost');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Spec not found: ghost/);
  });
});
