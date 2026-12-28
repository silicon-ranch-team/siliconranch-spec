// No-watermark rule (FR4): a PR fails when its description or one of its own
// commit messages credits Claude (a co-author line or a "Generated with Claude Code" line).
const { execFileSync } = require('child_process');

const PATTERNS = [
  /Co-Authored-By:\s*Claude/i,
  /Generated with \[?Claude Code/i,
];

// texts: [{ source, text }]. Returns one hit per matching line.
function findWatermarks(texts) {
  const hits = [];
  for (const { source, text } of texts) {
    for (const line of String(text || '').split(/\r?\n/)) {
      if (PATTERNS.some((re) => re.test(line))) hits.push({ source, line: line.trim() });
    }
  }
  return hits;
}

// The PR's own commits only: base..HEAD, so older history never fails a new PR.
function prCommits(base) {
  const out = execFileSync('git', ['log', '--format=%h%x1f%B%x1e', `origin/${base}..HEAD`], { encoding: 'utf-8' });
  return out
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash, body] = entry.split('\x1f');
      return { source: `commit ${hash}`, text: body };
    });
}

module.exports = { PATTERNS, findWatermarks, prCommits };

if (require.main === module) {
  const base = process.env.BASE_REF;
  if (!base) {
    console.error('❌ BASE_REF is not set.');
    process.exit(1);
  }
  const hits = findWatermarks([{ source: 'PR description', text: process.env.PR_BODY }, ...prCommits(base)]);
  if (hits.length === 0) {
    console.log('✓ No Claude watermark in the PR description or its commits.');
    process.exit(0);
  }
  for (const hit of hits) {
    console.error(`❌ No-watermark rule: ${hit.source} has "${hit.line}".`);
  }
  console.error('Fix: remove the line from the PR description, or reword the commit (git commit --amend, or git rebase for older commits) and push again.');
  process.exit(1);
}
