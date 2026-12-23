---
spec: archive-before-merge
stage: proposal
generated: 2026-12-11
---

# Proposal: Archive Specs Before Merge

## Summary
Archiving becomes the last commit on the feature branch. It happens after the PR is opened, so the PR link is saved with the spec, and before the merge. A check can block the merge when this was missed.

## Functional Requirements
1. FR1: After opening or skipping the PR, `/srsp-apply` offers to archive now or later, before the merge. Acceptance: both choices state that the merge must wait for the archive.
2. FR2: `/srsp-archive` moves the spec on the feature branch, then provides a commit message for only that change. Acceptance: by default the engineer commits and pushes; SRSP does it only if the engineer chooses `Commit for me`. After the push, the open PR shows the move.
3. FR3: If `/srsp-archive` runs on `development`, `main`, or `master`, it warns and offers to switch to the feature branch, or to create a cleanup branch if the PR is already merged. Acceptance: it never commits the archive directly to those branches.
4. FR4: `srsp pre-merge [--base <branch>] [--ignore <spec>]` fails when a spec changed on the branch is still in progress. Acceptance: it names the spec and the command that fixes it.
5. FR5: This repository runs that check on PRs into `development`, and the docs show other teams how to add it. Acceptance: a PR with an unarchived, implemented spec fails.

## Non-Functional Requirements
1. NFR1: Stages and transitions in `docs/state-machine.md` stay the same.

## Constraints & Assumptions
- "In progress" means status `active` with a stage from `implementing` to `applied`. A PR that only shares a draft spec can still merge.
- Specs marked `done` or `cancelled` also pass, because those are existing ways to finish a spec.
- Review fixes that do not change the scope can be made after archiving without reopening the spec.
- GitHub blocks the merge only if the check is marked as required in the branch protection settings.

## Open Questions
None.

## Refinement Notes
- 2026-12-19T08:26:31Z: FR2 now matches `workspace-orchestrator` FR24: SRSP provides the commit message and the engineer commits and pushes by default.
