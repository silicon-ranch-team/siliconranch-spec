# SRSP State Machine

This document is the single source of truth for the Silicon Ranch Spec Driven Development (SRSP) workflow stages, transitions, required artifacts, and entry commands. Every SRSP skill should behave according to the rules defined here.

## Status vs Stage

- **`status`** — lifecycle classification of the spec:
  - `active` — currently being worked on.
  - `done` — completed and accepted, on the way to `archived`. Done alone is not finished.
  - `archived` — finished: marked Done, then moved to `.claude/specs/archive/`.
  - `cancelled` — abandoned. It stays cancelled and stays in `.claude/specs/`.
- **`stage`** — current point in the workflow state machine. A spec can be `cancelled` while at any stage. `archived` and `cancelled` are terminal stages; `done` is passed through on the way to `archived`.

## Stages

| Stage | Meaning |
|-------|---------|
| `submitted` | Spec has been created; no exploration yet. |
| `exploring` | `/srsp-explore` is clarifying the spec; initial `proposal.md` may be drafted but is not approved. |
| `proposal-draft` | `/srsp-propose` has begun generating or refining proposal, design, and tasks. |
| `proposal-approved` | Proposal, design, and tasks accepted by the engineer; ready to implement. |
| `implementing` | Implementation is in progress. |
| `verified` | Implementation complete; tests passed. |
| `review-approved` | Engineer review approved; ready to commit. |
| `committed` | Changes committed; ready to create PR. |
| `pr-created` | PR created; ready to finalize. |
| `applied` | Implementation, verification, review, commit, and PR are complete (PR may have been skipped). |
| `done` | Spec completed; archived in the same step. |
| `archived` | Spec finished and moved to archive (always after `done`). |
| `cancelled` | Spec abandoned at any point. |
| `reopened` | Spec was finalized and is now active again for a new iteration. Created by `/srsp-reopen`. |

## Allowed Transitions

```mermaid
flowchart TD
  submitted --> exploring
  exploring --> proposal_draft["proposal-draft"]
  proposal_draft --> proposal_approved["proposal-approved"]
  proposal_approved --> implementing
  implementing --> verified
  verified -->|"review requested changes"| implementing
  verified --> review_approved["review-approved"]
  review_approved --> committed
  committed --> pr_created["pr-created"]
  pr_created -->|"partial PR, more parts to come"| implementing
  pr_created --> applied
  applied --> done
  done --> archived
  anyStage(["any stage before done"]) -.->|"cancel"| cancelled
  done -.->|"reopen"| reopened
  archived -.->|"reopen"| reopened
  cancelled -.->|"reopen"| reopened
  reopened -.-> submitted
  reopened -.-> exploring

  classDef stage fill:#fdba74,stroke:#9a3412,color:#111111
  classDef side fill:#f5f5f5,stroke:#525252,color:#111111
  class submitted,exploring,proposal_draft,proposal_approved,implementing,verified,review_approved,committed,pr_created,applied,done,archived stage
  class anyStage,cancelled,reopened side
```

The same transitions as a list:

```text
submitted -> exploring
exploring -> proposal-draft
proposal-draft -> proposal-approved
proposal-approved -> implementing
implementing -> verified
verified -> review-approved
verified -> implementing (on review-requested changes)
review-approved -> committed
committed -> pr-created
pr-created -> applied
pr-created -> implementing (partial PR, more parts to come)
applied -> done
done -> archived

exploring -> cancelled
proposal-draft -> cancelled
proposal-approved -> cancelled
implementing -> cancelled
verified -> cancelled
review-approved -> cancelled
committed -> cancelled
pr-created -> cancelled
applied -> cancelled

# Final stages can be reopened (via /srsp-reopen)
done -> reopened
archived -> reopened
cancelled -> reopened

# Reopened specs re-enter the workflow
reopened -> submitted
reopened -> exploring
```

## Required Artifacts Per Stage

| Stage | Required artifacts |
|-------|-------------------|
| `submitted` | `spec.md` |
| `exploring` | `spec.md`, `proposal.md` |
| `proposal-draft` | `spec.md`, `proposal.md` |
| `proposal-approved` | `spec.md`, `proposal.md`, `design.md`, `tasks.md` |
| `implementing` and beyond | `spec.md`, `proposal.md`, `design.md`, `tasks.md` |
| `done`, `archived`, `cancelled` | `spec.md` (plus prior artifacts for reference) |
| `reopened` | `spec.md`, `tasks.md` |

## Entry Commands Per Stage

When `/srsp-resume` or a skill boundary check needs to recommend the next command:

| Stage | Recommended command |
|-------|---------------------|
| `submitted` | `/srsp-explore` |
| `exploring` | `/srsp-propose` |
| `proposal-draft` | `/srsp-propose` |
| `proposal-approved` | `/srsp-apply` |
| `implementing` | `/srsp-apply` |
| `verified` | `/srsp-apply` |
| `review-approved` | `/srsp-apply` |
| `committed` | `/srsp-apply` |
| `pr-created` | `/srsp-apply` |
| `applied` | `/srsp-archive` |
| `done` | `/srsp-reopen` or `/srsp-status` or `/srsp-start` |
| `archived` | `/srsp-reopen` or `/srsp-status` or `/srsp-start` |
| `cancelled` | `/srsp-reopen` or `/srsp-status` or `/srsp-start` |
| `reopened` | `/srsp-explore` or `/srsp-propose` |

