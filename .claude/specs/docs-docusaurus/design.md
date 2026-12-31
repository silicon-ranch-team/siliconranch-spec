---
spec: docs-docusaurus
stage: design
generated: 2026-12-29
---

# Design: Move the Documentation Site to Docusaurus

## Overview
A Docusaurus 3 site in `website/` builds the 10 pages in the root `docs/` folder into the same GitHub Pages address. It adds a version dropdown (0.3.0 and Next), 4 site languages, search, drawn diagrams, a Release Notes page, a new theme and logo, and per-page edit links and dates. CI builds the site with Node on every PR and publishes it from `main` and `development`. MkDocs and Python leave CI.

Delivery: 4 partial PRs into the parent branch `feat/docs-docusaurus`, then one PR into `development` (see `tasks.md`).

## Architecture / Approach

### Folder layout
```text
docs/                          # Next pages (unchanged location; shipped in the npm package)
website/
  package.json                 # Docusaurus and plugins; engines node >=22; private: true
  package-lock.json
  docusaurus.config.js         # plain CommonJS object, no require() calls (root tests load it)
  sidebars.js                  # Next sidebar (plain CommonJS)
  versions.json                # ["0.3.0"]
  versioned_docs/version-0.3.0/        # the 10 pages exactly as at tag v0.3.0
  versioned_sidebars/version-0.3.0-sidebars.json
  src/css/custom.css           # theme colors (light + dark)
  src/pages/release-notes.md   # generated from ../CHANGELOG.md before each build (gitignored)
  static/img/logo.svg, favicon.svg, favicon.ico, social-card.png
  i18n/{es,pt,ko}/             # translated site text (write-translations output; pt-BR files live in i18n/pt)
  src/plugins/mermaid-without-elk.js  # maps the optional ELK layout import to an empty module
  scripts/copy-changelog.js    # prebuild: CHANGELOG.md -> src/pages/release-notes.md
  scripts/check-build.js       # post-build checks on website/build (FR2, 3, 5, 6, 13, 14, 15, 19, 21, 22)
  scripts/render-social-card.js# one-off: social-card.svg -> social-card.png (resvg)
```
The root `package.json` gets 3 scripts and no dependencies: `docs:start`, `docs:build`, `docs:version` (each runs `npm --prefix website run ...`). `files` in the root `package.json` does not list `website/`, so `npm pack` is unchanged (NFR1).

### Key config (`website/docusaurus.config.js`)
- `url: 'https://silicon-ranch-team.github.io'`, `baseUrl: '/siliconranch-spec/'`, `trailingSlash: true` (keeps MkDocs paths like `/cli/`, FR5), `organizationName`, `projectName`.
- `onBrokenLinks: 'throw'`, `onBrokenMarkdownLinks: 'throw'`, `onBrokenAnchors: 'throw'` (FR4).
- `markdown: { format: 'detect', mermaid: true, preprocessor }`: `.md` files are parsed as CommonMark, not MDX (FR2). The preprocessor removes HTML comments (`<!-- ... -->`) before parsing, so the `required-checks` markers in `docs/cli.md` never show, whatever CommonMark mode does with raw HTML. The file on disk keeps them.
- Docs plugin (classic preset): `path: '../docs'`, `routeBasePath: '/'`, `sidebarPath`, `lastVersion: '0.3.0'`, `versions: { current: { label: 'Next', path: 'next', banner: 'unreleased' } }`, `showLastUpdateTime: true`, `editUrl` as a function: Next -> `blob/development/docs/<file>`, 0.3.0 -> `blob/development/website/versioned_docs/version-0.3.0/<file>` (FR6, FR21). Blog off.
- `themes: ['@docusaurus/theme-mermaid']` (FR15).
- Search: `@easyops-cn/docusaurus-search-local` with `indexDocs: true`, `indexPages: true`, `docsRouteBasePath: '/'`, `language: ['en', 'es', 'pt', 'ko']` (FR13). It indexes at build time and searches the version being read.
- `i18n: { defaultLocale: 'en', locales: ['en', 'es', 'pt-BR', 'ko'], localeConfigs: { 'pt-BR': { label: 'Português', path: 'pt' }, es: { label: 'Español' }, ko: { label: '한국어' } } }` (FR22). Brazilian Portuguese is assumed; its URL stays `/pt/`.
- Navbar: logo + title, Docs, Release Notes (`/release-notes/`), version dropdown (`docsVersionDropdown`), language dropdown (`localeDropdown`), GitHub link, search box. Footer: GitHub, npm, Release Notes.
- `themeConfig.image: 'img/social-card.png'`, `favicon: 'img/favicon.ico'` (FR19). `colorMode: { defaultMode: 'light', respectPrefersColorScheme: false }` with the toggle shown (FR8).

