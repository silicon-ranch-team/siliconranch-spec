const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const workflow = yaml.load(fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'validate.yml'), 'utf-8'));

describe('validate.yml', () => {
  it('runs on every PR, whatever its target branch (FR1)', () => {
    assert.ok('pull_request' in workflow.on, 'no pull_request trigger');
    const trigger = workflow.on.pull_request || {};
    assert.strictEqual(trigger.branches, undefined, 'pull_request must not filter by branch');
    assert.strictEqual(trigger['branches-ignore'], undefined, 'pull_request must not ignore branches');
  });

  const step = workflow.jobs.validate.steps.find((s) => s.name === 'Check specs are archived before merge');

  it('has the archive step', () => assert.ok(step));

  it('runs srsp pre-merge against the PR base', () => {
    assert.match(step.run, /pre-merge --base \$\{\{ github\.base_ref \}\}/);
  });

  it('runs the step for development, main, and release/vX.Y.Z bases', () => {
    assert.match(step.if, /github\.base_ref == 'development'/);
    assert.match(step.if, /github\.base_ref == 'main'/);
    assert.match(step.if, /startsWith\(github\.base_ref, 'release\/v'\)/);
  });
});
