#!/usr/bin/env node
// Checks the built docs site in website/build after `npm run build`.
// Usage: node website/scripts/check-build.js [buildDir]
// Exits 1 when a check fails. Runs in the `checks` job of validate.yml.

const fs = require('fs');
const path = require('path');

const BASE = '/siliconranch-spec/';

// Same pages, labels, and order as before the move to Docusaurus (FR3).
const SIDEBAR = [
  ['Home', ''],
  ['Tutorial', 'tutorial/'],
  ['Framework Guide', 'spec-driven-framework/'],
  ['State Machine', 'state-machine/'],
  ['Maturity Model', 'maturity/'],
  ['Drift Detection', 'sync/'],
  ['Traceability', 'coverage/'],
  ['Reopening Specs', 'reopen/'],
  ['Spec Reports', 'report/'],
  ['CLI', 'cli/'],
];

// Every page is in both versions: 0.3.0 at the normal paths, Next under next/ (FR6).
const VERSIONS = [
  { name: '0.3.0', prefix: '', editDir: 'website/versioned_docs/version-0.3.0' },
  { name: 'Next', prefix: 'next/', editDir: 'docs' },
];

function read(buildDir, page) {
  const file = path.join(buildDir, page, 'index.html');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null;
}

// Labels of the sidebar links, in order, from a built page.
function sidebarLabels(html) {
  const labels = [];
  const re = /<a class="menu__link[^"]*"[^>]*>(?:<span[^>]*>)?([^<]+)</g;
  let match;
  while ((match = re.exec(html)) !== null) labels.push(match[1].trim());
  return labels;
}

// Text a reader sees: tags removed, entities decoded.
function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function checks(buildDir, changelog = fs.readFileSync(path.join(__dirname, '..', '..', 'CHANGELOG.md'), 'utf-8')) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

  const expectedSidebar = [...SIDEBAR.map(([label]) => label), 'Release Notes'];

  for (const v of VERSIONS) {
    // FR5, FR6: same address and paths, home page at the root of each version.
    for (const [, page] of SIDEBAR) {
      add(`FR5 ${v.name} page exists: ${BASE}${v.prefix}${page}`, read(buildDir, v.prefix + page) !== null);
    }

    const home = read(buildDir, v.prefix) || '';
    const cli = read(buildDir, `${v.prefix}cli/`) || '';
    const framework = read(buildDir, `${v.prefix}spec-driven-framework/`) || '';

    // FR3, FR14: sidebar labels and order, then the Release Notes link.
    const labels = sidebarLabels(home).slice(0, expectedSidebar.length);
    add(`FR3 ${v.name} sidebar order`, JSON.stringify(labels) === JSON.stringify(expectedSidebar), `got ${JSON.stringify(labels)}`);

    // FR2: HTML comments hidden, text with < > and ${{ }} shown as written.
    const cliText = visibleText(cli);
    add(`FR2 ${v.name} required-checks comments are hidden`, !cliText.includes('required-checks:'));
    add(`FR2 ${v.name} \${{ ... }} shows as written`, cliText.includes('${{ github.base_ref }}'));
    add(`FR2 ${v.name} <spec-name> shows as written`, visibleText(framework).includes('<spec-name>'));

    // FR21: edit link to this version's file, and the last-updated date.
    const edit = `/blob/development/${v.editDir}/cli.md"`;
    add(`FR21 ${v.name} "Edit this page" opens ${v.editDir}/cli.md`, cli.includes(edit));
    add(`FR21 ${v.name} "Last updated" date`, /Last updated/.test(cli));

    // FR6: the version dropdown lists both versions; only Next has the unreleased banner.
    add(`FR6 ${v.name} version dropdown lists 0.3.0 and Next`, />0\.3\.0</.test(cli) && />Next</.test(cli));
    const banner = /theme-doc-version-banner[\s\S]{0,300}unreleased documentation/.test(cli);
    add(`FR6 ${v.name} ${v.prefix ? 'shows' : 'has no'} the unreleased banner`, v.prefix ? banner : !banner);

    // FR19: logo, favicon, and social card on every page.
    add(`FR19 ${v.name} logo in the top bar`, cli.includes(`src="${BASE}img/logo.svg"`));
    add(`FR19 ${v.name} favicon`, cli.includes(`rel="icon" href="${BASE}img/favicon.svg"`));
    add(`FR19 ${v.name} social card (og:image)`, /property="og:image" content="[^"]*\/img\/social-card\.png"/.test(cli));

    // FR8: color-mode toggle.
    add(`FR8 ${v.name} light/dark toggle`, /colorModeToggle/.test(cli));
  }

  // FR6: the 0.3.0 copy has the fixed wording, not "customizable".
  add('FR6 0.3.0 home page does not say customizable', !/customiz/i.test(visibleText(read(buildDir, '') || '')));

  // FR14: one Release Notes page with every release in CHANGELOG.md.
  const notes = read(buildDir, 'release-notes/') || '';
  const releases = (changelog.match(/^## \[\d+\.\d+\.\d+\]/gm) || []).map((h) => h.slice(3));
  add('FR14 Release Notes page exists', notes !== '');
  add('FR14 Release Notes lists every release', releases.length > 0 && releases.every((r) => visibleText(notes).includes(r)), `releases: ${releases.join(', ')}`);
  add('FR14 Release Notes link in the top bar', notes.includes(`href="${BASE}release-notes/"`));

  for (const asset of ['logo.svg', 'favicon.svg', 'social-card.png']) {
    add(`FR19 img/${asset} exists`, fs.existsSync(path.join(buildDir, 'img', asset)));
  }

  return results;
}

function main() {
  const buildDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build'));
  if (!fs.existsSync(buildDir)) {
    console.error(`❌ ${buildDir} does not exist. Fix: run npm run build in website/ first.`);
    process.exit(1);
  }
  const results = checks(buildDir);
  for (const r of results) {
    console.log(`${r.ok ? '✓' : '❌'} ${r.name}${r.ok || !r.detail ? '' : ` (${r.detail})`}`);
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length) {
    console.error(`\n❌ ${failed.length} docs site check(s) failed.`);
    process.exit(1);
  }
  console.log(`\n✅ All ${results.length} docs site checks passed.`);
}

module.exports = { checks, sidebarLabels, visibleText, SIDEBAR, VERSIONS };

if (require.main === module) {
  main();
}
