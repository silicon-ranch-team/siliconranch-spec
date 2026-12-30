// The 0.3.0 docs version is the docs/ folder at tag v0.3.0, with one change:
// the lines that called SRSP customizable use the same wording as Next
// (engineer decision, spec docs-docusaurus FR6). Every other line is as released.
// tests/docs-site.test.js applies these replacements to the tag and compares
// the result with website/versioned_docs/version-0.3.0/.

const INTRO =
  'A spec-driven development framework for Claude Code projects. Every change starts as a spec and follows the same rules, ' +
  'from idea to pull request. You use it through the `/srsp-*` commands in Claude Code and the `srsp` command-line tool, ' +
  'and you deliver a spec as one pull request or as a series of partial pull requests.';

const REQUESTS =
  '## Requesting features or changes to SRSP\n\n' +
  'SRSP is used as it comes: you build your software projects, add features and make any change by following its spec-driven cycle. ' +
  'SRSP itself is maintained in its own repository. To ask for a new feature or a change in SRSP, or to report a problem with it, ' +
  'open an issue or a pull request in the [SRSP repository on GitHub](https://github.com/silicon-ranch-team/siliconranch-spec/issues).\n';

const REPLACEMENTS = {
  'index.md': [['A customizable, end-to-end development workflow for Claude Code projects.', INTRO]],
  'spec-driven-framework.md': [
    [
      'A customizable, end-to-end development workflow for Claude Code projects, operated through a small set of OpenSpec-style commands.',
      INTRO,
    ],
    [
      'SRSP behavior can be customized at the project level and per spec through `.srsp-config.md` files.',
      "`.srsp-config.md` files hold project settings, at the project level and per spec. Settings describe your project, for example its test command or PR target branch. They do not change SRSP's stages or rules.",
    ],
    [
      '## Customization\n\nAll workflow logic lives in `.claude/skills/` as markdown files. Teams can freely edit:\n\n' +
        '- Prompts and questions.\n- Artifact templates.\n- Stage order.\n- Metadata fields.\n- Which actions require explicit approval.\n\n' +
        'No compiled code or dependencies are required.\n',
      REQUESTS,
    ],
  ],
};

// Applies the replacements for one file. Throws if a text to replace is not
// found exactly once, so a wrong tag or a changed file is caught.
function applyWording(file, text) {
  let out = text.replace(/\r\n/g, '\n');
  for (const [from, to] of REPLACEMENTS[file] || []) {
    const count = out.split(from).length - 1;
    if (count !== 1) throw new Error(`${file}: expected the 0.3.0 text once, found it ${count} times: ${from.slice(0, 60)}`);
    out = out.replace(from, () => to);
  }
  return out;
}

module.exports = { REPLACEMENTS, applyWording };
