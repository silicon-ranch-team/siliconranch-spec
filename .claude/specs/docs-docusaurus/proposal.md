---
spec: docs-docusaurus
stage: proposal
generated: 2026-12-29
---

# Proposal: Move the Documentation Site to Docusaurus

## Summary
Replace MkDocs with Docusaurus for the SRSP documentation site. Docusaurus lives in its own `website/` folder with its own `package.json`, and reads the 10 pages from the root `docs/` folder, which stays where it is. The site stays at https://silicon-ranch-team.github.io/siliconranch-spec/ with the same page addresses. It gets a version dropdown (0.3.0 and Next), a light orange theme with teal-green and purple accents and black text, and a dark mode toggle. Broken links still fail the build, on every PR and on `main`. CI no longer needs Python, and `mkdocs.yml` is removed.

## Functional Requirements
1. FR1: Docusaurus (version 3) is set up in `website/` with its own `package.json` and `package-lock.json`. — Acceptance: `npm ci && npm run build` in `website/` builds the site with Node 22 and 24. The root `package.json` gains no new dependencies, and `npm pack` at the root lists no `website/` files.
2. FR2: The site reads its pages from the root `docs/` folder and parses `.md` files as plain Markdown (CommonMark), not MDX. — Acceptance: all 10 pages build and render; the `<!-- required-checks:start -->` and `:end` comments in `docs/cli.md` stay in the file and do not show on the page; text like `<spec-name>` and `${{ ... }}` shows as written.
3. FR3: A sidebar replaces the `mkdocs.yml` nav, with the same pages, labels, and order: Home, Tutorial, Framework Guide, State Machine, Maturity Model, Drift Detection, Traceability, Reopening Specs, Spec Reports, CLI. — Acceptance: the built sidebar lists those 10 labels in that order.
4. FR4: Broken links fail the build. — Acceptance: the config sets `onBrokenLinks`, `onBrokenMarkdownLinks`, and `onBrokenAnchors` to `throw`; a test page with a link to a missing page makes the build fail.
5. FR5: The site keeps its address and page paths. — Acceptance: `url` is `https://silicon-ranch-team.github.io` and `baseUrl` is `/siliconranch-spec/`; the home page is `docs/index.md` at `/siliconranch-spec/`; the other pages keep their MkDocs paths with a trailing slash (for example `/siliconranch-spec/cli/`).
6. FR6: A version dropdown in the top bar lists 0.3.0 (the default, the current release) and Next (the unreleased docs from `development`). — Acceptance: `website/versions.json` lists `0.3.0`; the 0.3.0 pages are served at the normal paths and match the `docs/` folder at tag `v0.3.0`, except the lines that called SRSP customizable, which use the same wording as Next (engineer decision); Next is served under `/siliconranch-spec/next/` and shows a banner saying it is unreleased.
7. FR7: Each release adds its docs version. — Acceptance: the release steps in `README.md` and `.claude/AGENTS.md` say to run the version snapshot command on the release branch; the `Release Check` workflow fails when `website/versions.json` does not list the `package.json` version.
8. FR8: The theme is mostly light orange, with light teal-green and purple accents and black text, plus a light/dark toggle (light by default; dark uses a black background with the same accent colors). — Acceptance: the colors are set in `website/src/css/custom.css`; normal text meets the WCAG AA contrast ratio (4.5:1) in both modes.
9. FR9: CI builds the site with Node instead of Python. — Acceptance: `docs.yml` builds in `website/` and uploads `website/build` to GitHub Pages on push to `main` and on push to `development`, so Next shows what is merged but not released; the `checks` job in `validate.yml` builds the site on every PR; neither workflow installs Python or MkDocs.
10. FR10: MkDocs is removed and the docs that mention it are updated. — Acceptance: `mkdocs.yml` is deleted; `README.md`, `.claude/AGENTS.md`, and `CHANGELOG.md` describe the Docusaurus site and its local build command; no file outside `.claude/specs/archive/` and `CHANGELOG.md` history mentions `mkdocs`.
11. FR11: Tests cover the new setup. — Acceptance: the workflow tests check the Docusaurus build in `docs.yml` and `validate.yml` instead of `mkdocs build --strict`; the repo-files test checks `url`, `baseUrl`, the broken-link settings, and that `versions.json` lists the `package.json` version (instead of the `mkdocs.yml` `site_url` test).
12. FR12: Dependabot also updates the website's npm packages. — Acceptance: `.github/dependabot.yml` has an npm entry for `/website`, with the same weekly schedule, `development` target, and `chore` prefix, and a group that puts all `@docusaurus/*` packages into one PR.
13. FR13: A local search box in the top bar searches the pages of the selected version, with no outside service. — Acceptance: the search index is built at build time; searching "pre-merge" on 0.3.0 finds the CLI page.
14. FR14: `CHANGELOG.md` shows as one "Release Notes" page, outside the version dropdown, always with the full changelog. The file stays at the repo root. — Acceptance: the page is at `/siliconranch-spec/release-notes/`, is linked from the top bar and from each version's sidebar, builds from the root `CHANGELOG.md`, and lists every `## [x.y.z]` section, including releases newer than the version being read.
15. FR15: The flow diagrams drawn with text (`->`, `→`) in `docs/` become drawn Mermaid diagrams, in the Next version. The 0.3.0 version keeps the pages as they were at tag `v0.3.0`. The diagrams show how the workflow really moves, not only the straight line of stages. — Acceptance: the Mermaid theme is on; the stage flows in `index.md`, `spec-driven-framework.md`, and `state-machine.md` render as diagrams. The "Expanded view" in `spec-driven-framework.md` becomes two diagrams: (1) the full lifecycle and (2) the `/srsp-apply` steps. Together they show: the cycles (explore questions; Refine proposal / design / tasks; failing tests back to implementing; "Request changes" back to implementing; "More partial PRs to come" from pr-created back to implementing); what each step produces (explore drafts proposal.md; propose writes proposal.md, design.md and tasks.md; implementing produces code and tests; verified records the test result; committed records the commit hash; pr-created records the PR link; archive moves the spec to `archive/`); where the flow is blocked (no approval without a Testing Strategy and verification tasks; failing tests block review; commit, PR, archive and cancel wait for the engineer; `srsp pre-merge` blocks the merge until the spec is Done and Archived); and the side exits (Cancel from any stage, Reopen from done, archived or cancelled). Every stage and transition in `state-machine.md` appears in the diagrams.
16. FR16: A test fails when a command listed by `srsp help` is missing from `docs/cli.md`. — Acceptance: the test reads the command list from the CLI and checks each one appears in `docs/cli.md`; removing one from the page makes the test fail.
17. FR17: Links to outside websites are checked once a week, not on every PR, because outside sites can be briefly down. — Acceptance: a scheduled workflow (and manual run) checks every `http(s)` link in `docs/`, `README.md`, and `CHANGELOG.md`, and writes the broken ones to the run summary; it fails when one is broken. This is the link check postponed from ci-hardening (its FR15).
18. FR18: Each PR's CI saves the built site as a downloadable file, so the engineer can open the pages before merging. — Acceptance: the `checks` job uploads `website/build` as an artifact named `docs-site`, kept for 7 days; the docs say how to open it.
19. FR19: The site has an SRSP logo in the top bar, a favicon (browser tab icon), and a social card image (shown when the link is shared). — Acceptance: the logo is an SVG in the theme colors, approved by the engineer; the favicon and the social card are set in the config and exist in `website/static/img/`.
20. FR20: The Next pages are checked against what SRSP 0.3.0 does. — Acceptance: outdated text is fixed, for example "Archive/Done" in the flow lines of `index.md` and `spec-driven-framework.md`, which is now "Done, then Archived" in one step.
21. FR21: Each page shows an "Edit this page" link and a "Last updated on <date>" line at the bottom. — Acceptance: the link opens the page's file on GitHub (`docs/<page>.md` on `development` for Next; the versioned copy for 0.3.0); the date comes from git, so the docs build checks out the full git history (`fetch-depth: 0`) in `docs.yml` and the `checks` job.
22. FR22: The site is set up for 4 languages: English (default), Español, Português, and 한국어 (Korean), with a language dropdown in the top bar. This spec translates only the site's own text (menus, buttons, footer, version banner). Pages not translated yet show in English. — Acceptance: `i18n.locales` is `en`, `es`, `pt-BR` (Brazilian Portuguese, served at `/pt/`), `ko`; `docusaurus write-translations` output for each language is committed under `website/i18n/`; the site builds all 4 languages; Spanish pages are under `/siliconranch-spec/es/` (same for `pt`, `ko`); an untranslated page in `/es/` shows the English text.

