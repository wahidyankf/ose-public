package corpus

import (
	"fmt"
	"strings"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/renderer"
	"github.com/yuin/goldmark/util"
	"gopkg.in/yaml.v3"
)

// ParseFrontmatter decodes YAML frontmatter into metadata.
func ParseFrontmatter(front string) (map[string]any, error) {
	meta := map[string]any{}
	if strings.TrimSpace(front) == "" {
		return meta, nil
	}
	if err := yaml.Unmarshal([]byte(front), &meta); err != nil {
		return nil, fmt.Errorf("content: parse frontmatter: %w", err)
	}
	return meta, nil
}

// RenderMarkdown converts GFM Markdown to HTML. P2 fills shortcodes, TOC,
// and link rules; the base pipeline is real.
func RenderMarkdown(source string) string {
	converter := newConverter(true)
	var output strings.Builder
	// Every node renderer writes to the in-memory builder and returns no error, so Convert cannot fail here.
	_ = converter.Convert([]byte(source), &output) //nolint:errcheck // renderers write to an in-memory builder and return no error
	return output.String()
}

// SanitizeHTML removes executable markup while keeping authored content. The
// fenced-code markup from codeBlockRenderer is allowed through by codeBlockPolicy.
func SanitizeHTML(html string) string {
	return codeBlockPolicy().Sanitize(html)
}

// codeBlockExtension installs codeBlockRenderer on the Markdown converter.
type codeBlockExtension struct {
	highlight bool
}

// Extend registers the fenced-code renderer in place of goldmark's default one.
// goldmark registers node renderers from the highest priority down and keeps
// the last registration, so the lowest value wins: 1 beats the HTML renderer's 1000.
func (extension codeBlockExtension) Extend(m goldmark.Markdown) {
	m.Renderer().AddOptions(renderer.WithNodeRenderers(util.Prioritized(codeBlockRenderer(extension), 1)))
}
