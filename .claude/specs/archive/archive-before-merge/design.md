---
spec: archive-before-merge
stage: design
generated: 2026-12-11
---

# Design: Archive Specs Before Merge

## Overview
Update two skills to change the order of work, and add one small CLI command that CI can run.

## Architecture / Approach
`srsp pre-merge` lists spec files changed between the base branch and `HEAD`, reads the `spec.md` still present under `.claude/specs/<name>/`, and fails if it is in progress. Specs under `archive/` and `templates/` are skipped. The base defaults to `development`.

## File Changes
- New: `src/commands/pre-merge.js`, `tests/pre-merge.test.js`
- CLI: `src/cli.js`, `src/commands/help.js`, `src/commands/doctor.js` (clear message when no spec is active after archiving)
- Skills: `srsp-apply`, `srsp-archive`, `srsp-pr`
- CI: `.github/workflows/validate.yml` (ignores `example-todo-api`, which is a permanent sample)
- Docs: `docs/state-machine.md` (timing rule only), `docs/cli.md`, `docs/tutorial.md`, `docs/spec-driven-framework.md`, `README.md`, `CHANGELOG.md`

## API / Interface Definitions
```text
srsp pre-merge [--base <branch>] [--ignore <spec>]
exit 0: every changed spec is finished or still a draft
exit 1: a changed spec is in progress, or the base branch was not found
```

## Implementation TODOs
- [x] TODO-1: Archive step in `/srsp-apply` and a reminder in `/srsp-pr` (FR1)
- [x] TODO-2: Branch check and archive commit message in `/srsp-archive`, with optional `Commit for me` (FR2, FR3)
- [x] TODO-3: `srsp pre-merge` command (FR4)
- [x] TODO-4: CI step, docs, and changelog (FR5)
- [x] TODO-5: Clear `srsp doctor` message when no spec is active (FR2)
- [x] TODO-6: Regular PR archives in its last commit once open; partial PRs archive once at the end of the series (FR1, FR6)

## Testing Strategy
- **Integration (`node --test`)**: run `srsp pre-merge` and `srsp doctor` in temporary Git repositories. Covers FR4 and FR5.
- **Manual**: follow both skills through a real PR and record the evidence. Covers FR1 to FR3.

## Risks & Mitigations
- CI has no local `development` branch -> also try `origin/<base>`.

## Refinement Notes
- 2026-12-19T08:26:31Z: The engineer commits and pushes the archive change by default.
