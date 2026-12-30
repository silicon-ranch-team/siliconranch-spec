#!/usr/bin/env node
// Builds the Release Notes page from the root CHANGELOG.md (FR14).
// Runs before `start` and `build`. Writes src/pages/release-notes.md, which is
// gitignored: CHANGELOG.md stays the only place the release notes are written.

const fs = require('fs');
const path = require('path');

// Turns the changelog text into the page: front matter, and the top heading
// renamed to "Release Notes". Every release section is kept.
function toReleaseNotesPage(changelogText) {
  const body = changelogText.replace(/\r\n/g, '\n').replace(/^# .*\n/, '');
  return (
    '---\n' +
    'title: Release Notes\n' +
    'description: Every SRSP release and what changed, from CHANGELOG.md.\n' +
    '---\n\n' +
    '# Release Notes\n' +
    body
  );
}

function main() {
  const root = path.join(__dirname, '..', '..');
  const text = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf-8');
  const out = path.join(__dirname, '..', 'src', 'pages', 'release-notes.md');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, toReleaseNotesPage(text));
  console.log(`Release Notes page written: ${path.relative(root, out)}`);
}

module.exports = { toReleaseNotesPage };

if (require.main === module) {
  main();
}