23. FR23: Anyone can fix a typo in the docs with a pull request from the "Edit this page" link. — Acceptance: README and the Framework Guide have a "Fix a typo in the docs" section (use "Edit this page", fix the Next page, title the PR `docs: <what you fixed>`, a maintainer approves the first check run); the PR naming rule accepts GitHub's automatic `patch-<number>` branch names, and the PR title rule is unchanged.

## Non-Functional Requirements
1. NFR1: The CLI package stays small. `website/` has its own dependencies and is not part of the published npm package.
2. NFR2: Docs build in about the same time as today on CI (a few minutes at most), using npm caching for `website/`.
3. NFR3: Readable in both themes: text contrast meets WCAG AA (4.5:1 for normal text).

## Constraints & Assumptions
- Node 22 or newer, same as SRSP. Docusaurus 3 supports it.
- The pages stay in the root `docs/` folder (engineer's choice), so links from `README.md`, `.claude/CLAUDE.md`, `.claude/AGENTS.md`, the skills, and the npm package keep working.
- The home page is `docs/index.md`; there is no custom landing page and no blog.
- The docs build stays inside the existing `checks` job, so the required-checks list in `docs/cli.md` does not change.
- Assumed: `mkdocs.yml` is removed (FR10).
- The site goes live when the final PR merges into `development` (Next) and at the next release (`main`). Deploying from `development` needs the engineer to allow that branch in the `github-pages` environment.

## Open Questions
- Page translations are a follow-up spec, `docs-translations`: translate the 10 pages into Spanish, Portuguese, and Korean for Next and later versions only (0.3.0 stays English); Claude drafts, native speakers review before shipping.
- Colors and logo: proposed in `design.md` (Theme table, logo concept); the engineer approves them before Task-16 and Task-17.
- Assumed: Portuguese means Brazilian Portuguese (`pt-BR`), served at `/pt/`.

## Refinement Notes
<!-- appended during refinement -->
- 2026-12-29 exploration round 3: added FR13 search, FR14 Release Notes page, FR15 Mermaid diagrams, FR16 CLI docs drift test, FR17 weekly external link check, FR18 downloadable site on PRs, FR19 logo/favicon/social card, FR20 content check of Next pages.
- 2026-12-29 exploration round 3: added FR21 "Edit this page" link and "Last updated" date (engineer agreed after the explanation).
- 2026-12-29 exploration round 4: Next published from `development` too (FR6, FR9); Release Notes outside versions (FR14); Dependabot groups Docusaurus packages (FR12); added FR22 language setup (en, es, pt, ko), with page translations in a follow-up spec.
- 2026-12-29 review of group 1: engineer asked that the Framework Guide "Expanded view" show the cycles, what each step produces, and where it is blocked, as a diagram. FR15 expanded: two diagrams (lifecycle, `/srsp-apply` steps) with loops, outputs, gates, cancel and reopen.
- 2026-12-30 group 2: engineer chose to fix the customizable wording in the 0.3.0 copy too (FR6), and added FR23 (typo PRs from "Edit this page"; `patch-<number>` branches allowed).
- 2026-12-29 propose: FR22 locale is `pt-BR` at `/pt/` (assumed); colors and logo moved to design for approval; go-live constraint updated for deploys from `development`.
