---
name: srsp-archive
description: Mark the active Silicon Ranch spec done, archived, or cancelled.
---

# /srsp-archive — Archive the Spec

Finalize the active spec: mark it done, archive it, or cancel it.

> To reopen a finalized spec, use `/srsp-reopen` instead.

## Prerequisite

- Read `.claude/specs/active-spec.txt`.
- Read `.claude/specs/<spec-name>/spec.md`.

## Steps

1. **Confirm active spec.**
   - Read `.claude/specs/active-spec.txt`.
   - Read the active spec's frontmatter to get `stage`.
   - Display: "Active spec: `<name>` (`<stage>`). Continue with this spec or switch?"
   - Offer: `Continue` or `Cancel`.
   - To switch active spec, tell the user to run `/srsp-switch` and stop.
   - If no active spec exists, offer `/srsp-switch` to select one.

2. **Check the branch.**
   - The spec must be finished on its PR branch, before that branch is merged, so the merged code contains the finished spec.
   - Detect the current branch (`git branch --show-current`) and the development branch, using the same order as `/srsp-apply` Step 5.
   - If on a feature or parent branch -> continue. A hotfix branch (`hotfix/<name>`, created from the production branch) is a working branch like `feat/<name>`: archive there, as the last commit of its PR into the production branch.
   - If on the development branch (`development` or `develop`), the production branch (`main`, `master`, or `production`), or a release branch (`release/vX.Y.Z`), never commit there. Find out whether the spec's PR is merged:
     - If the GitHub CLI is signed in and `pr-url` is set, run `gh pr view <pr-url> --json state,headRefName`.
     - Otherwise ask the engineer, naming the PR so there is no doubt which one: "Is the PR for spec `<spec-name>` (`<pr-url>`, branch `<branch>`) still open or already merged?" Offer `PR is open` or `PR is merged`. If `pr-url` is empty, say so and ask for the link first. Git history alone cannot tell after a rebase merge.
   - **PR open** -> switch straight to the PR branch, with no menu:
     - The branch is `headRefName` from `gh`, or the branch the engineer confirms.
     - If there are uncommitted changes, ask the engineer to commit them first. Never stash or discard changes.
     - If the branch is not local, run `git fetch origin <branch>` and switch to it with remote tracking (`git switch --track origin/<branch>`).
     - Say: "Switched to `<branch>` (PR open). Archiving the spec there."
   - **PR merged** -> warn "The PR is already merged." and offer:
     - `Create a cleanup branch` — create `chore/archive-<spec-name>` from the development branch, archive there, and open a small PR.
     - `Cancel` — stop.

3. **Show final spec state.**
   - Title, author, stage, status, test result, commit hash, PR URL (if any).
   - Last few Decision Log entries.

4. **Ask the engineer:**
   - `Done and archive` — the spec is finished. Mark it Done, then Archive it, in one step and one commit: set `status: done`, `stage: done` and log `[done]`, then move the spec directory to `.claude/specs/archive/<spec-name>/` with `git mv`, set `status: archived`, `stage: archived` and log `[archived]`.
   - `Cancel` — set `status: cancelled`, `stage: cancelled`. Keep the directory in `.claude/specs/` for reference; a cancelled spec stays cancelled and is never moved to `archive/`.
   - There is no Done-only and no direct Archive: a spec is finished only once it is archived, and it is archived only after it is Done.
   - In a workspace, the workspace spec cannot be Done or Archived while any of its project specs is not archived.
   - To permanently delete the spec, use `/srsp-delete` instead.
   - To reopen a finished or cancelled spec, use `/srsp-reopen`.

5. **Update `spec.md` metadata:**
   - `stage: <archived | cancelled>`
   - `status: <archived | cancelled>`
   - `archived: <ISO timestamp>` (if archived)
   - `updated: <ISO timestamp>`
   - `stage-changed-at: <ISO timestamp>`

6. **Append to `spec.md` Decision Log:**
   - Use the format from `docs/state-machine.md`:
     - Done and archive, in this order:
       - `<timestamp> [done] spec done: <note>`
       - `<timestamp> [archived] spec archived: <note>`
     - Cancelled: `<timestamp> [cancelled] spec cancelled: <note>`
   - At the end of a partial PR series, also log before `[done]`:
     - `<timestamp> [applied] final partial PR: <n> <url>` — `<n>` and `<url>` are the last `[pr-created] partial PR <n> opened: <url>` entry. This entry goes into the commit on the parent branch.

7. **If archived, clear the active spec file?**
   - If the archived spec was the active one, update `.claude/specs/active-spec.txt` to the next available active spec or leave it empty.

8. **Provide the commit for this change.**
   - Use `git mv` to move an archived spec, so Git keeps its history.
   - Show the changed spec files and this commit message (add no Claude credit lines):
     ```
     chore(<spec-name>): <done and archive | cancel> spec

     Closes spec: <spec-name>
     ```
   - Ask:
     - `I'll commit and push` (default) — the engineer commits and pushes the spec files only. Wait until they confirm.
     - `Commit for me` — stage only the spec files, commit with the message, and push the current branch.
   - There is no skip option: the archive must be on the PR branch before the merge.
   - Append to Decision Log: `<timestamp> [<stage>] finalize commit: <committed by engineer | committed by SRSP>`

9. **Confirm to the user.**
   - Show the final state.
   - If a PR is open, say that it now shows the archive change and can be merged once reviewed.

## Rules

- Archive and cancel require explicit confirmation.
- Finish on the PR branch before merge; never commit the change directly to the development, production, or a release branch. With an open PR, switch to its branch without asking.
- Commit or push only after the engineer chooses `Commit for me`.
- Finishing a spec is never skipped: Done, then Archived, in one commit. For a regular PR it is the last commit once the PR is open; for partial PRs it happens once, at the last partial PR or on the parent branch after all partial PRs are merged.
- Cancelled specs stay cancelled and stay in `.claude/specs/`.
- Deletion is handled by `/srsp-delete` and requires typed-name confirmation.
- Reopening is handled by `/srsp-reopen`; this skill does not reopen specs.
- Stage transitions and Decision Log format must follow `docs/state-machine.md`.
