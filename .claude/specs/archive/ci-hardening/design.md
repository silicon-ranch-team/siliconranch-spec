---
spec: ci-hardening
stage: design
generated: 2026-12-24
---

# Design: CI Hardening and Test Coverage

## Overview
Rule logic moves out of workflow YAML into small Node scripts under `.github/scripts/`, each exporting pure functions plus a thin command-line entry. Workflows only wire inputs (PR title, branch, labels, commit range) to those scripts. That way every rule is tested with `node:test` on every OS, and the YAML stays short. The work lands as 5 partial PRs into `feat/ci-hardening` (see `proposal.md` Delivery Plan); TODOs below are grouped the same way.

## Architecture / Approach

### Script pattern (all new scripts)
```js
// .github/scripts/<name>.js
function check(input) { /* pure: returns { ok, errors: [] } */ }
module.exports = { check };
if (require.main === module) { /* read env/argv, print errors, process.exit(ok ? 0 : 1) */ }
```
- Inputs come from environment variables set by the workflow (for example `PR_TITLE`, `HEAD_REF`, `BASE_REF`, `PR_LABELS`, `PR_BODY`). The PR body and title are passed through `env:`, never pasted into `run:` text, so they cannot inject shell commands.
- Every failure message names the rule and the fix (NFR3).

### Workflows after the change
| Workflow | Trigger | Jobs |
|---|---|---|
| `validate.yml` | PR into any branch | `test` (matrix 3 OS x Node 22, 24), `checks` (Linux, Node from `package.json`: spec validation, archive check for dev/main/release bases only, doctor, docs build, skill check, coverage summary, actionlint), `package` (pack and install test) |
| `pr-rules.yml` | PR into any branch: opened, edited, synchronized, labeled, unlabeled | no-watermark, branch and PR title (all PRs); changelog (PRs into `development` and `main` only) |
| `release.yml` | tag `v*.*.*` | existing checks, `npm publish --provenance`, GitHub Release from CHANGELOG |
| `release-tag.yml` | push to `main` | replaces `tag-create.yml` and `tag-enforce.yml`; runs `release-tag.js create`, then `release-tag.js enforce` |
| `back-merge.yml` | push to `main` | when the pushed commit came from a `release/vX.Y.Z` PR, open a PR `main` -> `development` (never merges) |
| `docs.yml` | push to `main`, manual | `mkdocs build --strict`, deploy |
| `report.yml` | weekly, manual | `srsp report` into `$GITHUB_STEP_SUMMARY` |
| `.github/dependabot.yml` | weekly | `github-actions` and `npm` ecosystems |

All PR workflows use `concurrency: { group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }` and `actions/setup-node` with `cache: npm` (FR12).

### Node version
- `package.json` `engines.node` becomes `>=22`. Non-matrix jobs use `node-version-file: package.json` (FR14).
- `bin/srsp.js` checks `process.versions.node` before loading anything else, using syntax every old Node can parse, and exits 1 with "SRSP needs Node 22 or newer. You have Node <version>." (FR2). The check lives in `src/node-version.js` (`isSupported(version)`) so it is unit tested.

### Branch and title rules (FR5)
- Branch prefixes allowed: `feat/`, `feature/`, `fix/`, `chore/`, `ci/`, `docs/`, `refactor/`, `test/`, `release/`, `hotfix/`. Also allowed without a prefix check: `main` (the back-merge PR) and `dependabot/` (Dependabot PRs).
- Title pattern: `^(feat|fix|chore|ci|docs|refactor|test|release|hotfix|perf|build|revert)(\([a-z0-9._/-]+\))?!?: .+`.

### No-watermark rule (FR4)
- Patterns (case-insensitive): `Co-Authored-By:\s*Claude`, `Generated with \[?Claude Code`.
- Checked text: the PR body, and every commit message in `git log origin/<base>..HEAD`. Only the PR's own commits are checked, so older history does not fail new PRs.

### Changelog rule (FR16)
- Runs only when the PR base is `development` or `main` (job `if`). Partial PRs into a parent branch are skipped, so one feature adds one CHANGELOG entry, in its final PR.
- Changed files from `git diff --name-only origin/<base>...HEAD`. If any path starts with `src/`, `bin/`, or `.claude/skills/`, the diff must add at least one line inside the `## Unreleased` section of `CHANGELOG.md`, unless `PR_LABELS` contains `no-changelog`.

