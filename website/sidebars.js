// Sidebar for the docs: same pages, labels, and order as before the move to Docusaurus.
// Plain object with no require() calls, so the root tests can load it.

module.exports = {
  docs: [
    { type: 'doc', id: 'index', label: 'Home' },
    { type: 'doc', id: 'tutorial', label: 'Tutorial' },
    { type: 'doc', id: 'spec-driven-framework', label: 'Framework Guide' },
    { type: 'doc', id: 'state-machine', label: 'State Machine' },
    { type: 'doc', id: 'maturity', label: 'Maturity Model' },
    { type: 'doc', id: 'sync', label: 'Drift Detection' },
    { type: 'doc', id: 'coverage', label: 'Traceability' },
    { type: 'doc', id: 'reopen', label: 'Reopening Specs' },
    { type: 'doc', id: 'report', label: 'Spec Reports' },
    { type: 'doc', id: 'cli', label: 'CLI' },
    { type: 'link', label: 'Release Notes', href: '/release-notes/' },
  ],
};
