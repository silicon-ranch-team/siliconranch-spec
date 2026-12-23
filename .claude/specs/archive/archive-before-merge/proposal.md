---
spec: archive-before-merge
stage: proposal
generated: 2026-12-11
---

# Proposal: Archive Specs Before Merge

## Summary
Archiving is required for every finalized spec. For a regular PR it is the last commit on the PR branch, made once the PR is open, so the PR link is saved in the spec. For partial PRs it happens once, at the last partial PR or as a last commit on the parent branch after all partial PRs are merged. Either way it happens before the merge into the development branch. A check can block the merge when this was missed.

## Functional Requirements
1. FR1: For a regular PR, once the feature is complete and its PR is open, `/srsp-apply` archives the spec in the last commit on the PR branch. It is never skipped or left for after the merge. Acceptance: no choice skips the archive; the PR's last commit contains the archive and the PR link is saved in the spec.
2. FR2: `/srsp-archive` moves the spec on the feature branch, then provides a commit message for only that change. Acceptance: by default the engineer commits and pushes; SRSP does it only if the engineer chooses `Commit for me`. There is no option to skip the commit. After the push, the open PR shows the move.
3. FR3: If `/srsp-archive` runs on `development`, `main`, or `master`, it warns and offers to switch to the feature branch, or to create a cleanup branch if the PR is already merged. Acceptance: it never commits the archive directly to those branches.
4. FR4: `srsp pre-merge [--base <branch>] [--ignore <spec>]` fails when a spec changed on the branch is still in progress. Acceptance: it names the spec and the command that fixes it.
5. FR5: This repository runs that check on PRs into `development`, and the docs show other teams how to add it. Acceptance: a PR with an unarchived, implemented spec fails.
6. FR6: For partial PRs (several PRs from sub-branches into one parent branch such as `feat/`, `fix/`, `chore/`, `ci/`, or `release/`), the spec is archived only once, at the end of the series: either in the last partial PR, or after all partial PRs are merged, as a last commit on the parent branch. Earlier partial PRs never archive it. Partial PRs apply only to the development branch flow: a PR into the production branch is a hotfix, goes straight to what is broken, and is never partial. A PR counts as regular when it targets the development branch; for any other non-production target, SRSP asks whether it is a partial PR. Acceptance: `/srsp-apply` asks whether a partial PR is the last one; for an earlier one it records the PR, moves the spec back to `implementing`, and does not archive; every partial PR link is kept in the Decision Log; the parent branch's PR into the development branch contains the archive; partial PR choices are never offered for the production branch.

## Non-Functional Requirements
1. NFR1: Stages and transitions in `docs/state-machine.md` stay the same, plus one new transition: `pr-created -> implementing`, used only after a partial PR with more parts to come.

## Constraints & Assumptions
- "In progress" means status `active` with a stage from `implementing` to `applied`. A PR that only shares a draft spec can still merge.
- Specs marked `done` or `cancelled` also pass, because those are existing ways to finish a spec.
- Review fixes that do not change the scope can be made after archiving without reopening the spec.
- GitHub blocks the merge only if the check is marked as required in the branch protection settings.

## Open Questions
None.

## Refinement Notes
- 2026-12-19T08:26:31Z: FR2 now matches `workspace-orchestrator` FR24: SRSP provides the commit message and the engineer commits and pushes by default.
- 2026-12-23T04:12:33Z: FR1 and FR2 changed after the engineer's review: archiving is always required. It goes in the PR's last commit or one additional commit on the same PR branch. Removed `Archive later` and `Skip`.
- 2026-12-23T04:16:30Z: FR1 narrowed: a regular PR archives in its last commit once the PR is open (the pre-PR "archive in this commit" option was removed). Added FR6 for partial PRs.
- 2026-12-23T04:45:15Z: Review fixes: NFR1 allows `pr-created -> implementing` for partial PRs; a PR is regular only when it targets the development branch (other targets ask); production PRs are hotfixes and never partial; all partial PR links stay in the Decision Log; CI docs say to run the check only on PRs into the development branch.