### Sidebar (`website/sidebars.js`, FR3, FR14)
Explicit list, same order and labels as the `mkdocs.yml` nav: Home (`index`), Tutorial, Framework Guide, State Machine, Maturity Model, Drift Detection, Traceability, Reopening Specs, Spec Reports, CLI. Then a `link` item "Release Notes" -> `/release-notes/`. The 0.3.0 versioned sidebar has the same entries.

### Versions (FR6, FR7)
- 0.3.0 snapshot: the 10 files come from `git show v0.3.0:docs/<file>`, so the 0.3.0 version is the released docs. Only the lines that called SRSP customizable (index.md line 3; spec-driven-framework.md line 3, the config line, and the Customization section) are replaced with the Next wording. The test compares the copy to the tag after applying exactly those replacements. They are written to `website/versioned_docs/version-0.3.0/`, and `versions.json` is `["0.3.0"]`. Mermaid diagrams and content fixes (FR15, FR20) change only `docs/` (Next).
- Each release from now on: on the release branch, `npm run docs:version X.Y.Z` (Docusaurus `docs:version`) snapshots `docs/` and the sidebar. `validate-release.js` gets `hasDocsVersion(versions, version)` and fails when `website/versions.json` does not list the `package.json` version. That makes `Release Check` fail if the step is forgotten. README and AGENTS release steps add the command.
- "Last updated" on the 0.3.0 pages shows the date the snapshot file was added (git history of the copy). Accepted.

### Release Notes page (FR14)
`scripts/copy-changelog.js` runs as `prebuild` and `prestart`. It reads `../CHANGELOG.md` and writes `src/pages/release-notes.md` with front matter (`title: Release Notes`). Pages are not versioned, so one page always shows the full changelog at `/release-notes/`. The generated file is gitignored.

### Theme (FR8, NFR3)
Light orange carries most of the surface. Text stays black or a dark shade, so it meets WCAG AA (4.5:1). Proposed colors, for the engineer to approve or adjust:

| Role | Light mode | Dark mode |
|---|---|---|
| Page background | `#FFF7ED` (light orange tint) | `#0B0B0F` (black) |
| Navbar / footer background | `#FDBA74` (light orange) | `#1A1410` (near black, orange tint) |
| Main text | `#111111` (black) | `#F5F5F5` |
| Primary: links, active sidebar item (`--ifm-color-primary`) | `#B45309` (dark orange; 5.0:1 on the tint) | `#FDBA74` (light orange) |
| Accent 1, teal-green: tip boxes, inline code background, diagram nodes | `#99F6E4` background, `#0F766E` text | `#134E4A` background, `#5EEAD4` text |
| Accent 2, purple: version/language dropdowns, Next banner, hover | `#DDD6FE` background, `#6D28D9` text | `#2E1065` background, `#C4B5FD` text |

Mermaid diagrams use the same colors through `themeVariables` (orange nodes, teal and purple edges).

