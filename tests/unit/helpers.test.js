const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tempDir } = require('../helpers/repo');

const doctor = require('../../src/commands/doctor');
const status = require('../../src/commands/status');
const report = require('../../src/commands/report');
const preMerge = require('../../src/commands/pre-merge');
const prType = require('../../src/commands/pr-type');
const start = require('../../src/commands/start');
const init = require('../../src/commands/init');

function file(content) {
  const p = path.join(tempDir(), 'spec.md');
  fs.writeFileSync(p, content);
  return p;
}

describe('readFrontmatter', () => {
  const content = '---\r\nspec: a\r\ntitle: "Quoted title"\r\ntrace:\r\n  FR1: TODO-1\r\n---\r\n# body\r\n';

  it('reads keys, strips quotes, and handles Windows line endings (doctor)', () => {
    const fm = doctor.readFrontmatter(file(content));
    assert.strictEqual(fm.spec, 'a');
    assert.strictEqual(fm.title, 'Quoted title');
  });

  it('skips indented nested keys (doctor)', () => {
    assert.strictEqual(doctor.readFrontmatter(file(content)).FR1, undefined);
  });

  it('returns null for a missing file and {} without frontmatter', () => {
    assert.strictEqual(doctor.readFrontmatter(path.join(tempDir(), 'none.md')), null);
    assert.deepStrictEqual(doctor.readFrontmatter(file('# no frontmatter\n')), {});
    assert.deepStrictEqual(status.readFrontmatter(file('# no frontmatter\n')), {});
  });

  it('pre-merge reader also returns the stage', () => {
    assert.strictEqual(preMerge.readFrontmatter(file('---\nstage: done\n---\n')).stage, 'done');
  });
});

describe('stage and status lists', () => {
  const stateMachine = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'state-machine.md'), 'utf-8');
  const documented = [...stateMachine.split('## Allowed Transitions')[0].matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]);

  it('doctor knows exactly the stages in docs/state-machine.md', () => {
    assert.deepStrictEqual([...doctor.ALLOWED_STAGES].sort(), [...new Set(documented)].sort());
  });

  it('doctor statuses are active, done, archived, cancelled', () => {
    assert.deepStrictEqual([...doctor.ALLOWED_STATUSES].sort(), ['active', 'archived', 'cancelled', 'done']);
  });

  it('pre-merge in-progress stages are all real stages and exclude finished ones', () => {
    for (const stage of preMerge.IN_PROGRESS_STAGES) assert.ok(doctor.ALLOWED_STAGES.has(stage), stage);
    for (const stage of ['archived', 'cancelled']) assert.ok(!preMerge.IN_PROGRESS_STAGES.has(stage), stage);
  });
});

describe('option parsing', () => {
  it('pre-merge defaults to development and splits --ignore', () => {
    assert.strictEqual(preMerge.parseArgs([]).base, 'development');
    const opts = preMerge.parseArgs(['--base', 'main', '--ignore', 'a, b', '--ignore', 'c']);
    assert.strictEqual(opts.base, 'main');
    assert.deepStrictEqual([...opts.ignore].sort(), ['a', 'b', 'c']);
  });

  it('pre-merge rejects unknown options and an empty --base', () => {
    assert.throws(() => preMerge.parseArgs(['--nope']), /Unknown option: --nope/);
    assert.throws(() => preMerge.parseArgs(['--base']), /Missing value for --base/);
  });

  it('pr-type reads target, --source, and --dev', () => {
    assert.deepStrictEqual(prType.parseArgs(['feat/x', '--source', 'feat/x-1', '--dev', 'develop']), {
      target: 'feat/x', source: 'feat/x-1', dev: 'develop',
    });
  });

  it('pr-type rejects a missing target, missing values, and extra arguments', () => {
    assert.throws(() => prType.parseArgs([]), /Missing target branch/);
    assert.throws(() => prType.parseArgs(['x', '--source']), /Missing value for --source/);
    assert.throws(() => prType.parseArgs(['x', 'y']), /Unexpected argument: y/);
    assert.throws(() => prType.parseArgs(['x', '--what']), /Unknown option: --what/);
  });
});

describe('start name rule', () => {
  for (const ok of ['login', 'login-page', 'login_page', 'v2-api']) {
    it(`accepts ${ok}`, () => assert.match(ok, start.NAME_RE));
  }
  for (const bad of ['Login', 'login page', '-login', 'login-', 'login--page', '']) {
    it(`rejects "${bad}"`, () => assert.doesNotMatch(bad, start.NAME_RE));
  }
});

describe('report helpers', () => {
  it('parseSimpleYaml reads keys and strips quotes', () => {
    assert.deepStrictEqual(report.parseSimpleYaml('a: 1\nb: "two"'), { a: '1', b: 'two' });
  });

  it('daysSince returns null for empty or bad dates, and whole days otherwise', () => {
    assert.strictEqual(report.daysSince(''), null);
    assert.strictEqual(report.daysSince('not a date'), null);
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 - 1000).toISOString();
    assert.strictEqual(report.daysSince(twoDaysAgo), 2);
  });

  it('countRequirements counts the Functional Requirements list only', () => {
    const p = path.join(tempDir(), 'proposal.md');
    fs.writeFileSync(p, '# P\n\n## Functional Requirements\n1. FR1: a\n2. FR2: b\n\n## Non-Functional Requirements\n1. NFR1: c\n');
    assert.ok(report.countRequirements(p) >= 2);
    assert.strictEqual(report.countRequirements(path.join(tempDir(), 'none.md')), 0);
  });

  it('countTraceEntries counts filled trace values', () => {
    assert.strictEqual(report.countTraceEntries({ FR1: 'TODO-1', FR2: 'TODO-2, TODO-3' }), 2);
    assert.strictEqual(report.countTraceEntries(null), 0);
  });

  it('collectSpecs reads active and archived specs, not templates', () => {
    const dir = tempDir();
    const specs = path.join(dir, '.claude', 'specs');
    for (const sub of ['a', 'archive/b', 'templates/c']) {
      fs.mkdirSync(path.join(specs, sub), { recursive: true });
      fs.writeFileSync(path.join(specs, sub, 'spec.md'), '---\nstatus: active\n---\n');
    }
    assert.deepStrictEqual(report.collectSpecs(specs).map((s) => s.name).sort(), ['a', 'b']);
  });
});

describe('init helpers', () => {
  it('copyDir copies nested folders', () => {
    const src = tempDir();
    const dest = path.join(tempDir(), 'out');
    fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true });
    fs.writeFileSync(path.join(src, 'a', 'b', 'f.txt'), 'x');
    init.copyDir(src, dest);
    assert.strictEqual(fs.readFileSync(path.join(dest, 'a', 'b', 'f.txt'), 'utf-8'), 'x');
  });

  it('normalizeSkillStructure ignores a missing folder', () => {
    assert.doesNotThrow(() => init.normalizeSkillStructure(path.join(tempDir(), 'missing')));
  });

  it('copies skills, templates, and docs', () => {
    assert.deepStrictEqual(init.FRAMEWORK_ASSETS.map((a) => a.src), ['.claude/skills', '.claude/specs/templates', 'docs']);
  });
});
