const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const WORKFLOWS = path.join(__dirname, '..', '.github', 'workflows');
const load = (name) => yaml.load(fs.readFileSync(path.join(WORKFLOWS, name), 'utf-8'));
const workflow = load('validate.yml');
const { jobs } = workflow;
const steps = (job) => jobs[job].steps;
const step = (job, name) => steps(job).find((s) => s.name === name);

describe('validate.yml triggers', () => {
  it('runs on every PR, whatever its target branch (FR1)', () => {
    const trigger = workflow.on.pull_request;
    assert.ok(trigger, 'no pull_request trigger');
    assert.strictEqual(trigger.branches, undefined, 'pull_request must not filter by branch');
    assert.strictEqual(trigger['branches-ignore'], undefined, 'pull_request must not ignore branches');
  });

  it('runs again when the PR base branch changes, but skips other edits', () => {
    assert.deepStrictEqual(workflow.on.pull_request.types, ['opened', 'synchronize', 'reopened', 'edited']);
    for (const name of Object.keys(jobs)) {
      assert.strictEqual(jobs[name].if, "${{ github.event.action != 'edited' || github.event.changes.base }}", name);
    }
  });

  it('cancels older runs of the same PR, but a title edit never cancels a run (FR12)', () => {
    assert.strictEqual(workflow.concurrency['cancel-in-progress'], true);
    assert.match(workflow.concurrency.group, /github\.event\.pull_request\.number/);
    assert.match(workflow.concurrency.group, /github\.event\.action == 'edited' && !github\.event\.changes\.base\) && github\.run_id/);
  });
});

describe('validate.yml test matrix (FR2)', () => {
  it('tests Windows, macOS, and Linux with Node 22 and 24', () => {
    const { matrix } = jobs.test.strategy;
    assert.deepStrictEqual([...matrix.os].sort(), ['macos-latest', 'ubuntu-latest', 'windows-latest']);
    assert.deepStrictEqual(matrix.node, [22, 24]);
    assert.strictEqual(jobs.test.strategy['fail-fast'], false);
  });

  it('runs npm test with the matrix Node version and npm cache', () => {
    const setup = step('test', 'Set up Node.js');
    assert.strictEqual(setup.with['node-version'], '${{ matrix.node }}');
    assert.strictEqual(setup.with.cache, 'npm');
    assert.ok(steps('test').some((s) => s.run === 'npm test'));
  });
});

describe('validate.yml checks job', () => {
  const archive = step('checks', 'Check specs are archived before merge');

  it('runs srsp pre-merge against the PR base', () => {
    assert.match(archive.run, /pre-merge --base \$\{\{ github\.base_ref \}\}/);
  });

  it('runs the archive check only for development, main, and release/vX.Y.Z bases (FR1)', () => {
    assert.match(archive.if, /github\.base_ref == 'development'/);
    assert.match(archive.if, /github\.base_ref == 'main'/);
    assert.match(archive.if, /startsWith\(github\.base_ref, 'release\/v'\)/);
  });

  it('runs the skill structure tests (FR6)', () => {
    assert.strictEqual(step('checks', 'Check skill structure').run, 'node --test tests/skills.test.js');
  });

  it('writes the coverage report to the run summary (FR23)', () => {
    const coverage = step('checks', 'Coverage report').run;
    assert.match(coverage, /npm run coverage/);
    assert.match(coverage, /GITHUB_STEP_SUMMARY/);
  });

  it('validates the docs build in strict mode', () => {
    assert.match(step('checks', 'Validate docs build').run, /mkdocs build --strict/);
  });
});

describe('validate.yml package job (FR3)', () => {
  const install = step('package', 'Install the packed package in an empty project').run;

  it('packs the package and installs it in an empty project', () => {
    assert.match(install, /npm pack/);
    assert.match(install, /npm install "\$RUNNER_TEMP"\/silicon-ranch-spec-\*\.tgz/);
  });

  it('runs srsp init, start, doctor, and require()', () => {
    for (const command of ['npx srsp init', 'npx srsp start', 'npx srsp doctor', "require('silicon-ranch-spec')"]) {
      assert.ok(install.includes(command), command);
    }
  });
});

