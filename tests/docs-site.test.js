// Tests for the Docusaurus docs site in website/ (spec docs-docusaurus).
// They read the site's config as data, so they run without installing
// website/node_modules. Checks on the built site are in
// website/scripts/check-build.js, which runs in the `checks` CI job.

const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const WEBSITE = path.join(ROOT, 'website');
const config = require('../website/docusaurus.config.js');
const sidebars = require('../website/sidebars.js');
const { SIDEBAR } = require('../website/scripts/check-build.js');
const { applyWording } = require('../website/scripts/v0.3.0-wording.js');
const { toReleaseNotesPage } = require('../website/scripts/copy-changelog.js');
const versionedSidebars = require('../website/versioned_sidebars/version-0.3.0-sidebars.json');

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf-8');

const classic = config.presets.find(([name]) => name === 'classic')[1];
const docsOptions = classic.docs;

describe('docs site package (FR1, NFR1)', () => {
  const site = JSON.parse(fs.readFileSync(path.join(WEBSITE, 'package.json'), 'utf-8'));
  const root = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));

  it('is a private Docusaurus 3 package that needs Node 22 or newer', () => {
    assert.strictEqual(site.private, true);
    assert.match(site.dependencies['@docusaurus/core'], /^\^3\./);
    assert.match(site.dependencies['@docusaurus/preset-classic'], /^\^3\./);
    assert.strictEqual(site.engines.node, '>=22');
    assert.strictEqual(site.scripts.build, 'docusaurus build');
    assert.ok(fs.existsSync(path.join(WEBSITE, 'package-lock.json')), 'website/package-lock.json is missing');
  });

  it('adds no dependency to the CLI package, and is not published with it', () => {
    assert.deepStrictEqual(Object.keys(root.dependencies || {}), []);
    assert.deepStrictEqual(Object.keys(root.devDependencies || {}), ['js-yaml']);
    assert.ok(!root.files.some((f) => f.startsWith('website')), 'package.json files must not list website/');
  });

  it('has root scripts to preview and build the docs', () => {
    assert.strictEqual(root.scripts['docs:start'], 'npm --prefix website run start');
    assert.strictEqual(root.scripts['docs:build'], 'npm --prefix website run build');
    assert.strictEqual(root.scripts['docs:version'], 'npm --prefix website run docusaurus -- docs:version');
  });

  it('keeps build output out of git', () => {
    const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf-8');
    for (const entry of ['website/node_modules/', 'website/build/', 'website/.docusaurus/']) {
      assert.match(gitignore, new RegExp(`^${entry.replace(/[./]/g, '\\$&')}$`, 'm'), entry);
    }
  });
});

describe('docs site pages (FR2)', () => {
  it('reads the pages from the root docs/ folder, served from the site root', () => {
    assert.strictEqual(docsOptions.path, '../docs');
    assert.strictEqual(docsOptions.routeBasePath, '/');
    assert.strictEqual(classic.blog, false);
  });

  it('parses .md files as plain Markdown (CommonMark), not MDX', () => {
    assert.strictEqual(config.markdown.format, 'detect');
  });

  it('removes HTML comments before parsing, so docs/cli.md markers never show', () => {
    const page = 'Before\n<!-- required-checks:start -->\n- `test`\n<!-- required-checks:end -->\nAfter <spec-name>\n';
    const out = config.markdown.preprocessor({ filePath: 'cli.md', fileContent: page });
    assert.doesNotMatch(out, /required-checks/);
    assert.match(out, /- `test`/);
    assert.match(out, /After <spec-name>/);
  });

  it('keeps the markers in docs/cli.md itself, because a test reads them', () => {
    const cli = fs.readFileSync(path.join(ROOT, 'docs', 'cli.md'), 'utf-8');
    assert.match(cli, /<!-- required-checks:start -->/);
  });
});

