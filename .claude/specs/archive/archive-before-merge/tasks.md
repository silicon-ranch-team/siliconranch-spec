---
spec: archive-before-merge
stage: tasks
generated: 2026-12-11
---

# Tasks: Archive Specs Before Merge

## Implementation Tasks
- [x] Task-1: Update `/srsp-apply` and `/srsp-pr` ← TODO-1
- [x] Task-2: Update `/srsp-archive` ← TODO-2
- [x] Task-3: Add `srsp pre-merge` ← TODO-3
- [x] Task-4: Add the CI step, docs, and changelog entry ← TODO-4
- [x] Task-5: Improve the `srsp doctor` message ← TODO-5
- [x] Task-6: Update `/srsp-apply` Step 14, `/srsp-archive`, `/srsp-pr`, docs, and changelog for regular and partial PRs ← TODO-6

## Verification Tasks
- [ ] Verify-1: Manual check of the archive choices after a PR (FR1)
- [ ] Verify-2: Manual check of the archive commit message, the engineer's push, and the open PR showing the move (FR2)
- [ ] Verify-3: Manual check of the warning on `development` (FR3)
- [x] Verify-4: Tests for in-progress, draft, done, archived, and ignored specs, and a missing base branch (FR4)
- [ ] Verify-5: CI fails on an unarchived, implemented spec (FR5)
- [ ] Verify-6: Manual check of partial PRs: an earlier partial PR does not archive; the last one, or a last commit on the parent branch, does (FR6)

## Review / Release Tasks
- [x] Engineer review and approval
- [x] Engineer commits approved changes
- [x] Engineer creates pull request
- [x] Archive this spec on the feature branch before merging