### Logo, favicon, social card (FR19)
Concept for approval: a rounded orange square (`#FDBA74`) holding a black spec page with a folded corner. On the page are three short lines, teal, purple and black, and a black check mark. Next to it in the navbar: "SRSP" in black. The same mark, simplified, is the favicon. The social card is 1200×630: the logo, "Silicon Ranch Spec Driven Development", and the tagline, on the orange tint. It is drawn as SVG and rendered to PNG once with `scripts/render-social-card.js` (`@resvg/resvg-js`, a website dev dependency). The PNG is committed.

### Typo fixes from readers (FR23)
README and `docs/spec-driven-framework.md` get a "Fix a typo in the docs" section. `check-pr-naming.js` adds `/^patch-\d+$/` to `BRANCH_EXCEPTIONS` (GitHub's automatic branch name for web edits). The title rule does not change.

### Languages (FR22)
`npm run write-translations -- --locale <l>` creates `i18n/<l>/code.json`, `docusaurus-theme-classic/navbar.json` and `footer.json`, and `docusaurus-plugin-content-docs/current.json` and `version-0.3.0.json` (sidebar labels and version label). This spec translates those files (menus, sidebar labels, footer, tagline). Docusaurus ships its own translations for built-in theme text (search, "Edit this page", banners) in es, pt-BR and ko. Docs pages are not translated, so Docusaurus falls back to the English page. The follow-up spec `docs-translations` adds `i18n/<l>/docusaurus-plugin-content-docs/current/*.md`.

### Diagrams (FR15)
Rewrite the stage flows in `docs/index.md`, `docs/spec-driven-framework.md` (both flow blocks), and `docs/state-machine.md` as ```` ```mermaid ```` `flowchart` blocks. They show the same stages and arrows, with the FR20 text fixes (Done, then Archived). The "Expanded view" in `spec-driven-framework.md` becomes two diagrams:

1. **Lifecycle** (`flowchart TD`): submitted → exploring → proposal-draft → proposal-approved → `/srsp-apply` (one box) → applied → done → archived. Loops: exploring asks questions and refines; proposal-draft refines proposal, design or tasks. Each stage has a note node with what it produces (spec.md; proposal.md draft; proposal.md, design.md, tasks.md; archive/ folder). Gate nodes (diamond shape, purple) mark blocks: "Testing Strategy and verification tasks?" before proposal-approved; "Engineer approves?" before done/archived; "`srsp pre-merge`: Done and Archived?" before the merge. Side exits: Cancel from any stage to cancelled (dashed); Reopen from done, archived or cancelled to reopened, then to submitted or exploring.
2. **`/srsp-apply` steps** (`flowchart TD`): implementing → "Tests pass?" → verified → "Engineer review" → review-approved → "Engineer commits?" → committed → "Engineer opens PR?" → pr-created → "`srsp pr-type`: last partial PR?" → applied. Loops: failing tests back to implementing; "Request changes" back to implementing; partial PR with "More partial PRs to come" back to implementing. Outputs: code and tests; test-result; commit-hash; pr-url and the `[pr-created] partial PR <n>` log entry.

Colors: stage nodes orange, output notes teal, gates purple, cancel and reopen edges dashed. A short legend sits under each diagram. Every stage and transition listed in `state-machine.md` must appear in one of the two diagrams. On GitHub, `.md` files render Mermaid too, so the repo view improves as well. Text blocks that are file trees, commands or tables stay text.

### Content check (FR20)
Read the 10 Next pages against SRSP 0.3.0: the CHANGELOG 0.3.0 section, the skills, and `srsp help`. Fix outdated text: "Archive/Done", archive choices (`Done and archive` / `Cancel`), partial PRs and `srsp pr-type`, `srsp pre-merge`, Node 22, and the `/srsp-archive` branch rules.

### CI
- `docs.yml` (FR9, FR21): on push to `main` and `development`, plus `workflow_dispatch`. Checkout with `fetch-depth: 0` (dates from git). `setup-node` with `node-version-file: package.json`, `cache: npm`, `cache-dependency-path: website/package-lock.json`. Then `npm ci` and `npm run build` in `website/`, upload `website/build` with `upload-pages-artifact`, and `deploy-pages`. No Python. Concurrency group `pages`, no cancel, so pushes deploy in order.
  - The `github-pages` environment allows only `main` to deploy by default. The engineer adds `development` under **Settings → Environments → github-pages → Deployment branches** (engineer-owned).
- `validate.yml` `checks` job (FR9, FR18): replace "Validate docs build" with:
  1. "Install docs site": `npm ci --prefix website`.
  2. "Build docs site": `npm run build --prefix website`. Broken links fail here.
  3. "Check docs site": `node website/scripts/check-build.js`.
  4. "Upload docs site": `actions/upload-artifact` with name `docs-site`, path `website/build`, `retention-days: 7`.
  The job keeps its name `checks`, so the required-checks list does not change. The `setup-node` cache adds `website/package-lock.json`.
- `links.yml` (FR17): new workflow, `schedule: '0 14 * * 1'` and `workflow_dispatch`, `permissions: contents: read`. It runs `node .github/scripts/check-external-links.js docs README.md CHANGELOG.md`. The script:
  - extracts `http(s)` links, skipping `localhost`, `127.0.0.1`, `example.com` and links inside code blocks;
  - checks each unique link with `fetch` (HEAD, then GET if HEAD is refused), a 15-second timeout, 2 retries, and our own user agent;
  - writes a table of broken links to `$GITHUB_STEP_SUMMARY`, and exits 1 if any link is broken.
  It is the same script pattern as the other `.github/scripts`: pure functions plus a `require.main` entry.
- `dependabot.yml` (FR12): add `npm` for `directory: /website` (weekly, `target-branch: development`, `commit-message` prefix `chore`, include scope), with `groups: { docusaurus: { patterns: ['@docusaurus/*'] } }`.
- `release-check.yml`: no change. The new check is inside `validate-release.js`.

### MkDocs removal and docs (FR10, FR7, FR18)
- Delete `mkdocs.yml`.
- README "Documentation" section: Docusaurus, `npm run docs:start` (local preview) and `npm run docs:build`, the version dropdown and the languages. Publishing steps: add "run `npm run docs:version X.Y.Z` on the release branch".
- `.claude/AGENTS.md`: the docs line in the layout, the local build command, and the release step.
- `docs/cli.md` gets a "Docs site" section:
  - how CI builds the site;
  - how to open the `docs-site` artifact: download it, unzip it into a folder named `siliconranch-spec`, run `npx serve .` from the parent folder, and open `http://localhost:3000/siliconranch-spec/`;
  - the weekly link check.
- `CHANGELOG.md` Unreleased: What changes for you, Added and Changed entries.
- `.gitignore`: `website/node_modules/`, `website/build/`, `website/.docusaurus/`, `website/src/pages/release-notes.md`.

## File Changes
| File | Change | FR |
|---|---|---|
| `website/**` | New Docusaurus site (layout above) | FR1–8, 13–15, 19, 21, 22 |
| `docs/index.md`, `docs/spec-driven-framework.md`, `docs/state-machine.md` | Mermaid diagrams | FR15 |
| `docs/*.md` | Content fixes | FR20 |
| `docs/cli.md` | Docs site section | FR18, FR17 |
| `mkdocs.yml` | Deleted | FR10 |
| `.github/workflows/docs.yml` | Node build, main + development, fetch-depth 0 | FR9, FR21 |
| `.github/workflows/validate.yml` | `checks`: build, check, upload docs site | FR9, FR18 |
| `.github/workflows/links.yml` | New weekly link check | FR17 |
| `.github/scripts/check-external-links.js` | New | FR17 |
| `.github/scripts/validate-release.js` | `hasDocsVersion` + check | FR7 |
| `.github/dependabot.yml` | `/website` npm entry with Docusaurus group | FR12 |
| `package.json` | `docs:start`, `docs:build`, `docs:version` scripts | FR1, FR7 |
| `.gitignore` | website build output | FR1 |
| `README.md`, `.claude/AGENTS.md`, `CHANGELOG.md` | Docs updates | FR7, FR10 |
| `tests/docs-site.test.js` | New: config, sidebar, versions, i18n, theme contrast, mkdocs removal | FR2–8, 10, 11, 14, 19, 21, 22 |
| `tests/cli-docs.test.js` | New: `srsp help` vs `docs/cli.md` | FR16 |
| `tests/scripts/external-links.test.js` | New | FR17 |
| `tests/validate-workflow.test.js`, `tests/repo-files.test.js`, `tests/scripts/*release*` | Updated | FR7, 9, 11, 12, 18 |

## API / Interface Definitions
- `.github/scripts/check-external-links.js`
  - `extractLinks(markdown) -> string[]`: unique `http(s)` URLs outside code blocks and inline code, without the skipped hosts.
  - `async checkLink(url, { fetch, timeoutMs, retries }) -> { url, ok, status, error }`
  - `async checkLinks(urls, opts) -> result[]` (runs a few requests at a time)
  - `summaryTable(results) -> string` (Markdown table of broken links, or "All N links work.")
  - CLI: `node check-external-links.js <file-or-dir>...`
- `.github/scripts/validate-release.js`: `hasDocsVersion(versionsJsonText, version) -> boolean`, exported. `main()` calls `validateDocsVersion(version)`.
- `website/scripts/check-build.js`: `checks(buildDir) -> { name, ok, detail }[]`, exported. The CLI prints the results and exits 1 on any failure.
- `website/scripts/copy-changelog.js`: `toReleaseNotesPage(changelogText) -> string`, exported.
- `website/docusaurus.config.js` and `website/sidebars.js`: plain `module.exports = {...}` with no `require` calls, so root tests can load them without `website/node_modules`.

## Implementation TODOs
- [x] TODO-1: Scaffold `website/` (Docusaurus 3, classic preset, blog off, `private: true`, engines `>=22`), root `docs:*` scripts, `.gitignore` entries ← FR1
- [x] TODO-2: Config: `path: '../docs'`, `routeBasePath: '/'`, `markdown.format: 'detect'`, comment-stripping preprocessor ← FR2
- [x] TODO-3: `sidebars.js` with the 10 pages in nav order plus the Release Notes link ← FR3, FR14
- [x] TODO-4: Broken-link settings (`throw` x3) ← FR4
- [x] TODO-5: `url`, `baseUrl`, `trailingSlash: true`; home page = `docs/index.md` at `/` ← FR5
- [x] TODO-6: 0.3.0 snapshot from tag `v0.3.0` (`versioned_docs`, `versioned_sidebars`, `versions.json`), `lastVersion`, Next label/path/banner ← FR6
- [x] TODO-7: `hasDocsVersion` in `validate-release.js`; `docs:version` script; README and AGENTS release steps ← FR7
- [x] TODO-8: `custom.css` light and dark palettes (table above), color-mode toggle, Mermaid theme colors ← FR8
- [x] TODO-9: `docs.yml` on `main` + `development`, Node build, `fetch-depth: 0`, no Python ← FR9, FR21
- [ ] TODO-10: `checks` job: install, build, check, upload `docs-site` (7 days) ← FR9, FR18
- [x] TODO-11: Delete `mkdocs.yml`; update README, AGENTS, CHANGELOG ← FR10
- [ ] TODO-12: `tests/docs-site.test.js`; update workflow and repo-files tests; remove the `mkdocs.yml` test ← FR11
- [x] TODO-13: Dependabot `/website` entry with the `docusaurus` group ← FR12
- [x] TODO-14: Local search plugin (versions + 4 languages) ← FR13
- [x] TODO-15: `copy-changelog.js` (prebuild/prestart) and the Release Notes navbar/footer links ← FR14
- [x] TODO-16: Mermaid theme; rewrite the stage flows in 3 Next pages; Expanded view as 2 diagrams with loops, outputs, gates, cancel and reopen ← FR15
- [x] TODO-17: `tests/cli-docs.test.js` ← FR16
- [x] TODO-18: `check-external-links.js` + `links.yml` + tests ← FR17
- [x] TODO-19: Docs site section in `docs/cli.md` (artifact preview, link check) ← FR18, FR17
- [x] TODO-20: Logo, favicon, social card (SVG, rendered PNG) after the engineer approves the concept ← FR19
- [x] TODO-21: Content check of the 10 Next pages; fix outdated text ← FR20
- [x] TODO-22: `showLastUpdateTime` and the version-aware `editUrl` ← FR21
- [x] TODO-23: i18n config (en, es, pt-BR at `/pt/`, ko), `write-translations`, translate site text ← FR22
- [x] TODO-25: "Fix a typo in the docs" section in README and the Framework Guide; `patch-<number>` exception in `check-pr-naming.js` ← FR23
- [x] TODO-24: `website/scripts/check-build.js` post-build checks ← FR2, 3, 5, 6, 13, 14, 15, 19, 21, 22

## Testing Strategy

The root `npm test` (`node:test`) must run without `website/node_modules`. It reads the website's config files as data. Tests that need a built site run in the `checks` job, after the build.

| Layer | Tool | What it checks | FRs |
|---|---|---|---|
| Unit / repo (root `npm test`) | `node:test`, `tests/docs-site.test.js` | Loads `docusaurus.config.js` and `sidebars.js`: `url`, `baseUrl`, `trailingSlash`, the 3 `throw` settings, `markdown.format`, the preprocessor removing a sample comment, docs `path`/`routeBasePath`, `lastVersion`, the Next label/path/banner, `showLastUpdateTime`, `editUrl` for both versions, Mermaid on, search plugin options, i18n locales and the `pt` path, navbar items (version, language, Release Notes), `image`/`favicon` files exist. Sidebar labels and order (Next and 0.3.0). `versions.json` lists the `package.json` version. `versioned_docs/version-0.3.0/*` equals `git show v0.3.0:docs/*` (skipped with a message if the tag is missing locally; the `checks` job has full history). Contrast: parses `custom.css` and computes WCAG ratios for text/background pairs in both modes (≥ 4.5). No `mkdocs` mention outside `.claude/specs/`, `CHANGELOG.md` history and this test. `i18n/{es,pt-BR,ko}` navbar/footer/sidebar labels exist and differ from English. `docs/` has no "Archive/Done". | FR2–8, 10, 11, 14, 15, 19–22 |
| Unit (root) | `tests/cli-docs.test.js` | Runs `srsp help`, parses the command names, and checks each has a `### \`srsp <cmd>` heading in `docs/cli.md`. A fixture page missing one fails. | FR16 |
| Unit (root) | `tests/scripts/external-links.test.js` | `extractLinks` (code blocks, inline code, skipped hosts, duplicates), `checkLink` with a fake `fetch` (ok, 404, HEAD-refused-then-GET, timeout, retry), `summaryTable`. | FR17 |
| Unit (root) | release scripts test | `hasDocsVersion` true/false/invalid JSON. | FR7 |
| Workflow (root) | `tests/validate-workflow.test.js` (js-yaml) | `docs.yml`: triggers `main` + `development` + dispatch, `fetch-depth: 0`, Node setup with website cache, `npm ci`/`build` in `website`, uploads `website/build`, no `setup-python`/`pip`/`mkdocs`. `checks` job: the 4 docs steps, artifact name `docs-site`, `retention-days: 7`, `fetch-depth: 0`. `links.yml`: schedule, dispatch, `contents: read`, runs the script. Dependabot `/website` entry and group. | FR9, 12, 17, 18, 21 |
| Integration (CI `checks` job) | `website/scripts/check-build.js` on `website/build` | `/cli/` exists and has no `required-checks` text but shows `<spec-name>` and `${{`; sidebar order in built HTML; `/index.html`, `/cli/`, `/next/cli/` exist; the version dropdown lists 0.3.0 and Next; Next pages have the unreleased banner; the search index finds "pre-merge" on the CLI page; `/release-notes/` lists `0.3.0`; Next state-machine has a Mermaid diagram and 0.3.0 does not; `og:image` and favicon present; "Edit this page" and "Last updated" present; `/es/`, `/pt/`, `/ko/` exist with `lang` set and translated navbar labels; an untranslated `/es/cli/` shows the English text. | FR2, 3, 5, 6, 13, 14, 15, 19, 21, 22 |
| Build (CI `checks` job) | `docusaurus build` | Broken links, Markdown links and anchors fail the build. | FR4 |
| Manual with evidence | Engineer | A branch with a link to a missing page fails `checks` (once, recorded). The `docs-site` artifact opens with the steps in `docs/cli.md`. Visual check: theme in both modes, logo, diagrams, dropdowns. After merge: Next and 0.3.0 live on GitHub Pages; manual run of `links.yml`. | FR4, 8, 9, 17, 18, 19 |

## Risks & Mitigations
- **CommonMark mode and raw HTML:** Docusaurus's CommonMark mode is newer than MDX, and its raw-HTML handling may differ. Mitigation: the preprocessor removes HTML comments, and `check-build.js` checks the CLI page.
- **Mermaid in CommonMark mode:** if diagrams don't render in `.md` files, `check-build.js` fails. Fallback: use an MDX-safe page format (`format: mdx` for those 3 files, through front matter) after checking that they parse.
- **Korean search:** if the search plugin can't index Korean, `/ko/` search falls back to English words. Mitigation: `check-build.js` checks only English search; noted for the `docs-translations` spec.
- **Deploying from two branches:** after a release, the deploy from `main` shows Next = the release until the next push to `development` (the back-merge). Accepted: it lasts until the back-merge PR is merged.
- **Deploying from `development` is blocked** by the `github-pages` environment rule. Mitigation: an engineer task to allow `development`. The first deploy from `development` confirms it.
- **Build time with 4 languages × 2 versions:** about 8 builds of a small site. Mitigation: npm cache. NFR2 is checked on the first PR. If it is too slow, PR builds can use `--locale en` plus a check of one other language.
- **Dependency noise from `website/`:** many packages. Mitigation: Dependabot group (FR12). `website/` is private and not published.
- **Root tests and an ESM-only config:** the config stays CommonJS with no `require` calls (enforced by the test that loads it).
- **External sites flaky:** weekly only, with retries and a timeout; never on PRs.

## Refinement Notes
<!-- appended during refinement -->
- 2026-12-30 group 3: the Mermaid theme's build still tried to load the optional `@mermaid-js/layout-elk` package, so a small local plugin (`src/plugins/mermaid-without-elk.js`) maps it to an empty module; the diagrams use the default layout. The search plugin needs `docsDir: '../docs'`. Portuguese needs `localeConfigs['pt-BR'].baseUrl: '/siliconranch-spec/pt/'` for the `/pt/` address; `path: 'pt'` only names the `i18n/pt` folder. Diagrams are drawn in the browser, so `check-build.js` counts them in the page bundles (5 in Next, none in 0.3.0). The cancel transitions are drawn once, from an "Any stage" node; the unit test accepts that for every `-> cancelled` transition.
- 2026-12-30 group 2: palette approved; 0.3.0 copy keeps the release except the customizable wording; FR23 added (TODO-25).
- 2026-12-29 review of group 1: FR15 expanded. The Expanded view becomes a lifecycle diagram and an `/srsp-apply` diagram, showing cycles, outputs, gates, cancel and reopen.