describe('docs site sidebar (FR3)', () => {
  const expected = [
    ['index', 'Home'],
    ['tutorial', 'Tutorial'],
    ['spec-driven-framework', 'Framework Guide'],
    ['state-machine', 'State Machine'],
    ['maturity', 'Maturity Model'],
    ['sync', 'Drift Detection'],
    ['coverage', 'Traceability'],
    ['reopen', 'Reopening Specs'],
    ['report', 'Spec Reports'],
    ['cli', 'CLI'],
  ];

  it('lists the 10 pages with the same labels and order as before', () => {
    const docs = sidebars.docs.filter((item) => item.type === 'doc').map((item) => [item.id, item.label]);
    assert.deepStrictEqual(docs, expected);
  });

  it('points every sidebar page at a file in docs/', () => {
    for (const [id] of expected) {
      assert.ok(fs.existsSync(path.join(ROOT, 'docs', `${id}.md`)), `docs/${id}.md is missing`);
    }
  });

  it('ends with a Release Notes link, in Next and in 0.3.0 (FR14)', () => {
    const link = { type: 'link', label: 'Release Notes', href: '/release-notes/' };
    assert.deepStrictEqual(sidebars.docs.at(-1), link);
    assert.deepStrictEqual(versionedSidebars.docs.at(-1), link);
  });

  it('has the same entries in the 0.3.0 sidebar', () => {
    assert.deepStrictEqual(versionedSidebars, JSON.parse(JSON.stringify(sidebars)));
  });

  it('matches the labels the post-build check expects', () => {
    assert.deepStrictEqual(SIDEBAR.map(([label]) => label), expected.map(([, label]) => label));
  });
});

describe('docs site links (FR4)', () => {
  it('fails the build on broken links, Markdown links, and anchors', () => {
    assert.strictEqual(config.onBrokenLinks, 'throw');
    assert.strictEqual(config.onBrokenAnchors, 'throw');
    assert.strictEqual(config.markdown.hooks.onBrokenMarkdownLinks, 'throw');
  });
});

describe('docs site address (FR5)', () => {
  it('stays at the same GitHub Pages address', () => {
    assert.strictEqual(config.url, 'https://silicon-ranch-team.github.io');
    assert.strictEqual(config.baseUrl, '/siliconranch-spec/');
    assert.strictEqual(config.organizationName, 'silicon-ranch-team');
    assert.strictEqual(config.projectName, 'siliconranch-spec');
  });

  it('keeps page paths with a trailing slash, like /cli/', () => {
    assert.strictEqual(config.trailingSlash, true);
  });
});

describe('docs site edit link and date (FR21)', () => {
  it('shows each page\'s "Last updated" date from git', () => {
    assert.strictEqual(docsOptions.showLastUpdateTime, true);
  });

  it('opens the page file on GitHub, on development', () => {
    assert.strictEqual(
      docsOptions.editUrl({ docPath: 'cli.md', version: 'current', locale: 'en' }),
      'https://github.com/silicon-ranch-team/siliconranch-spec/blob/development/docs/cli.md',
    );
  });

  it('opens the versioned copy for a released version', () => {
    assert.strictEqual(
      docsOptions.editUrl({ docPath: 'cli.md', version: '0.3.0', locale: 'en' }),
      'https://github.com/silicon-ranch-team/siliconranch-spec/blob/development/website/versioned_docs/version-0.3.0/cli.md',
    );
  });
});

describe('SRSP is described as a framework used as it comes (FR20)', () => {
  const versioned = 'website/versioned_docs/version-0.3.0';
  const files = [
    'README.md',
    '.claude/AGENTS.md',
    '.claude/CLAUDE.md',
    'website/docusaurus.config.js',
    ...fs.readdirSync(path.join(ROOT, 'docs')).map((f) => `docs/${f}`),
    ...fs.readdirSync(path.join(ROOT, versioned)).map((f) => `${versioned}/${f}`),
  ];

  it('never calls SRSP customizable or something teams adapt', () => {
    for (const file of files) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf-8');
      assert.doesNotMatch(text, /customiz|forked and adapted|freely edit|modify every aspect|adapt every single step/i, file);
    }
  });

  it('points readers to the SRSP repository to request features or changes to SRSP', () => {
    for (const file of ['README.md', 'docs/spec-driven-framework.md']) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf-8');
      assert.match(text, /## Requesting features or changes to SRSP/, file);
      assert.match(text, /github\.com\/silicon-ranch-team\/siliconranch-spec\/issues/, file);
    }
  });
});

