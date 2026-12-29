---
spec: ci-hardening
title: CI Hardening and Test Coverage
author: Gabriel Jaramillo
status: archived
stage: archived
explored: 2026-12-24T05:39:22Z
proposed: 2026-12-27T23:49:09Z
applied: 2026-12-28T20:58:00Z
archived: 2026-12-28T22:23:44Z
created-at: 2026-12-23T04:49:13Z
stage-changed-at: 2026-12-28T22:23:44Z
created: 2026-12-23
updated: 2026-12-28T22:23:44Z
last-run: 2026-12-28T20:49:13Z
test-result: passed (357/357)
commit-hash: 2488bb8
pr-url: https://github.com/silicon-ranch-team/siliconranch-spec/pull/32
base-branch: development
ticket-url: ""
---

# Spec: CI Hardening and Test Coverage

## Context
SRSP has 6 GitHub workflows (`validate.yml`, `release-check.yml`, `release.yml`, `tag-create.yml`, `tag-enforce.yml`, `docs.yml`) and 68 tests. Only 15 tests check behavior (`srsp pre-merge` and one `srsp doctor` case); the other 53 only check that Markdown frontmatter parses. Gaps found on 2026-12-22:
- `validate.yml` runs only on PRs into `development` and `main`, so partial PRs into a parent branch (`archive-before-merge` FR6) get no tests.
- Tests run only on Linux with Node 18; the engineer works on Windows.
- `package.json` `main` points to the missing `src/index.js`, so `require('silicon-ranch-spec')` crashes. `package.json` has no `repository` field.
- `init`, `start`, `status`, `switch`, `report`, `help`, the `.github/scripts/` validators, the workflows, and the skills have no tests.
- `/srsp-apply` Step 11 still tells Claude to add a `Co-Authored-By: Claude` line, against the no-watermark rule.
- `mkdocs.yml` `site_url` points to `zerooneit.github.io/custom-spec-driven-development`, but the repository is `silicon-ranch-team/siliconranch-spec`.
- `tag-create.yml` and `tag-enforce.yml` contain about 50 lines of shell each, mostly duplicated, inside the YAML.

## Goal
Every PR, on every supported OS and Node version, runs tests that cover the CLI, the validators, the workflows, and the skill files, and CI enforces the project's own rules (no Claude watermark, branch and PR naming, archive before merge).

## Requirements (user-provided)

### Workflows
1. Run tests on every PR, whatever its target branch. The archive check (`srsp pre-merge`) stays limited to PRs into `development`.
2. Test matrix: Windows, macOS, and Linux, with Node 18, 20, and 22.
3. Package install test: build the npm package (`npm pack`), install it in an empty folder, and run `srsp init` and `srsp doctor`. Fix `package.json` `main` so the package loads.
4. No-watermark check: fail a PR if any commit message or the PR description contains `Co-Authored-By: Claude` or `Generated with Claude Code`. Remove the `Co-Authored-By` instruction from `/srsp-apply` Step 11.
5. Branch and PR title check: branch names start with a standard type (`feat/`, `fix/`, `chore/`, `ci/`, `docs/`, `refactor/`, `test/`, `release/`, `hotfix/`), and PR titles follow `type(scope): summary`.
6. Skill check workflow (runs the skill structure tests from layer 5).
7. Back-merge: after a release merges into `main`, open a PR from `main` into `development` automatically.
8. GitHub Release and npm provenance: on a version tag, create a GitHub Release with that version's changelog entry, and publish with `npm publish --provenance`. Add the `repository` field to `package.json`.
9. Weekly spec report: run `srsp report` on a schedule and post unfinished or stale specs to the job summary or an issue.
10. Dependabot for GitHub Actions versions and npm dev dependencies.
11. Fix `mkdocs.yml` `site_url` to match the real repository's GitHub Pages address.
12. Faster CI: cancel older runs of the same PR when a new commit is pushed (`concurrency` with `cancel-in-progress`), and cache npm downloads (`actions/setup-node` `cache: npm`).
13. `docs.yml` builds with `mkdocs build --strict`, the same as `validate.yml`, so the published site never has broken internal links.
14. One Node version source: every workflow reads the version from `package.json` (`node-version-file`) or the test matrix, instead of `validate.yml` hard-coding Node 18.
15. External link check for the docs and README (for example with lychee), on PRs that change Markdown and once a week.
16. Changelog check: a PR that changes `src/`, `bin/`, or `.claude/skills/` must add a line under `Unreleased` in `CHANGELOG.md`, unless it has a `no-changelog` label.
17. Merge `tag-create.yml` and `tag-enforce.yml` into one workflow that uses the shared script from test layer 4, so the tag logic lives in one place.

