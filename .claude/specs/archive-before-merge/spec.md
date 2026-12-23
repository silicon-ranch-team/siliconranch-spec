---
spec: archive-before-merge
title: Archive Specs Before Merge
author: Gabriel Jaramillo
status: active
stage: review-approved
explored: 2026-12-12T00:24:34Z
proposed: 2026-12-19T08:29:37Z
applied: ""
archived: ""
created-at: 2026-12-12T00:24:34Z
stage-changed-at: 2026-12-19T09:29:46Z
created: 2026-12-11
updated: 2026-12-19T09:29:46Z
last-run: 2026-12-19T08:31:19Z
test-result: passed (68/68)
commit-hash: ""
pr-url: ""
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