describe('MkDocs is removed (FR10)', () => {
  it('has no mkdocs.yml', () => {
    assert.ok(!fs.existsSync(path.join(ROOT, 'mkdocs.yml')));
  });

  it('mentions MkDocs nowhere outside specs, tests, and the changelog history', () => {
    const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf-8' })
      .split('\n')
      .filter(Boolean)
      .filter((f) => !/^(\.claude\/specs\/|tests\/|CHANGELOG\.md$)/.test(f))
      .filter((f) => fs.existsSync(path.join(ROOT, f)));
    const mentions = files.filter((f) => /mkdocs/i.test(fs.readFileSync(path.join(ROOT, f), 'utf-8')));
    assert.deepStrictEqual(mentions, []);
  });

  it('documents the Docusaurus commands in README.md and .claude/AGENTS.md', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8');
    const agents = fs.readFileSync(path.join(ROOT, '.claude', 'AGENTS.md'), 'utf-8');
    assert.match(readme, /Docusaurus/);
    assert.match(readme, /npm run docs:start/);
    assert.match(readme, /npm run docs:build/);
    assert.match(agents, /npm run docs:build/);
  });
});

describe('docs versions (FR6, FR7)', () => {
  const versions = JSON.parse(read('website/versions.json'));
  const pkg = JSON.parse(read('package.json'));
  const VERSIONED = path.join(WEBSITE, 'versioned_docs', 'version-0.3.0');

  it('lists 0.3.0 and the package.json version in versions.json', () => {
    assert.ok(versions.includes('0.3.0'));
    assert.ok(versions.includes(pkg.version), `website/versions.json must list ${pkg.version}`);
  });

  it('serves Next under /next/ with an unreleased banner; the newest release is the default', () => {
    assert.deepStrictEqual(docsOptions.versions.current, { label: 'Next', path: 'next', banner: 'unreleased' });
    assert.strictEqual(docsOptions.lastVersion, undefined, 'the default is the first entry of versions.json');
  });

  it('has the 10 pages in the 0.3.0 copy', () => {
    assert.deepStrictEqual(fs.readdirSync(VERSIONED).sort(), fs.readdirSync(path.join(ROOT, 'docs')).sort());
  });

  it('matches docs/ at tag v0.3.0, except the customizable wording', (t) => {
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', 'v0.3.0^{commit}'], { cwd: ROOT, stdio: 'ignore' });
    } catch {
      t.skip('tag v0.3.0 is not in this clone (the checks job fetches it)');
      return;
    }
    for (const file of fs.readdirSync(VERSIONED)) {
      const tagged = execFileSync('git', ['show', `v0.3.0:docs/${file}`], { cwd: ROOT, encoding: 'utf-8' });
      const copy = fs.readFileSync(path.join(VERSIONED, file), 'utf-8').replace(/\r\n/g, '\n');
      assert.strictEqual(copy, applyWording(file, tagged), `website/versioned_docs/version-0.3.0/${file}`);
    }
  });

  it('documents the docs:version release step in README.md and .claude/AGENTS.md', () => {
    assert.match(read('README.md'), /npm run docs:version X\.Y\.Z/);
    assert.match(read('.claude/AGENTS.md'), /npm run docs:version X\.Y\.Z/);
  });

  it('makes Release Check fail when versions.json misses the version', () => {
    const script = read('.github/scripts/validate-release.js');
    assert.match(script, /validateDocsVersion\(version\);/);
  });
});