## Stage-Change Rules

1. `/srsp-explore` must keep `stage: exploring` while running. It must not set `proposal-draft` or `proposal-approved`.
2. `/srsp-propose` must set `stage: proposal-draft` as soon as it begins generating or refining artifacts. It is the formal approval gate.
3. `/srsp-apply` advances through sub-stages: `implementing`, `verified`, `review-approved`, `committed`, `pr-created`, `applied`.
4. `/srsp-archive` either marks a spec `done` and then `archived` in one step, or `cancelled`.
5. `/srsp-reopen` moves a spec from `done`, `archived`, or `cancelled` to `reopened`, then to `submitted` or `exploring`.
6. `/srsp-delete` permanently removes a spec; it does not change `stage`.

## Finished, Done, and Cancelled

These rules apply to every spec, including workspace specs and their project specs:

- **Finished** (completed) means archived. A spec is always marked Done first, then Archived, in one step and one commit.
- **Done** alone is never finished. A spec that is Done but not archived fails `srsp pre-merge`.
- **Cancelled** stays cancelled. It is closed, never counted as finished, and never moved to `archive/`.
- In a workspace, the workspace spec cannot be Done or Archived while any of its project specs is not archived.

## Finalize Before Merge

A finished spec is **always** marked Done and Archived before its work is merged into the development, production, or a release branch. There is no option to skip it.

- **Regular PR** — targets the development branch (`development`, `develop`, or `pr-target`), the production branch (`main`, `master`, `production`), or a release branch (`release/vX.Y.Z`). Once the work is complete and the PR is open, Done and Archive are the last commit on the PR branch. The PR link is saved in the archived spec.
- **Partial PR** — targets any other branch, which is a parent branch: for example `feat/…`, `hotfix/<name>` off production, or `release/<name>` off a release. Partial PRs never target the development, production, or a release branch directly. The spec is finished only once: in the last partial PR, or after all partial PRs are merged, as a last commit on the parent branch. Earlier partial PRs never archive it.
- **Last partial PR** — the one the engineer names, or one whose source branch ends with `-final` or `_final`. SRSP logs `final partial PR: <n> <url>` and commits it on the parent branch with the archive.
- Every partial PR link is kept in the Decision Log as `[pr-created] partial PR <n> opened: <url>`; `pr-url` holds the latest one. After a partial PR with more parts to come, the spec moves from `pr-created` back to `implementing`.

How the tools apply it:

- `srsp pr-type <target> --source <branch>` prints `regular`, or `partial` with `last: yes` or `last: ask`. `/srsp-apply` and `/srsp-pr` use it.
- `/srsp-archive` never commits on the development, production, or a release branch. If the PR is open, it switches straight to the PR branch (fetching it first if needed); if the PR is merged, it offers a `chore/archive-<spec-name>` cleanup branch.
- A hotfix branch (`hotfix/<name>`, created from the production branch) is a working branch, not a protected one. `/srsp-archive` archives there, as the last commit of the hotfix PR into the production branch.
- `srsp pre-merge` fails when a spec changed on the branch is still active at `implementing` or a later stage, is Done but not archived, was archived without a `[done]` entry first, or is a cancelled spec moved to `archive/`. Draft specs (`submitted` to `proposal-approved`) can be merged for review.

The stages do not change. The transitions change in two places: `done -> archived` replaces `applied -> archived`, and `pr-created -> implementing` is allowed after a partial PR with more parts to come.

## Decision Log Format

Every stage change, refinement, test run, review action, commit, PR, and finalization must be recorded in `spec.md` under `## Decision Log` using the format:

```text
<ISO timestamp> [<stage>] <decision>: <note>
```

Examples:

```text
- 2026-07-28T10:00:00Z [submitted] spec submitted: initial draft created
- 2026-07-28T10:30:00Z [exploring] exploration: clarified persistence and response codes
- 2026-07-28T11:00:00Z [proposal-draft] proposal approved: ready for /srsp-apply
- 2026-07-28T11:30:00Z [implementing] task completed: implemented CRUD endpoints
- 2026-07-28T13:00:00Z [verified] tests passed: 10/10
- 2026-07-28T13:15:00Z [review-approved] engineer review approved
- 2026-07-28T14:00:00Z [committed] commit created: abc1234
- 2026-07-28T14:15:00Z [pr-created] PR opened: https://github.com/...
```

## Engineer-Owned Transitions

The following transitions require explicit engineer approval and are never automatic:

- `review-approved` -> `committed`
- `committed` -> `pr-created`
- `applied` -> `done` -> `archived`
- Any stage -> `cancelled`
- Any final stage -> `active` (reopen)
- Permanent deletion (`/srsp-delete`)
