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

function checks(buildDir) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

  // FR5: same address and paths, home page at the root.
  for (const [, page] of SIDEBAR) {
    add(`FR5 page exists: ${BASE}${page}`, read(buildDir, page) !== null);
  }

  const home = read(buildDir, '') || '';
  const cli = read(buildDir, 'cli/') || '';
  const framework = read(buildDir, 'spec-driven-framework/') || '';

  // FR3: sidebar labels and order.
  const labels = sidebarLabels(home).slice(0, SIDEBAR.length);
  const expected = SIDEBAR.map(([label]) => label);
  add('FR3 sidebar order', JSON.stringify(labels) === JSON.stringify(expected), `got ${JSON.stringify(labels)}`);

  // FR2: HTML comments hidden, text with < > and ${{ }} shown as written.
  const cliText = visibleText(cli);
  add('FR2 required-checks comments are hidden', !cliText.includes('required-checks:'));
  add('FR2 ${{ ... }} shows as written', cliText.includes('${{ github.base_ref }}'));
  add('FR2 <spec-name> shows as written', visibleText(framework).includes('<spec-name>'));

  // FR21: edit link and last-updated date.
  add('FR21 "Edit this page" link to docs/cli.md', /href="[^"]*\/blob\/development\/docs\/cli\.md"/.test(cli));
  add('FR21 "Last updated" date', /Last updated/.test(cli));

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

module.exports = { checks, sidebarLabels, visibleText, SIDEBAR };

if (require.main === module) {
  main();
}
