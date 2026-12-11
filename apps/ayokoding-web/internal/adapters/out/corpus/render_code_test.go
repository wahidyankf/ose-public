package corpus_test

import (
	"html"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// renderedBody renders Markdown the way the real page pipeline does: GFM, then the sanitizer.
func renderedBody(source string) string {
	return corpus.SanitizeHTML(corpus.RenderMarkdown(source))
}

func TestFencedCodeShowsLanguageLabelAndPreLanguage(t *testing.T) {
	t.Parallel()
	body := renderedBody("```go\npackage main\n```\n")
	for _, want := range []string{`data-language="go"`, `data-code-language-label`, "go</div>", "<pre"} {
		if !strings.Contains(body, want) {
			t.Fatalf("fenced go block lacks %q in %q", want, body)
		}
	}
}

func TestFencedCodeCarriesCopyControlWithLabels(t *testing.T) {
	t.Parallel()
	body := renderedBody("```go\npackage main\n```\n")
	for _, want := range []string{
		`data-copy="true"`,
		`data-copy-label="Copy"`,
		`data-copied-label="Copied"`,
		`data-failed-label="Copy failed"`,
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("copy control lacks %q in %q", want, body)
		}
	}
}

func TestFencedCodeKeepsVerbatimSourceInsidePre(t *testing.T) {
	t.Parallel()
	// Go is a bundled language, so its tokens sit between the text: the check reads the block's text with tags removed.
	body := renderedBody("```go\npackage main // source\n\nfunc main() {}\n```\n")
	if !strings.Contains(body, "<pre") || visibleCodeText(body) != "package main // source\n\nfunc main() {}\n" {
		t.Fatalf("code block lost its verbatim source and blank line: %q", body)
	}
}

func TestFencedCodeWithoutLanguageStillGetsCopyControl(t *testing.T) {
	t.Parallel()
	body := renderedBody("```\nplain text\n```\n")
	if !strings.Contains(body, `data-copy="true"`) {
		t.Fatalf("plain fence lacks a copy control: %q", body)
	}
}

func TestMermaidFenceIsNotWrappedAsCode(t *testing.T) {
	t.Parallel()
	body := renderedBody("```mermaid\ngraph TD; A-->B\n```\n")
	if strings.Contains(body, `data-copy="true"`) {
		t.Fatalf("mermaid source must keep its diagram path, not a copy control: %q", body)
	}
}

func TestInlineCodeGetsNoCopyControl(t *testing.T) {
	t.Parallel()
	body := renderedBody("Use `go test` here.\n")
	if strings.Contains(body, `data-copy="true"`) {
		t.Fatalf("inline code must not get a copy control: %q", body)
	}
}

// AYB-088: a fence in a language of the bundled set renders token spans, not one flat run of text.
func TestKnownLanguageFenceWrapsTokensInSpans(t *testing.T) {
	t.Parallel()
	body := renderedBody("```go\npackage main\n```\n")
	for _, want := range []string{`<span class="tok-`, `>package</span>`} {
		if !strings.Contains(body, want) {
			t.Fatalf("known-language fence lacks %q in %q", want, body)
		}
	}
}

// AYB-088: the aliases a corpus author writes resolve to the same bundled lexers.
func TestKnownLanguageAliasesWrapTokensInSpans(t *testing.T) {
	t.Parallel()
	for _, fence := range []string{
		"```py\nimport os\n```\n",
		"```ts\nconst x = 1\n```\n",
		"```sh\necho hi\n```\n",
		"```golang\npackage main\n```\n",
		"```yml\nkey: value\n```\n",
		"```c++\nint main() {}\n```\n",
		"```cs\nclass A {}\n```\n",
	} {
		if body := renderedBody(fence); !strings.Contains(body, `<span class="tok-`) {
			t.Fatalf("alias fence %q lacks token spans: %q", fence, body)
		}
	}
}

