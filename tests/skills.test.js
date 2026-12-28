const { describe, it } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { documentedStages, mentionedCommands, checkSkill, loadSkills } = require('./helpers/skill-rules');

const ROOT = path.resolve(__dirname, '..');
const skills = loadSkills(path.join(ROOT, '.claude', 'skills'));
const commands = new Set(skills.map((s) => s.dirName));
const stages = documentedStages();
const context = { commands, stages };

describe('skill structure: every SRSP skill', () => {
  it('finds the skills and the documented stages', () => {
    assert.ok(skills.length >= 20, `only ${skills.length} skills found`);
    assert.ok(stages.has('implementing') && stages.has('archived'));
  });

  for (const skill of skills) {
    it(`${skill.dirName} follows the skill rules`, () => {
      assert.deepStrictEqual(checkSkill(skill.dirName, skill.content, context), []);
    });
  }
});

describe('skill structure: each rule catches a bad skill', () => {
  const fixtures = loadSkills(path.join(__dirname, 'fixtures', 'skills'));
  const byName = Object.fromEntries(fixtures.map((s) => [s.dirName, s.content]));
  const fixtureContext = { commands: new Set([...commands, ...Object.keys(byName)]), stages };
  const check = (name) => checkSkill(name, byName[name], fixtureContext);

  it('a good skill passes, and a file name like srsp-report-<timestamp>.md is not a command', () => {
    assert.deepStrictEqual(check('srsp-good'), []);
  });

  it('name must match the folder', () => {
    assert.match(check('srsp-wrong-name').join('\n'), /name is "srsp-other-name", but the folder is "srsp-wrong-name"/);
  });

  it('description is required', () => {
    assert.match(check('srsp-no-description').join('\n'), /missing description/);
  });

  it('every /srsp-* command mentioned must exist', () => {
    assert.match(check('srsp-unknown-command').join('\n'), /mentions \/srsp-teleport, which is not a skill/);
  });

  it('every stage set must be in docs/state-machine.md', () => {
    assert.match(check('srsp-unknown-stage').join('\n'), /uses stage "proposal-skipped"/);
  });

  it('no skill adds a Co-Authored-By line', () => {
    assert.match(check('srsp-coauthor').join('\n'), /adds a Co-Authored-By line/);
  });

  it('finds commands but not file names', () => {
    assert.deepStrictEqual([...mentionedCommands('run /srsp-apply, see srsp-report-1.md or /srsp-report-<t>.md')], ['srsp-apply']);
  });
});
