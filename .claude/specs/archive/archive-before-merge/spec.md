---
spec: archive-before-merge
title: Archive Specs Before Merge
author: Gabriel Jaramillo
status: archived
stage: archived
explored: 2026-12-12T00:24:34Z
proposed: 2026-12-19T08:29:37Z
applied: ""
archived: 2026-12-23T04:56:35Z
created-at: 2026-12-12T00:24:34Z
stage-changed-at: 2026-12-23T04:56:35Z
created: 2026-12-11
updated: 2026-12-23T04:56:35Z
last-run: 2026-12-19T08:31:19Z
test-result: passed (68/68)
commit-hash: 1f31039
pr-url: https://github.com/silicon-ranch-team/siliconranch-spec/pull/25
base-branch: development
ticket-url: ""
---

# Spec: Archive Specs Before Merge

## Context
`/srsp-apply` opens the PR and then only recommends `/srsp-archive`. The archive move is usually made after the merge, so it is left uncommitted on `development` and the merged copy still says the spec is active.

## Goal
The PR that delivers a spec also contains its archived copy.

## Requirements (user-provided)
Original text, unchanged:

> I would like to introduce a fix:
> - Specs should be archived before merging from feature branch into development in github

## Notes
- Deliver before `workspace-orchestrator`.

## Decision Log
- 2026-12-12T00:24:34Z [submitted] spec submitted: initial draft created from the engineer's request
- 2026-12-12T00:24:34Z [exploring] exploration: reviewed current CLI and skills, recorded assumptions and open questions
- 2026-12-12T00:24:34Z [proposal-draft] proposal drafted: waiting for engineer approval
- 2026-12-19T08:26:31Z [proposal-draft] proposal refined: the engineer commits and pushes the archive change by default, matching workspace-orchestrator FR24
- 2026-12-19T08:29:37Z [proposal-approved] proposal approved: ready for /srsp-apply
- 2026-12-19T08:29:37Z [implementing] implementation started: branch feature/archive-before-merge from development
- 2026-12-19T08:31:19Z [implementing] task complete: Task-1 to Task-5 (apply, PR, and archive skills; srsp pre-merge; CI step; docs; doctor message)
- 2026-12-19T08:31:19Z [verified] tests run: passed 68/68 (15 new). mkdocs not installed locally; CI builds docs with --strict
- 2026-12-19T09:29:46Z [review-approved] engineer approved the review
- 2026-12-23T04:11:01Z [committed] engineer committed 1f31039 and pushed
- 2026-12-23T04:11:01Z [pr-created] engineer opened PR #25 into development: https://github.com/silicon-ranch-team/siliconranch-spec/pull/25
- 2026-12-23T04:12:49Z [pr-created] engineer rule: archiving is always required, in the PR's last commit or one additional commit on the same PR branch. Updated FR1, FR2, /srsp-apply Steps 11 and 14, /srsp-archive Step 8, docs, and changelog. Tests 68/68 pass
- 2026-12-23T04:16:44Z [pr-created] engineer rule: regular PRs archive in the last commit once the PR is open; partial PRs archive once, at the last partial PR or as a last commit on the parent branch after all are merged. Added FR6, TODO-6, Task-6, Verify-6; removed the pre-PR archive option. Tests 68/68 pass
- 2026-12-23T04:45:15Z [pr-created] engineer approved review fixes 1-5: new transition pr-created -> implementing for partial PRs, PR type by target branch, no partial PRs for production, all partial PR links in the Decision Log, CI note in docs/cli.md
- 2026-12-23T04:56:35Z [applied] archive: regular PR, last commit
- 2026-12-23T04:56:35Z [archived] spec archived: engineer approved; moved on feature/archive-before-merge as the last commit on PR #25
- 2026-12-23T04:56:35Z [archived] finalize commit: committed by engineer