describe('docs theme (FR8, NFR3)', () => {
  const css = read('website/src/css/custom.css');
  const block = (selector) => {
    const start = css.indexOf(`${selector} {`);
    return css.slice(start, css.indexOf('}', start));
  };
  const vars = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, k, v]) => [k, v.toLowerCase()]));
  const light = vars(block(':root'));
  const dark = { ...light, ...vars(block("[data-theme='dark']")) };

  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it('uses the approved palette', () => {
    assert.deepStrictEqual(
      [light['srsp-bg'], light['srsp-bar'], light['srsp-text'], light['ifm-color-primary'], light['srsp-teal-bg'], light['srsp-purple-bg']],
      ['#fff7ed', '#fdba74', '#111111', '#b45309', '#99f6e4', '#ddd6fe'],
    );
    assert.deepStrictEqual(
      [dark['srsp-bg'], dark['srsp-bar'], dark['srsp-text'], dark['ifm-color-primary'], dark['srsp-teal-bg'], dark['srsp-purple-bg']],
      ['#0b0b0f', '#1a1410', '#f5f5f5', '#fdba74', '#134e4a', '#2e1065'],
    );
  });

  for (const [mode, c] of [['light', light], ['dark', dark]]) {
    const pairs = [
      ['text on page', c['srsp-text'], c['srsp-bg']],
      ['links on page', c['ifm-color-primary'], c['srsp-bg']],
      ['active sidebar item', c['srsp-active'], c['srsp-surface']],
      ['top bar text', c['srsp-text'], c['srsp-bar']],
      ['text on teal', c['srsp-text'], c['srsp-teal-bg']],
      ['teal text on page', c['srsp-teal-text'], c['srsp-bg']],
      ['text on purple', c['srsp-text'], c['srsp-purple-bg']],
      ['purple text on page', c['srsp-purple-text'], c['srsp-bg']],
    ];
    for (const [name, fg, bg] of pairs) {
      it(`${mode} mode: ${name} meets WCAG AA (4.5:1)`, () => {
        const ratio = contrast(fg, bg);
        assert.ok(ratio >= 4.5, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
      });
    }
  }

  it('shows the light/dark toggle, light by default', () => {
    assert.deepStrictEqual(config.themeConfig.colorMode, { defaultMode: 'light', disableSwitch: false, respectPrefersColorScheme: false });
  });
});

