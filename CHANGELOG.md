# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- The docs site has a version dropdown: 0.3.0 (the default) and Next (unreleased docs from `development`, under `/next/`).
- A Release Notes page built from `CHANGELOG.md`, linked from the top bar, the sidebar and the footer.
- A new look: light orange with teal-green and purple accents, a light/dark toggle, an SRSP logo, a browser tab icon, and an image for shared links.
- A "Fix a typo in the docs" section: anyone can fix a page with **Edit this page** and a pull request.
- Release step `npm run docs:version X.Y.Z`; `Release Check` fails if `website/versions.json` does not list the release version.
- Search on the docs site, for the version you are reading.
- Drawn diagrams in the Next docs: the stage flows, plus two diagrams in the Framework Guide's Expanded view that show the full lifecycle and the `/srsp-apply` steps, with their loops, outputs, gates, Cancel and Reopen.
- The docs site is in English, Spanish, Portuguese (`/pt/`) and Korean. Menus, sidebar and search are translated; pages stay in English for now.
- `External Link Check` workflow: every Monday (or on demand) it checks the links to outside websites in `docs/`, `README.md` and `CHANGELOG.md`, and lists broken ones in the run summary.
- A test fails when a command in `srsp help` has no section in `docs/cli.md`.
- `docs/cli.md` has a "Docs site" section: local preview, the `docs-site` download on each PR, publishing, and the weekly link check.

### Changed
- The PR naming check accepts `patch-<number>` branches, the name GitHub gives a branch made with **Edit this page**.
- The documentation site is built with Docusaurus instead of MkDocs, from the same `docs/` pages, at the same address and page paths. It lives in `website/` with its own `package.json`, so the `silicon-ranch-spec` package gains no dependencies. Preview it with `npm run docs:start`.
- CI builds the docs site with Node on every PR and saves it as a `docs-site` download; Python is no longer needed. Broken links still fail the build.
- The docs site is also published from `development`.
- The Next docs match SRSP 0.3.0: "Done, then Archived" in the flows, partial PRs and the archive step in `/srsp-apply`, and Node.js 22 in the install steps.

### Removed
- `mkdocs.yml`.

## [0.3.0] - 2026-12-28

This is a minor version, not a patch, because SRSP now needs Node 22 or newer.

### What changes for you
- **SRSP needs Node 22 or newer.** Node 18 and 20 are no longer supported; on them, `srsp` stops with a message that names your version. Node 24 is tested too.
- Every PR now runs the `PR Rules` checks:
  - `watermark` fails when the PR description or one of its commits credits Claude as a co-author or with a "generated with" line;
  - `naming` fails when the branch does not start with `feat/`, `feature/`, `fix/`, `chore/`, `ci/`, `docs/`, `refactor/`, `test/`, `release/`, or `hotfix/`, or the title is not `type(scope): summary`;
  - `changelog` fails when a PR into `development` or `main` changes `src/`, `bin/`, or `.claude/skills/` without a line under `## [Unreleased]`. Add the `no-changelog` label when users see no change.
- After a release, merge the back-merge PR (`main` into `development`) with **Create a merge commit**, not rebase.
- `/srsp-apply` no longer adds a `Co-Authored-By` line to commit messages.
- Finishing a spec is now always **Done, then Archived**, in one step and one commit. `/srsp-archive` offers `Done and archive` or `Cancel`; the separate `Done` and `Archive` choices are gone.
- A spec left at Done, a spec archived without being Done first, or a cancelled spec moved to `archive/` now fails `srsp pre-merge`. Specs your branch does not touch are not checked, so existing projects keep working.
- Cancelled specs stay in `.claude/specs/` and stay cancelled.
- If you run `/srsp-archive` on `development`, `main`, or a release branch while the PR is still open, SRSP switches straight to the PR branch instead of asking.
- Partial PRs into a parent branch are detected automatically. Name the last one's branch with a `-final` ending, or tell SRSP it is the last.