### Release tag (FR17)
- `release-tag.js` exports `releaseVersionFromRef(ref)` (`release/v1.2.3` -> `1.2.3`, else null) and `tagState(expectedTag, tagSha, commitSha)` (`missing` / `matches` / `conflict`). Git and `gh` calls stay in the entry part, so the logic is tested without a network.

### Back-merge (FR7)
- Reuses `releaseVersionFromRef` to find out if the push came from a release PR.
- Opens the PR with `gh pr create --base development --head main` using `secrets.RELEASE_TOKEN` (a PR opened with the default token does not start other workflows, so its checks would never run). Skips if an open PR `main` -> `development` already exists.
- Title `chore(release): back-merge v<version> into development`. Body says: "Merge with **Create a merge commit**, not rebase, so `development` keeps `main`'s history."

### GitHub Release and provenance (FR8)
- `extract-changelog.js` exports `changelogSection(text, version)`: the text under `## [<version>]` up to the next `## [`.
- `release.yml` gets `permissions: { contents: write, id-token: write }`, runs `npm publish --provenance`, then `gh release create v<version> --notes-file <section>`.
- `package.json` gets `"repository": { "type": "git", "url": "git+https://github.com/silicon-ranch-team/siliconranch-spec.git" }` (provenance requires it to match the repo).

### Package entry (FR3)
- `package.json` `main` changes to `src/cli.js`, which already exports `run` and `COMMANDS`. The install test runs `node -e "require('silicon-ranch-spec')"` in the install folder.

### Required checks guide (FR26)
- New section in `docs/cli.md`: "Make CI checks required". It lists the exact job names to require on `development` and `main` (`validate / test (<os>, <node>)` for all 6 combinations, `validate / checks`, `validate / package`, `pr-rules / watermark`, `pr-rules / naming`, `pr-rules / changelog`), and the steps in GitHub: Settings -> Branches -> branch protection rule -> "Require status checks to pass before merging".
- It says this setting may need a paid GitHub plan for a private repository; until it is on, a red check warns but does not block a merge.
- A test reads the job names from the workflow files and checks each appears in the guide, so the guide cannot drift.

### Ignore session notes (FR25)
- Add `.claude/sessions/` to `.gitignore`.

### Docs (FR11, FR13)
- `mkdocs.yml` `site_url: https://silicon-ranch-team.github.io/siliconranch-spec/`.

## File Changes
**New**
- `.github/scripts/check-watermark.js`, `check-pr-naming.js`, `check-changelog.js`, `release-tag.js`, `extract-changelog.js`
- `.github/workflows/pr-rules.yml`, `release-tag.yml`, `back-merge.yml`, `report.yml`
- `.github/dependabot.yml`
- `src/node-version.js`
- `tests/helpers/repo.js` (temporary Git repo: create, write file, commit, branch, run `srsp` and capture output and exit code)
- `tests/fixtures/` (good and bad specs, release files, `.srsp-config.md`, skills, CHANGELOGs)
- `tests/cli/*.test.js` (one per command), `tests/unit/*.test.js`, `tests/validators/*.test.js`, `tests/scripts/*.test.js`, `tests/skills.test.js`

**Changed**
- `.github/workflows/validate.yml`, `release.yml`, `docs.yml`
- `package.json` (`main`, `engines`, `repository`, `scripts.coverage`)
- `bin/srsp.js` (Node check), `src/commands/*.js` (export helper functions), `src/commands/start.js` (FR24)
- `.gitignore`, `mkdocs.yml`, `.claude/skills/srsp-apply/SKILL.md` (Step 11), `.github/pull_request_template.md` (back-merge line), `docs/cli.md`, `README.md`, `CHANGELOG.md`

**Removed**
- `.github/workflows/tag-create.yml`, `.github/workflows/tag-enforce.yml`

