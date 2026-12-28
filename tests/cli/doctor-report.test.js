const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tempDir, srsp, writeSpec, setActive } = require('../helpers/repo');

describe('srsp doctor', () => {
  it('passes for a valid spec with the artifacts its stage needs', () => {
    const dir = tempDir();
    const specDir = writeSpec(dir, 'good', { stage: 'implementing' });
    for (const file of ['proposal.md', 'design.md', 'tasks.md']) fs.writeFileSync(path.join(specDir, file), '# x\n');
    setActive(dir, 'good');
    const r = srsp(dir, 'doctor');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Status: OK/);
  });

  it('fails with no active spec', () => {
    const r = srsp(tempDir(), 'doctor');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /No active spec/);
  });

  it('fails when the active spec has no spec.md', () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, '.claude', 'specs', 'empty'), { recursive: true });
    setActive(dir, 'empty');
    const r = srsp(dir, 'doctor');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /missing spec\.md/);
  });

  it('reports a missing field, a bad stage, and a bad status', () => {
    const dir = tempDir();
    writeSpec(dir, 'bad', { author: undefined, stage: 'flying', status: 'maybe' });
    setActive(dir, 'bad');
    const r = srsp(dir, 'doctor');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Missing required frontmatter field: author/);
    assert.match(r.out, /Invalid stage: flying/);
    assert.match(r.out, /Invalid status: maybe/);
  });

  it('reports artifacts missing for the stage', () => {
    const dir = tempDir();
    writeSpec(dir, 'early', { stage: 'proposal-approved' });
    setActive(dir, 'early');
    const r = srsp(dir, 'doctor');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Missing required artifact for stage proposal-approved: design\.md/);
  });
});

describe('srsp report', () => {
  it('prints a row per spec, including archived specs', () => {
    const dir = tempDir();
    writeSpec(dir, 'live', { 'stage-changed-at': new Date().toISOString() });
    writeSpec(dir, 'old', { status: 'archived', stage: 'archived' }, { dir: 'archive/old' });
    const r = srsp(dir, 'report');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /SRSP Spec Health Report \(stale threshold: 14 days\)/);
    assert.match(r.out, /\| live \| live \| active \| submitted \|/);
    assert.match(r.out, /\| old \| old \| archived \| archived \|/);
    assert.doesNotMatch(r.out, /Stale specs:/);
  });

  it('lists active specs past the stale threshold', () => {
    const dir = tempDir();
    writeSpec(dir, 'slow', { 'stage-changed-at': '2020-01-01T00:00:00Z' });
    const r = srsp(dir, 'report');
    assert.match(r.out, /Stale specs:/);
    assert.match(r.out, /\| slow \| submitted \| \d+ \| \/srsp-resume or \/srsp-archive \|/);
  });

  it('uses stale-days from .srsp-config.md', () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, '.srsp-config.md'), '---\nstale-days: 99999\n---\n');
    writeSpec(dir, 'slow', { 'stage-changed-at': '2020-01-01T00:00:00Z' });
    const r = srsp(dir, 'report');
    assert.match(r.out, /stale threshold: 99999 days/);
    assert.doesNotMatch(r.out, /Stale specs:/);
  });

  it('shows only active specs with the active scope', () => {
    const dir = tempDir();
    writeSpec(dir, 'live');
    writeSpec(dir, 'gone', { status: 'cancelled', stage: 'cancelled' });
    const r = srsp(dir, 'report', 'active');
    assert.match(r.out, /\| live \|/);
    assert.doesNotMatch(r.out, /\| gone \|/);
  });

  it('prints only the header when there are no specs', () => {
    const r = srsp(tempDir(), 'report');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /\| Spec \| Title \|/);
    assert.doesNotMatch(r.out, /\| \w[\w-]* \| \w[\w-]* \| active/);
  });
});
