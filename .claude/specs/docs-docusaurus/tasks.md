---
spec: docs-docusaurus
stage: tasks
generated: 2026-12-29
---

# Tasks: Move the Documentation Site to Docusaurus

Delivery: 4 partial PRs into the parent branch `feat/docs-docusaurus` (created from `development`), then one PR into `development`. Each group ends with its own review, commit, and partial PR. The last partial branch ends in `-final`.

## Group 1 — `feat/docs-docusaurus-site` (partial PR 1): the site replaces MkDocs
- [x] Task-1: Scaffold `website/` (Docusaurus 3, classic preset, blog off, private, engines `>=22`); root `docs:start`/`docs:build` scripts; `.gitignore` entries ← TODO-1
- [x] Task-2: Config `path: '../docs'`, `routeBasePath: '/'`, `markdown.format: 'detect'`, comment-stripping preprocessor ← TODO-2
- [x] Task-3: `sidebars.js` in nav order (Release Notes link added in group 2) ← TODO-3
- [x] Task-4: Broken-link settings ← TODO-4
- [x] Task-5: `url`, `baseUrl`, `trailingSlash`, home page ← TODO-5
- [x] Task-6: `showLastUpdateTime` and `editUrl` (Next only for now) ← TODO-22
- [x] Task-7: `docs.yml` on `main` + `development`, Node build, `fetch-depth: 0` ← TODO-9
- [x] Task-8: `checks` job docs steps and `docs-site` artifact ← TODO-10
- [x] Task-9: Delete `mkdocs.yml`; update README, AGENTS, CHANGELOG ← TODO-11
- [x] Task-10: `tests/docs-site.test.js` (group 1 parts); update workflow and repo-files tests ← TODO-12
- [x] Task-11: Dependabot `/website` entry and group ← TODO-13
- [x] Task-12: `website/scripts/check-build.js` (group 1 checks: FR2, 3, 5, 21) ← TODO-24

## Group 2 — `feat/docs-docusaurus-versions-theme` (partial PR 2): versions, release notes, theme, logo
- [x] Task-13: 0.3.0 snapshot from tag `v0.3.0`, `lastVersion`, Next label/path/banner; version-aware `editUrl` ← TODO-6, TODO-22
- [x] Task-14: `hasDocsVersion` in `validate-release.js`; `docs:version` script; README and AGENTS release steps ← TODO-7
- [x] Task-15: `copy-changelog.js`, Release Notes page and links ← TODO-15, TODO-3
- [x] Task-16: `custom.css` palettes and color-mode toggle (colors approved by the engineer) ← TODO-8
- [x] Task-17: Logo, favicon, social card (concept approved by the engineer first) ← TODO-20
- [x] Task-18: Tests and `check-build.js` checks for FR6, 7, 8, 14, 19 ← TODO-12, TODO-24
- [x] Task-28: "Fix a typo in the docs" section; `patch-<number>` branch exception and test ← TODO-25

## Group 3 — `feat/docs-docusaurus-content` (partial PR 3): search, diagrams, content, languages
- [x] Task-19: Local search plugin ← TODO-14
- [x] Task-20: Mermaid theme and colors; rewrite the stage flows in 3 Next pages; Expanded view in the Framework Guide as 2 diagrams (lifecycle, `/srsp-apply` steps) with cycles, outputs, gates, cancel and reopen ← TODO-16, TODO-8
- [x] Task-21: Content check of the 10 Next pages; fix outdated text ← TODO-21
- [x] Task-22: i18n config, `write-translations`, translate site text (es, pt-BR, ko) ← TODO-23
- [x] Task-23: Tests and `check-build.js` checks for FR13, 15, 20, 22 ← TODO-12, TODO-24

## Group 4 — `feat/docs-docusaurus-ci-final` (partial PR 4, last): CI extras and wrap-up
- [ ] Task-24: `tests/cli-docs.test.js` ← TODO-17
- [ ] Task-25: `check-external-links.js`, `links.yml`, tests ← TODO-18
- [ ] Task-26: Docs site section in `docs/cli.md` ← TODO-19
- [ ] Task-27: Final CHANGELOG entry; full `npm test` and site build ← TODO-11, TODO-12