## API / Interface Definitions
```js
// src/node-version.js
isSupported(version: string, min = 22): boolean

// .github/scripts/check-watermark.js
findWatermarks(texts: string[]): { source: string, line: string }[]

// .github/scripts/check-pr-naming.js
checkBranch(name: string): string[]   // error messages, empty when valid
checkTitle(title: string): string[]

// .github/scripts/check-changelog.js
needsChangelog(changedFiles: string[]): boolean
addedUnreleasedLines(diffText: string): number
checkChangelog({ changedFiles, changelogDiff, labels }): string[]

// .github/scripts/release-tag.js
releaseVersionFromRef(ref: string): string | null
tagState(expectedTag, tagSha, commitSha): 'missing' | 'matches' | 'conflict'

// .github/scripts/extract-changelog.js
changelogSection(text: string, version: string): string | null
```
`package.json` scripts: `"test": "node --test"`, `"coverage": "node --test --experimental-test-coverage"`.

## Implementation TODOs

### Group 1 — tests (`feat/ci-hardening-tests`)
- [x] TODO-1: Add `tests/helpers/repo.js` (temp Git repo, run `srsp`, capture stdout, stderr, exit code). ← FR18
- [x] TODO-2: Export helper functions from `src/commands/*.js` (frontmatter reader, option parsing, stage lists) without changing behavior. ← FR19
- [x] TODO-3: CLI integration tests for `init`, `start`, `status`, `switch`, `report`, `help`, `doctor`, `pre-merge`, `pr-type`. ← FR18
- [x] TODO-4: Unit tests for the exported helpers. ← FR19
- [x] TODO-5: Validator fixtures and tests for `validate-specs.js`, `validate-release.js`, `validate-srsp-config.js` (export their check functions). ← FR20
- [x] TODO-6: `tests/skills.test.js`: name and description, `/srsp-*` references exist, stages exist in `docs/state-machine.md`, no `Co-Authored-By`. ← FR22
- [x] TODO-7: Fix `srsp start` so it no longer writes `spec:` into the per-spec `.srsp-config.md`. ← FR24
- [x] TODO-8: `validate.yml` runs on PRs into any branch; archive check stays on development, main, and `release/vX.Y.Z` bases. ← FR1
- [x] TODO-29: Add `.claude/sessions/` to `.gitignore`. ← FR25

### Group 2 — matrix (`feat/ci-hardening-matrix`)
- [x] TODO-9: `test` job matrix: `ubuntu-latest`, `windows-latest`, `macos-latest` x Node 22, 24. ← FR2
- [x] TODO-10: `engines >=22`, `src/node-version.js`, and the check in `bin/srsp.js`. ← FR2
- [x] TODO-11: `package` job: `npm pack`, install in a temp folder, `srsp init`, `srsp doctor`, `require('silicon-ranch-spec')`; `main` -> `src/cli.js`. ← FR3
- [x] TODO-12: Skill check step runs `node --test tests/skills.test.js`. ← FR6
- [x] TODO-13: `concurrency` with `cancel-in-progress` and `cache: npm` on PR workflows. ← FR12
- [x] TODO-14: `node-version-file: package.json` in every non-matrix job; remove hard-coded `node-version: 18`. ← FR14
- [x] TODO-15: `coverage` script and a coverage step writing to `$GITHUB_STEP_SUMMARY`. ← FR23

### Group 3 — rules (`feat/ci-hardening-rules`)
- [x] TODO-16: `check-watermark.js` and its step in `pr-rules.yml`; remove the `Co-Authored-By` line from `/srsp-apply` Step 11. ← FR4
- [x] TODO-17: `check-pr-naming.js` and its step. ← FR5
- [x] TODO-18: `check-changelog.js` and its step, only on PRs into `development` and `main`, with the `no-changelog` label. ← FR16
- [x] TODO-30: Required-checks guide in `docs/cli.md`, and a test that every listed job name exists in the workflows. ← FR26

### Group 4 — docs and maintenance (`feat/ci-hardening-docs-maintenance`)
- [x] TODO-19: `mkdocs.yml` `site_url` fix. ← FR11
- [x] TODO-20: `docs.yml` uses `mkdocs build --strict`. ← FR13
- [x] TODO-24: `report.yml` weekly, job summary only. ← FR9
- [x] TODO-25: `.github/dependabot.yml`. ← FR10
- TODO-21: removed, FR15 (external link check) postponed to a later spec.

