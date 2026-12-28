const { describe, it } = require('node:test');
const assert = require('node:assert');
const { tempDir, srsp } = require('../helpers/repo');
const { COMMANDS } = require('../../src/cli');

describe('srsp help', () => {
  const dir = tempDir();

  it('prints usage and every command', () => {
    const r = srsp(dir, 'help');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Usage: srsp <command>/);
    for (const name of Object.keys(COMMANDS)) {
      assert.match(r.out, new RegExp(`^  ${name}\\b`, 'm'), `help does not list ${name}`);
    }
  });

  it('shows help when no command is given', () => {
    const r = srsp(dir);
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Usage: srsp <command>/);
  });

  it('fails on an unknown command and still shows help', () => {
    const r = srsp(dir, 'nope');
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /Unknown command: nope/);
    assert.match(r.out, /Usage: srsp <command>/);
  });
});
