// GitHub Release notes (FR8): prints the CHANGELOG.md section of one version.
//   node extract-changelog.js <version> [changelog path]
const fs = require('fs');

// The text under "## [<version>]" up to the next "## [" heading, trimmed; null when missing.
function changelogSection(text, version) {
  const lines = String(text || '').split(/\r?\n/);
  const heading = `## [${version}]`;
  const start = lines.findIndex((line) => line.startsWith(heading));
  if (start === -1) return null;
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## [')) break;
    body.push(line);
  }
  return body.join('\n').trim();
}

module.exports = { changelogSection };

if (require.main === module) {
  const [version, file = 'CHANGELOG.md'] = process.argv.slice(2);
  if (!version) {
    console.error('Usage: node extract-changelog.js <version> [changelog path]');
    process.exit(2);
  }
  const section = changelogSection(fs.readFileSync(file, 'utf-8'), version);
  if (section === null) {
    console.error(`❌ CHANGELOG.md has no "## [${version}]" section. Fix: add it on the release branch.`);
    process.exit(1);
  }
  process.stdout.write(`${section}\n`);
}