### Group 5 — release (`feat/ci-hardening-release-final`)
- [x] TODO-22: `back-merge.yml`; back-merge line in the PR template's Release Checklist. ← FR7
- [x] TODO-23: `extract-changelog.js`, `--provenance`, GitHub Release step, `repository` field. ← FR8
- [x] TODO-26: `release-tag.js` and `release-tag.yml`; delete `tag-create.yml` and `tag-enforce.yml`. ← FR17
- [x] TODO-27: actionlint step in `validate.yml`; workflow test asserts no hard-coded `node-version` and parses every workflow. ← FR21, FR14
- [x] TODO-28: Docs (`docs/cli.md`, `README.md`) and CHANGELOG "What changes for you" (Node 22 minimum, new checks, `no-changelog` label, back-merge merge commit). ← FR2, FR4, FR5, FR7, FR16

## Testing Strategy
All tests use `node:test` (built in). No new runtime dependencies; `js-yaml` stays the only dev dependency (NFR1).

| Layer | Where | Validates |
|---|---|---|
| Unit | `tests/unit/`, `tests/scripts/` | FR2 (`isSupported`), FR4 (`findWatermarks`), FR5 (`checkBranch`, `checkTitle`), FR8 (`changelogSection`), FR16 (`checkChangelog`; the job `if` limits it to `development` and `main` bases), FR17 (`releaseVersionFromRef`, `tagState`), FR19 (command helpers) |
| CLI integration | `tests/cli/` with `tests/helpers/repo.js` | FR2 (CLI stops below 22, via a fake version passed to the check), FR18 (every command, pass and fail case), FR24 (`srsp start` config has no `spec:` key) |
| Validator fixtures | `tests/validators/` + `tests/fixtures/` | FR20 |
| Skill structure | `tests/skills.test.js` | FR4 (no `Co-Authored-By` in skills), FR6, FR22 |
| Workflow structure | `tests/validate-workflow.test.js` (extended) with `js-yaml` | FR1 (triggers on any branch; archive step `if`), FR2 (matrix), FR7 (back-merge trigger and no merge command), FR9, FR10, FR12 (concurrency, cache), FR13 (`--strict`), FR14 (no hard-coded `node-version`), FR16 (changelog job `if`), FR17 (old tag workflows gone), FR21 |
| CI run evidence | PRs on GitHub | FR1, FR2 (6 jobs), FR3, FR4, FR5, FR12, FR16, FR23 — checked by test PRs during partial PRs; FR7, FR8 checked at the next release (0.3.0) |
| Docs and repo files | `tests/docs.test.js` | FR25 (`.gitignore` has `.claude/sessions/`), FR26 (every required job name in `docs/cli.md` exists in a workflow) |
| Manual | engineer | FR11 (site links), FR8 (release page and npm provenance) at release |

Coverage: `npm run coverage` prints line coverage; CI writes it to the job summary (FR23). No minimum threshold in this spec.

## Risks & Mitigations
| Risk | Mitigation |
|---|---|
| Windows path and line-ending differences break tests | Tests use `path.join` and normalize `\r\n`; the matrix catches it on every PR |
| PR opened by the default token does not run checks | Back-merge uses `secrets.RELEASE_TOKEN`, as `tag-create.yml` already does |
| PR body or title used to inject shell commands | Passed only through `env:` and read by Node scripts |
| Old commits with a watermark fail the back-merge PR | Only `origin/<base>..HEAD` commits are checked, so commits already on `development` are skipped |
| Back-merge PR merged with rebase | PR body tells the engineer to use "Create a merge commit"; repo must allow merge commits |
| Checks are not required in GitHub yet, so a red check does not block a merge | FR26 guide; engineer enables branch protection when the GitHub plan allows; until then, the engineer checks CI before merging |
| 6-job matrix slows CI past 10 minutes (NFR2) | Only `test` runs in the matrix; checks run once; npm cache; older runs cancelled |
| Dependabot or back-merge PRs fail the naming or changelog check | `dependabot/` and `main` heads are allowed; Dependabot changes only `package.json` and workflows, which need no changelog line |
| `--experimental-test-coverage` output changes between Node versions | Coverage runs on one Node version and is informational only |

