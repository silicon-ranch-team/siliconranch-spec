# SRSP Tutorial: From First Spec to Pull Request

This tutorial walks you through the full Silicon Ranch Spec Driven Development (SRSP) workflow using the example of adding a small feature to a project.

## Before You Start

1. Install the CLI globally (or use `npx`). It needs Node.js 22 or later:
   ```bash
   npm install -g silicon-ranch-spec
   ```
2. Initialize SRSP in your project:
   ```bash
   srsp init
   ```
   This copies `.claude/skills/`, `.claude/specs/templates/`, and `docs/` into your project.
3. Open the project in Claude Code.

## Step 1: Create a Spec

Run:

```text
/srsp-start
```

Claude will ask for:
- A spec name (kebab-case or snake_case, e.g., `todo-sorting`).
- An optional template (e.g., `api-endpoint`, `ui-component`, `bug-fix`, `refactor`).
- A title.
- An author.
- The spec text: what you want to build, why, and any acceptance criteria.

This creates `.claude/specs/todo-sorting/` with four files:
- `spec.md` — original prompt + metadata + Decision Log.
- `proposal.md` — requirements stub.
- `design.md` — architecture stub.
- `tasks.md` — task plan stub.
- `.srsp-config.md` — optional overrides.

## Step 2: Explore the Spec

Run:

```text
/srsp-explore
```

Claude reads `spec.md`, asks clarification questions, and drafts an initial `proposal.md` with functional requirements, acceptance criteria, and open questions.

Options at the end:
- **Ready to formalize in `/srsp-propose`** — exploration stays at `stage: exploring`.
- **Explore more** — ask another round of questions.
- **Cancel** — abandon the spec.

## Step 3: Formalize the Proposal

Run:

```text
/srsp-propose
```

Claude generates/refines `proposal.md`, `design.md`, and `tasks.md`, then presents a summary.

This is the **formal approval gate**. Options:
- **Accept** — sets `stage: proposal-approved`, recommends `/srsp-apply`.
- **Refine proposal/design/tasks** — loop until you are happy.
- **Skip** — record reason and move forward.
- **Cancel** — set `status: cancelled`.

## Step 4: Apply the Spec

Run:

```text
/srsp-apply
```

Claude:
1. Confirms the active spec and current stage.
2. Detects the development branch and offers a feature branch (`feature/<name>` or `feat/<name>`).
3. Resumes from the right sub-stage:
   - `proposal-approved` — starts implementation.
   - `implementing` — resumes from the first unchecked task.
   - `verified` — moves to engineer review.
   - `review-approved` — commits changes.
   - `committed` — creates a PR.
   - `pr-created` — finalizes to `applied`.

You must explicitly approve:
- The feature branch choice.
- Implementation changes, including any tests you create as part of the tasks.
- Committing changes.
- Creating the PR.

## Step 5: Archive the Spec

Run:

```text
/srsp-archive
```

Finishing is **required** for every spec, and always happens **before the work is merged**. Finishing means **Done, then Archived**, in one step and one commit; a spec left at Done is not finished.

- **Regular PR** (into `development`, `main`, or `release/vX.Y.Z`): once the PR is open, finish the spec as the last commit on the PR branch. The PR link is saved in the spec.
- **Partial PRs** (several PRs into one parent branch such as `feat/...`, `hotfix/<name>`, or `release/<name>`): finish the spec only once, in the last partial PR, or as a last commit on the parent branch after all partial PRs are merged. Name the last partial PR's branch with a `-final` ending (for example `feat/checkout-api-final`) and SRSP knows it is the last one.

`/srsp-apply` does this as its last step and uses `srsp pr-type` to tell regular and partial PRs apart. Every partial PR link is kept in the spec's Decision Log.

Options:
- **Done and archive** — mark the spec Done, then move it to `.claude/specs/archive/`.
- **Cancel** — abandon it. A cancelled spec stays in `.claude/specs/` and stays cancelled.

SRSP then gives you a commit message for the spec change. Commit and push it to the same branch; the open PR updates to include it. Then merge the PR.

If you run `/srsp-archive` on `development`, `main`, or a release branch, SRSP never commits there. If the PR is still open, it switches straight to the PR branch; if the PR was already merged, it offers a `chore/archive-<spec-name>` branch.

To reopen a finalized spec later, use `/srsp-reopen` and provide a reason and optional ticket URL.

## Step 6: Monitor Spec Health (Optional)

Run:

```text
/srsp-report
```

This produces a table of all specs with age, stage age, reopened count, and coverage score. Use it to find specs that are stuck or lack traceability.

## Working on Multiple Specs

At any point, use `/srsp-status` to see all specs and their stages, `/srsp-switch` to change the active spec, and `/srsp-resume` to continue the active one.

## Example

See `.claude/specs/example-todo-api/` for a fully explored and implemented example paused at `review-approved`. It shows what every artifact looks like after the apply phase, including a complete `trace` mapping and coverage report.

## Next Steps

- Read the [Framework Guide](spec-driven-framework.md) for full details.
- Read [State Machine](state-machine.md) for allowed stage transitions.
- Read [Maturity Model](maturity.md) for incremental adoption guidance.
- Read [CLI Reference](cli.md) for the npm CLI commands.