### Test layers (all with `node:test`, no new runtime dependencies)
1. CLI integration tests for every command (`init`, `start`, `status`, `switch`, `report`, `help`, `doctor`, `pre-merge`), using a shared temporary Git repo helper in `tests/helpers/`.
2. Unit tests for small functions (frontmatter reader, option parsing, stage lists); commands export their functions.
3. Validator tests: good and bad sample files in `tests/fixtures/` for `validate-specs.js`, `validate-release.js`, and `validate-srsp-config.js`.
4. Workflow checks: actionlint in CI, and the shell logic in `tag-create.yml` and `tag-enforce.yml` moved into scripts under `.github/scripts/` with tests.
5. Skill structure tests: every skill has a valid name and description; every `/srsp-*` command it mentions exists; every stage it names exists in `docs/state-machine.md`; no skill adds a `Co-Authored-By` line.
6. Coverage report with `node --test --experimental-test-coverage` (Node 20 or newer).

## Acceptance Criteria (user-provided, if any)
- A PR into any branch runs the tests on all 9 OS and Node combinations.
- A new push to a PR cancels its older CI run.
- A PR that changes code or skills without a changelog line fails, unless labeled `no-changelog`.
- The package install test passes, and `require('silicon-ranch-spec')` no longer crashes.
- A commit or PR description with a Claude watermark fails CI.
- Every CLI command and every validator script has tests.

## Notes
- Exploration (2026-12-24): facts changed by PR #26 (archive-before-merge iteration 2). The archive check now runs on PRs into `development`, `main`, and `release/**` (not only `development`), and the suite has 119 tests (not 68). Requirement 1 and the Context keep their original text; the proposal uses the current facts.
- Exploration (2026-12-24): workflow 7 (back-merge) decided as "automatic PR, human merges". After a release merges into `main`, a workflow opens a PR from `main` into `development`; it never merges. An engineer reviews it and merges with a merge commit (not rebase), so `main`'s history is kept on `development`. Options discussed: manual, automatic PR with human merge, fully automatic.
- Out of scope for now: tests of Claude's real behavior when following a skill (each run uses the model and costs money).
- Starts after PR #25 (`archive-before-merge`) is merged. Order relative to `workspace-orchestrator` is the engineer's choice.
- The no-watermark check is the CI version of the engineer's standing rule: commits and PRs never credit Claude.
- Exploration (2026-12-24): Node support moves to Node 22 and newer. Node 18 and 20 are deprecated (both past end of life). `package.json` `engines` becomes `>=22`; the test matrix is Windows, macOS, and Linux with Node 22 and 24 (6 combinations), replacing workflow 2's 18/20/22. The CHANGELOG states the change under "What changes for you". Back-merge PR merge method confirmed: merge commit.
- Exploration (2026-12-24): delivery as partial PRs into the parent branch `feat/ci-hardening`, in 5 groups (tests, matrix, rules, docs, release-final); the last branch is `feat/ci-hardening-release-final`. Added FR24: fix the `spec:` key `srsp start` writes into per-spec `.srsp-config.md`.

