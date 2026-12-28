---
spec: ci-hardening
stage: proposal
generated: 2026-12-24
---

# Proposal: CI Hardening and Test Coverage

## Summary
Every PR into any branch runs the full test suite on Windows, macOS, and Linux with Node 22 and 24. CI enforces the project's own rules: no Claude watermark, branch and PR title naming, a changelog line for code changes (on PRs into `development` and `main`), and archive before merge. The tests grow from frontmatter checks to real coverage of every CLI command, validator script, workflow script, and skill file. SRSP's minimum Node version moves to 22. The work ships as 5 partial PRs into the parent branch `feat/ci-hardening`, then one PR into `development`.

## Delivery Plan (partial PRs into `feat/ci-hardening`)
| # | Branch | Contents |
|---|---|---|
| 1 | `feat/ci-hardening-tests` | Workflow 1 (tests on every PR, so every later partial PR is checked) and test layers 1, 2, 3, 5 (CLI integration tests, unit tests, validator fixtures, skill structure tests); shared helper in `tests/helpers/`; commands export their functions; `.claude/sessions/` in `.gitignore` |
| 2 | `feat/ci-hardening-matrix` | Workflows 2, 3, 6, 12, 14 and test layer 6 (OS x Node 22/24 matrix, package install test, skill check, concurrency and npm cache, one Node version source, coverage report); `engines >=22`; fix `package.json` `main` |
| 3 | `feat/ci-hardening-rules` | Workflows 4, 5, 16 (no-watermark check, branch and PR title check, changelog check); remove `Co-Authored-By` from `/srsp-apply` Step 11; required-checks guide |
| 4 | `feat/ci-hardening-docs-maintenance` | Workflows 9, 10, 11, 13 (weekly report, Dependabot, `site_url` fix, `mkdocs build --strict` on deploy) |
| 5 | `feat/ci-hardening-release-final` | Workflows 7, 8, 17 and test layer 4 (back-merge PR, GitHub Release and provenance, single tag workflow with tested scripts, actionlint) |

Group 1 goes first, so every later partial PR runs the tests. Groups 2 to 4 can be reordered. Group 5 holds only release items, which can be fully checked only at the next real release. Workflow 15 (external link check) is postponed to a later spec.

