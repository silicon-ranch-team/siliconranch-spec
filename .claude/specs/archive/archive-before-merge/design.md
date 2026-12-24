---
spec: archive-before-merge
stage: design
generated: 2026-12-11
---

# Design: Archive Specs Before Merge

## Overview
Update two skills to change the order of work, and add one small CLI command that CI can run.

Reopen (iteration 2): add a small branch-rules module and an `srsp pr-type` command, so the skills classify PRs the same way every time and the rules can be unit tested. Extend `srsp pre-merge` to enforce Done before Archived, widen the CI check to `main` and release branches, and update the skills and docs.

## Architecture / Approach
`srsp pre-merge` lists spec files changed between the base branch and `HEAD`, reads the `spec.md` still present under `.claude/specs/<name>/`, and fails if it is in progress. Specs under `archive/` and `templates/` are skipped. The base defaults to `development`.

Iteration 2:
- `src/branch-rules.js` holds the branch rules in one place:
  - `classifyTarget(target, { dev })` returns `regular` when the target is the development branch (`development`, `develop`, or `--dev`), the production branch (`main`, `master`, `production`), or a release branch matching `^release/v\d+\.\d+\.\d+$`; otherwise `partial`.
  - `isFinalBranch(source)` returns true when the source branch name ends with `-final` or `_final`, in any case.
- `nextPartialNumber(decisionLog)` counts the `partial PR` entries and returns that count plus 1.
- `srsp pr-type` reads the development branch from `pr-target` in `.srsp-config.md`; `--dev` overrides it.
- `srsp pr-type <target> [--source <branch>] [--dev <branch>]` prints `regular` or `partial`, and for a partial PR `last: yes` (source ends with `-final`/`_final`) or `last: ask`. The skills call it instead of re-deriving the rules.
- `srsp pre-merge` also checks specs that moved under `archive/` on the branch: each needs a `[done]` Decision Log entry before its last `[archived]` entry, and its status must not be `cancelled` (cancelled specs stay in place). A changed spec outside `archive/` with status `done` fails as "Done but not archived". Archived specs that the branch did not touch are not checked, so older history is left alone.
- `/srsp-archive` Step 2: on the development, production, or a release branch, check the PR state with `gh pr view <pr-url> --json state` (or ask the engineer if `gh` is not signed in or there is no `pr-url`). Open: `git fetch origin <branch>` if the branch is not local, then switch to it with remote tracking (`headRefName` from `gh`, or a branch the engineer confirms) with no menu, after checking there are no uncommitted changes. Merged: offer `chore/archive-<spec-name>`.
- `/srsp-archive` Step 4: options `Done and archive` and `Cancel`. `Done and archive` writes `[done]` then `[archived]` entries and moves the folder with `git mv`, all in one commit. For a partial series it also writes `final partial PR: <n> <url>`.
- `/srsp-apply` Steps 13 and 14 run `srsp pr-type` and follow its answer; for `last: ask` they ask `Last partial PR`, `More partial PRs to come`, or `All partial PRs are merged`.
- CI: `validate.yml` runs on PRs into `development`, `main`, and `release/**`, and runs the archive step when the base is `development`, `main`, or matches `release/v*.*.*`.

## File Changes
- New: `src/commands/pre-merge.js`, `tests/pre-merge.test.js`
- CLI: `src/cli.js`, `src/commands/help.js`, `src/commands/doctor.js` (clear message when no spec is active after archiving)
- Skills: `srsp-apply`, `srsp-archive`, `srsp-pr`
- CI: `.github/workflows/validate.yml` (ignores `example-todo-api`, which is a permanent sample)
- Iteration 2 new: `src/branch-rules.js`, `src/commands/pr-type.js`, `tests/branch-rules.test.js`, `tests/pr-type.test.js`, `tests/validate-workflow.test.js`
- Iteration 2 changed: `src/commands/pre-merge.js` and `tests/pre-merge.test.js` (Done before Archived), `src/cli.js`, `src/commands/help.js`, skills `srsp-apply`, `srsp-archive`, `srsp-pr`, `.github/workflows/validate.yml`, `docs/state-machine.md` (transitions), `docs/tutorial.md`, `docs/cli.md`, `docs/spec-driven-framework.md`, `README.md`, `CHANGELOG.md`
- Docs: `docs/state-machine.md` (timing rule only), `docs/cli.md`, `docs/tutorial.md`, `docs/spec-driven-framework.md`, `README.md`, `CHANGELOG.md`

