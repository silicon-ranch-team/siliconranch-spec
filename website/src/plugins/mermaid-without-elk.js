// The Mermaid theme can use the optional ELK layout package, but the build
// still tries to resolve it when it is not installed. SRSP diagrams use the
// default layout, so the import is mapped to an empty module.
module.exports = function mermaidWithoutElk() {
  return {
    name: 'srsp-mermaid-without-elk',
    configureWebpack() {
      return { resolve: { alias: { '@mermaid-js/layout-elk': false } } };
    },
  };
};
