# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- `srsp pre-merge` fails when a spec changed on the current branch is still in progress, so specs are archived before their feature branch is merged.
- The `Validate PR` workflow runs `srsp pre-merge` on pull requests into `development`.

### Changed
- `/srsp-apply` always archives the spec before the merge, with no option to skip it: as the last commit of a regular PR once it is open, or once at the end of a partial PR series (the last partial PR, or a last commit on the parent branch).
- `/srsp-archive` warns on `development`, `main`, or `master`, offers to switch to the feature branch or create a cleanup branch, and provides a commit message for the spec change. The engineer commits and pushes by default.
- `/srsp-pr` reminds the engineer to archive the spec before merging.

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
