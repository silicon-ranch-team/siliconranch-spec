---
spec: archive-before-merge
stage: tasks
generated: 2026-12-11
---

# Tasks: Archive Specs Before Merge

## Implementation Tasks
- [x] Task-1: Update `/srsp-apply` and `/srsp-pr` ← TODO-1
- [x] Task-2: Update `/srsp-archive` ← TODO-2
- [x] Task-3: Add `srsp pre-merge` ← TODO-3
- [x] Task-4: Add the CI step, docs, and changelog entry ← TODO-4
- [x] Task-5: Improve the `srsp doctor` message ← TODO-5
- [x] Task-6: Update `/srsp-apply` Step 14, `/srsp-archive`, `/srsp-pr`, docs, and changelog for regular and partial PRs ← TODO-6

## Verification Tasks
- [x] Verify-1: Manual check of the archive choices after a PR (FR1)
- [x] Verify-2: Manual check of the archive commit message, the engineer's push, and the open PR showing the move (FR2)
- [x] Verify-3: Manual check of the warning on `development` (FR3)
- [x] Verify-4: Tests for in-progress, draft, done, archived, and ignored specs, and a missing base branch (FR4)
- [x] Verify-5: CI fails on an unarchived, implemented spec (FR5)
- [x] Verify-6: Manual check of partial PRs: an earlier partial PR does not archive; the last one, or a last commit on the parent branch, does (FR6)

## Review / Release Tasks
- [x] Engineer review and approval
- [x] Engineer commits approved changes
- [x] Engineer creates pull request
- [x] Archive this spec on the feature branch before merging

## Verification Results (before reopen)
- Verify-2 passed on PR #25: engineer used the archive commit message, pushed, and the PR showed the move.
- Verify-5 passed on PR #25: the archive check failed before the archive commit and passed after it.
- Verify-1, Verify-3, Verify-6 ran on 2026-12-23 in a throwaway repo. Each passed on its main point and produced rules A to D below.

## Reopen Tasks

Reopened at 2026-12-23T06:04:49Z from `archived`.
Reason: feature-request.
Ticket: none.

- [x] Reopen-1: Confirm the spec context and current codebase state still match the original requirements.
- [x] Reopen-2: Update requirements for rules A to D: A) open PR -> switch to its branch and archive there, cleanup branch only after merge, PR state from `gh pr view` or the engineer; B) Archived only after Done; C) partial PR detected by target branch (never into development/develop, main/master/production, or `release/vX.Y.Z`; parent branches include `hotfix/<name>` and `release/<name>`); D) last partial PR named by the engineer or with `final` in the branch name, final PR number logged and committed on the parent branch.
- [x] Reopen-3: Update `proposal.md`, `design.md`, and/or `tasks.md` to reflect the new work.
- [x] Reopen-4: Run `/srsp-doctor` and `/srsp-coverage` to validate the updated artifacts.

## Iteration 2 — Implementation Tasks
- [x] Task-7: Add `src/branch-rules.js` and the `srsp pr-type` command, registered in `src/cli.js` and `help.js` ← TODO-7
- [x] Task-8: Update `/srsp-apply` Steps 13 and 14 ← TODO-8
- [x] Task-9: Update `/srsp-archive` Step 2 ← TODO-9
- [x] Task-10: Update `/srsp-archive` Step 4 and its rules ← TODO-10
- [x] Task-11: Extend `srsp pre-merge` with the Done-before-Archived and cancelled checks ← TODO-11
- [x] Task-12: Widen the CI archive check in `validate.yml` ← TODO-12
- [x] Task-14: Bump to 0.2.4 in the release flow and add the "what changes for you" note to `CHANGELOG.md` ← TODO-13
- [x] Task-13: Update `docs/state-machine.md` (including a short "Finished, Done, and Cancelled" definition), `docs/tutorial.md`, `docs/cli.md`, `docs/spec-driven-framework.md`, `README.md`, the `/srsp-pr` reminder, and `CHANGELOG.md` ← TODO-13

## Iteration 2 — Verification Tasks
- [x] Verify-7: Unit tests for `classifyTarget`, `isFinalBranch`, and `nextPartialNumber` (FR1, FR6, FR7)
- [x] Verify-8: Integration tests for `srsp pr-type`, including `pr-target` from `.srsp-config.md` and bad options (FR6, FR7)
- [x] Verify-9: Integration tests for `srsp pre-merge`: done then archived passes, archived without done fails, cancelled in `archive/` fails, Done left in place fails, cancelled left in place passes, untouched old archive passes (FR8)
- [x] Verify-10: Test that `validate.yml` runs on PRs into `development`, `main`, and `release/**`, and runs the archive step for those bases (FR5)
- [x] Verify-11: Manual check in a throwaway repo: `/srsp-archive` on `development` with an open PR switches to the PR branch; with an open PR whose branch is only on the remote fetches and switches to it; with a merged PR offers the cleanup branch; with uncommitted changes asks to commit first (FR3)
- [x] Verify-12: Manual check: a partial series ending with a `-final` branch logs `final partial PR` and commits it on the parent branch (FR7)
- [x] Verify-13: Manual check: `/srsp-archive` offers only `Done and archive` or `Cancel`, and writes `[done]` before `[archived]` (FR8)
- [x] Verify-14: Full test suite passes, so FR2 and FR4 behavior is unchanged (FR2, FR4)

## Iteration 2 — Review / Release Tasks
- [x] Engineer review and approval
- [x] Engineer commits approved changes
- [x] Engineer creates pull request
- [x] Mark this spec Done and archive it in the last commit of the PR
