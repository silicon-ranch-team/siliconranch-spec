---
spec: docs-docusaurus
title: Move the Documentation Site to Docusaurus
author: Gabriel Jaramillo
status: active
stage: review-approved
explored: 2026-12-29T20:13:51Z
proposed: 2026-12-29T21:47:38Z
applied: ""
archived: ""
last-reopened: ""
reopened-count: 0
reopened-reason: ""
reopened-ticket-url: ""
created-at: 2026-12-29T07:12:12Z
stage-changed-at: 2027-01-01T00:30:00Z
created: 2026-12-29
updated: 2027-01-01T00:30:00Z
last-run: 2027-01-01T00:10:00Z
test-result: passed (474/474)
commit-hash: 55233de
pr-url: https://github.com/silicon-ranch-team/siliconranch-spec/pull/44
base-branch: development
ticket-url: ""
trace:
---

# Spec: Move the Documentation Site to Docusaurus

## Context
The SRSP documentation site is built with MkDocs (Material theme) from `mkdocs.yml` and the 10 pages in `docs/` (index, tutorial, cli, spec-driven-framework, state-machine, maturity, sync, coverage, reopen, report). The `docs.yml` workflow builds it with `mkdocs build --strict` and publishes it to GitHub Pages at https://silicon-ranch-team.github.io/siliconranch-spec/ on every push to `main`. The `checks` job in `validate.yml` also builds the docs on every PR. This needs Python in CI.

On 2026-12-28, during ci-hardening, the engineer asked to switch to Docusaurus. It was kept out of ci-hardening's scope and planned as its own spec.

## Goal
Build and publish the documentation site with Docusaurus instead of MkDocs, at the same address, with the same content, and with broken links still failing the build.

## Requirements (user-provided)
Plan agreed on 2026-12-28:
1. Put Docusaurus in its own `website/` folder with its own `package.json`, so the CLI package's dev dependencies stay small (ci-hardening NFR1).
2. Replace the `mkdocs.yml` nav with a Docusaurus sidebar, and check every docs page, because Docusaurus parses Markdown (MDX) more strictly.
3. Redo `docs.yml`, the docs build step in the `checks` job of `validate.yml`, and the strict-build workflow test.
4. Docusaurus `onBrokenLinks: 'throw'` replaces `mkdocs build --strict`.
5. What it gains: no Python in CI, versioned docs, and React pages.

## Acceptance Criteria (user-provided, if any)
- The site is published at the same GitHub Pages address.
- A broken link fails the build, on PRs and on `main`.

