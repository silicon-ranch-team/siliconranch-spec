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
});

describe('SRSP is described as a framework used as it comes (FR20)', () => {
  const files = ['README.md', '.claude/AGENTS.md', '.claude/CLAUDE.md', 'website/docusaurus.config.js', ...fs.readdirSync(path.join(ROOT, 'docs')).map((f) => `docs/${f}`)];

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