// AYB-088: the highlighted block keeps its verbatim source, leading blank line included, once its tags are removed.
func TestHighlightedBlockKeepsVerbatimSource(t *testing.T) {
	t.Parallel()
	for _, source := range []string{
		"\npackage main\n\nfunc main() {}\n",
		"x = 1  # note\n\nprint(x)\n",
	} {
		for _, language := range []string{"go", "python"} {
			body := renderedBody("```" + language + "\n" + source + "```\n")
			if got := visibleCodeText(body); got != source {
				t.Fatalf("%s block text = %q, want the verbatim source %q (body %q)", language, got, source, body)
			}
		}
	}
}

// AYB-089: a language outside the bundled set keeps its source escaped and plain, with its label and copy control.
func TestUnknownLanguageFenceStaysEscapedPlain(t *testing.T) {
	t.Parallel()
	body := renderedBody("```cypher\nMATCH (n) RETURN \"<b>\"\n```\n")
	for _, want := range []string{`data-language="cypher"`, `&lt;b&gt;`, `data-copy="true"`} {
		if !strings.Contains(body, want) {
			t.Fatalf("unknown-language fence lacks %q in %q", want, body)
		}
	}
	if strings.Contains(body, "<span") {
		t.Fatalf("unknown-language fence must carry no token spans: %q", body)
	}
}

// AYB-089: plain text and a language the bundle leaves out are never highlighted.
func TestUnlistedAndPlainLanguagesAreNotHighlighted(t *testing.T) {
	t.Parallel()
	for _, fence := range []string{"```text\nkeyword here\n```\n", "```ruby\nputs 1\n```\n"} {
		if body := renderedBody(fence); strings.Contains(body, "<span") {
			t.Fatalf("fence %q must not be highlighted: %q", fence, body)
		}
	}
}

// AYB-088: the sanitizer keeps the highlighter's token class on a span and removes every inline style and other class.
func TestSanitizerAllowsOnlyTokenSpanClasses(t *testing.T) {
	t.Parallel()
	got := corpus.SanitizeHTML(`<span class="tok-kn" style="color:red">package</span><span class="evil">x</span>`)
	if !strings.Contains(got, `<span class="tok-kn">package</span>`) {
		t.Fatalf("token span lost its class or kept its style: %q", got)
	}
	if strings.Contains(got, "style=") || strings.Contains(got, "evil") {
		t.Fatalf("sanitizer kept an inline style or a foreign class: %q", got)
	}
}

// AYB-123 (R2D-01): a single-line shell command highlights its command and flags like its multi-line siblings, instead
// of rendering single-colour. chroma's shell lexers leave a one-line command as one untyped run; the shell fallback
// names the command and its flags.
func TestSingleLineShellFenceWrapsCommandAndFlagsInSpans(t *testing.T) {
	t.Parallel()
	body := renderedBody("```bash\ngobuster dir -u http://testphp.vulnweb.com -w /usr/share/wordlists/dirb/common.txt\n```\n")
	for _, want := range []string{`<span class="tok-nf">gobuster</span>`, `<span class="tok-na">-u</span>`, `<span class="tok-na">-w</span>`} {
		if !strings.Contains(body, want) {
			t.Fatalf("single-line bash fence lacks %q in %q", want, body)
		}
	}
	if got := visibleCodeText(body); got != "gobuster dir -u http://testphp.vulnweb.com -w /usr/share/wordlists/dirb/common.txt\n" {
		t.Fatalf("single-line bash fence lost its verbatim source: %q", got)
	}
}

// AYB-123 (R2D-01): a block the bundled and fallback lexers both leave flat keeps its escaped plain source.
func TestSingleLineShellFenceWithoutTokensStaysPlain(t *testing.T) {
	t.Parallel()
	body := renderedBody("```bash\n \n```\n")
	if strings.Contains(body, "<span") {
		t.Fatalf("blank bash fence must not be highlighted: %q", body)
	}
}

// visibleCodeText returns the text inside the first pre of a rendered body, with every tag removed and entities
// decoded, so a token-spanned block compares to its source as plain text.
func visibleCodeText(body string) string {
	start := strings.Index(body, "<pre")
	end := strings.Index(body, "</pre>")
	if start < 0 || end < start {
		return ""
	}
	inner := body[start:end]
	inner = inner[strings.Index(inner, ">")+1:]
	inner = regexp.MustCompile(`<[^>]*>`).ReplaceAllString(inner, "")
	return html.UnescapeString(inner)
}
