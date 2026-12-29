// Changelog rule (FR16): a PR into development or main that changes src/, bin/, or
// .claude/skills/ must add a line under "## [Unreleased]" in CHANGELOG.md, unless it
// has the no-changelog label. The workflow runs this only for those two bases.
const { execFileSync } = require('child_process');

const WATCHED = ['src/', 'bin/', '.claude/skills/'];
const SKIP_LABEL = 'no-changelog';

function needsChangelog(changedFiles) {
  return changedFiles.some((file) => WATCHED.some((dir) => file.replace(/\\/g, '/').startsWith(dir)));
}

// The lines under "## [Unreleased]" (or "## Unreleased") up to the next "## " heading.
function unreleasedLines(text) {
  const lines = String(text || '').split(/\r?\n/);
  const start = lines.findIndex((line) => /^##\s+\[?unreleased\]?\s*$/i.test(line.trim()));
  if (start === -1) return [];
  const section = [];
  for (const line of lines.slice(start + 1)) {
    if (/^##\s/.test(line)) break;
    if (line.trim()) section.push(line.trim());
  }
  return section;
}

// How many non-blank lines the head's Unreleased section has that the base's does not.
function addedUnreleasedLines(baseText, headText) {
  const remaining = new Map();
  for (const line of unreleasedLines(baseText)) remaining.set(line, (remaining.get(line) || 0) + 1);
  let added = 0;
  for (const line of unreleasedLines(headText)) {
    const count = remaining.get(line) || 0;
    if (count > 0) remaining.set(line, count - 1);
    else added += 1;
  }
  return added;
}

// Release PRs (release/vX.Y.Z -> main) move Unreleased into a version section, which
// validate-release.js checks; the back-merge PR (main -> development) brings no new work.
function isExempt(headRef) {
  return /^release\/v\d+\.\d+\.\d+$/.test(headRef || '') || headRef === 'main';
}

function checkChangelog({ changedFiles, baseChangelog, headChangelog, labels = [], headRef = '' }) {
  if (labels.includes(SKIP_LABEL)) return [];
  if (isExempt(headRef)) return [];
  if (!needsChangelog(changedFiles)) return [];
  if (addedUnreleasedLines(baseChangelog, headChangelog) > 0) return [];
  return [
    `Changelog rule: this PR changes ${WATCHED.join(', ')} but adds no line under "## [Unreleased]" in CHANGELOG.md. ` +
      `Fix: add a line there that says what changes for users, or add the "${SKIP_LABEL}" label if users see no change.`,
  ];
}

function gitText(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
}

module.exports = { WATCHED, SKIP_LABEL, needsChangelog, unreleasedLines, addedUnreleasedLines, isExempt, checkChangelog };

if (require.main === module) {
  const base = process.env.BASE_REF;
  if (!base) {
    console.error('❌ BASE_REF is not set.');
    process.exit(1);
  }
  const changedFiles = gitText(['diff', '--name-only', `origin/${base}...HEAD`]).split(/\r?\n/).filter(Boolean);
  const mergeBase = gitText(['merge-base', `origin/${base}`, 'HEAD']).trim();
  const errors = checkChangelog({
    changedFiles,
    baseChangelog: mergeBase ? gitText(['show', `${mergeBase}:CHANGELOG.md`]) : '',
    headChangelog: gitText(['show', 'HEAD:CHANGELOG.md']),
    labels: (process.env.PR_LABELS || '').split(',').map((l) => l.trim()).filter(Boolean),
    headRef: process.env.HEAD_REF,
  });
  if (errors.length === 0) {
    console.log('✓ Changelog rule passed.');
    process.exit(0);
  }
  for (const error of errors) console.error(`❌ ${error}`);
  process.exit(1);
}
