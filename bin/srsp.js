#!/usr/bin/env node

// Check the Node version first, before loading code that older Node cannot run.
// SRSP_TEST_NODE_VERSION lets the tests pretend to be an older Node.
var tooOld = require('../src/node-version').unsupportedMessage(
  process.env.SRSP_TEST_NODE_VERSION || process.versions.node
);
if (tooOld) {
  console.error(tooOld);
  process.exit(1);
}

const { run } = require('../src/cli');

run(process.argv.slice(2)).catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