## Refinement Notes
- 2026-12-27: refinement 1. TODO-8 moved to group 1; TODO-29 (FR25) and TODO-30 (FR26) added; changelog job limited to `development` and `main` bases; TODO-24 and TODO-25 moved to group 4; TODO-21 and `links.yml` removed (FR15 postponed).
- 2026-12-27: during group 1. The `Co-Authored-By` removal from `/srsp-apply` Step 11 (part of TODO-16) moved to group 1, because the skill structure test (FR22) fails while it is there. The same test found `/srsp-propose` setting an undocumented stage `proposal-skipped`; it now sets `proposal-approved` and the Decision Log records the skip, as its log format already said.
- 2026-12-28: finding on partial PR 1 (#27): editing a PR's base does not start `validate.yml`, and re-running jobs reuses the old base. Group 2 decides: add `types: [opened, synchronize, reopened, edited]` with a job `if` that runs on `edited` only when `github.event.changes.base` is set, or document "close and reopen the PR".
- 2026-12-28: group 2. Base-change gap solved by triggering `validate.yml` on `edited` too; each job runs on `edited` only when `github.event.changes.base` is set, and the concurrency group gives title and description edits their own group so they never cancel a real run. `bin/srsp.js` reads `SRSP_TEST_NODE_VERSION` so tests can pretend to be an older Node. The package job also runs `srsp start` before `srsp doctor`, because doctor needs an active spec.
- 2026-12-28: during group 3.
  - `feature/` is an allowed branch prefix (engineer decision): `/srsp-apply` and `/srsp-pr` suggest `feature/<spec-name>`, so without it SRSP's own default branch would fail the naming check.
  - `findWatermarks` takes `[{ source, text }]`, so each hit names where it was found (PR description or commit hash).
  - The changelog check compares the `## [Unreleased]` section of `CHANGELOG.md` at the merge base and at the PR head (`addedUnreleasedLines(baseText, headText)`), instead of reading diff hunks, because a hunk may not include the section heading.
  - The changelog check skips release PRs (`release/vX.Y.Z`; `validate-release.js` checks their version entry) and the back-merge PR from `main`. Without this, every release PR into `main` would fail, because a release moves Unreleased into a version section.
  - The PR rules checkouts use the PR head commit, so `git log origin/<base>..HEAD` lists only the PR's commits, not GitHub's merge commit.
  - The required-checks guide lists the job names GitHub shows (`checks`, `test (ubuntu-latest, Node 22)`, `watermark`), not `workflow / job`. The test is in `tests/repo-files.test.js`, next to the FR25 test.
- 2026-12-28: during group 4.
  - Dependabot PRs target `development` and use `commit-message: { prefix: chore, include: scope }`, so their titles (`chore(deps): bump ...`, `chore(deps-dev): bump ...`) pass the naming check. A test checks both titles.
  - `report.yml` runs `srsp report active` every Monday at 13:00 UTC and on demand. GitHub runs a scheduled or manual workflow only from the default branch (`main`), so the first manual run (Verify-9) and the site link check (Verify-11) happen after release 0.3.0.
- 2026-12-28: during group 4. macOS test jobs waited for a GitHub runner and were cancelled on PR #29 and PR #31, even after re-runs. Running macOS only on PRs into `development`, `main`, and release branches was built and then declined by the engineer; the 3 OS x 2 Node matrix stays on every PR. The tests pass on all 3 OSes; a stuck macOS job is a GitHub capacity problem, and the engineer decides at merge time.
- 2026-12-28: during group 5.
  - `back-merge.js` holds the back-merge PR title and body (tested) and the `gh` calls. `release-tag.js` has a third mode, `version`, which `back-merge.yml` uses to find the release version. Both workflows find the release the same way.
  - `release-tag.yml` is one job: `release-tag.js create` with `RELEASE_TOKEN`, then `release-tag.js enforce` with the default token. Tag messages and behavior match the old workflows.
  - `release.yml` creates the GitHub Release with `gh release create --verify-tag`, with notes from `extract-changelog.js`.
  - actionlint 1.7.12 runs in the `checks` job through its pinned download script. `"$GITHUB_OUTPUT"` is now quoted in `validate.yml` for shellcheck.
  - `.claude/AGENTS.md` lists the new workflows, and notes that the back-merge PR is the one merge commit into `development`.
  - CHANGELOG `## [Unreleased]` now says "Planned as 0.3.0", because Node 22 is the new minimum.