describe('Node version source (FR14)', () => {
  const files = fs.readdirSync(WORKFLOWS).filter((f) => /\.ya?ml$/.test(f));

  for (const file of files) {
    it(`${file} takes the Node version from package.json or the test matrix`, () => {
      const wf = load(file);
      for (const [jobName, job] of Object.entries(wf.jobs || {})) {
        for (const s of job.steps || []) {
          if (!String(s.uses || '').startsWith('actions/setup-node')) continue;
          const w = s.with || {};
          const fromMatrix = w['node-version'] === '${{ matrix.node }}';
          const fromFile = w['node-version-file'] === 'package.json' && w['node-version'] === undefined;
          assert.ok(fromMatrix || fromFile, `${file} job ${jobName}: hard-coded node-version ${w['node-version']}`);
        }
      }
    });
  }
});

describe('pr-rules.yml (FR4, FR5, FR16)', () => {
  const rules = load('pr-rules.yml');
  const ruleStep = (job) => rules.jobs[job].steps.find((s) => String(s.run || '').startsWith('node .github/scripts/'));

  it('runs on every PR, and again on title, description, and label changes', () => {
    const trigger = rules.on.pull_request;
    assert.strictEqual(trigger.branches, undefined, 'pull_request must not filter by branch');
    assert.deepStrictEqual(trigger.types, ['opened', 'edited', 'synchronize', 'reopened', 'labeled', 'unlabeled']);
  });

  it('cancels the older run of the same PR (FR12)', () => {
    assert.strictEqual(rules.concurrency['cancel-in-progress'], true);
    assert.match(rules.concurrency.group, /github\.event\.pull_request\.number/);
  });

  it('has the watermark, naming, and changelog jobs, each running its script', () => {
    assert.deepStrictEqual(Object.keys(rules.jobs), ['watermark', 'naming', 'changelog']);
    assert.strictEqual(ruleStep('watermark').run, 'node .github/scripts/check-watermark.js');
    assert.strictEqual(ruleStep('naming').run, 'node .github/scripts/check-pr-naming.js');
    assert.strictEqual(ruleStep('changelog').run, 'node .github/scripts/check-changelog.js');
  });

  it('passes PR text through env, never into the script text', () => {
    for (const job of Object.keys(rules.jobs)) {
      const s = ruleStep(job);
      assert.doesNotMatch(s.run, /\$\{\{/, `${job} puts an expression in run`);
    }
    assert.strictEqual(ruleStep('watermark').env.PR_BODY, '${{ github.event.pull_request.body }}');
    assert.strictEqual(ruleStep('naming').env.PR_TITLE, '${{ github.event.pull_request.title }}');
    assert.match(ruleStep('changelog').env.PR_LABELS, /github\.event\.pull_request\.labels\.\*\.name/);
  });

  it('checks the PR head with full history where commits or diffs are read', () => {
    for (const job of ['watermark', 'changelog']) {
      const checkout = rules.jobs[job].steps.find((s) => String(s.uses).startsWith('actions/checkout'));
      assert.strictEqual(checkout.with['fetch-depth'], 0, job);
      assert.strictEqual(checkout.with.ref, '${{ github.event.pull_request.head.sha }}', job);
    }
  });

  it('runs the changelog job only for PRs into development and main (FR16)', () => {
    assert.strictEqual(rules.jobs.changelog.if, "${{ github.base_ref == 'development' || github.base_ref == 'main' }}");
    assert.strictEqual(rules.jobs.watermark.if, undefined);
    assert.strictEqual(rules.jobs.naming.if, undefined);
  });
});

describe('docs.yml (FR13)', () => {
  it('builds the docs in strict mode, so a broken link fails the deploy', () => {
    const docs = load('docs.yml');
    const build = docs.jobs.build.steps.find((s) => s.name === 'Build docs');
    assert.match(build.run, /mkdocs build --strict/);
  });
});

describe('report.yml (FR9)', () => {
  const report = load('report.yml');
  const run = report.jobs.report.steps.map((s) => s.run || '').join('\n');

  it('runs weekly and on demand', () => {
    assert.ok(Array.isArray(report.on.schedule) && report.on.schedule[0].cron, 'no schedule');
    assert.ok('workflow_dispatch' in report.on, 'no workflow_dispatch');
  });

  it('writes srsp report to the run summary', () => {
    assert.match(run, /node bin\/srsp\.js report active/);
    assert.match(run, /GITHUB_STEP_SUMMARY/);
  });

  it('opens no issue and only reads the repo', () => {
    assert.doesNotMatch(run, /gh issue|issues/);
    assert.deepStrictEqual(report.permissions, { contents: 'read' });
  });
});
