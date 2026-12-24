# SRSP CLI

The `silicon-ranch-spec` package provides a command-line interface for scaffolding and inspecting SRSP specs. The reasoning-heavy workflow steps are still intended to run as Claude Code skills.

## Install

```bash
npm install -g silicon-ranch-spec
```

Or run without installing:

```bash
npx silicon-ranch-spec <command>
```

## Commands

### `srsp init`

Copies the SRSP skills and documentation into the current project so that Claude Code can use them.

### `srsp start <spec-name>`

Creates a new spec workspace under `.claude/specs/<spec-name>/` with `spec.md`, `proposal.md`, `design.md`, and `tasks.md` stubs, then sets it as the active spec.

### `srsp status`

Shows the active spec and lists all specs with their current stage and status.

### `srsp switch <spec-name>`

Changes the active spec to the named spec.

### `srsp doctor`

Validates the active spec's metadata, stage value, and required artifacts.

### `srsp report [active|all]`

Generates a health and traceability report for all specs (or only active specs). Lists specs by stage and age, flags stale specs, and shows a lightweight coverage score derived from the `trace` frontmatter field.

### `srsp pre-merge [--base <branch>] [--ignore <spec>[,<spec>]]`

Checks the specs changed on the current branch compared with `--base` (default: `development`; `origin/<base>` is used if the local branch is missing). It fails when one of them is still active at `implementing` or a later stage, is Done but not archived, was archived without being Done first, or is a cancelled spec moved to `archive/`. Archived specs the branch did not touch are not checked. Use `--ignore` for specs that are meant to stay active, such as an example spec.

To enforce this on GitHub, add this step to the workflow that checks pull requests into your development branch, production branch, and release branches. Do not run it on partial PRs into a parent branch: their spec is still in progress until the last partial PR.

```yaml
- name: Check specs are archived before merge
  if: ${{ github.base_ref == 'development' || github.base_ref == 'main' || startsWith(github.base_ref, 'release/v') }}
  run: npx silicon-ranch-spec pre-merge --base ${{ github.base_ref }}
```

The checkout step needs `fetch-depth: 0` so the base branch is available. To block the merge, mark this check as required in the branch protection settings.

### `srsp pr-type <target> [--source <branch>] [--dev <branch>]`

Says whether a PR into `<target>` is regular or partial, so every skill applies the same rule.

- Prints `regular` when the target is the development branch (`development`, `develop`, or `pr-target` from `.srsp-config.md`), the production branch (`main`, `master`, `production`), or a release branch (`release/vX.Y.Z`).
- Otherwise prints `partial`, then `last: yes` when `--source` ends with `-final` or `_final`, or `last: ask`.
- `--dev` overrides the development branch read from `.srsp-config.md`.

```text
$ srsp pr-type feat/checkout --source feat/checkout-api-final
partial
last: yes
```

### `srsp help`

Displays command help.

## Publishing

1. Bump the version in `package.json`.
2. Update `CHANGELOG.md`.
3. Tag the release: `git tag vX.Y.Z`.
4. Publish: `npm publish`.
