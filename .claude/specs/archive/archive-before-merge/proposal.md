---
spec: archive-before-merge
stage: proposal
generated: 2026-12-11
---

# Proposal: Archive Specs Before Merge

## Summary
Every finished spec is marked Done and then Archived, in one step and one commit, before its work is merged. For a regular PR this is the last commit on the PR branch, made once the PR is open, so the PR link is saved in the spec. For partial PRs it happens once, at the end of the series. SRSP tells regular and partial PRs apart by the target branch, goes straight to the PR branch when it is run elsewhere, and a CI check blocks the merge when the archive was missed.

## Functional Requirements
1. FR1: A PR is regular when it targets the development branch (`development` or `develop`), the production branch (`main`, `master`, or `production`; a hotfix goes straight to what is broken), or a release branch (`release/vX.Y.Z`). Once the work is complete and a regular PR is open, `/srsp-apply` marks the spec Done and Archived in the last commit on the PR branch. It is never skipped or left for after the merge. Acceptance: no choice skips the archive; the PR's last commit contains the archive and the PR link is saved in the spec.
2. FR2: `/srsp-archive` moves the spec with `git mv` on the PR branch, then provides a commit message for only that change. Acceptance: by default the engineer commits and pushes; SRSP does it only if the engineer chooses `Commit for me`. There is no option to skip the commit. After the push, the open PR shows the move.
3. FR3: If `/srsp-archive` runs on the development, production, or a release branch, it never commits there. It checks whether the spec's PR is merged, using `gh pr view <pr-url> --json state` when the GitHub CLI is signed in, or by asking the engineer otherwise (Git alone cannot tell after a rebase merge). If the PR is open, it fetches the PR branch from the remote if it is not local (the branch name comes from `gh`, or the engineer confirms it) and switches straight to it, with no menu, and archives there; if there are uncommitted changes it asks the engineer to commit them first and never stashes or discards them. If the PR is merged, it offers a cleanup branch `chore/archive-<spec-name>` from the development branch and a small PR. Acceptance: with an open PR the archive commit lands on the PR branch; with a merged PR it lands on the cleanup branch; the development, production, and release branches are never committed to.
4. FR4: `srsp pre-merge [--base <branch>] [--ignore <spec>]` fails when a spec changed on the branch is still in progress. Acceptance: it names the spec and the command that fixes it.
5. FR5: This repository runs that check on PRs into the development branch, the production branch (`main`), and release branches (`release/vX.Y.Z`), and the docs show other teams how to add it. Partial PRs into a parent branch are not checked. Acceptance: a PR into any of those three with an unarchived, implemented spec fails.
6. FR6: Any PR whose target is not a branch listed in FR1 is a partial PR into a parent branch, detected automatically with no question. Parent branches can come from the development branch (`feat/`, `fix/`, `chore/`, `ci/`, and so on), from the production branch (`hotfix/<name>`), or from a release (`release/<name>` that does not match `release/vX.Y.Z`). Partial PRs never target the development, production, or release branches directly. An earlier partial PR never archives the spec: SRSP logs `partial PR <n> opened: <url>`, where `<n>` is the number of `partial PR` entries already in the Decision Log plus 1, keeps the latest link in `pr-url`, and moves the spec from `pr-created` back to `implementing`. Acceptance: every partial PR link is in the Decision Log; no partial PR choices appear for a PR into the development, production, or release branch.
7. FR7: The last partial PR is the one the engineer names as last, or the one whose source branch name ends with `-final` or `_final` (any case, for example `feat/checkout-api-final`), which SRSP treats as last without asking. A name that only contains the word, such as `feat/finalize-checkout`, does not count. The spec is then marked Done and Archived either in that last partial PR, or, after all partial PRs are merged, as a last commit on the parent branch. Either way SRSP logs `final partial PR: <n> <url>`, reusing the last partial PR number, and that entry is part of the commit on the parent branch. Acceptance: the parent branch's PR into the development, production, or release branch contains the archive and the final partial PR entry.
8. FR8: A spec can be Archived only after it is Done. Finishing a spec always marks it Done and then Archived, in one step and one commit, with a Decision Log entry for each. `/srsp-archive` offers `Done and archive` or `Cancel`; there is no Done-only and no direct Archive. Cancelled specs stay in `.claude/specs/` for reference and are never moved to `archive/`. In single-project mode, a spec is archived only after it is Done. A spec counts as **finished** (completed) only when it is archived; Done alone is never finished. A cancelled spec stays cancelled: it is closed, not finished, and has no pending work. Acceptance: every archived spec has a `[done]` entry before its `[archived]` entry; `srsp pre-merge` fails on a changed spec that is Done but not under `archive/` ("Done but not archived"), and passes archived specs and cancelled specs left in place.

