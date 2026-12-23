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

Checks the specs changed on the current branch compared with `--base` (default: `development`; `origin/<base>` is used if the local branch is missing). It fails when one of them is still active at `implementing` or a later stage, which means it has not been archived, marked done, or cancelled yet. Use `--ignore` for specs that are meant to stay active, such as an example spec.

To enforce this on GitHub, add this step to the workflow that checks pull requests into your development branch. Run it only on PRs into the development branch: partial PRs into a parent branch would fail while their spec is still in progress.

```yaml
- name: Check specs are archived before merge
  run: npx silicon-ranch-spec pre-merge --base ${{ github.base_ref }}
```

The checkout step needs `fetch-depth: 0` so the base branch is available. To block the merge, mark this check as required in the branch protection settings.

### `srsp help`

Displays command help.

## Publishing

1. Bump the version in `package.json`.
2. Update `CHANGELOG.md`.
3. Tag the release: `git tag vX.Y.Z`.
4. Publish: `npm publish`.
