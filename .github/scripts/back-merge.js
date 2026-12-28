// Back-merge (FR7): after a release PR merges into main, open a PR from main into
// development so development gets main's history. It never merges: an engineer
// merges it with "Create a merge commit".
const { execFileSync } = require('child_process');

function backMergeTitle(version) {
  return `chore(release): back-merge v${version} into development`;
}

function backMergeBody(version) {
  return [
    `Release v${version} is merged into \`main\`. This PR brings \`main\` back into \`development\`.`,
    '',
    'Merge it with **Create a merge commit**, not rebase or squash, so `development` keeps `main`\'s history.',
    '',
    'This PR was opened by the back-merge workflow. Nothing is merged automatically.',
  ].join('\n');
}

module.exports = { backMergeTitle, backMergeBody };

if (require.main === module) {
  const version = process.env.RELEASE_VERSION;
  if (!version) {
    console.log('✓ Not a release merge; no back-merge PR needed.');
    process.exit(0);
  }
  const gh = (...args) => execFileSync('gh', args, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
  const open = gh('pr', 'list', '--base', 'development', '--head', 'main', '--state', 'open', '--json', 'url', '--jq', '.[].url');
  if (open) {
    console.log(`✓ A back-merge PR is already open: ${open}`);
    process.exit(0);
  }
  const url = gh('pr', 'create', '--base', 'development', '--head', 'main', '--title', backMergeTitle(version), '--body', backMergeBody(version));
  console.log(`✓ Opened the back-merge PR: ${url}`);
}
