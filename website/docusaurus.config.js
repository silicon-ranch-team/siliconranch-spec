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

// "Edit this page" opens the page's file on GitHub, on the development branch.
function editUrl({ docPath }) {
  return `${REPO}/blob/development/docs/${docPath}`;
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

  markdown: {
    format: 'detect',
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
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      },
    ],
  ],

  themeConfig: {
    navbar: {
      title: 'SRSP',
      items: [
        { type: 'docSidebar', sidebarId: 'docs', position: 'left', label: 'Docs' },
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
          ],
        },
      ],
      copyright: 'Silicon Ranch Spec Driven Development. MIT License.',
    },
  },
};
