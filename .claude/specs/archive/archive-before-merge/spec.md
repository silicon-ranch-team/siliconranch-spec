---
spec: archive-before-merge
title: Archive Specs Before Merge
author: Gabriel Jaramillo
status: archived
stage: archived
explored: 2026-12-23T06:12:15Z
proposed: 2026-12-23T06:31:03Z
applied: 2026-12-24T02:13:49Z
archived: 2026-12-24T02:18:16Z
created-at: 2026-12-12T00:24:34Z
stage-changed-at: 2026-12-24T02:18:16Z
created: 2026-12-11
updated: 2026-12-24T02:18:16Z
last-run: 2026-12-23T16:17:09Z
test-result: passed (119/119)
commit-hash: c2c9d6c
pr-url: https://github.com/silicon-ranch-team/siliconranch-spec/pull/26
base-branch: development
ticket-url: ""
reopened-count: 1
last-reopened: 2026-12-23T06:04:49Z
reopened-reason: feature-request
reopened-ticket-url: ""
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
- 2026-12-23T06:09:30Z exploration (reopen): finishing is always Done then Archived in one commit; cancelled specs stay in place and are never archived.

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
- 2026-12-23T06:04:49Z [exploring] spec reopened: reason=feature-request, previous-status=archived, ticket=none. New rules from manual verification: A) open PR -> archive on its branch, B) Done before Archived, C) partial PR detected by target branch, D) last partial PR by engineer or `final` in branch name, logged on the parent branch. Rule E (release/srsp- prefix) dropped. Previous PR: https://github.com/silicon-ranch-team/siliconranch-spec/pull/25
- 2026-12-23T06:09:30Z [exploring] exploration: clarified the finish flow (Done then Archive, always) and cancelled specs (stay in place); drafted FR1, FR3, FR6 changes and new FR7, FR8
- 2026-12-23T06:12:15Z [exploring] exploration: clarified the `final` branch match (ends with -final or _final) and CI scope (development, main, and release branches)
- 2026-12-23T06:20:07Z [proposal-draft] proposal drafted (reopen): design and tasks for FR1, FR3, FR5 to FR8 and NFR1
- 2026-12-23T06:25:38Z [proposal-draft] proposal refined: Done but not archived fails pre-merge, remote PR branch fetch, partial PR numbering, pr-type reads pr-target, ships as 0.2.4; workspace rule (never Done or Archived while a child spec is not archived) recorded in workspace-orchestrator FR50, FR51
- 2026-12-23T06:27:45Z [proposal-draft] proposal refined: finished = archived only, Done alone is not finished, cancelled stays cancelled
- 2026-12-23T06:31:03Z [proposal-approved] proposal approved (reopen iteration 2): ready for /srsp-apply
- 2026-12-23T16:17:09Z [implementing] implementation started (reopen iteration 2) on feat/archive-rules-update
- 2026-12-23T16:17:09Z [implementing] task complete: Task-7 to Task-14 (branch rules + srsp pr-type, /srsp-apply Steps 13-14, /srsp-archive Steps 2 and 4-6, srsp pre-merge Done-before-Archived checks, CI on development/main/release, docs, changelog). Fixed during build: the partial PR counter counts only "[pr-created] partial PR <n> opened:" entries. Task-14: package.json version is bumped on the release branch, not here
- 2026-12-23T16:17:09Z [verified] tests run: passed 119/119 (46 new). Manual checks in a throwaway repo: Verify-11 (remote-only PR branch fetched and tracked; uncommitted changes block the switch; merged PR gives a cleanup branch from development), Verify-12 (-final branch is last, final partial PR entry lands on the parent branch, pre-merge passes), Verify-13 (only Done and archive / Cancel offered, engineer chose Done and archive; archived without [done] fails). Engineer feedback: the PR-state question must name the spec, PR link, and branch; /srsp-archive updated
- 2026-12-23T17:00:00Z [verified] engineer clarification: hotfix/<name> branches (created from production) are working branches where the spec is archived, like feat/<name>; docs only (srsp-archive Step 2, state-machine.md), no code change
- 2026-12-24T01:41:44Z [review-approved] engineer review approved: ready to commit
- 2026-12-24T02:09:57Z [committed] commit created: c2c9d6c (amended to drop unrelated spec drafts and session notes)
- 2026-12-24T02:13:49Z [pr-created] PR opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/26
- 2026-12-24T02:13:49Z [applied] apply complete: implemented, verified, reviewed, committed, PR created (regular PR into development)
- 2026-12-24T02:13:49Z [applied] archive: regular PR, last commit
- 2026-12-24T02:18:16Z [done] spec done: iteration 2 implemented, verified 119/119, PR #26 open into development
- 2026-12-24T02:18:16Z [archived] spec archived: Done and archive as the last commit of PR #26 on feat/archive-rules-update
