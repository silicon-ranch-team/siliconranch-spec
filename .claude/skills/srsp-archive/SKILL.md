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
   - The spec must be finalized on its feature branch, before that branch is merged, so the merged code contains the finished spec.
   - Detect the current branch (`git branch --show-current`) and the development branch, using the same order as `/srsp-apply` Step 5.
   - If on a feature branch -> continue.
   - If on the development branch (`development` or `develop`) or the production branch (`main` or `master`):
     - Warn: "You are on `<branch>`. Archive the spec on its feature branch, before it is merged."
     - Offer:
       - `Switch to the feature branch` — offered when a branch such as `feature/<spec-name>` exists. Switch only if there are no uncommitted changes; otherwise ask the engineer to commit them first. Never stash or discard changes.
       - `Create a cleanup branch` — for a spec whose PR is already merged. Create `chore/archive-<spec-name>` from the development branch, archive there, and open a small PR.
       - `Cancel` — stop.
   - Never commit the archive change directly to the development or production branch.

3. **Show final spec state.**
   - Title, author, stage, status, test result, commit hash, PR URL (if any).
   - Last few Decision Log entries.

4. **Ask the engineer:**
   - `Done` — mark `status: done`, `stage: done`. Keep the spec in `.claude/specs/`.
   - `Archive` — move the spec directory to `.claude/specs/archive/<spec-name>/`, set `status: archived`, `stage: archived`.
   - `Cancel` — set `status: cancelled`, `stage: cancelled`. Keep directory for reference.
   - To permanently delete the spec, use `/srsp-delete` instead.
   - To reopen a finalized spec, use `/srsp-reopen` after `/srsp-archive` completes (or invoke `/srsp-reopen` directly).

5. **Update `spec.md` metadata:**
   - `stage: <done | archived | cancelled | <last-stage>>`
   - `status: <done | archived | cancelled | active>`
   - `archived: <ISO timestamp>` (if archived)
   - `updated: <ISO timestamp>`
   - `stage-changed-at: <ISO timestamp>`

6. **Append to `spec.md` Decision Log:**
   - Use the format from `docs/state-machine.md`:
     - Done: `<timestamp> [done] spec done: <note>`
     - Archived: `<timestamp> [archived] spec archived: <note>`
     - Cancelled: `<timestamp> [cancelled] spec cancelled: <note>`

7. **If archived, clear the active spec file?**
   - If the archived spec was the active one, update `.claude/specs/active-spec.txt` to the next available active spec or leave it empty.

8. **Provide the commit for this change.**
   - Use `git mv` to move an archived spec, so Git keeps its history.
   - Show the changed spec files and this commit message (add no Claude credit lines):
     ```
     chore(<spec-name>): <archive | mark done | cancel> spec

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
- Finalize on the feature branch before merge; never commit the change directly to the development or production branch.
- Commit or push only after the engineer chooses `Commit for me`.
- Archiving a finalized spec is never skipped. For a regular PR it is the last commit once the PR is open; for partial PRs it happens once, at the last partial PR or on the parent branch after all partial PRs are merged.
- Deletion is handled by `/srsp-delete` and requires typed-name confirmation.
- Reopening is handled by `/srsp-reopen`; this skill does not reopen specs.
- Stage transitions and Decision Log format must follow `docs/state-machine.md`.
