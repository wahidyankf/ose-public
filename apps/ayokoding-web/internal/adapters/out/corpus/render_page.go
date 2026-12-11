package corpus

import (
	"regexp"
	"strings"
	"sync"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"

	"github.com/microcosm-cc/bluemonday"
	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/ast"
	"github.com/yuin/goldmark/extension"
	"github.com/yuin/goldmark/parser"
	"github.com/yuin/goldmark/text"
	"github.com/yuin/goldmark/util"
)

// The page transformers run in priority order, lowest first: links are rewritten before the outline is read.
const (
	linkRewriterPriority = 100
	outlinePriority      = 200
)

// RenderContext names the page a body renders for: its locale, its
// locale-relative content slug (the on-disk path without the .md extension),
// and whether the body is a section, whose relative links resolve from its own directory.
type RenderContext struct {
	Locale    string
	Slug      string
	IsSection bool
}

// RenderedBody is the sanitized body HTML of one page and its table of contents.
type RenderedBody struct {
	HTML string
	TOC  []content.Heading
}

// RenderPage runs the real page pipeline over one Markdown body, with the bundled languages highlighted: the Hugo
// shortcodes become component markup first, then the GFM Markdown is converted and sanitized.
func RenderPage(source string, context RenderContext) RenderedBody {
	return renderBody(source, context, true)
}

// renderBody runs the page pipeline over one body. highlight selects token spans for the bundled languages; without
// it every code block is escaped plain text. The text is the same either way, so the loader renders plain bodies and
// the reader's highlighted body is rendered from the same source on first use.
func renderBody(source string, context RenderContext, highlight bool) RenderedBody {
	links := &content.LinkContext{Locale: context.Locale, Slug: context.Slug, IsSection: context.IsSection}
	var toc []content.Heading
	converter := newConverter(
		highlight,
		util.Prioritized(linkRewriter{context: links}, linkRewriterPriority),
		util.Prioritized(outlineBuilder{toc: &toc}, outlinePriority),
	)
	var output strings.Builder
	// As in RenderMarkdown, every renderer writes to the in-memory builder and returns no error, so Convert cannot fail.
	_ = converter.Convert([]byte(content.TransformShortcodes(source)), &output) //nolint:errcheck // renderers write to an in-memory builder and return no error
	return RenderedBody{HTML: pagePolicy().Sanitize(output.String()), TOC: toc}
}

// outlineBuilder normalizes the body's heading levels, gives each h2 to h4 heading the stable id that ExtractTOC
// derives, and records the table of contents. The ids the page carries are the ids its table of contents links to.
type outlineBuilder struct {
	toc *[]content.Heading
}

// Transform rewrites the heading levels and ids of the document and stores its table of contents.
func (builder outlineBuilder) Transform(document *ast.Document, reader text.Reader, _ parser.Context) {
	source := reader.Source()
	var headings []*ast.Heading
	_ = ast.Walk(document, func(node ast.Node, entering bool) (ast.WalkStatus, error) { //nolint:errcheck // the walker returns no error
		if heading, ok := node.(*ast.Heading); ok && entering {
			headings = append(headings, heading)
		}
		return ast.WalkContinue, nil
	})
	levels := make([]int, len(headings))
	texts := make([]string, len(headings))
	for index, heading := range headings {
		levels[index] = heading.Level
		texts[index] = headingText(heading, source)
	}
	shifted := content.NormalizeHeadingLevels(levels)
	for index, heading := range headings {
		heading.Level = shifted[index]
	}
	entries := content.ExtractTOC(shifted, texts)
	next := 0
	for index, heading := range headings {
		if shifted[index] < 2 || shifted[index] > 4 || content.SlugifyHeading(texts[index]) == "" {
			continue
		}
		heading.SetAttributeString("id", entries[next].ID)
		next++
	}
	*builder.toc = entries
}

// headingText is the plain text of a heading: the text segments of its inline children, in order. Emphasis and code
// spans contribute their text, so the table of contents reads the way the heading reads.
func headingText(heading *ast.Heading, source []byte) string {
	var builder strings.Builder
	_ = ast.Walk(heading, func(node ast.Node, entering bool) (ast.WalkStatus, error) { //nolint:errcheck // the walker returns no error
		if text, ok := node.(*ast.Text); ok && entering {
			builder.Write(text.Segment.Value(source))
		}
		return ast.WalkContinue, nil
	})
	return builder.String()
}