## Functional Requirements
1. FR1: Tests run on every PR, whatever its target branch. The archive check (`srsp pre-merge`) keeps running only on PRs into `development`, `main`, and `release/**`. — Acceptance: a PR into `feat/ci-hardening` runs the tests and skips the archive check; a PR into `development` runs both.
2. FR2: Test matrix of Windows, macOS, and Linux with Node 22 and 24 (6 combinations). `package.json` `engines` is `>=22`: Node 22 is the minimum and every newer version is supported. Node 18 and 20 are deprecated. `srsp` stops with a clear message on Node older than 22 ("SRSP needs Node 22 or newer. You have Node <version>."), and runs normally on 22 or newer. — Acceptance: each PR shows 6 test jobs; a test confirms the version check stops below 22 and passes on 22 and above; the CHANGELOG states the Node change under "What changes for you".
3. FR3: Package install test: `npm pack`, install in an empty folder, run `srsp init` and `srsp doctor`. `package.json` `main` points to `src/cli.js`, which exists and exports `run` and `COMMANDS`. — Acceptance: the job passes and `require('silicon-ranch-spec')` does not crash.
4. FR4: No-watermark check: a PR fails if any of its commit messages or its description contains `Co-Authored-By: Claude` or `Generated with Claude Code`. `/srsp-apply` Step 11 no longer adds a `Co-Authored-By` line. — Acceptance: a test PR with the line fails; one without passes.
5. FR5: Branch and PR title check: branch names start with `feat/`, `feature/`, `fix/`, `chore/`, `ci/`, `docs/`, `refactor/`, `test/`, `release/`, or `hotfix/`; PR titles follow `type(scope): summary`. — Acceptance: a bad branch name or title fails with a message naming the rule.
6. FR6: Skill check workflow runs the skill structure tests (FR22). — Acceptance: a skill with a missing description fails CI.
7. FR7: Back-merge: after a release merges into `main`, a workflow opens a PR from `main` into `development`. It never merges. The PR description says to merge with "Create a merge commit", not rebase. — Acceptance: merging a release PR opens the back-merge PR; nothing is merged automatically.
8. FR8: On a version tag, create a GitHub Release with that version's CHANGELOG entry, and publish with `npm publish --provenance`. `package.json` has a `repository` field. — Acceptance: the release page shows the changelog text; the npm page shows provenance.
9. FR9: Weekly `srsp report` on a schedule, writing unfinished or stale specs to the job summary only (no issue is opened). — Acceptance: a manual run of the workflow shows the report in the summary.
10. FR10: Dependabot for GitHub Actions versions and npm dev dependencies. — Acceptance: `.github/dependabot.yml` is valid and lists both.
11. FR11: `mkdocs.yml` `site_url` matches the real GitHub Pages address. — Acceptance: built pages link to the correct site.
12. FR12: Older CI runs of the same PR are cancelled on a new push, and npm downloads are cached. — Acceptance: pushing twice cancels the first run.
13. FR13: `docs.yml` builds with `mkdocs build --strict`. — Acceptance: a broken internal link fails the deploy.
14. FR14: Every workflow reads the Node version from `package.json` or the test matrix; none hard-code it. — Acceptance: a test parses every workflow and finds no hard-coded `node-version`.
15. FR15: Postponed to a later spec (external link check with the lychee GitHub Action). Links to outside sites can fail at random and make checks fail for no real reason. No tasks in this spec.
16. FR16: Changelog check, on PRs into `development` and `main` only (partial PRs into a parent branch are not checked, so one feature gets one entry): a PR that changes `src/`, `bin/`, or `.claude/skills/` must add a line under `Unreleased` in `CHANGELOG.md`, unless labeled `no-changelog`. — Acceptance: such a PR into `development` without a line fails; with the label it passes; a partial PR into `feat/ci-hardening` is not checked.
17. FR17: `tag-create.yml` and `tag-enforce.yml` become one workflow using a shared script in `.github/scripts/`. — Acceptance: tag behavior is unchanged and the script has tests.
18. FR18: CLI integration tests for every command (`init`, `start`, `status`, `switch`, `report`, `help`, `doctor`, `pre-merge`, `pr-type`) using a shared temporary Git repo helper. — Acceptance: each command has at least one passing and one failing case.
19. FR19: Unit tests for small functions (frontmatter reader, option parsing, stage lists). — Acceptance: the functions are exported and tested.
20. FR20: Validator tests with good and bad fixtures for `validate-specs.js`, `validate-release.js`, and `validate-srsp-config.js`. — Acceptance: each bad fixture fails with the expected message.
21. FR21: Workflow checks: actionlint in CI; shell logic from the tag workflows moved into tested scripts. — Acceptance: actionlint passes; scripts have tests.
22. FR22: Skill structure tests: valid name and description; every `/srsp-*` command mentioned exists; every stage named exists in `docs/state-machine.md`; no skill adds a `Co-Authored-By` line. — Acceptance: each rule has a failing fixture.
23. FR23: Coverage report with `node --test --experimental-test-coverage`, shown in the job summary. — Acceptance: the summary shows line coverage per file.
24. FR24: Fix `srsp start` writing a `spec:` key into the per-spec `.srsp-config.md`, which `validate-srsp-config.js` flags as unknown. — Acceptance: a new spec passes the config validator with no warning.

25. FR25: `.claude/sessions/` is listed in `.gitignore`, so session notes are never committed by accident. — Acceptance: a file in `.claude/sessions/` does not show in `git status`.
26. FR26: Required-checks guide: `docs/cli.md` lists which CI checks to mark as required in GitHub branch protection for `development` and `main`, and how to do it. CI blocks a merge only when its checks are required. Turning this on is a manual GitHub setting the engineer enables later, when the repository's GitHub plan allows it. — Acceptance: the guide names every required check by its exact job name, matching the workflow files (checked by a test).

## Non-Functional Requirements
1. NFR1: No new runtime dependencies. Tests use `node:test`; dev dependencies stay minimal.
2. NFR2: CI for a normal PR finishes in under 10 minutes.
3. NFR3: Every check that fails prints what rule was broken and how to fix it.

## Constraints & Assumptions
- Branch protection with required checks may need a paid GitHub plan for this repository; until it is enabled, red checks warn but do not block a merge.
- Partial PRs follow the archive-before-merge rules: every partial PR link is logged; the last one is `feat/ci-hardening-release-final`; the spec is Done and archived once, at the end.
- The back-merge PR needs the repo to allow merge commits, alongside rebase merges.
- Dropping Node 18 and 20 likely makes the next release 0.3.0, decided at release time.
- `gh` is not signed in locally; workflow behavior is checked in CI runs on PRs.

## Open Questions
- None.

## Refinement Notes
- 2026-12-24: open questions resolved. Node: minimum 22, newer versions supported, CLI stops below 22. Weekly report: job summary only. Link check: lychee GitHub Action.
- 2026-12-27: refinement 1. FR1 moved to group 1, so partial PRs get checks from the start. FR16 changelog check limited to PRs into `development` and `main`. FR26 added (required-checks guide; engineer enables branch protection later). Groups 4 and 5 rebalanced: FR9 and FR10 move to group 4 (`feat/ci-hardening-docs-maintenance`). FR25 added (`.claude/sessions/` in `.gitignore`). FR15 postponed to a later spec. FR6 reference fixed (FR22, not FR16).
