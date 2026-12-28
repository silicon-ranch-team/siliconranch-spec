const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, tempDir, srsp } = require('../helpers/repo');

describe('srsp init', () => {
  it('copies skills, templates, and docs into the project', () => {
    const dir = tempDir();
    const r = srsp(dir, 'init');
    assert.strictEqual(r.code, 0, r.out);
    assert.match(r.out, /SRSP framework installed/);

    const skills = fs.readdirSync(path.join(ROOT, '.claude', 'skills'));
    for (const skill of skills) {
      assert.ok(fs.existsSync(path.join(dir, '.claude', 'skills', skill, 'SKILL.md')), `missing skill ${skill}`);
    }
    assert.ok(fs.existsSync(path.join(dir, '.claude', 'specs', 'templates', 'bug-fix', 'spec.md')));
    assert.ok(fs.existsSync(path.join(dir, 'docs', 'state-machine.md')));
  });

  it('moves old flat skill files into <name>/SKILL.md folders', () => {
    const dir = tempDir();
    const skillsDir = path.join(dir, '.claude', 'skills');
    fs.mkdirSync(skillsDir, { recursive: true });
    fs.writeFileSync(path.join(skillsDir, 'my-old-skill.md'), '---\nname: my-old-skill\n---\n');

    const r = srsp(dir, 'init');
    assert.strictEqual(r.code, 0, r.out);
    assert.ok(fs.existsSync(path.join(skillsDir, 'my-old-skill', 'SKILL.md')));
    assert.ok(!fs.existsSync(path.join(skillsDir, 'my-old-skill.md')));
  });

  it('keeps the project files it does not own', () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, 'app.js'), 'keep me\n');
    srsp(dir, 'init');
    assert.strictEqual(fs.readFileSync(path.join(dir, 'app.js'), 'utf-8'), 'keep me\n');
  });
});