// newConverter builds the GFM converter with the fenced-code and raw-block renderers, plus any AST transformers.
// highlight selects whether fenced code gets token spans.
func newConverter(highlight bool, transformers ...util.PrioritizedValue) goldmark.Markdown {
	return goldmark.New(
		goldmark.WithExtensions(extension.GFM, codeBlockExtension{highlight: highlight}, rawHTMLExtension{}, mathExtension{}),
		goldmark.WithParserOptions(parser.WithASTTransformers(transformers...)),
	)
}

// linkRewriter resolves every relative Markdown link in the body to its served route before rendering.
type linkRewriter struct {
	context *content.LinkContext
}

// Transform rewrites each link destination with ResolveContentHref, leaving absolute and asset links unchanged.
func (rewriter linkRewriter) Transform(document *ast.Document, _ text.Reader, _ parser.Context) {
	_ = ast.Walk(document, func(node ast.Node, entering bool) (ast.WalkStatus, error) { //nolint:errcheck // the walker returns no error
		if link, ok := node.(*ast.Link); ok && entering {
			link.Destination = []byte(content.ResolveContentHref(string(link.Destination), rewriter.context))
		}
		return ast.WalkContinue, nil
	})
}

// sharedPagePolicy is the page policy, built once for the same reason as sharedCodeBlockPolicy.
//
//nolint:gochecknoglobals // built once and shared, as sharedCodeBlockPolicy is
var sharedPagePolicy = sync.OnceValue(newPagePolicy)

// pagePolicy returns the shared page policy. A built policy is only read by Sanitize, so readers share it.
func pagePolicy() *bluemonday.Policy {
	return sharedPagePolicy()
}

// newPagePolicy is the fenced-code policy plus the shortcode component markers that TransformShortcodes emits.
// Each value is constrained so authored Markdown cannot inject markup.
func newPagePolicy() *bluemonday.Policy {
	policy := newCodeBlockPolicy()
	empty := regexp.MustCompile(`^$`)
	policy.AllowAttrs("data-callout").Matching(regexp.MustCompile(`^(warning|info|tip)$`)).OnElements("div")
	policy.AllowAttrs("data-tabs").Matching(regexp.MustCompile(`^[^<>"']{1,200}$`)).OnElements("div")
	policy.AllowAttrs("data-tab", "data-steps", "data-youtube-embed").Matching(empty).OnElements("div")
	// The YouTube embed admits one frame shape: a privacy-enhanced embed URL for a valid ID, the fixed title, the allow
	// list, full-screen permission, and lazy loading. A frame with any other source loses its src.
	policy.AllowAttrs("src").Matching(regexp.MustCompile(`^https://www\.youtube-nocookie\.com/embed/[A-Za-z0-9_-]{11}$`)).OnElements("iframe")
	policy.AllowAttrs("title").Matching(regexp.MustCompile(`^YouTube video$`)).OnElements("iframe")
	policy.AllowAttrs("allow").Matching(regexp.MustCompile(`^accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture$`)).OnElements("iframe")
	policy.AllowAttrs("allowfullscreen").Matching(empty).OnElements("iframe")
	policy.AllowAttrs("loading").Matching(regexp.MustCompile(`^lazy$`)).OnElements("iframe")
	policy.AllowAttrs("class").Matching(regexp.MustCompile(`^(mermaid|math-display)$`)).OnElements("div")
	policy.AllowAttrs("class").Matching(regexp.MustCompile(`^(math-inline|math-display)$`)).OnElements("span")
	// A task-list checkbox is the only input the pipeline produces: goldmark's task extension writes it inside a list
	// item, and raw HTML blocks reach the sanitiser only when they open with a shortcode or details marker.
	policy.AllowAttrs("type").Matching(regexp.MustCompile(`^checkbox$`)).OnElements("input")
	policy.AllowAttrs("checked", "disabled").Matching(empty).OnElements("input")
	return policy
}