## Non-Functional Requirements
1. NFR1: Stages in `docs/state-machine.md` stay the same. Transitions change only as follows: add `pr-created -> implementing` (partial PR with more parts to come) and `done -> archived`; remove `applied -> archived`, so an archived spec always passes through `done`.

## Constraints & Assumptions
- "In progress" means status `active` with a stage from `implementing` to `applied`. A PR that only shares a draft spec can still merge.
- Any other long-lived target (for example `staging`) counts as a parent branch under FR6. Teams that use one as an integration branch can set it as their development branch with `pr-target` in `.srsp-config.md`.
- Review fixes that do not change the scope can be made after archiving without reopening the spec.
- GitHub blocks the merge only if the check is marked as required in the branch protection settings.
- Release branches keep the `release/vX.Y.Z` name; the `release/srsp-` prefix was considered and dropped.
- `srsp pr-type` reads the development branch from `pr-target` in `.srsp-config.md`; `--dev` only overrides it.
- This changes behavior for existing projects (no Done-only, no direct Archive, stricter CI), so it ships as 0.2.4 before `workspace-orchestrator` 0.3.0, with a "what changes for you" note in `CHANGELOG.md`. Specs a branch does not touch are not checked, so existing projects do not break.
- In a workspace, the same rules apply to each project spec, and the workspace spec is never Done or Archived while any project spec is not archived (`workspace-orchestrator` FR50, FR51).

## Open Questions
None.

## Refinement Notes
- 2026-12-19T08:26:31Z: FR2 now matches `workspace-orchestrator` FR24: SRSP provides the commit message and the engineer commits and pushes by default.
- 2026-12-23T04:12:33Z: FR1 and FR2 changed after the engineer's review: archiving is always required. It goes in the PR's last commit or one additional commit on the same PR branch. Removed `Archive later` and `Skip`.
- 2026-12-23T04:16:30Z: FR1 narrowed: a regular PR archives in its last commit once the PR is open (the pre-PR "archive in this commit" option was removed). Added FR6 for partial PRs.
- 2026-12-23T04:45:15Z: Review fixes: NFR1 allows `pr-created -> implementing` for partial PRs; a PR is regular only when it targets the development branch (other targets ask); production PRs are hotfixes and never partial; all partial PR links stay in the Decision Log; CI docs say to run the check only on PRs into the development branch.
- 2026-12-23T06:09:30Z: Reopened (feature-request). FR1 lists the branches a regular PR can target. FR3 switches straight to an open PR's branch and uses `gh pr view` or the engineer to check the PR state. FR6 detects partial PRs by target, allows `hotfix/<name>` and `release/<name>` parent branches. Added FR7 (last partial PR, `final` in the branch name, final PR logged on the parent branch) and FR8 (Done before Archived, one step; cancelled specs stay in place). NFR1 adds `done -> archived` and removes `applied -> archived`.
- 2026-12-23T06:12:15Z: Explore round 2. FR7: only a branch ending in `-final` or `_final` marks the last partial PR. FR5: CI runs the archive check on PRs into development, main, and release branches.
- 2026-12-23T06:25:38Z: Refinement. FR8: `srsp pre-merge` fails on Done but not archived. FR3 fetches a remote-only PR branch. FR6 and FR7 define the partial PR number. `srsp pr-type` reads `pr-target`. Ships as 0.2.4 with a changelog note. Workspace rules recorded in `workspace-orchestrator` FR50 and FR51.
- 2026-12-23T06:27:45Z: Refinement. Defined finished as archived only; Done alone is not finished; cancelled stays cancelled. Same definitions as `workspace-orchestrator`.
