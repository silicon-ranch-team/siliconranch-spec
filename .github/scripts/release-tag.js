// Release tag rule (FR17): after a release PR (release/vX.Y.Z) merges into main, the
// tag vX.Y.Z must exist and point to the merged commit. Replaces the shell logic of
// tag-create.yml and tag-enforce.yml. Git and gh calls stay in the entry part, so the
// rules are tested without a network.
//
//   node release-tag.js version   prints X.Y.Z when the pushed commit came from a release PR, else nothing
//   node release-tag.js create    creates and pushes the tag when it is missing
//   node release-tag.js enforce   fails when the tag is missing or points elsewhere
const { execFileSync } = require('child_process');

function releaseVersionFromRef(ref) {
  const match = String(ref || '').match(/^release\/v(\d+\.\d+\.\d+)$/);
  return match ? match[1] : null;
}

// The version of the first release branch among the merged PRs' head branches.
function releaseVersionFromRefs(refs) {
  for (const ref of refs) {
    const version = releaseVersionFromRef(ref);
    if (version) return version;
  }
  return null;
}

// tagCommitSha: the commit the tag points to ('' when the tag does not exist).
function tagState(tagCommitSha, commitSha) {
  if (!tagCommitSha) return 'missing';
  return tagCommitSha === commitSha ? 'matches' : 'conflict';
}

function enforceMessages(state, tag, commitSha, tagCommitSha) {
  if (state === 'matches') return [];
  if (state === 'conflict') {
    return [`Release tag rule: ${tag} points to ${tagCommitSha}, not the merged main commit ${commitSha}. Fix: check which commit was released, then move or delete the tag.`];
  }
  return [
    `Release tag rule: ${tag} is missing. Fix: create and push it before other changes land on main:\n` +
      `  git checkout main\n  git pull origin main\n  git tag -a ${tag} -m "Release ${tag}"\n  git push origin ${tag}`,
  ];
}

function sh(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// Head branches of the merged PRs that contain the pushed commit.
function mergedPrRefs(repo, commitSha) {
  const out = sh('gh', [
    'api',
    `repos/${repo}/commits/${commitSha}/pulls`,
    '--jq',
    '.[] | select(.state == "closed" and .merged_at != null) | .head.ref',
  ]);
  return out.split(/\r?\n/).filter(Boolean);
}

// The commit an annotated or lightweight tag points to on origin, or ''.
function remoteTagCommit(tag) {
  const out = sh('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`, `refs/tags/${tag}^{}`]);
  const lines = out.split(/\r?\n/).filter(Boolean).map((line) => line.split(/\s+/));
  const peeled = lines.find(([, ref]) => ref.endsWith('^{}'));
  const plain = lines.find(([, ref]) => ref === `refs/tags/${tag}`);
  return (peeled || plain || [''])[0];
}

module.exports = { releaseVersionFromRef, releaseVersionFromRefs, tagState, enforceMessages };

if (require.main === module) {
  const mode = process.argv[2];
  const { REPO, COMMIT_SHA } = process.env;
  if (!['version', 'create', 'enforce'].includes(mode) || !REPO || !COMMIT_SHA) {
    console.error('Usage: REPO=<owner/name> COMMIT_SHA=<sha> node release-tag.js version|create|enforce');
    process.exit(2);
  }
  const version = releaseVersionFromRefs(mergedPrRefs(REPO, COMMIT_SHA));
  if (mode === 'version') {
    if (version) console.log(version);
    process.exit(0);
  }
  if (!version) {
    console.log('✓ No release PR merged in this commit; no tag to check.');
    process.exit(0);
  }
  const tag = `v${version}`;
  const tagCommit = remoteTagCommit(tag);
  const state = tagState(tagCommit, COMMIT_SHA);

  if (mode === 'create' && state === 'missing') {
    sh('git', ['config', 'user.name', 'github-actions[bot]']);
    sh('git', ['config', 'user.email', 'github-actions[bot]@users.noreply.github.com']);
    sh('git', ['tag', '-a', tag, '-m', `Release ${tag}`, COMMIT_SHA]);
    sh('git', ['push', 'origin', tag]);
    console.log(`✓ Created and pushed tag ${tag}.`);
    process.exit(0);
  }
  const errors = enforceMessages(state, tag, COMMIT_SHA, tagCommit);
  if (errors.length === 0) {
    console.log(`✓ Tag ${tag} points to the merged main commit.`);
    process.exit(0);
  }
  for (const error of errors) console.error(`❌ ${error}`);
  process.exit(1);
}
