package web_test

import "testing"

// TestExposedMarkupDropsHiddenSubtrees proves a hidden element and everything inside it leave the exposed markup, so a
// landmark inside a closed panel is not counted, as an assistive technology would not expose it. The visible content
// after the hidden panel stays.
func TestExposedMarkupDropsHiddenSubtrees(t *testing.T) {
	t.Parallel()
	body := `<main><nav aria-label="A"><a href="/">x</a></nav>` +
		`<div id="panel" hidden><nav aria-label="B"><div><input type="text"></div></nav></div>` +
		`<footer>f</footer></main>`
	want := `<main><nav aria-label="A"><a href="/">x</a></nav><footer>f</footer></main>`
	if got := exposedMarkup(body); got != want {
		t.Fatalf("exposedMarkup() = %q, want %q", got, want)
	}
}

// TestExposedMarkupDropsAriaHiddenSubtrees proves aria-hidden="true" removes a subtree the same way.
func TestExposedMarkupDropsAriaHiddenSubtrees(t *testing.T) {
	t.Parallel()
	body := `<aside aria-hidden="true"><nav>n</nav></aside><p>visible</p>`
	if got, want := exposedMarkup(body), `<p>visible</p>`; got != want {
		t.Fatalf("exposedMarkup() = %q, want %q", got, want)
	}
}

// TestExposedMarkupCountsNestedSameNameElements proves a hidden element that nests its own name closes at its own end
// tag, so the landmark after it is kept.
func TestExposedMarkupCountsNestedSameNameElements(t *testing.T) {
	t.Parallel()
	body := `<div hidden><div><div></div></div></div><nav aria-label="N"></nav>`
	if got, want := exposedMarkup(body), `<nav aria-label="N"></nav>`; got != want {
		t.Fatalf("exposedMarkup() = %q, want %q", got, want)
	}
}

// TestExposedMarkupDropsAHiddenLandmarkItself proves a hidden landmark element is dropped with its own tags.
func TestExposedMarkupDropsAHiddenLandmarkItself(t *testing.T) {
	t.Parallel()
	if got := exposedMarkup(`<nav hidden aria-label="H"></nav><main></main>`); got != `<main></main>` {
		t.Fatalf("exposedMarkup() = %q, want %q", got, `<main></main>`)
	}
}