describe('Release Notes page (FR14)', () => {
  const site = JSON.parse(read('website/package.json'));

  it('builds the page from CHANGELOG.md before start and build', () => {
    assert.strictEqual(site.scripts.prestart, 'node scripts/copy-changelog.js');
    assert.strictEqual(site.scripts.prebuild, 'node scripts/copy-changelog.js');
    assert.match(read('.gitignore'), /^website\/src\/pages\/release-notes\.md$/m);
  });

  it('keeps every release section and renames the top heading', () => {
    const page = toReleaseNotesPage('# Changelog\r\n\nIntro.\n\n## [Unreleased]\n\n## [0.4.0] - 2027-01-01\n- New.\n\n## [0.3.0] - 2026-12-28\n- Old.\n');
    assert.match(page, /^---\ntitle: Release Notes\n/);
    assert.match(page, /\n# Release Notes\n/);
    assert.doesNotMatch(page, /# Changelog/);
    assert.match(page, /## \[0\.4\.0\] - 2027-01-01\n- New\./);
    assert.match(page, /## \[0\.3\.0\] - 2026-12-28\n- Old\./);
  });

  it('is linked from the top bar and the footer', () => {
    assert.ok(config.themeConfig.navbar.items.some((i) => i.to === '/release-notes/' && i.label === 'Release Notes'));
    const footer = config.themeConfig.footer.links.flatMap((group) => group.items);
    assert.ok(footer.some((i) => i.to === '/release-notes/'));
  });

  it('has a version dropdown in the top bar (FR6)', () => {
    assert.ok(config.themeConfig.navbar.items.some((i) => i.type === 'docsVersionDropdown'));
  });
});

describe('logo, favicon, and social card (FR19)', () => {
  const img = (file) => path.join(WEBSITE, 'static', file);

  it('sets them in the config, and the files exist', () => {
    assert.strictEqual(config.favicon, 'img/favicon.svg');
    assert.strictEqual(config.themeConfig.image, 'img/social-card.png');
    assert.strictEqual(config.themeConfig.navbar.logo.src, 'img/logo.svg');
    for (const file of [config.favicon, config.themeConfig.image, config.themeConfig.navbar.logo.src]) {
      assert.ok(fs.existsSync(img(file)), `website/static/${file} is missing`);
    }
  });

  it('draws the logo in the theme colors', () => {
    const svg = fs.readFileSync(img('img/logo.svg'), 'utf-8');
    for (const color of ['#FDBA74', '#111111', '#0F766E', '#6D28D9']) assert.ok(svg.includes(color), color);
  });

  it('has a 1200x630 social card PNG', () => {
    const png = fs.readFileSync(img('img/social-card.png'));
    assert.strictEqual(png.toString('ascii', 1, 4), 'PNG');
    assert.deepStrictEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  });
});

describe('typo fixes from readers (FR23)', () => {
  for (const file of ['README.md', 'docs/spec-driven-framework.md']) {
    it(`${file} explains how to fix a typo with "Edit this page"`, () => {
      const text = read(file);
      assert.match(text, /## Fix a typo in the docs/);
      assert.match(text, /\*\*Edit this page\*\*/);
      assert.match(text, /`patch-1`/);
      assert.match(text, /`docs: <what you fixed>`/);
    });
  }
});

describe('docs search (FR13)', () => {
  const search = (config.themes || []).find((t) => Array.isArray(t) && t[0] === '@easyops-cn/docusaurus-search-local');

  it('uses the local search plugin on the docs in docs/ and the pages', () => {
    assert.ok(search, 'the local search theme is missing');
    const options = search[1];
    assert.strictEqual(options.indexDocs, true);
    assert.strictEqual(options.indexPages, true);
    assert.strictEqual(options.docsDir, '../docs');
    assert.strictEqual(options.docsRouteBasePath, '/');
  });

  it('indexes the 4 site languages', () => {
    assert.deepStrictEqual(search[1].language, ['en', 'es', 'pt', 'ko']);
  });
});

// Stage names from the transition list in docs/state-machine.md.
function transitionList() {
  // Windows checkouts can have CRLF line endings.
  const text = read('docs/state-machine.md').replace(/\r\n/g, '\n');
  const section = text.slice(text.indexOf('The same transitions as a list:'));
  const block = section.slice(section.indexOf('```text') + 7, section.indexOf('```', section.indexOf('```text') + 7));
  return block
    .split('\n')
    .map((line) => line.match(/^([a-z-]+) -> ([a-z-]+)/))
    .filter(Boolean)
    .map(([, from, to]) => [from, to]);
}

// Edges of the ```mermaid flowcharts in a page. Node ids use _ for -.
// Lines that only attach an output note (-.- with no arrow) are not edges.
function mermaidEdges(file) {
  const blocks = read(file).replace(/\r\n/g, '\n').match(/```mermaid\n([\s\S]*?)```/g) || [];
  const edges = [];
  for (const block of blocks) {
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*(\w+)(?:\[[^\]]*\]+|\{[^}]*\}|\(\[[^\]]*\]\))?\s*(-->|-\.->)\s*(?:\|"[^"]*"\|\s*)?(\w+)/);
      if (m) edges.push([m[1], m[3]]);
    }
  }
  return edges;
}

// True when `to` can be reached from `from` through gate or helper nodes only.
function reachable(edges, stages, from, to) {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const node = queue.shift();
    for (const [a, b] of edges) {
      if (a !== node) continue;
      if (b === to) return true;
      if (!stages.has(b) && !seen.has(b)) {
        seen.add(b);
        queue.push(b);
      }
    }
  }
  return false;
}

