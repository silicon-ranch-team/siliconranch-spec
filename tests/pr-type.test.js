const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const CLI = path.resolve(__dirname, '..', 'bin', 'srsp.js');

function srsp(cwd, ...args) {
  const result = spawnSync(process.execPath, [CLI, 'pr-type', ...args], { cwd, encoding: 'utf-8' });
  return { code: result.status, out: (result.stdout + result.stderr).trim() };
}

describe('srsp pr-type', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-pr-type-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));

  for (const target of ['development', 'main', 'release/v1.2.3']) {
    it(`prints regular for ${target}`, () => {
      const r = srsp(dir, target, '--source', 'feat/x-final');
      assert.strictEqual(r.code, 0, r.out);
      assert.strictEqual(r.out, 'regular');
    });
  }

  it('prints partial and last: yes for a -final source branch', () => {
    const r = srsp(dir, 'feat/checkout', '--source', 'feat/checkout-api-final');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /^partial\r?\nlast: yes$/);
  });

  it('prints partial and last: ask otherwise', () => {
    const r = srsp(dir, 'hotfix/login', '--source', 'hotfix/login-part-1');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /^partial\r?\nlast: ask$/);
  });

  it('reads the development branch from pr-target in .srsp-config.md', () => {
    const cfgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'srsp-pr-type-cfg-'));
    try {
      fs.writeFileSync(path.join(cfgDir, '.srsp-config.md'), '---\npr-target: staging\n---\n');
      assert.strictEqual(srsp(cfgDir, 'staging').out, 'regular');
      assert.match(srsp(cfgDir, 'staging', '--dev', 'integration').out, /^partial/);
    } finally {
      fs.rmSync(cfgDir, { recursive: true, force: true });
    }
  });

  it('fails without a target', () => {
    const r = srsp(dir);
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /Missing target branch/);
  });

  it('rejects unknown options and missing values', () => {
    assert.match(srsp(dir, 'main', '--wat').out, /Unknown option: --wat/);
    assert.strictEqual(srsp(dir, 'main', '--wat').code, 1);
    assert.match(srsp(dir, 'main', '--source').out, /Missing value for --source/);
  });
});
