package corpus_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// Math parsing boundaries: the opener and closer rules, escaped and unclosed delimiters, and block forms.
func TestRenderPageMathInlineDoubleDollarIsDisplayMode(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("Use $$a+b$$ inline.\n", lessonContext()).HTML
	if !strings.Contains(body, `<span class="math-display">a+b</span>`) {
		t.Fatalf("one-line double dollar math is not display mode: %q", body)
	}
}

func TestRenderPageMathOpenerNeedsANonSpaceCharacter(t *testing.T) {
	t.Parallel()
	for _, source := range []string{"A $ x$ text.\n", "B $$ x$$ text.\n", "C $\tx$ text.\n"} {
		if body := corpus.RenderPage(source, lessonContext()).HTML; strings.Contains(body, "math-") {
			t.Fatalf("math opened on a space for %q: %q", source, body)
		}
	}
}

func TestRenderPageMathUnclosedOrEscapedDollarStaysText(t *testing.T) {
	t.Parallel()
	for _, source := range []string{"Price $5 only.\n", "Cost \\$5 and \\$6.\n", "Empty $$ pair.\n"} {
		if body := corpus.RenderPage(source, lessonContext()).HTML; strings.Contains(body, "math-") {
			t.Fatalf("delimiter read as math for %q: %q", source, body)
		}
	}
}

func TestRenderPageMathBlockInterruptsAParagraph(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("Lead line\n$$\nq = 1\n$$\n", lessonContext()).HTML
	if !strings.Contains(body, `<div class="math-display">`) || !strings.Contains(body, "q = 1") {
		t.Fatalf("display block did not interrupt the paragraph: %q", body)
	}
}

func TestRenderPageMathBlockRunsToTheEndWhenUnclosed(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("$$\nopen = true\n", lessonContext()).HTML
	if !strings.Contains(body, `<div class="math-display">open = true`) {
		t.Fatalf("unclosed display block lost its TeX: %q", body)
	}
}

func TestRenderPageInlineMathStartsALine(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("$x^2$ starts the line.\n", lessonContext()).HTML
	if !strings.Contains(body, `<span class="math-inline">x^2</span> starts the line.`) {
		t.Fatalf("inline math at a line start was not rendered: %q", body)
	}
}

func TestRenderPageIndentedDelimiterIsCodeNotMath(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("Para.\n\n    $$\n    x\n    $$\n", lessonContext()).HTML
	if strings.Contains(body, "math-display") {
		t.Fatalf("an indented delimiter must stay code, not math: %q", body)
	}
}

func TestRenderPageMathNeedsAtLeastThreeCharactersOfLine(t *testing.T) {
	t.Parallel()
	if body := corpus.RenderPage("Tail $a", lessonContext()).HTML; strings.Contains(body, "math-") {
		t.Fatalf("a dollar with no closer on its line was read as math: %q", body)
	}
}

func TestRenderPageMathCloserFollowedByADigitStaysText(t *testing.T) {
	t.Parallel()
	if body := corpus.RenderPage("Pay $a$5 now.\n", lessonContext()).HTML; strings.Contains(body, "math-") {
		t.Fatalf("a closing dollar before a digit was read as math: %q", body)
	}
}