## Decision Log
- 2026-12-23T04:49:13Z [submitted] spec submitted: workflows 1 to 11 and test layers 1 to 6, from the CI review on 2026-12-22
- 2026-12-23T04:49:49Z [submitted] spec updated: added workflows 12 to 17 (faster CI, strict docs deploy, one Node version source, external link check, changelog check, single tag workflow)
- 2026-12-24T05:39:22Z [exploring] exploration: clarified workflow 7, back-merge is an automatic PR from main into development, merged by an engineer with a merge commit
- 2026-12-24T05:42:07Z [exploring] exploration: clarified Node support, minimum Node 22, deprecate Node 18 and 20, test matrix Node 22 and 24 on 3 OSes
- 2026-12-24T05:51:13Z [exploring] exploration: clarified delivery, 5 partial PRs into feat/ci-hardening; initial proposal.md drafted (FR1-FR24)
- 2026-12-24T06:09:15Z [exploring] exploration: clarified open questions, Node 22 minimum with newer versions supported and a CLI stop below 22; weekly report in job summary only; link check with the lychee GitHub Action
- 2026-12-24T06:11:33Z [proposal-draft] proposal refined: design.md (scripts in .github/scripts, 9 workflows, TODO-1 to 28, testing strategy) and tasks.md (Task-1 to 28 in 5 groups, Verify-1 to 25) generated; FR3 main set to src/cli.js
- 2026-12-27T23:47:33Z [proposal-draft] proposal refined: FR1 moved to group 1; FR16 changelog check only on PRs into development and main; FR26 required-checks guide added (engineer enables branch protection later, when the GitHub plan allows); FR9 and FR10 moved to group 4 (docs-maintenance); FR25 .claude/sessions/ in .gitignore; FR15 link check postponed to a later spec
- 2026-12-27T23:49:09Z [proposal-approved] proposal approved: ready for /srsp-apply
- 2026-12-27T23:54:00Z [implementing] implementation started: group 1 (partial PR 1) on feat/ci-hardening-tests, branched from feat/ci-hardening
- 2026-12-27T23:54:00Z [implementing] task complete: Task-1 to Task-8 and Task-29 (test helper, exported helpers, CLI tests for every command, unit tests, checker scripts importable with sample files, skill structure tests, srsp start config fix, tests on every PR, .claude/sessions/ ignored). Also removed the Co-Authored-By line from /srsp-apply Step 11 (needed by the skill test) and fixed /srsp-propose using the undocumented stage proposal-skipped (found by the skill test)
- 2026-12-27T23:54:00Z [verified] tests run: passed 223/223 (104 new); validate-specs, validate-srsp-config (no warnings), srsp doctor OK. Verify-18, 19, 20, 22, 24, 26 done; Verify-1 CI evidence comes from partial PR 1
- 2026-12-27T23:59:48Z [review-approved] engineer review approved: group 1 (partial PR 1), ready to commit
- 2026-12-28T00:10:53Z [committed] commit created: c53b740 (group 1, partial PR 1)
- 2026-12-28T00:12:19Z [pr-created] partial PR 1 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/27
- 2026-12-28T00:12:19Z [implementing] partial PR 1 kept open, more to come: archive at the last partial PR
- 2026-12-28T00:50:30Z [implementing] finding on partial PR 1: changing a PR's base branch does not start validate.yml (pull_request default types are opened, synchronize, reopened), and re-running jobs reuses the old base. Workaround: close and reopen the PR. To handle in group 2 (trigger on base change, or document it)
- 2026-12-28T00:54:46Z [implementing] partial PR 1 replaced: #27 (opened against development, then retargeted) closed; same commit c53b740 now in https://github.com/silicon-ranch-team/siliconranch-spec/pull/28 into feat/ci-hardening. Still partial PR 1
- 2026-12-28T00:55:57Z [implementing] Verify-1 CI evidence: Validate PR passed on partial PR 1 (#28 into feat/ci-hardening), tests ran, archive check skipped
- 2026-12-28T01:28:58Z [implementing] partial PR 1 (#28) merged into feat/ci-hardening as b0b6ac8; group 2 started on feat/ci-hardening-matrix
- 2026-12-28T01:31:08Z [implementing] task complete: Task-9 to Task-15 (3 OS x Node 22/24 test matrix, engines >=22 with src/node-version.js and the check in bin/srsp.js, package install job and main -> src/cli.js, skill check step, concurrency and npm cache, node-version-file outside the matrix, coverage script and run summary). Base-change gap: validate.yml also runs on edited, only when the base changed
- 2026-12-28T01:31:08Z [verified] tests run: passed 255/255 (32 new); npm run coverage passes (90% lines); package packed, installed in an empty project, srsp init/start/doctor and require() work. Verify-14 done; Verify-2, 3, 6, 12, 23 CI evidence comes from partial PR 2
- 2026-12-28T01:53:07Z [review-approved] engineer review approved: group 2 (partial PR 2), ready to commit
- 2026-12-28T03:42:12Z [committed] commit created: 581295b
- 2026-12-28T03:42:12Z [pr-created] partial PR 2 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/29
- 2026-12-28T03:42:12Z [implementing] partial PR 2 kept open, more to come: archive at the last partial PR
- 2026-12-28T03:42:12Z [implementing] Verify-2, 3, 6 CI evidence: run 52205781467 on partial PR 2 passed, 6 test jobs (ubuntu, windows, macos x Node 22, 24), package and skill check passed. macOS jobs first cancelled after 15m because GitHub had no macOS arm64 runners; passed on re-run. Coverage report step passed; Verify-23 waits on the engineer reading the job summary
- 2026-12-28T03:53:44Z [implementing] Verify-23 evidence: engineer confirmed the coverage table in run 52205781467 job summary (file, line %, branch %, func %, uncovered lines), filled per file
- 2026-12-28T03:54:56Z [implementing] partial PR 2 (#29) merged into feat/ci-hardening as d29a9a6; group 3 started on feat/ci-hardening-rules
- 2026-12-28T04:15:00Z [implementing] decision: feature/ is an allowed branch prefix for the naming check (FR5), because /srsp-apply and /srsp-pr suggest feature/<spec-name>
- 2026-12-28T04:15:00Z [implementing] task complete: Task-16, 17, 18, 30 (check-watermark.js, check-pr-naming.js, check-changelog.js, pr-rules.yml with watermark, naming, changelog jobs; required-checks guide and PR rules section in docs/cli.md). Changelog check skips release/vX.Y.Z and main heads
- 2026-12-28T04:15:00Z [verified] tests run: passed 313/313 (58 new); validators pass; check-watermark and check-pr-naming pass on this branch. Verify-5 and 27 done; Verify-4 and 16 CI evidence comes from partial PR 3
- 2026-12-28T04:38:19Z [review-approved] engineer review approved: group 3 (partial PR 3), ready to commit
- 2026-12-28T05:16:35Z [committed] commit created: 419ffa0
- 2026-12-28T05:16:35Z [pr-created] partial PR 3 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/30
- 2026-12-28T05:16:35Z [implementing] partial PR 3 kept open, more to come: archive at the last partial PR
- 2026-12-28T05:16:35Z [implementing] Verify-16 CI evidence: on partial PR 3 (#30 into feat/ci-hardening) the changelog job was skipped; watermark, naming, and all 8 Validate PR jobs passed (runs 52226048889, 52226047233). Verify-4 still needs a PR with a watermark line that fails
- 2026-12-28T05:16:35Z [implementing] partial PR 3 (#30) merged into feat/ci-hardening as 60de5e7; group 4 started on feat/ci-hardening-docs-maintenance
- 2026-12-28T05:17:38Z [implementing] task complete: Task-19, 20, 24, 25 (mkdocs.yml site_url set to the real Pages address, docs.yml builds with --strict, report.yml weekly and on demand into the run summary, .github/dependabot.yml for github-actions and npm into development with chore(deps) titles)
- 2026-12-28T05:17:38Z [verified] tests run: passed 321/321 (8 new). mkdocs is not installed locally; the checks job runs mkdocs build --strict on the PR. Verify-10 and 13 done; Verify-9 and 11 need main (manual report run, site links after deploy), so they are checked at release 0.3.0
- 2026-12-28T05:26:44Z [verified] decision: keep MkDocs in this spec; moving the docs site to Docusaurus becomes a later spec (docs-docusaurus), after ci-hardening
- 2026-12-28T05:27:09Z [review-approved] engineer review approved: group 4 (partial PR 4), ready to commit
- 2026-12-28T18:39:04Z [committed] commit created: 4a3ba69
- 2026-12-28T18:39:04Z [pr-created] partial PR 4 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/31
- 2026-12-28T18:39:04Z [implementing] partial PR 4 kept open, more to come: archive at the last partial PR
- 2026-12-28T18:54:10Z [implementing] CI on partial PR 4 (run 52360050344): checks (mkdocs build --strict) passed; 5 of 6 test jobs, package, watermark, naming passed; changelog skipped. test (macos-latest, Node 24) cancelled after 15m with no runner (GitHub macOS arm64 capacity), the second time after PR #29
- 2026-12-28T20:28:15Z [implementing] review requested changes: macOS test jobs keep waiting for a GitHub runner and block partial PRs (PR #29, PR #31). Change added to group 4 (partial PR 4): the test matrix runs macOS only on PRs into development, main, and release/vX.Y.Z; partial PRs test Linux and Windows. Guide in docs/cli.md updated
- 2026-12-28T20:28:15Z [verified] tests run: passed 322/322 (1 new)
- 2026-12-28T20:29:59Z [review-approved] engineer review approved: macOS only on PRs into development, main, and release/vX.Y.Z (option A), as a second commit on partial PR 4; re-runs of the macOS job kept failing to get a runner
- 2026-12-28T20:39:05Z [implementing] decision: engineer declined the macOS change; validate.yml, its tests, and docs/cli.md reverted to commit 4a3ba69. The test matrix stays 3 OS x Node 22, 24 on every PR. Partial PR 4 (#31) stays open, more to come
- 2026-12-28T20:45:37Z [implementing] partial PR 4 (#31) merged into feat/ci-hardening as e9aa5aa; group 5 (last partial PR) started on feat/ci-hardening-release-final
- 2026-12-28T20:49:13Z [implementing] task complete: Task-22, 23, 26, 27, 28 (back-merge.yml and back-merge.js, PR template back-merge line; extract-changelog.js, npm publish --provenance, GitHub Release, package.json repository; release-tag.js and release-tag.yml, tag-create.yml and tag-enforce.yml removed; actionlint step; README, docs/cli.md, AGENTS.md, CHANGELOG Unreleased planned as 0.3.0)
- 2026-12-28T20:49:13Z [verified] tests run: passed 357/357 (35 new); actionlint 1.7.12 passes locally (without shellcheck); spec validation passes. Verify-17 done; Verify-21 and 25 CI evidence comes from partial PR 5 and the final PR; Verify-7 and 8 are checked at release 0.3.0
- 2026-12-28T20:55:40Z [review-approved] engineer review approved: group 5 (partial PR 5, last), ready to commit
- 2026-12-28T20:58:00Z [committed] commit created: 2488bb8
- 2026-12-28T20:58:00Z [pr-created] partial PR 5 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/32
- 2026-12-28T20:58:00Z [applied] apply complete: implemented, verified, reviewed, committed, PR created/skipped
- 2026-12-28T20:58:00Z [applied] archive: last partial PR
- 2026-12-28T21:22:59Z [applied] partial PR 5 (#32) merged into feat/ci-hardening as 1809919 before the archive commit; per /srsp-apply Step 14 (all partial PRs are merged), the spec is archived on feat/ci-hardening as the last commit before its PR into development
- 2026-12-28T21:22:59Z [applied] Verify-21 CI evidence: the checks job on partial PR 5 (actionlint 1.7.12 with shellcheck) passed; watermark and naming passed, changelog skipped; macOS Node 24 again got no runner (cancelled)
- 2026-12-28T21:22:59Z [applied] RELEASE_TOKEN checked by the engineer: Contents read and write (added), Pull requests read and write, expires 2027-08
- 2026-12-28T22:23:44Z [applied] final partial PR: 5 https://github.com/silicon-ranch-team/siliconranch-spec/pull/32
- 2026-12-28T22:23:44Z [done] spec done: all 5 partial PRs merged into feat/ci-hardening; all tasks done; Verify-4, 7, 8, 9, 11, 12, 25 left for the final PR and the 0.3.0 release
- 2026-12-28T22:23:44Z [archived] spec archived: moved to .claude/specs/archive/ci-hardening on feat/ci-hardening, the last commit before its PR into development
- 2026-12-28T22:40:00Z [archived] finalize commit: committed by engineer (da51c31)