## API / Interface Definitions
```text
srsp pre-merge [--base <branch>] [--ignore <spec>]
exit 0: every changed spec is finished or still a draft
exit 1: a changed spec is in progress, an archived spec on the branch has no [done] entry
        before [archived], a cancelled spec was moved to archive/, or the base branch was not found

srsp pr-type <target> [--source <branch>] [--dev <branch>]
prints: regular
   or:  partial
        last: yes | ask
exit 0 always for a valid target; exit 1 when the target is missing or an option is unknown
```

## Implementation TODOs
- [x] TODO-1: Archive step in `/srsp-apply` and a reminder in `/srsp-pr` (FR1)
- [x] TODO-2: Branch check and archive commit message in `/srsp-archive`, with optional `Commit for me` (FR2, FR3)
- [x] TODO-3: `srsp pre-merge` command (FR4)
- [x] TODO-4: CI step, docs, and changelog (FR5)
- [x] TODO-5: Clear `srsp doctor` message when no spec is active (FR2)
- [x] TODO-6: Regular PR archives in its last commit once open; partial PRs archive once at the end of the series (FR1, FR6)
- [x] TODO-7: `src/branch-rules.js` and `srsp pr-type` (FR1, FR6, FR7)
- [x] TODO-8: `/srsp-apply` Steps 13 and 14 use `srsp pr-type`, the `-final` rule, and the final partial PR log entry (FR1, FR6, FR7)
- [x] TODO-9: `/srsp-archive` Step 2 checks the PR state and switches straight to an open PR's branch; cleanup branch only after merge (FR3)
- [x] TODO-10: `/srsp-archive` Step 4 offers only `Done and archive` or `Cancel`; cancelled specs stay in place (FR8)
- [x] TODO-11: `srsp pre-merge` enforces Done before Archived and rejects cancelled specs under `archive/` (FR8)
- [x] TODO-12: CI archive check on PRs into `development`, `main`, and release branches (FR5)
- [x] TODO-13: State machine transitions, docs, `srsp-pr` reminder, and changelog (NFR1, FR1 to FR8)

## Testing Strategy
- **Integration (`node --test`)**: run `srsp pre-merge` and `srsp doctor` in temporary Git repositories. Covers FR4 and FR5.
- **Manual**: follow both skills through a real PR and record the evidence. Covers FR1 to FR3.
- Iteration 2:
  - **Unit (`node --test`)**: `classifyTarget` and `isFinalBranch` with a table of branch names: `development`, `develop`, a custom `--dev`, `main`, `master`, `production`, `release/v1.2.3`, `release/checkout`, `hotfix/login`, `feat/x`, `staging`, and source names ending in `-final`, `_FINAL`, plus `feat/finalize-checkout`; `nextPartialNumber` with 0, 1, and 3 entries. Covers FR1, FR6, FR7.
  - **Integration (`node --test`)**: run `srsp pr-type` for the same cases, with `pr-target: staging` in `.srsp-config.md`, and bad options (FR6, FR7); run `srsp pre-merge` in temporary Git repos with an archived spec that has `[done]` before `[archived]` (passes), one without `[done]` (fails), a cancelled spec moved to `archive/` (fails), a Done spec left in place (fails), a cancelled spec left in place (passes), and an old untouched archived spec without `[done]` (passes) (FR8); parse `validate.yml` with `js-yaml` and check its triggers and archive step condition (FR5).
  - **Manual**: in a throwaway repo, run `/srsp-archive` on `development` with an open PR, a merged PR, and uncommitted changes (FR3); run a partial series ending with a `-final` branch and check the final partial PR entry lands on the parent branch (FR7); check `/srsp-archive` offers only `Done and archive` or `Cancel` (FR8). The full suite still passes (FR2, FR4).

## Risks & Mitigations
- CI has no local `development` branch -> also try `origin/<base>`.
- A release PR into `main` diffs every spec changed since the last release -> only specs the branch touched are checked; `example-todo-api` stays ignored.
- `gh` is not signed in -> ask the engineer whether the PR is merged instead of guessing from Git history.
- Older archived specs without a `[done]` entry -> checked only when a branch touches them.

## Refinement Notes
- 2026-12-19T08:26:31Z: The engineer commits and pushes the archive change by default.
- 2026-12-23T06:20:07Z: Reopen iteration 2: added branch rules module, `srsp pr-type`, Done-before-Archived check in `srsp pre-merge`, wider CI scope, and TODO-7 to TODO-13.
- 2026-12-23T06:25:38Z: Refinement. Done but not archived fails `srsp pre-merge`; `nextPartialNumber`; `pr-type` reads `pr-target`; fetch a remote-only PR branch.
