// Branch and PR title rule (FR5).
const BRANCH_PREFIXES = ['feat/', 'feature/', 'fix/', 'chore/', 'ci/', 'docs/', 'refactor/', 'test/', 'release/', 'hotfix/'];
// Allowed without a prefix: the back-merge PR (main -> development), Dependabot PRs,
// and patch-<number>, the name GitHub gives a branch made with "Edit this page".
const BRANCH_EXCEPTIONS = [/^main$/, /^dependabot\//, /^patch-\d+$/];
const TITLE_TYPES = ['feat', 'fix', 'chore', 'ci', 'docs', 'refactor', 'test', 'release', 'hotfix', 'perf', 'build', 'revert'];
const TITLE_RE = new RegExp(`^(${TITLE_TYPES.join('|')})(\\([a-z0-9._/-]+\\))?!?: .+`);

function checkBranch(name) {
  const branch = String(name || '');
  if (BRANCH_EXCEPTIONS.some((re) => re.test(branch))) return [];
  const prefix = BRANCH_PREFIXES.find((p) => branch.startsWith(p));
  if (prefix && branch.length > prefix.length) return [];
  return [
    `Branch name rule: "${branch}" must start with one of ${BRANCH_PREFIXES.join(', ')} followed by a name. ` +
      'Fix: rename the branch (git branch -m <new-name>), push it, and open the PR from the new branch.',
  ];
}

function checkTitle(title) {
  const text = String(title || '');
  if (TITLE_RE.test(text)) return [];
  return [
    `PR title rule: "${text}" must look like "type(scope): summary", where type is one of ${TITLE_TYPES.join(', ')}. ` +
      'Fix: edit the PR title, for example "feat(srsp-apply): add resume step".',
  ];
}

module.exports = { BRANCH_PREFIXES, TITLE_TYPES, checkBranch, checkTitle };

if (require.main === module) {
  const errors = [...checkBranch(process.env.HEAD_REF), ...checkTitle(process.env.PR_TITLE)];
  if (errors.length === 0) {
    console.log('✓ Branch name and PR title follow the naming rule.');
    process.exit(0);
  }
  for (const error of errors) console.error(`❌ ${error}`);
  process.exit(1);
}