describe('drawn diagrams (FR15)', () => {
  const id = (stage) => stage.replace(/-/g, '_');
  const transitions = transitionList();
  const stages = new Set(transitions.flat().map(id));

  it('turns on Mermaid for Markdown pages', () => {
    assert.strictEqual(config.markdown.mermaid, true);
    assert.ok((config.themes || []).includes('@docusaurus/theme-mermaid'));
    assert.ok((config.plugins || []).includes('./src/plugins/mermaid-without-elk.js'));
    assert.ok(fs.existsSync(path.join(WEBSITE, 'src', 'plugins', 'mermaid-without-elk.js')));
  });

  it('draws the stage flows in the 3 Next pages, with no text arrows left', () => {
    for (const [file, count] of [['docs/index.md', 1], ['docs/spec-driven-framework.md', 3], ['docs/state-machine.md', 1]]) {
      const text = read(file);
      assert.strictEqual((text.match(/```mermaid/g) || []).length, count, `${file} should have ${count} diagram(s)`);
      assert.ok(!/Spec → Explore/.test(text), `${file} still has the text flow`);
    }
    assert.ok(!/^\s+-> exploring$/m.test(read('docs/spec-driven-framework.md')), 'the text Expanded view is still there');
  });

  it('reads a transition list with every stage', () => {
    assert.ok(transitions.length >= 25, `found ${transitions.length} transitions`);
    for (const s of ['submitted', 'proposal-approved', 'pr-created', 'applied', 'done', 'archived', 'cancelled', 'reopened']) {
      assert.ok(stages.has(id(s)), `stage ${s} missing from the list`);
    }
  });

  it('shows every transition of state-machine.md in the Framework Guide Expanded view', () => {
    const edges = mermaidEdges('docs/spec-driven-framework.md');
    const missing = transitions.filter(([from, to]) => {
      // "Cancel" is drawn once, from an "Any stage" node.
      if (to === 'cancelled') return !reachable(edges, stages, 'anyStage', 'cancelled');
      return !reachable(edges, stages, id(from), id(to));
    });
    assert.deepStrictEqual(missing, []);
  });

  it('shows every transition in the State Machine diagram', () => {
    const edges = mermaidEdges('docs/state-machine.md');
    const missing = transitions.filter(([from, to]) =>
      to === 'cancelled' ? !reachable(edges, stages, 'anyStage', 'cancelled') : !reachable(edges, stages, id(from), id(to)),
    );
    assert.deepStrictEqual(missing, []);
  });

  it('shows the loops, outputs, and gates in the Expanded view', () => {
    const text = read('docs/spec-driven-framework.md');
    for (const words of [
      'Refine proposal, design or tasks',
      'No: fix, review blocked',
      'Request changes',
      'More partial PRs to come',
      'Testing Strategy and',
      'srsp pre-merge',
      'srsp pr-type',
      'proposal.md, design.md, tasks.md',
      'commit-hash',
      'test-result',
      '.claude/specs/archive/',
      '/srsp-reopen',
    ]) {
      assert.ok(text.includes(words), `Expanded view is missing "${words}"`);
    }
    assert.match(text, /How to read it: orange boxes are stages/);
  });

  it('keeps the 0.3.0 pages as released, with no diagrams', () => {
    const dir = path.join(WEBSITE, 'versioned_docs', 'version-0.3.0');
    for (const file of fs.readdirSync(dir)) {
      assert.ok(!fs.readFileSync(path.join(dir, file), 'utf-8').includes('```mermaid'), `${file} has a diagram`);
    }
  });
});

describe('Next pages match SRSP 0.3.0 (FR20)', () => {
  const pages = fs.readdirSync(path.join(ROOT, 'docs')).filter((f) => f.endsWith('.md'));

  it('says "Done, then Archived", never "Archive/Done"', () => {
    for (const page of pages) {
      const text = read(`docs/${page}`);
      assert.ok(!/Archive\/Done|done \/ archived/i.test(text), `docs/${page} has the old wording`);
    }
    assert.match(read('docs/index.md'), /Done, then Archived/);
  });

  it('names Node.js 22 in the install steps', () => {
    assert.match(read('docs/index.md'), /Node\.js 22 or later/);
    assert.match(read('docs/tutorial.md'), /Node\.js 22 or later/);
  });

  it('describes partial PRs and the archive step in /srsp-apply', () => {
    const text = read('docs/spec-driven-framework.md');
    assert.match(text, /Uses `srsp pr-type` to tell a regular PR from a partial PR/);
    assert.match(text, /Ends by running `\/srsp-archive` \(Done, then Archived\)/);
  });
});

describe('site languages (FR22)', () => {
  const LOCALE_DIRS = { es: 'es', 'pt-BR': 'pt', ko: 'ko' };
  const i18nFile = (dir, file) => JSON.parse(fs.readFileSync(path.join(WEBSITE, 'i18n', dir, file), 'utf-8'));

  it('has English, Spanish, Portuguese at /pt/, and Korean', () => {
    assert.strictEqual(config.i18n.defaultLocale, 'en');
    assert.deepStrictEqual(config.i18n.locales, ['en', 'es', 'pt-BR', 'ko']);
    const pt = config.i18n.localeConfigs['pt-BR'];
    assert.strictEqual(pt.path, 'pt');
    assert.strictEqual(pt.baseUrl, `${config.baseUrl}pt/`);
  });

  it('has a language menu in the top bar', () => {
    assert.ok(config.themeConfig.navbar.items.some((i) => i.type === 'localeDropdown'));
  });

  for (const [locale, dir] of Object.entries(LOCALE_DIRS)) {
    it(`translates the site text for ${locale}`, () => {
      const navbar = i18nFile(dir, 'docusaurus-theme-classic/navbar.json');
      const footer = i18nFile(dir, 'docusaurus-theme-classic/footer.json');
      const docs = i18nFile(dir, 'docusaurus-plugin-content-docs/current.json');
      const v030 = i18nFile(dir, 'docusaurus-plugin-content-docs/version-0.3.0.json');
      const code = i18nFile(dir, 'code.json');
      assert.notStrictEqual(navbar['item.label.Docs'].message, 'Docs');
      assert.notStrictEqual(navbar['item.label.Release Notes'].message, 'Release Notes');
      assert.notStrictEqual(footer['link.title.Project'].message, 'Project');
      assert.notStrictEqual(docs['version.label'].message, 'Next');
      assert.strictEqual(v030['version.label'].message, '0.3.0');
      for (const key of Object.keys(docs).filter((k) => k.startsWith('sidebar.'))) {
        if (/\.(Tutorial|CLI)$/.test(key)) continue; // same word in these languages
        if (locale === 'ko' || !/Tutorial/.test(key)) {
          assert.notStrictEqual(docs[key].message, key.split('.').pop(), `${locale} ${key} is not translated`);
          assert.strictEqual(v030[key].message, docs[key].message, `${locale} ${key} differs between versions`);
        }
      }
      assert.notStrictEqual(code['theme.SearchBar.label'].message, 'Search');
      assert.notStrictEqual(code['theme.SearchPage.noResultsText'].message, 'No documents were found');
    });
  }

  it('leaves the pages in English until the docs-translations spec', () => {
    for (const dir of Object.values(LOCALE_DIRS)) {
      assert.ok(!fs.existsSync(path.join(WEBSITE, 'i18n', dir, 'docusaurus-plugin-content-docs', 'current')), `${dir} has translated pages`);
    }
  });
});

describe('docs site section in docs/cli.md (FR18, FR17)', () => {
  const cli = read('docs/cli.md');
  const section = cli.slice(cli.indexOf('## Docs site'), cli.indexOf('## Publishing'));

  it('explains how to open the docs-site download from a PR', () => {
    assert.ok(section.length > 0, 'no "## Docs site" section before "## Publishing"');
    for (const words of ['`docs-site`', '7 days', 'siliconranch-spec', 'npx serve .', 'http://localhost:3000/siliconranch-spec/']) {
      assert.ok(section.includes(words), `Docs site section is missing ${words}`);
    }
  });

  it('describes the weekly External Link Check', () => {
    assert.match(section, /External Link Check/);
    assert.match(section, /links\.yml/);
  });

  it('names the docs:version release step and the patch-<number> branch rule', () => {
    assert.match(cli, /npm run docs:version X\.Y\.Z/);
    assert.match(cli, /`patch-<number>`/);
  });
});
