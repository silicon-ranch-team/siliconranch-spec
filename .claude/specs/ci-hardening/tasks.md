---
spec: ci-hardening
stage: tasks
generated: 2026-12-24
---

# Tasks: CI Hardening and Test Coverage

Delivery: 5 partial PRs into the parent branch `feat/ci-hardening`, then one PR into `development`. Each group ends with its own review, commit, and partial PR.

## Group 1 — `feat/ci-hardening-tests` (partial PR 1)
- [x] Task-1: Add `tests/helpers/repo.js` ← TODO-1
- [x] Task-2: Export helper functions from `src/commands/*.js`, behavior unchanged ← TODO-2
- [x] Task-3: CLI integration tests for all 9 commands ← TODO-3
- [x] Task-4: Unit tests for exported helpers ← TODO-4
- [x] Task-5: Export validator check functions; add fixtures and validator tests ← TODO-5
- [x] Task-6: Add `tests/skills.test.js` ← TODO-6
- [x] Task-7: Fix `srsp start` writing `spec:` into the per-spec `.srsp-config.md` ← TODO-7
- [x] Task-8: `validate.yml` on PRs into any branch; keep archive check scope ← TODO-8
- [x] Task-29: Add `.claude/sessions/` to `.gitignore` ← TODO-29

## Group 2 — `feat/ci-hardening-matrix` (partial PR 2)
- [x] Task-9: `test` job matrix 3 OS x Node 22, 24 ← TODO-9
- [x] Task-10: `engines >=22`, `src/node-version.js`, check in `bin/srsp.js` ← TODO-10
- [x] Task-11: `package` job and `main` -> `src/cli.js` ← TODO-11
- [x] Task-12: Skill check step ← TODO-12
- [x] Task-13: `concurrency` and `cache: npm` ← TODO-13
- [x] Task-14: `node-version-file` everywhere outside the matrix ← TODO-14
- [x] Task-15: `coverage` script and job summary step ← TODO-15

## Group 3 — `feat/ci-hardening-rules` (partial PR 3)
- [ ] Task-16: `check-watermark.js` and `pr-rules.yml` step (the `Co-Authored-By` line in `/srsp-apply` Step 11 was already removed in group 1, because the skill test needs it) ← TODO-16
- [ ] Task-17: `check-pr-naming.js` and step ← TODO-17
- [ ] Task-18: `check-changelog.js` and step, only on PRs into `development` and `main`, with `no-changelog` label ← TODO-18
- [ ] Task-30: Required-checks guide in `docs/cli.md` and its job-name test ← TODO-30

## Group 4 — `feat/ci-hardening-docs-maintenance` (partial PR 4)
- [ ] Task-19: `mkdocs.yml` `site_url` ← TODO-19
- [ ] Task-20: `docs.yml` `--strict` ← TODO-20
- [ ] Task-24: `report.yml` ← TODO-24
- [ ] Task-25: `.github/dependabot.yml` ← TODO-25

## Group 5 — `feat/ci-hardening-release-final` (partial PR 5, last)
- [ ] Task-22: `back-merge.yml` and PR template back-merge line ← TODO-22
- [ ] Task-23: `extract-changelog.js`, `--provenance`, GitHub Release, `repository` field ← TODO-23
- [ ] Task-26: `release-tag.js`, `release-tag.yml`, delete the two old tag workflows ← TODO-26
- [ ] Task-27: actionlint step and extended workflow test ← TODO-27
- [ ] Task-28: Docs and CHANGELOG "What changes for you" ← TODO-28

