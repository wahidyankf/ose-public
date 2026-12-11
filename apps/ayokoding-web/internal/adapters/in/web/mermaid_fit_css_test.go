package web_test

import (
	"strings"
	"testing"
)

// TestMermaidDiagramIsFittedIntoTheBoxItsSourceReserves proves a rendered Mermaid diagram sits in the box its source
// reserves, as the old diagram does: the source stays in layout (hidden only once the diagram exists), and the SVG sits
// at inset 1 rem with its height set to the box and its width at the natural aspect, never wider than the column (P8T-23,
// DWT-014). Behaviour: AYB-116.
func TestMermaidDiagramIsFittedIntoTheBoxItsSourceReserves(t *testing.T) {
	t.Parallel()
	css := siteStylesheet(t)
	checks := []struct {
		selector string
		want     []string
	}{
		{".mermaid", []string{"position: relative"}},
		{".mermaid > .mermaid-fit", []string{"position: absolute", "inset: 1rem"}},
		{".mermaid > .mermaid-fit > svg", []string{"height: 100%", "width: auto", "max-width: 100%"}},
		{".mermaid[data-rendered] > pre", []string{"visibility: hidden"}},
	}
	for _, check := range checks {
		declarations := declarationsFor(css, check.selector)
		if declarations == "" {
			t.Fatalf("the stylesheet has no %s rule", check.selector)
		}
		for _, want := range check.want {
			if !hasDeclaration(declarations, want) {
				t.Fatalf("%s misses %q (rule %q)", check.selector, want, declarations)
			}
		}
	}
	if old := declarationsFor(css, ".mermaid svg"); hasDeclaration(old, "height: auto") {
		t.Fatalf("the old .mermaid svg rule still stretches the diagram to the column (%q)", old)
	}
}

// TestMermaidRendererWrapsTheDiagramAndKeepsItsSource proves the page's renderer draws the diagram into a fit wrapper
// inside the source's block, not in place of the source, so the source keeps the box (P8T-23, DWT-014). Behaviour: AYB-116.
func TestMermaidRendererWrapsTheDiagramAndKeepsItsSource(t *testing.T) {
	t.Parallel()
	body := landingBody(t, sequenceLandingDeps())
	if !strings.Contains(body, `"mermaid-fit"`) {
		t.Fatal("the page's renderer does not wrap the diagram in a mermaid-fit box")
	}
	if strings.Contains(body, "node.innerHTML = result.svg") {
		t.Fatal("the page's renderer replaces the source with the diagram, so the box follows the diagram's column width")
	}
	if !strings.Contains(body, `node.setAttribute("data-rendered"`) {
		t.Fatal("the page's renderer does not mark the source as rendered, so the source stays hidden in its box")
	}
}