## Notes
- The Dependabot updates for `upload-pages-artifact@v5`, `deploy-pages@v5`, and `setup-python@v7` (PRs #37, #39, #41) have not run on `main` yet. This spec changes `docs.yml` anyway.
- Open questions for exploration: where the doc pages live (`docs/` stays the source, or move into `website/docs/`), whether to turn on versioned docs now, theme and look, and whether `mkdocs.yml` is removed.
- Exploration round 1 (2026-12-29):
  - Pages stay in the root `docs/` folder; Docusaurus in `website/` reads them from there. The npm package keeps shipping `docs/`, and links in README, CLAUDE.md, AGENTS.md, and skills stay valid.
  - Versioned docs: yes, now. The engineer wants the site's version dropdown, so readers can pick which framework version's docs to read as soon as possible.
  - Look: a fresh, light orange theme (mostly orange), combined with a light green-teal and purple, with black.
  - Assumed: `mkdocs.yml` is removed once Docusaurus replaces it.
- Found during exploration: `docs/cli.md` uses HTML comments (`<!-- required-checks:start -->` and `:end`) that a test reads. Docusaurus must parse `.md` pages as plain Markdown (CommonMark), not MDX, so these keep working.

- Exploration round 2 (2026-12-29):
  - Version dropdown at launch: 0.3.0 (default) and Next (unreleased, from `development`). Older versions are left out.
  - Light and dark mode, with a toggle. Light is the default.
  - The home page is `docs/index.md`. No custom landing page.

- Exploration round 3 (2026-12-29): the engineer chose these improvements: local search box, drawn Mermaid diagrams, a Release Notes page from CHANGELOG.md, a CLI docs drift test, a weekly external link check (ci-hardening's postponed FR15), a downloadable site on each PR, and a logo, favicon and social card. After an explanation, the engineer also chose the "Edit this page" link and "Last updated" date.
- Found during exploration: `docs/index.md` and `docs/spec-driven-framework.md` still say "Archive/Done" in their flow lines; since 0.3.0 it is Done, then Archived.

- Exploration round 4 (2026-12-29):
  - Found: the site is published only from `main`, so Next would always equal the latest release. Decision: publish from `development` too, so Next shows merged but unreleased docs.
  - Release Notes is one page outside the version dropdown, always showing the full `CHANGELOG.md`.
  - Languages: Spanish, Portuguese, and Korean besides English. This spec sets up the language dropdown and translates the site's menus and buttons. A follow-up spec, `docs-translations`, translates the pages, for Next and later versions only. Claude drafts the translations and native speakers review them.
  - Assumed: Dependabot groups the Docusaurus packages into one weekly PR. The docs build stays inside the `checks` job, so the required-checks list does not change.

## Decision Log
- 2026-12-29T07:12:12Z [submitted] spec submitted: initial draft created
- 2026-12-29T20:13:51Z [exploring] exploration: clarified page location (stay in docs/), versioned docs (now), and theme colors (light orange with teal-green, purple, and black)
- 2026-12-29T20:44:21Z [exploring] exploration: clarified versions at launch (0.3.0 + Next), dark mode toggle, home page (docs/index.md); initial proposal drafted (12 FRs)
- 2026-12-29T21:01:30Z [exploring] exploration: added improvements FR13 to FR20 (search, Release Notes page, Mermaid diagrams, CLI docs drift test, weekly external link check, PR site download, logo, content check)
- 2026-12-29T21:08:25Z [exploring] exploration: added FR21 (Edit this page link and Last updated date)
- 2026-12-29T21:13:32Z [exploring] exploration: clarified Next source (publish from development too), Release Notes outside versions, languages wanted (es, pt, ko)
- 2026-12-29T21:16:40Z [exploring] exploration: clarified languages (set up en, es, pt, ko now; page translations in follow-up spec docs-translations, Next only, native review); proposal updated (22 FRs)
- 2026-12-29T21:32:26Z [proposal-draft] proposal generation started: design and tasks drafted from the 22 FRs
- 2026-12-29T21:35:57Z [proposal-draft] proposal refined: design.md (architecture, theme palette, logo concept, CI, testing strategy, 24 TODOs) and tasks.md (4 partial PRs, 27 tasks, 23 verification tasks) drafted
- 2026-12-29T21:47:38Z [proposal-approved] proposal approved: ready for /srsp-apply
- 2026-12-29T21:53:48Z [implementing] apply resumed: ready to continue from proposal-approved
- 2026-12-29T21:53:48Z [implementing] implementation started: group 1 (partial PR 1) on feat/docs-docusaurus-site, from parent feat/docs-docusaurus
- 2026-12-29T21:59:00Z [implementing] task complete: Task-1 scaffold website/ (Docusaurus 3.10, private, engines >=22), root docs:start/docs:build, .gitignore
- 2026-12-29T21:59:00Z [implementing] task complete: Task-2 docs path ../docs, routeBasePath /, markdown format detect, HTML-comment preprocessor
- 2026-12-29T21:59:00Z [implementing] task complete: Task-3 sidebars.js in the old nav order
- 2026-12-29T21:59:00Z [implementing] task complete: Task-4 broken links, anchors, and Markdown links throw
- 2026-12-29T21:59:00Z [implementing] task complete: Task-5 url, baseUrl, trailingSlash; home page at /
- 2026-12-29T21:59:00Z [implementing] task complete: Task-6 showLastUpdateTime and editUrl (Next)
- 2026-12-29T21:59:00Z [implementing] task complete: Task-7 docs.yml on main + development, Node build, fetch-depth 0
- 2026-12-29T21:59:00Z [implementing] task complete: Task-8 checks job: install, build, check, upload docs-site (7 days)
- 2026-12-29T21:59:00Z [implementing] task complete: Task-9 mkdocs.yml deleted; README, AGENTS, CHANGELOG updated
- 2026-12-29T21:59:00Z [implementing] task complete: Task-10 tests/docs-site.test.js; workflow and repo-files tests updated
- 2026-12-29T21:59:00Z [implementing] task complete: Task-11 Dependabot /website entry with docusaurus group
- 2026-12-29T21:59:00Z [implementing] task complete: Task-12 website/scripts/check-build.js (16 checks for FR2, 3, 5, 21)
- 2026-12-29T21:59:00Z [implementing] Verify-4 local evidence: adding a link to missing-page.md in docs/sync.md failed the build ("Markdown link with URL `missing-page.md` ... couldn't be resolved"); file restored
- 2026-12-29T21:59:09Z [verified] tests run: npm test 385/385 passed; website build passed; check-build.js 16/16 passed; actionlint 1.7.12 passed; npm pack lists no website/ files; srsp doctor OK
- 2026-12-29T22:23:26Z [verified] engineer feedback during review: SRSP is not customizable. It is a spec-driven development framework, used as it comes, through the srsp CLI and the Claude Code commands, with one PR or partial PRs per spec (the workspace orchestrator mode is planned). Changes to SRSP are requested through GitHub issues or PRs
- 2026-12-29T22:23:26Z [verified] FR20 (part, moved into group 1): removed "customizable" from README, docs/index.md, docs/spec-driven-framework.md, .claude/AGENTS.md, and the site tagline; replaced both Customization sections with "Requesting changes"; .srsp-config.md described as project settings; test added. Tests 387/387, site build and check-build 16/16 passed
- 2026-12-29T22:35:25Z [verified] engineer feedback: say "features or project changes", not "changes"; section renamed to "Requesting features or project changes" in README and docs/spec-driven-framework.md, AGENTS reworded; tests 387/387, site build passed
- 2026-12-29T23:10:00Z [verified] engineer feedback: the Framework Guide Expanded view must be a diagram showing cycles, outputs and blocks; FR15, TODO-16, Task-20 and Verify-15 expanded (2 diagrams: lifecycle and /srsp-apply steps; built in group 3)
- 2026-12-29T23:20:00Z [verified] engineer approved: .claude/CLAUDE.md now says SRSP is used as it comes (Project Description and Additional Information reworded); wording test also covers CLAUDE.md and the old phrases; tests 387/387 passed
- 2026-12-29T23:35:00Z [verified] engineer correction: GitHub issues/PRs are only for asking for features or changes in SRSP itself (or reporting problems), not how teams change their own projects. Reworded README, docs/spec-driven-framework.md (section "Requesting features or changes to SRSP"), AGENTS.md, CLAUDE.md; tests 387/387, site build and check-build 16/16 passed
- 2026-12-29T23:40:00Z [review-approved] engineer review approved: group 1 ready to commit
- 2026-12-29T23:50:00Z [committed] commit created: c124113
- 2026-12-29T23:52:00Z [pr-created] partial PR 1 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/42
- 2026-12-29T23:55:00Z [implementing] partial PR 1 kept open, more to come: archive at the last partial PR
- 2026-12-30T00:20:00Z [implementing] engineer approved the color palette (design Theme table)
- 2026-12-30T00:20:00Z [implementing] engineer decision: the 0.3.0 copy keeps the released docs except the customizable wording, which uses the Next text (option A)
- 2026-12-30T00:20:00Z [implementing] proposal refined: FR23 added (typo PRs from "Edit this page"; patch-<number> branches allowed by the naming rule); TODO-25, Task-28, Verify-24
- 2026-12-30T01:00:00Z [implementing] task complete: Task-13 0.3.0 copy from tag v0.3.0 with the customizable wording fixed (website/scripts/v0.3.0-wording.js), Next under /next/ with the unreleased banner, version-aware editUrl
- 2026-12-30T01:00:00Z [implementing] task complete: Task-14 hasDocsVersion and validateDocsVersion in validate-release.js; docs:version script; README and AGENTS release steps (newest version in versions.json is the default, so no lastVersion edit)
- 2026-12-30T01:00:00Z [implementing] task complete: Task-15 copy-changelog.js (prestart/prebuild), Release Notes page, top bar, sidebar and footer links
- 2026-12-30T01:00:00Z [implementing] task complete: Task-16 custom.css approved palette, light/dark toggle; active sidebar text #a24b08 so it meets 4.5:1 on the surface color
- 2026-12-30T01:00:00Z [implementing] task complete: Task-17 logo.svg, favicon.svg, social-card.png (rendered with @resvg/resvg-js); the page is cream with a black outline so the black line shows; waiting for engineer approval of the drawn logo
- 2026-12-30T01:00:00Z [implementing] task complete: Task-18 tests (versions, snapshot vs tag, contrast, release notes, logo) and check-build.js checks for both versions
- 2026-12-30T01:00:00Z [implementing] task complete: Task-28 "Fix a typo in the docs" section in README and the Framework Guide; patch-<number> branch exception and tests
- 2026-12-30T01:10:00Z [verified] tests run: npm test 432/432 passed; site build passed; check-build.js all passed except "0.3.0 Last updated", which needs the versioned files committed (date comes from git)
- 2026-12-30T01:20:00Z [review-approved] engineer approved the drawn logo (FR19 concept)
- 2026-12-30T01:20:00Z [review-approved] engineer review approved: group 2 ready to commit
- 2026-12-30T09:00:00Z [committed] commit created: 9cb4e40 (group 2, committed by engineer)
- 2026-12-30T09:00:00Z [pr-created] partial PR 2 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/43
- 2026-12-30T09:10:00Z [implementing] partial PR 2 kept open, more to come: archive at the last partial PR (PR #43 merged into feat/docs-docusaurus as d810820)
- 2026-12-30T09:15:00Z [implementing] group 3 started on branch feat/docs-docusaurus-content
- 2026-12-30T10:20:00Z [implementing] task complete: Task-19 local search (@easyops-cn/docusaurus-search-local, docs and pages, en/es/pt/ko)
- 2026-12-30T10:20:00Z [implementing] task complete: Task-20 Mermaid theme and colors; diagrams in index.md, spec-driven-framework.md (Goal + Expanded view lifecycle and /srsp-apply steps) and state-machine.md
- 2026-12-30T10:20:00Z [implementing] task complete: Task-21 content check of Next pages: Done, then Archived; partial PRs, pr-type and archive step in /srsp-apply; Node.js 22 in install steps
- 2026-12-30T10:20:00Z [implementing] task complete: Task-22 i18n (en, es, pt-BR at /pt/, ko); site text translated
- 2026-12-30T10:20:00Z [implementing] task complete: Task-23 tests and check-build.js checks for FR13, FR15, FR20, FR22
- 2026-12-30T10:30:00Z [verified] tests run: npm test 450/450 passed; site build passed in 4 languages; check-build.js 75/75 passed
- 2026-12-31T00:00:00Z [review-approved] engineer review approved: group 3 ready to commit (diagrams, search, content fixes, languages)
- 2026-12-31T22:20:00Z [committed] commit created: 55233de (group 3, committed by engineer)
- 2026-12-31T22:25:00Z [pr-created] partial PR 3 opened: https://github.com/silicon-ranch-team/siliconranch-spec/pull/44
- 2026-12-31T22:40:00Z [pr-created] FR15 diagram tests failed on Windows (CRLF checkout); fix made locally, not in PR #44
- 2026-12-31T23:00:00Z [implementing] partial PR 3 kept open, more to come: archive at the last partial PR (PR #44 merged into feat/docs-docusaurus as 27150e7, without the Windows test fix)
- 2026-12-31T23:00:00Z [implementing] group 4 started on branch feat/docs-docusaurus-ci-final; carries the CRLF test fix
- 2026-12-31T23:20:00Z [implementing] engineer reworded the group 3 commit message on feat/docs-docusaurus: 27150e7 is now 53860d2 (same files)
- 2027-01-01T00:00:00Z [implementing] task complete: Task-24 tests/cli-docs.test.js (srsp help vs docs/cli.md, fails when a command is missing)
- 2027-01-01T00:00:00Z [implementing] task complete: Task-25 .github/scripts/check-external-links.js, .github/workflows/links.yml (Mondays 14:00 UTC + manual), tests
- 2027-01-01T00:00:00Z [implementing] task complete: Task-26 "Docs site" section in docs/cli.md; naming rule lists patch-<number>; publishing steps include docs:version
- 2027-01-01T00:00:00Z [implementing] task complete: Task-27 final CHANGELOG entries; full npm test and site build
- 2027-01-01T00:05:00Z [verified] evidence: Verify-4 a link to a missing page fails the build ("Markdown link with URL no-such-page.md ... couldn't be resolved"); Verify-23 checks job took 2m26s on PR #44; npm pack has no website/ files
- 2027-01-01T00:05:00Z [verified] external link check run locally: 8 links, 1 broken (https://silicon-ranch-team.github.io/siliconranch-spec/next/, live only after the final merge publishes from development)
- 2027-01-01T00:10:00Z [verified] tests run: npm test 474/474 passed; site build passed in 4 languages; check-build.js 75/75 passed
- 2027-01-01T00:30:00Z [review-approved] engineer review approved: group 4 ready to commit