### Added
- `srsp pre-merge` fails when a spec changed on the current branch is still in progress, so specs are archived before their feature branch is merged. It also fails on specs that are Done but not archived, archived without a `[done]` entry first, or cancelled and moved to `archive/`.
- `srsp pr-type <target> [--source <branch>] [--dev <branch>]` says whether a PR is regular or partial, and whether a partial PR is the last one (`-final` or `_final` source branch). It reads the development branch from `pr-target` in `.srsp-config.md`.
- The `Validate PR` workflow runs `srsp pre-merge` on pull requests into `development`, `main`, and release branches (`release/vX.Y.Z`).
- `docs/state-machine.md` defines Finished, Done, and Cancelled.
- `Validate PR` runs on PRs into any branch, tests on Ubuntu, Windows, and macOS with Node 22 and 24, installs the packed package in an empty project, checks skill structure, lints workflows with actionlint, and shows test coverage in the run summary.
- `PR Rules` workflow with the `watermark`, `naming`, and `changelog` checks.
- `Back-merge` workflow: after a release merges into `main`, it opens a PR from `main` into `development`.
- `Release to npm` publishes with npm provenance and creates a GitHub Release from the version's `CHANGELOG.md` section.
- Weekly `srsp report` in the run summary (`Weekly Spec Report` workflow), and Dependabot for GitHub Actions and npm.
- `docs/cli.md` explains which checks to make required in GitHub branch protection.
- About 290 new tests: every CLI command, the command helpers, the `.github/scripts/` checks, the workflows, and the skills.

### Changed
- `/srsp-apply` always marks the spec Done and Archived before the merge, with no option to skip it: as the last commit of a regular PR once it is open, or once at the end of a partial PR series (the last partial PR, or a last commit on the parent branch). It logs every partial PR link and a `final partial PR` entry.
- A regular PR targets the development, production, or a release branch; any other target is a partial PR into a parent branch, including `hotfix/<name>` and `release/<name>`.
- `/srsp-archive` never commits on `development`, `main`, or a release branch. With an open PR it switches to the PR branch (fetching it if needed); with a merged PR it offers a `chore/archive-<spec-name>` cleanup branch. It provides a commit message for the spec change; the engineer commits and pushes by default.
- `/srsp-pr` uses `srsp pr-type` to remind the engineer when to finish the spec.
- State machine: `done -> archived` replaces `applied -> archived`, and `pr-created -> implementing` is allowed after a partial PR with more parts to come.
- `package.json` `engines.node` is `>=22`, `main` points to `src/cli.js` (so `require('silicon-ranch-spec')` works), and it has a `repository` field.
- `tag-create.yml` and `tag-enforce.yml` are replaced by one `Release Tag` workflow; the logic is in `.github/scripts/release-tag.js`. Tag behavior is unchanged.
- The docs build in strict mode, so a broken link fails the build, and `site_url` points to the real GitHub Pages address.
- `srsp start` no longer writes a `spec:` line into the per-spec `.srsp-config.md`.
- `/srsp-propose` Skip sets the stage to `proposal-approved` and logs the skip; `proposal-skipped` was never a valid stage.

### Fixed
- `srsp doctor` now says "No active spec" when `active-spec.txt` is empty, for example after archiving.

## [0.2.3] - 2026-07-31

### Added
- `.claude/AGENTS.md` provides project-specific guidance for Claude Code agents working on the SRSP framework.

## [0.2.2] - 2026-07-31

### Added
- `tests/yaml-frontmatter.test.js` validates YAML frontmatter for every skill, spec, template, and docs markdown file.

### Changed
- Restructure `.claude/skills/` from flat `<skill>.md` files into per-skill directories with `SKILL.md`, matching Claude Code skill discovery expectations.
- `srsp init` now normalizes copied skill files into the per-skill `SKILL.md` directory structure.

### Fixed
- `src/commands/status.js` and `src/commands/report.js` frontmatter parsers now handle CRLF line endings.

## [0.2.1] - 2026-07-31

### Added
- `Release Check` CI workflow validates release branch name, `package.json` version, `CHANGELOG.md` entry, `package-lock.json`, and tests before a release is tagged.
- `Create Release Tag` CI workflow automatically creates and pushes `vX.Y.Z` when a `release/vX.Y.Z` PR merges to `main`.
- `.github/scripts/validate-release.js` shared validation script used by both release workflows.

### Changed
- `Release to npm` workflow now reuses `.github/scripts/validate-release.js` before publishing.
- Release checklist in `.github/pull_request_template.md` now requires `package-lock.json` and a green `Release Check`.
- `README.md` publishing instructions mention the new `Release Check` and `Create Release Tag` workflows.

## [0.2.0] - 2026-07-31

### Added
- `/srsp-propose`, `/srsp-tasks`, and `/srsp-apply` now require a `## Testing Strategy` in `design.md` and verification tasks in `tasks.md` covering every functional requirement.
- `srsp doctor` CLI and `/srsp-doctor` skill validate the presence of `## Testing Strategy` and `## Verification Tasks` for specs at `proposal-approved` and later stages.
- PR validation workflow now builds MkDocs docs with `--strict` to catch broken documentation before merge.
- `/srsp-coverage` skill to trace requirements through design TODOs, tasks, code changes, and tests.

### Changed
- All spec templates now include explicit test-writing tasks and richer `## Testing Strategy` sections.
- Per-spec `.srsp-config.md` templates include `stale-days` and `coverage-command`.