## Verification Tasks
- [x] Verify-1: Workflow test: `validate.yml` triggers on PRs into any branch, archive step `if` covers only development, main, `release/vX.Y.Z`; CI evidence on partial PR 1 (into `feat/ci-hardening`: tests run, archive skipped) (FR1)
- [ ] Verify-2: Unit test `isSupported` (21.9 false, 22.0 true, 24.x true, 26.x true); CLI test: stop message below 22; workflow test: matrix has 3 OS x 22, 24; CI shows 6 test jobs (FR2)
- [ ] Verify-3: `package` job passes in CI, including `require('silicon-ranch-spec')` (FR3)
- [ ] Verify-4: Unit tests for `findWatermarks` (PR body hit, commit hit, case-insensitive, clean text); skill test finds no `Co-Authored-By`; a test PR with the line fails (FR4)
- [ ] Verify-5: Unit tests for `checkBranch` and `checkTitle` (each prefix, `main`, `dependabot/`, bad name, bad title) (FR5)
- [ ] Verify-6: Skill check step runs in CI; a fixture skill with no description fails the skill test (FR6)
- [ ] Verify-7: Unit test `releaseVersionFromRef`; workflow test: `back-merge.yml` runs on push to `main`, calls `gh pr create --base development --head main`, has no merge command, body mentions merge commit; check at the next release (FR7)
- [ ] Verify-8: Unit test `changelogSection`; workflow test: `--provenance`, `id-token: write`, release step; `package.json` has `repository`; check release page and npm provenance at the next release (FR8)
- [ ] Verify-9: Workflow test: `report.yml` has `schedule` and `workflow_dispatch`, writes to `$GITHUB_STEP_SUMMARY`, opens no issue; manual run shows the report (FR9)
- [ ] Verify-10: Test parses `.github/dependabot.yml` and finds `github-actions` and `npm` (FR10)
- [ ] Verify-11: Test reads `mkdocs.yml` `site_url` = `https://silicon-ranch-team.github.io/siliconranch-spec/`; manual check of site links after deploy (FR11)
- [ ] Verify-12: Workflow test: PR workflows have `concurrency.cancel-in-progress: true` and `cache: npm`; CI evidence: second push cancels the first run (FR12)
- [ ] Verify-13: Workflow test: `docs.yml` runs `mkdocs build --strict` (FR13)
- [x] Verify-14: Workflow test: no workflow hard-codes `node-version` outside the matrix (FR14)
- Verify-15: none, FR15 postponed to a later spec
- [ ] Verify-16: Unit tests for `checkChangelog` (src change without line fails, with line passes, `no-changelog` label passes, docs-only change passes); workflow test: changelog job `if` runs only for `development` and `main` bases; CI evidence: partial PR 3 skips it (FR16)
- [ ] Verify-17: Unit tests for `tagState` and `releaseVersionFromRef`; workflow test: `tag-create.yml` and `tag-enforce.yml` are gone and `release-tag.yml` runs both modes (FR17)
- [x] Verify-18: CLI integration tests pass for all 9 commands, with a pass and a fail case each (FR18)
- [x] Verify-19: Unit tests pass for exported command helpers (FR19)
- [x] Verify-20: Validator tests: each bad fixture fails with the expected message, each good one passes (FR20)
- [ ] Verify-21: actionlint step passes in CI; script tests pass (FR21)
- [x] Verify-22: Skill structure tests: one failing fixture per rule (FR22)
- [ ] Verify-23: CI job summary shows line coverage per file (FR23)
- [x] Verify-24: CLI test: `srsp start` creates a per-spec `.srsp-config.md` that `validate-srsp-config.js` accepts with no warning (FR24)
- [x] Verify-26: Test reads `.gitignore` and finds `.claude/sessions/`; `git status` does not list a new file there (FR25)
- [ ] Verify-27: Test: every job name in the `docs/cli.md` required-checks guide exists in a workflow file (FR26)
- [ ] Verify-25: Full suite passes on Windows locally and on all 6 CI jobs (NFR1, NFR2: CI under 10 minutes)

## Review / Release Tasks
- [ ] Engineer review and approval (per group)
- [ ] Engineer commits approved changes (per group)
- [ ] Engineer opens partial PRs 1 to 5 into `feat/ci-hardening`; every link logged
- [ ] Mark this spec Done and archive it in the last partial PR (`feat/ci-hardening-release-final`)
- [ ] Engineer opens the PR `feat/ci-hardening` -> `development`
