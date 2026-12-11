package corpus_test

import (
	"html/template"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

func TestParseFrontmatterEmptyAndInvalid(t *testing.T) {
	t.Parallel()
	meta, err := corpus.ParseFrontmatter("")
	if err != nil || len(meta) != 0 {
		t.Fatalf("empty frontmatter = %v, %v; want empty map", meta, err)
	}
	if _, err := corpus.ParseFrontmatter(":\tbad"); err == nil {
		t.Fatal("invalid YAML must fail")
	}
}

func TestParseFrontmatter(t *testing.T) {
	t.Parallel()
	meta, err := corpus.ParseFrontmatter("title: Hello\nweight: 2\n")
	if err != nil {
		t.Fatalf("ParseFrontmatter: %v", err)
	}
	if meta["title"] != "Hello" {
		t.Fatalf("title = %v, want Hello", meta["title"])
	}
}

func TestRenderMarkdownKeepsStructure(t *testing.T) {
	t.Parallel()
	html := corpus.RenderMarkdown("# Title\n\nParagraph with **bold**.\n")
	if !strings.Contains(html, "Paragraph") || !strings.Contains(html, "<strong>") {
		t.Fatalf("rendered html = %q, want paragraph and bold", html)
	}
}

func TestSanitizeRemovesEventHandlers(t *testing.T) {
	t.Parallel()
	clean := corpus.SanitizeHTML(`<p onclick="evil()">Hi</p><script>alert(1)</script>`)
	if strings.Contains(clean, "onclick") || strings.Contains(clean, "<script>") {
		t.Fatalf("sanitized html = %q, want handlers and scripts removed", clean)
	}
	if !strings.Contains(clean, "Hi") {
		t.Fatalf("sanitized html = %q, want authored text kept", clean)
	}
}

func TestTransformShortcodesNeverEmitsTemplateDirectives(t *testing.T) {
	t.Parallel()
	for _, source := range []string{
		"{{.Shell}}",
		"{{< callout type=\"info\" >}}\n{{.X}}\n{{< /callout >}}",
		"{{template \"x\"}} {{if .Y}}hi{{end}}",
	} {
		got := content.TransformShortcodes(source)
		for _, directive := range []string{"{{define", "{{template", "{{if", "{{range", "{{end}}"} {
			if strings.Contains(source, directive) {
				continue
			}
			if strings.Contains(got, directive) {
				t.Fatalf("transform of %q emits %q", source, directive)
			}
		}
	}
	rendered := corpus.RenderMarkdown("{{.Shell}}")
	page := template.Must(template.New("page").Parse(`<article>{{.Body}}</article>`))
	var output strings.Builder
	if err := page.Execute(&output, map[string]any{"Body": template.HTML(rendered)}); err != nil { //nolint:gosec // the rendered body is the sanitized output under test
		t.Fatalf("outer template: %v", err)
	}
	if !strings.Contains(output.String(), "{{.Shell}}") {
		t.Fatalf("markdown braces must survive as text, got %q", output.String())
	}
}
