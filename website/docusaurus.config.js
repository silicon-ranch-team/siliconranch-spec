// Docusaurus config for the SRSP docs site.
// Keep this a plain object with no require() calls: the root tests load it
// without installing the website's dependencies.

const REPO = 'https://github.com/silicon-ranch-team/siliconranch-spec';

// Remove HTML comments before Markdown is parsed, so markers such as
// <!-- required-checks:start --> in docs/cli.md never show on a page.
// The files on disk keep them.
function stripHtmlComments({ fileContent }) {
  return fileContent.replace(/<!--[\s\S]*?-->/g, '');
}

// "Edit this page" opens the page's file on GitHub, on the development branch:
// docs/ for Next, the versioned copy for a released version (FR21).
function editUrl({ version, docPath }) {
  const dir = version === 'current' ? 'docs' : `website/versioned_docs/version-${version}`;
  return `${REPO}/blob/development/${dir}/${docPath}`;
}

module.exports = {
  title: 'Silicon Ranch Spec Driven Development',
  tagline: 'Spec-driven development for Claude Code: every change starts as a spec.',
  url: 'https://silicon-ranch-team.github.io',
  baseUrl: '/siliconranch-spec/',
  trailingSlash: true,
  organizationName: 'silicon-ranch-team',
  projectName: 'siliconranch-spec',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  // Site languages (FR22). Only the site text is translated here; pages fall
  // back to English until the docs-translations spec translates them.
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es', 'pt-BR', 'ko'],
    localeConfigs: {
      en: { label: 'English' },
      es: { label: 'Español' },
      'pt-BR': { label: 'Português', path: 'pt', baseUrl: '/siliconranch-spec/pt/' },
      ko: { label: '한국어' },
    },
  },

  markdown: {
    format: 'detect',
    mermaid: true,
    preprocessor: stripHtmlComments,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: '../docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          showLastUpdateTime: true,
          editUrl,
          // The newest version in versions.json is the default; Next is the
          // unreleased docs from development, under /next/ (FR6).
          versions: {
            current: { label: 'Next', path: 'next', banner: 'unreleased' },
          },
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      },
    ],
  ],

  themes: [
    // Drawn diagrams from ```mermaid blocks (FR15).
    '@docusaurus/theme-mermaid',
    // Local search, built at build time, per version and language (FR13).
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        indexDocs: true,
        indexPages: true,
        indexBlog: false,
        docsRouteBasePath: '/',
        docsDir: '../docs',
        language: ['en', 'es', 'pt', 'ko'],
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      },
    ],
  ],

  plugins: ['./src/plugins/mermaid-without-elk.js'],

  favicon: 'img/favicon.svg',

  themeConfig: {
    image: 'img/social-card.png',
    // Diagram colors follow the site palette: orange stages, black text,
    // purple arrows. Each diagram adds classes for outputs (teal) and gates.
    mermaid: {
      theme: { light: 'base', dark: 'base' },
      options: {
        themeVariables: {
          primaryColor: '#fdba74',
          primaryTextColor: '#111111',
          primaryBorderColor: '#9a3412',
          lineColor: '#8b5cf6',
          secondaryColor: '#99f6e4',
          tertiaryColor: '#ddd6fe',
          edgeLabelBackground: '#fff7ed',
          noteBkgColor: '#99f6e4',
          noteTextColor: '#111111',
          fontSize: '15px',
        },
      },
    },
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: 'SRSP',
      logo: { alt: 'SRSP logo', src: 'img/logo.svg' },
      items: [
        { type: 'docSidebar', sidebarId: 'docs', position: 'left', label: 'Docs' },
        { to: '/release-notes/', label: 'Release Notes', position: 'left' },
        { type: 'docsVersionDropdown', position: 'right' },
        { type: 'localeDropdown', position: 'right' },
        { href: REPO, label: 'GitHub', position: 'right' },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'Project',
          items: [
            { label: 'GitHub', href: REPO },
            { label: 'npm', href: 'https://www.npmjs.com/package/silicon-ranch-spec' },
            { label: 'Release Notes', to: '/release-notes/' },
          ],
        },
      ],
      copyright: 'Silicon Ranch Spec Driven Development. MIT License.',
    },
  },
};