### Fixed
- `src/commands/doctor.js` frontmatter parser now handles CRLF line endings and skips indented nested entries.
- Optional `trace` frontmatter field in `spec.md` for lightweight requirement traceability.
- `/srsp-reopen` skill to reopen done, archived, or cancelled specs with reason tracking and reopen tasks.
- `reopened` stage and reopen-related metadata fields (`last-reopened`, `reopened-count`, `reopened-reason`, `reopened-ticket-url`).
- `/srsp-report` skill and `srsp report` CLI command to list specs by stage/age, flag stale specs, and show coverage scores.
- `created-at` and `stage-changed-at` metadata fields for accurate age and staleness calculations.
- `docs/maturity.md` explaining the v0.2.0 traceability and maturity model.
- `docs/sync.md`, `docs/coverage.md`, `docs/reopen.md`, and `docs/report.md` guides for the v0.2.0 feature set.

### Changed
- `.github/workflows/release.yml` now reads Node.js version from `package.json` `engines.node` and uses `npm ci` for deterministic publishes.
- `/srsp-doctor` now validates `trace` metadata and checks implementation/test coverage at `implementing`+ stages.
- `/srsp-apply` now offers an optional `/srsp-coverage` check after tests, auto-runs it when `coverage-command` is configured, and invokes `/srsp-sync` to keep artifacts aligned.
- `srsp-start.md` template now includes an empty `trace:` frontmatter field.
- `CLAUDE.md`, `README.md`, `docs/spec-driven-framework.md`, and `docs/cli.md` updated with `/srsp-sync`, `/srsp-coverage`, `/srsp-reopen`, and `/srsp-report` commands and metadata documentation.
- `docs/state-machine.md` updated with `reopened` stage and transitions.
- `/srsp-archive.md` no longer handles reopen; it directs engineers to `/srsp-reopen`.
- All stage-changing skills now update `stage-changed-at`.
- `docs/maturity.md` added explaining the v0.2.0 traceability and maturity model.
- `docs/tutorial.md`, `docs/index.md`, and `mkdocs.yml` updated to reference the maturity model and `/srsp-report`.
- `docs/spec-driven-framework.md` metadata example updated with `trace`, `created-at`, and `stage-changed-at`.
- `.claude/specs/example-todo-api/spec.md` updated with full `trace` metadata and a coverage report section.

### Fixed
- `srsp doctor` frontmatter parser now handles CRLF line endings and skips indented nested `trace` entries.

## [0.1.2] - 2026-07-31

### Added
- GitHub Actions `release.yml` workflow to publish `silicon-ranch-spec` to npm on `v*.*.*` tag push.
- GitHub Actions `validate.yml` workflow to run tests, validate spec frontmatter, and run `srsp doctor` on PRs.
- `.github/scripts/validate-specs.js` and `validate-srsp-config.js` for CI validation.
- `.srsp-config.md` schema with project-level and per-spec override support.
- Per-spec `.srsp-config.md` templates for all spec templates.
- Release checklist in `.github/pull_request_template.md`.

### Changed
- `README.md` updated with full GitFlow release process and `NPM_TOKEN` secret documentation.
- `srsp-apply.md`, `srsp-doctor.md`, and `srsp-link.md` updated to read and validate `.srsp-config.md`.

## [0.1.1] - 2026-07-30

### Added
- `.gitignore` to exclude local SRSP state, planning artifacts, dependencies, and OS/editor clutter.
- Tutorial and quick-start documentation plus a GitHub pull request template.

### Fixed
- `README.md` now recommends global install on Windows and explains the Git Bash `npx` limitation.

## [0.1.0] - 2026-07-29

### Added
- Initial release of the Silicon Ranch Spec Driven Development framework.
- Initial SRSP CLI package (`silicon-ranch-spec`) with commands: `init`, `start`, `status`, `switch`, `doctor`, `help`.
- Markdown-based skill workflow for Claude Code.
- Primary commands: `/srsp-start`, `/srsp-explore`, `/srsp-propose`, `/srsp-apply`, `/srsp-archive`, `/srsp-status`, `/srsp-switch`, `/srsp-resume`, `/srsp-doctor`, `/srsp-delete`.
- Granular commands: `/srsp-proposal`, `/srsp-design`, `/srsp-tasks`, `/srsp-verify`, `/srsp-commit`, `/srsp-pr`.
- Per-spec `base-branch` override and GitFlow branch detection.
- Active spec confirmation, spec name validation, drift warnings, and delete protection.
- Framework documentation in `docs/state-machine.md` defining canonical stages and transitions.
- Standardized Decision Log format across all skills.
