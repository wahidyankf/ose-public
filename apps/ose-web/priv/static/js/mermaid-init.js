// Renders the diagrams on the page with the self-hosted mermaid script. An
// external file, not an inline script, so the content security policy needs
// no unsafe-inline for scripts.
(function () {
  if (!window.mermaid) return;
  window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
  window.mermaid.run({ querySelector: "pre code.mermaid, code.mermaid, pre.mermaid" });
})();
