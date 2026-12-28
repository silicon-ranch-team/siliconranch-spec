const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, tempDir, srsp, runScript } = require('../helpers/repo');

function specFile(dir, name, file) {
  return path.join(dir, '.claude', 'specs', name, file);
}

describe('srsp start', () => {
  it('creates the spec files and makes the spec active', () => {
    const dir = tempDir();
    const r = srsp(dir, 'start', 'login-page');
    assert.strictEqual(r.code, 0, r.out);
    for (const file of ['spec.md', 'proposal.md', 'design.md', 'tasks.md', '.srsp-config.md']) {
      assert.ok(fs.existsSync(specFile(dir, 'login-page', file)), `missing ${file}`);
    }
    const spec = fs.readFileSync(specFile(dir, 'login-page', 'spec.md'), 'utf-8');
    assert.match(spec, /^spec: login-page$/m);
    assert.match(spec, /^title: Login Page$/m);
    assert.match(spec, /^stage: submitted$/m);
    assert.match(spec, /\[submitted\] spec submitted/);
    assert.strictEqual(fs.readFileSync(path.join(dir, '.claude', 'specs', 'active-spec.txt'), 'utf-8'), 'login-page');
  });

  it('writes a per-spec .srsp-config.md that the config check accepts with no warning (FR24)', () => {
    const dir = tempDir();
    srsp(dir, 'start', 'clean-config');
    const config = fs.readFileSync(specFile(dir, 'clean-config', '.srsp-config.md'), 'utf-8');
    assert.doesNotMatch(config, /^spec:/m);
    assert.match(config, /^- pr-target: ""$/m);

    const r = runScript(dir, '.github/scripts/validate-srsp-config.js');
    assert.strictEqual(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /unknown key/);
  });

  it('copies a template when --template is given', () => {
    const dir = tempDir();
    fs.cpSync(path.join(ROOT, '.claude', 'specs', 'templates'), path.join(dir, '.claude', 'specs', 'templates'), { recursive: true });
    const r = srsp(dir, 'start', 'fix-crash', '--template', 'bug-fix');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /from template "bug-fix"/);
    const spec = fs.readFileSync(specFile(dir, 'fix-crash', 'spec.md'), 'utf-8');
    assert.match(spec, /^spec: fix-crash$/m);
  });

  it('fails without a name', () => {
    const r = srsp(tempDir(), 'start');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Usage: srsp start <spec-name>/);
  });

  it('fails on a name that is not kebab-case or snake_case', () => {
    const r = srsp(tempDir(), 'start', 'Bad Name');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Invalid spec name/);
  });

  it('fails when the spec already exists', () => {
    const dir = tempDir();
    srsp(dir, 'start', 'twice');
    const r = srsp(dir, 'start', 'twice');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Spec already exists/);
  });

  it('fails on a template that does not exist', () => {
    const r = srsp(tempDir(), 'start', 'x', '--template', 'missing');
    assert.strictEqual(r.code, 1);
    assert.match(r.out, /Template not found: missing/);
  });
});