## Verification Tasks
- [ ] Verify-1: `npm ci && npm run build` in `website/` passes on CI (Node 22); `npm pack` at the root lists no `website/` files; root `package.json` has no new dependencies (FR1, NFR1)
- [ ] Verify-2: Config test (format, preprocessor, docs path) and `check-build.js`: the CLI page hides the `required-checks` comments and shows `<spec-name>` and `${{` (FR2)
- [ ] Verify-3: Sidebar test (Next and 0.3.0 order and labels) and built-HTML order check (FR3)
- [ ] Verify-4: Config test for the 3 `throw` settings; manual: a branch with a link to a missing page fails `checks`, evidence recorded (FR4)
- [ ] Verify-5: Config test for `url`/`baseUrl`/`trailingSlash`; `check-build.js` finds `/index.html`, `/cli/`, `/next/cli/` (FR5)
- [ ] Verify-6: `versions.json` test; 0.3.0 copy equals tag `v0.3.0` (test); `check-build.js` finds the dropdown and the Next banner (FR6)
- [ ] Verify-7: `hasDocsVersion` unit test; README and AGENTS name the `docs:version` step (repo-files test) (FR7)
- [ ] Verify-8: Contrast test on `custom.css` (≥ 4.5 in both modes); manual visual check of both modes on the `docs-site` artifact (FR8, NFR3)
- [ ] Verify-9: Workflow tests for `docs.yml` and the `checks` job; after the final merge, Next is live on GitHub Pages from `development` (FR9)
- [ ] Verify-10: No-`mkdocs` test; `mkdocs.yml` gone; README/AGENTS/CHANGELOG updated (FR10)
- [ ] Verify-11: Root `npm test` passes without `website/node_modules` (FR11)
- [ ] Verify-12: Dependabot test for the `/website` entry and `docusaurus` group (FR12)
- [x] Verify-13: Search plugin config test; `check-build.js` finds "pre-merge" on the CLI page in the search index (FR13)
- [ ] Verify-14: `copy-changelog.js` unit test; `check-build.js` finds `/release-notes/` with `0.3.0`; sidebar and navbar link tests (FR14)
- [x] Verify-15: `check-build.js`: Mermaid diagrams on Next state-machine and Framework Guide (2 in the Expanded view), none on 0.3.0; a unit test checks that every stage and transition in `state-machine.md` appears in the diagrams; engineer checks the cycles, outputs and gates on the local site (FR15)
- [ ] Verify-16: `tests/cli-docs.test.js` passes, and fails on a fixture missing a command (FR16)
- [ ] Verify-17: `external-links` unit tests; workflow test for `links.yml`; one manual run after merge to `main` (FR17)
- [ ] Verify-18: Workflow test for the artifact; engineer opens the `docs-site` artifact with the `docs/cli.md` steps (FR18)
- [ ] Verify-19: Config test for `image`/`favicon` files; `check-build.js` finds `og:image`; engineer approves the logo (FR19)
- [x] Verify-20: No "Archive/Done" in `docs/` (test); engineer reviews the content fixes (FR20)
- [ ] Verify-21: Config test for `showLastUpdateTime` and `editUrl` (both versions); `check-build.js` finds "Edit this page" and "Last updated" (FR21)
- [x] Verify-22: i18n config and translation-file tests; `check-build.js` finds `/es/`, `/pt/`, `/ko/` with translated navbar and English page fallback (FR22)
- [ ] Verify-24: Naming test: `patch-1` passes, `patch-x` fails, title rule unchanged; repo test finds the "Fix a typo in the docs" section in README and the Framework Guide (FR23)
- [ ] Verify-23: CI time of the `checks` job stays within a few minutes (NFR2), recorded from the first PR

## Review / Release Tasks
- [x] Engineer approves the color palette (design Theme table) before Task-16
- [x] Engineer approves the logo concept before Task-17
- [ ] Engineer allows `development` in **Settings → Environments → github-pages → Deployment branches** before the final merge
- [ ] Engineer review and approval per group
- [ ] Engineer commits approved changes per group
- [ ] Engineer creates each partial PR, then the final PR `feat/docs-docusaurus` → `development`
- [ ] Mark the spec Done and Archived at the last partial PR (or on the parent branch if all partial PRs are merged)
