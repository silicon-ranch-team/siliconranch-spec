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

  it('builds and checks the Docusaurus site with Node, not Python (docs-docusaurus FR9)', () => {
    assert.strictEqual(step('checks', 'Install docs site').run, 'npm ci --prefix website');
    assert.strictEqual(step('checks', 'Build docs site').run, 'npm run build --prefix website');
    assert.strictEqual(step('checks', 'Check docs site').run, 'node website/scripts/check-build.js');
    const run = steps('checks').map((s) => `${s.uses || ''} ${s.run || ''}`).join('\n');
    assert.doesNotMatch(run, /setup-python|pip install|mkdocs/);
  });

  it('caches the website lockfile and has full history for "Last updated" dates (docs-docusaurus FR21)', () => {
    const node = steps('checks').find((s) => (s.uses || '').startsWith('actions/setup-node@'));
    assert.match(node.with['cache-dependency-path'], /website\/package-lock\.json/);
    const checkout = steps('checks').find((s) => (s.uses || '').startsWith('actions/checkout@'));
    assert.strictEqual(checkout.with['fetch-depth'], 0);
  });

  it('saves the built site as a docs-site download for 7 days (docs-docusaurus FR18)', () => {
    const upload = step('checks', 'Upload docs site');
    assert.match(upload.uses, /^actions\/upload-artifact@v\d+$/);
    assert.deepStrictEqual(upload.with, { name: 'docs-site', path: 'website/build', 'retention-days': 7 });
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

describe('docs.yml (docs-docusaurus FR9, FR21)', () => {
  const docs = load('docs.yml');
  const buildSteps = docs.jobs.build.steps;
  const named = (name) => buildSteps.find((s) => s.name === name);

  it('publishes on pushes to main and development, and on demand', () => {
    assert.deepStrictEqual(docs.on.push.branches, ['main', 'development']);
    assert.ok('workflow_dispatch' in docs.on, 'no workflow_dispatch');
    assert.strictEqual(docs.concurrency['cancel-in-progress'], false);
  });

  it('builds the Docusaurus site with Node, and a broken link fails the build', () => {
    assert.strictEqual(named('Install docs site').run, 'npm ci --prefix website');
    assert.strictEqual(named('Build docs site').run, 'npm run build --prefix website');
    const node = buildSteps.find((s) => (s.uses || '').startsWith('actions/setup-node@'));
    assert.strictEqual(node.with['node-version-file'], 'package.json');
    assert.strictEqual(node.with['cache-dependency-path'], 'website/package-lock.json');
    assert.strictEqual(named('Upload artifact').with.path, 'website/build');
  });

  it('checks out the full history, so "Last updated" dates come from git', () => {
    const checkout = buildSteps.find((s) => (s.uses || '').startsWith('actions/checkout@'));
    assert.strictEqual(checkout.with['fetch-depth'], 0);
  });

  it('no longer uses Python or MkDocs', () => {
    const all = buildSteps.map((s) => `${s.uses || ''} ${s.run || ''}`).join('\n');
    assert.doesNotMatch(all, /setup-python|pip install|mkdocs/);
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

describe('links.yml (docs-docusaurus FR17)', () => {
  const links = load('links.yml');
  const run = links.jobs.links.steps.map((s) => s.run || '').join('\n');

  it('runs weekly and on demand, never on PRs or pushes', () => {
    assert.strictEqual(links.on.schedule[0].cron, '0 14 * * 1');
    assert.ok('workflow_dispatch' in links.on, 'no workflow_dispatch');
    assert.ok(!('pull_request' in links.on) && !('push' in links.on), 'must not run on PRs or pushes');
  });

  it('checks the links in docs/, README.md and CHANGELOG.md', () => {
    assert.match(run, /node \.github\/scripts\/check-external-links\.js docs README\.md CHANGELOG\.md/);
  });

  it('only reads the repo, with Node from package.json', () => {
    assert.deepStrictEqual(links.permissions, { contents: 'read' });
    const node = links.jobs.links.steps.find((s) => (s.uses || '').startsWith('actions/setup-node'));
    assert.strictEqual(node.with['node-version-file'], 'package.json');
  });
});

describe('release-tag.yml (FR17)', () => {
  const tagWf = load('release-tag.yml');
  const runs = tagWf.jobs['release-tag'].steps.map((s) => s.run).filter(Boolean);

  it('replaces tag-create.yml and tag-enforce.yml', () => {
    assert.ok(!fs.existsSync(path.join(WORKFLOWS, 'tag-create.yml')), 'tag-create.yml still exists');
    assert.ok(!fs.existsSync(path.join(WORKFLOWS, 'tag-enforce.yml')), 'tag-enforce.yml still exists');
  });

  it('runs on push to main, creating the tag first and then checking it', () => {
    assert.deepStrictEqual(tagWf.on.push.branches, ['main']);
    assert.deepStrictEqual(runs, ['node .github/scripts/release-tag.js create', 'node .github/scripts/release-tag.js enforce']);
  });

  it('pushes the tag with RELEASE_TOKEN, so release.yml starts', () => {
    const checkout = tagWf.jobs['release-tag'].steps.find((s) => String(s.uses).startsWith('actions/checkout'));
    assert.strictEqual(checkout.with.token, '${{ secrets.RELEASE_TOKEN }}');
  });
});

describe('back-merge.yml (FR7)', () => {
  const backWf = load('back-merge.yml');
  const backSteps = backWf.jobs['back-merge'].steps;
  const text = fs.readFileSync(path.join(WORKFLOWS, 'back-merge.yml'), 'utf-8');

  it('runs on push to main', () => {
    assert.deepStrictEqual(backWf.on.push.branches, ['main']);
  });

  it('opens the PR only for a release merge, with RELEASE_TOKEN', () => {
    const open = backSteps.find((s) => s.name === 'Open the back-merge PR');
    assert.strictEqual(open.run, 'node .github/scripts/back-merge.js');
    assert.match(open.if, /steps\.release\.outputs\.version != ''/);
    assert.strictEqual(open.env.GH_TOKEN, '${{ secrets.RELEASE_TOKEN }}');
  });

  it('opens a PR from main into development and never merges', () => {
    const script = fs.readFileSync(path.join(__dirname, '..', '.github', 'scripts', 'back-merge.js'), 'utf-8');
    assert.match(script, /'pr', 'create', '--base', 'development', '--head', 'main'/);
    assert.doesNotMatch(script + text, /pr', 'merge|gh pr merge|git merge/);
  });
});

describe('release.yml (FR8)', () => {
  const rel = load('release.yml');
  const relSteps = rel.jobs.publish.steps;

  it('publishes with provenance and may sign and write releases', () => {
    assert.strictEqual(relSteps.find((s) => s.name === 'Publish to npm').run, 'npm publish --provenance');
    assert.deepStrictEqual(rel.jobs.publish.permissions, { contents: 'write', 'id-token': 'write' });
  });

  it('creates a GitHub Release from the CHANGELOG section', () => {
    const release = relSteps.find((s) => s.name === 'Create the GitHub Release').run;
    assert.match(release, /extract-changelog\.js "\$PKG_VERSION"/);
    assert.match(release, /gh release create "v\$PKG_VERSION" .*--notes-file/);
  });

  it('has a package.json repository field that matches the repo, as provenance needs', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf-8'));
    assert.deepStrictEqual(pkg.repository, { type: 'git', url: 'git+https://github.com/silicon-ranch-team/siliconranch-spec.git' });
  });
});

describe('actionlint (FR21)', () => {
  it('lints every workflow in the checks job, with a pinned version', () => {
    const lint = step('checks', 'Lint workflows').run;
    assert.match(lint, /rhysd\/actionlint\/v(\d+\.\d+\.\d+)\/scripts\/download-actionlint\.bash\) \1/);
    assert.match(lint, /\.\/actionlint -color/);
  });

  it('every workflow file parses', () => {
    for (const file of fs.readdirSync(WORKFLOWS).filter((f) => /\.ya?ml$/.test(f))) {
      const wf = load(file);
      assert.ok(wf && wf.jobs && Object.keys(wf.jobs).length > 0, `${file} has no jobs`);
    }
  });
});
