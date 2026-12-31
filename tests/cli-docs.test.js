// Every command in `srsp help` has a section in docs/cli.md (spec docs-docusaurus FR16).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

// Command names from the "Commands:" list of `srsp help`.
function helpCommands(helpText) {
  const lines = String(helpText).replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => l.trim() === 'Commands:');
  const names = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.trim()) break;
    const m = line.match(/^ {2}([a-z][a-z-]*)\s{2,}/);
    if (m) names.push(m[1]);
  }
  return names;
}

// Commands with no "### `srsp <command>" heading in the page.
function missingCommands(commands, cliMd) {
  const text = String(cliMd).replace(/\r\n/g, '\n');
  return commands.filter((c) => !new RegExp(`^### \`srsp ${c}[\\s\`]`, 'm').test(text));
}

describe('CLI reference matches srsp help (FR16)', () => {
  const help = execFileSync(process.execPath, [path.join(ROOT, 'bin', 'srsp.js'), 'help'], { encoding: 'utf-8' });
  const commands = helpCommands(help);
  const cliMd = fs.readFileSync(path.join(ROOT, 'docs', 'cli.md'), 'utf-8');

  it('reads the commands from srsp help', () => {
    for (const c of ['init', 'start', 'doctor', 'pre-merge', 'pr-type', 'help']) {
      assert.ok(commands.includes(c), `srsp help should list ${c}`);
    }
  });

  it('has a section in docs/cli.md for every command', () => {
    assert.deepStrictEqual(missingCommands(commands, cliMd), []);
  });

  it('fails when a command is missing from the page', () => {
    const withoutPrType = cliMd.replace(/^### `srsp pr-type[^\n]*$/m, '### Something else');
    assert.deepStrictEqual(missingCommands(commands, withoutPrType), ['pr-type']);
  });

  it('does not match a command that only starts the same way', () => {
    assert.deepStrictEqual(missingCommands(['pre'], '### `srsp pre-merge`'), ['pre']);
  });
});
