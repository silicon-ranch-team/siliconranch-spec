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

## Make CI checks required

GitHub blocks a merge only for the checks you mark as required. Until you do, a red check warns you but does not stop the merge, so check CI yourself before you merge.

Require these checks on `development` and `main`. The names are the job names GitHub shows in the list of checks:

<!-- required-checks:start -->
- `test (ubuntu-latest, Node 22)`
- `test (ubuntu-latest, Node 24)`
- `test (windows-latest, Node 22)`
- `test (windows-latest, Node 24)`
- `test (macos-latest, Node 22)`
- `test (macos-latest, Node 24)`
- `checks`
- `package`
- `watermark`
- `naming`
- `changelog`
<!-- required-checks:end -->

The first 8 come from the `Validate PR` workflow (`.github/workflows/validate.yml`). The last 3 come from the `PR Rules` workflow (`.github/workflows/pr-rules.yml`). `changelog` runs only on PRs into `development` and `main`; on other PRs GitHub shows it as skipped, and a skipped check does not block a merge.

To turn this on:

1. On GitHub, open the repository and go to **Settings** → **Branches**.
2. Click **Add branch protection rule** (or **Add classic branch protection rule**). In **Branch name pattern**, type `development`.
3. Tick **Require status checks to pass before merging**.
4. In the search box under it, type each check name from the list above and select it. A check appears in the search only after it has run at least once on a PR.
5. Click **Create**.
6. Repeat steps 2–5 for `main`.

Branch protection on a private repository may need a paid GitHub plan.

### PR rules

The `PR Rules` workflow runs on every PR:

- `watermark` fails when the PR description or one of the PR's own commits has a `Co-Authored-By: Claude` line or a "Generated with Claude Code" line.
- `naming` fails when the branch does not start with `feat/`, `feature/`, `fix/`, `chore/`, `ci/`, `docs/`, `refactor/`, `test/`, `release/`, or `hotfix/` (`main`, `dependabot/` and `patch-<number>` branches are allowed; GitHub names a branch `patch-1` when you use **Edit this page**), or when the PR title does not look like `type(scope): summary`.
- `changelog` (PRs into `development` and `main` only) fails when the PR changes `src/`, `bin/`, or `.claude/skills/` but adds no line under `## [Unreleased]` in `CHANGELOG.md`. Add the `no-changelog` label to skip it when users see no change. Release PRs (`release/vX.Y.Z`) and the back-merge PR from `main` are not checked.

## Docs site

The docs site is built with Docusaurus from the pages in `docs/`. The site's own files are in `website/`.

- **Preview it on your computer:** run `npm run docs:start` at the project root and open `http://localhost:3000/siliconranch-spec/`. Use `npm run docs:build` to build it the way CI does.
- **On every PR**, the `checks` job builds the site, runs `website/scripts/check-build.js`, and fails on a broken link to another page.
- **Open a PR's site before merging:**
  1. On the PR, click **Checks**, open the `Validate PR` run, and download the `docs-site` file under **Artifacts**. It is kept for 7 days.
  2. Unzip it into a new folder named `siliconranch-spec`.
  3. In a terminal, go to the folder that holds `siliconranch-spec` and run `npx serve .`.
  4. Open `http://localhost:3000/siliconranch-spec/`. You see the site exactly as it will be published.
- **Publishing:** each push to `main` or `development` builds the whole site, every version, and publishes it to GitHub Pages. Released versions come from `website/versioned_docs/`; the **Next** version under `/next/` comes from that branch's `docs/`.
- **Links to outside websites** are checked every Monday by the `External Link Check` workflow (`.github/workflows/links.yml`), not on PRs, because outside sites can be briefly down. Broken links are listed in the run summary, and the run fails. To run it now, open **Actions** → **External Link Check** → **Run workflow**.

## Publishing

1. From `development`, create `release/vX.Y.Z`. Bump the version in `package.json` and move the `## [Unreleased]` lines of `CHANGELOG.md` into a `## [X.Y.Z] - <date>` section.
2. On the same branch, run `npm run docs:version X.Y.Z` and commit the new files in `website/`. The newest version becomes the docs site's default.
3. Open a PR from `release/vX.Y.Z` into `main`. The `Release Check` workflow checks the branch name, version, changelog, and docs version.
4. After it merges, the `Release Tag` workflow creates and checks the tag `vX.Y.Z`. Do not tag by hand unless that workflow failed; its message gives the commands.
5. The tag starts `Release to npm`, which runs `npm publish --provenance` and creates a GitHub Release with that version's changelog section.
6. The `Back-merge` workflow opens a PR from `main` into `development`. Merge it with **Create a merge commit**, not rebase.

The workflows need two secrets: `NPM_TOKEN` (npm automation token) and `RELEASE_TOKEN` (a GitHub token that can push tags and open PRs).
