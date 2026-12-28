const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { isSupported, unsupportedMessage, MIN_NODE_MAJOR } = require('../../src/node-version');
const { tempDir, srsp } = require('../helpers/repo');

const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf-8'));

describe('Node version check (FR2)', () => {
  for (const version of ['22.0.0', '22.12.1', 'v24.1.0', '26.0.0', '30.2.1']) {
    it(`supports ${version}`, () => assert.strictEqual(isSupported(version), true));
  }
  for (const version of ['21.9.0', '20.11.0', '18.20.4', 'v16.0.0', '', 'not-a-version']) {
    it(`does not support "${version}"`, () => assert.strictEqual(isSupported(version), false));
  }

  it('gives a clear message for an old version, and none for a supported one', () => {
    assert.strictEqual(unsupportedMessage('20.11.0'), 'SRSP needs Node 22 or newer. You have Node 20.11.0.');
    assert.strictEqual(unsupportedMessage('22.0.0'), null);
  });

  it('matches "engines" in package.json', () => {
    assert.strictEqual(pkg.engines.node, `>=${MIN_NODE_MAJOR}`);
  });

  it('srsp stops on Node older than 22', () => {
    const r = srspWithNode('20.11.0', 'help');
    assert.strictEqual(r.code, 1, r.out);
    assert.strictEqual(r.out.trim(), 'SRSP needs Node 22 or newer. You have Node 20.11.0.');
  });

  it('srsp runs normally on Node 22 or newer', () => {
    const r = srspWithNode('22.0.0', 'help');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /Usage: srsp <command>/);
  });
});

function srspWithNode(version, ...args) {
  const previous = process.env.SRSP_TEST_NODE_VERSION;
  process.env.SRSP_TEST_NODE_VERSION = version;
  try {
    return srsp(tempDir(), ...args);
  } finally {
    if (previous === undefined) delete process.env.SRSP_TEST_NODE_VERSION;
    else process.env.SRSP_TEST_NODE_VERSION = previous;
  }
}

describe('package.json (FR3)', () => {
  it('main points to a file that exists and exports run and COMMANDS', () => {
    const main = path.join(__dirname, '..', '..', pkg.main);
    assert.ok(fs.existsSync(main), `${pkg.main} does not exist`);
    const lib = require(main);
    assert.strictEqual(typeof lib.run, 'function');
    assert.ok(lib.COMMANDS && lib.COMMANDS.help);
  });

  it('publishes the files the CLI needs', () => {
    for (const entry of ['bin/', 'src/', '.claude/skills/']) assert.ok(pkg.files.includes(entry), entry);
  });

  it('has a coverage script', () => {
    assert.match(pkg.scripts.coverage, /--experimental-test-coverage/);
  });
});
