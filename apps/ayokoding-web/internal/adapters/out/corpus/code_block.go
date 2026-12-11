package corpus

import (
	"bytes"
	"fmt"
	"regexp"
	"strings"
	"sync"

	"github.com/alecthomas/chroma/v2"
	chromahtml "github.com/alecthomas/chroma/v2/formatters/html"
	"github.com/alecthomas/chroma/v2/lexers"
	"github.com/alecthomas/chroma/v2/styles"
	"github.com/microcosm-cc/bluemonday"
	"github.com/yuin/goldmark/ast"
	"github.com/yuin/goldmark/renderer"
	"github.com/yuin/goldmark/util"
)

// highlightLanguages is the explicit bundled set: the fence languages the corpus uses most, with their common aliases,
// each mapped to the chroma lookup name of its lexer. Any other language, including "text", renders as escaped plain
// code with its label and copy control.
func highlightLanguages() map[string]string {
	return map[string]string{
		"batch": "batch", "bash": "bash", "c": "c", "c++": "c++", "caddy": "caddy", "clj": "clojure", "clojure": "clojure",
		"cmd": "cmd", "cpp": "cpp", "cs": "cs", "css": "css", "csharp": "csharp", "cucumber": "gherkin", "dart": "dart",
		"diff": "diff", "docker": "docker", "dockerfile": "dockerfile", "elixir": "elixir", "ex": "elixir",
		"fsharp": "fsharp", "gherkin": "gherkin", "go": "go", "golang": "go", "groovy": "groovy", "haskell": "haskell",
		"hcl": "hcl", "hs": "haskell", "html": "html", "ini": "ini", "java": "java", "javascript": "javascript", "js": "js",
		"json": "json", "json5": "json5", "jsonc": "jsonc", "kotlin": "kotlin", "kt": "kotlin", "lua": "lua",
		"make": "make", "makefile": "makefile", "markdown": "markdown", "md": "md", "nginx": "nginx",
		"powershell": "powershell", "properties": "properties", "ps1": "ps1", "py": "python", "python": "python",
		"rs": "rust", "rust": "rust", "scheme": "scheme", "sh": "sh", "shell": "shell", "sql": "sql",
		"terraform": "terraform", "toml": "toml", "ts": "ts", "tsx": "tsx", "typescript": "typescript", "wat": "wat",
		"xml": "xml", "yaml": "yaml", "yml": "yml",
	}
}

// tokenClassPrefix namespaces the highlighter's token classes, so the sanitiser and the stylesheet match one family.
const tokenClassPrefix = "tok-"

// codeBlockRenderer renders a fenced block the way the earlier TypeScript page does:
// a wrapper carrying a language label, a pre with data-language, and a copy control whose clipboard text is the
// verbatim source. A bundled language gets token spans; Mermaid becomes a div.mermaid hook that holds its source as the
// fallback; the browser diagram renderer replaces that source with the SVG.
type codeBlockRenderer struct {
	// highlight selects token spans for the bundled languages; without it every block is escaped plain text.
	highlight bool
}

// RegisterFuncs registers the fenced-code renderer with goldmark.
func (codeBlock codeBlockRenderer) RegisterFuncs(registerer renderer.NodeRendererFuncRegisterer) {
	registerer.Register(ast.KindFencedCodeBlock, codeBlock.renderFencedCode)
}

func (codeBlock codeBlockRenderer) renderFencedCode(writer util.BufWriter, source []byte, node ast.Node, entering bool) (ast.WalkStatus, error) {
	if !entering {
		return ast.WalkContinue, nil
	}
	block := node.(*ast.FencedCodeBlock) //nolint:errcheck,forcetypeassert // goldmark calls this renderer only for the node kind it registered
	rawLanguage := string(block.Language(source))
	language := string(util.EscapeHTML([]byte(rawLanguage)))
	if language == "mermaid" {
		_, _ = writer.WriteString(`<div class="mermaid"><pre><code>`)
		writeCodeLines(writer, source, block)
		_, _ = writer.WriteString("</code></pre></div>\n")
		return ast.WalkContinue, nil
	}
	_, _ = writer.WriteString("<div data-code-block>\n")
	if language != "" {
		_, _ = writer.WriteString("<div data-code-language-label>" + language + "</div>\n")
		_, _ = writer.WriteString(`<pre data-language="` + language + `"><code class="language-` + language + `">`)
	} else {
		_, _ = writer.WriteString("<pre><code>")
	}
	var lexer chroma.Lexer
	if codeBlock.highlight {
		lexer = highlightLexer(rawLanguage)
	}
	writeCodeBody(writer, source, block, lexer)
	_, _ = writer.WriteString("</code></pre>\n")
	_, _ = writer.WriteString(`<button type="button" data-copy="true" data-copy-label="Copy" data-copied-label="Copied" data-failed-label="Copy failed">Copy</button>` + "\n")
	_, _ = writer.WriteString("</div>\n")
	return ast.WalkContinue, nil
}

// shellFallbackLexer is the lexer a shell-family fence falls back to when its own lexer returns the whole block as one
// untyped run: chroma's shell lexers are line-oriented, so a single-line command tokenises to a lone Text token and the
// block renders single-colour. The fish lexer names the command and its flags, which the old page colours distinctly;
// the fence language, label, and copy control are unchanged, only the token spans.
func shellFallbackLexer() map[string]string {
	return map[string]string{"bash": "fish", "sh": "fish", "shell": "fish"}
}

// writeCodeBody writes the block's text: token spans when a bundled lexer is given, otherwise the escaped source lines.
// A tokenising failure falls back to the escaped lines, so the source is never lost. A shell-family block the bundled
// lexer leaves as one flat run is retried with the shell fallback lexer, so a one-line command highlights like its
// multi-line siblings.
func writeCodeBody(writer util.BufWriter, source []byte, block *ast.FencedCodeBlock, lexer chroma.Lexer) {
	if lexer != nil {
		text := blockText(source, block)
		highlighted, err := tokenSpans(lexer, text)
		if (err != nil || !strings.Contains(highlighted, "<span")) && shellFallbackLexer()[strings.ToLower(string(block.Language(source)))] != "" {
			if retry, ferr := tokenSpans(lexers.Get(shellFallbackLexer()[strings.ToLower(string(block.Language(source)))]), text); ferr == nil && strings.Contains(retry, "<span") {
				highlighted, err = retry, nil
			}
		}
		if err == nil {
			_, _ = writer.WriteString(highlighted)
			return
		}
	}
	writeCodeLines(writer, source, block)
}

// highlightLexer returns the bundled lexer for a fence language, or nil when the language is outside the bundled set.
func highlightLexer(language string) chroma.Lexer {
	name, ok := highlightLanguages()[strings.ToLower(language)]
	if !ok {
		return nil
	}
	return lexers.Get(name)
}

// tokenSpans tokenises the text and returns its token spans with no surrounding pre, because the renderer owns the pre.
// The formatter is built per call: chroma's formatter keeps a style cache that must not be shared across renders.
func tokenSpans(lexer chroma.Lexer, text string) (string, error) {
	iterator, err := chroma.Coalesce(lexer).Tokenise(nil, text)
	if err != nil {
		return "", fmt.Errorf("tokenise: %w", err)
	}
	formatter := chromahtml.New(
		chromahtml.WithClasses(true),
		chromahtml.ClassPrefix(tokenClassPrefix),
		chromahtml.PreventSurroundingPre(true),
	)
	// The writer is an in-memory buffer, whose writes cannot fail, so the formatter error is nil by construction.
	var highlighted bytes.Buffer
	_ = formatter.Format(&highlighted, styles.Fallback, iterator) //nolint:errcheck // writes go to an in-memory buffer, so Format cannot fail
	return highlighted.String(), nil
}

// blockText is the block's source lines joined, byte-for-byte.
func blockText(source []byte, block *ast.FencedCodeBlock) string {
	var text bytes.Buffer
	lines := block.Lines()
	for index := range lines.Len() {
		segment := lines.At(index)
		text.Write(segment.Value(source))
	}
	return text.String()
}

// writeCodeLines writes the block's source lines, HTML-escaped and byte-for-byte.
func writeCodeLines(writer util.BufWriter, source []byte, block *ast.FencedCodeBlock) {
	lines := block.Lines()
	for index := range lines.Len() {
		segment := lines.At(index)
		_, _ = writer.Write(util.EscapeHTML(segment.Value(source)))
	}
}

// sharedCodeBlockPolicy is the code-block policy, built once: its patterns are constant, and a policy built per page
// compiled them again for every page of the load.
//
//nolint:gochecknoglobals // built once and shared, as the comment above explains
var sharedCodeBlockPolicy = sync.OnceValue(newCodeBlockPolicy)

// codeBlockPolicy returns the shared code-block policy. A built policy is only read by Sanitize, so readers share it.
func codeBlockPolicy() *bluemonday.Policy {
	return sharedCodeBlockPolicy()
}

// newCodeBlockPolicy is the UGC policy plus the attributes codeBlockRenderer emits.
// Each added value is constrained so authored Markdown cannot inject markup. A span may carry only a token class of
// the highlighter's family, never an inline style.
func newCodeBlockPolicy() *bluemonday.Policy {
	policy := bluemonday.UGCPolicy()
	empty := regexp.MustCompile(`^$`)
	label := regexp.MustCompile(`^[A-Za-z ]{1,40}$`)
	language := regexp.MustCompile(`^[A-Za-z0-9_+.#-]{1,40}$`)
	policy.AllowAttrs("data-code-block").Matching(empty).OnElements("div")
	policy.AllowAttrs("data-code-language-label").Matching(empty).OnElements("div")
	policy.AllowAttrs("data-language").Matching(language).OnElements("pre")
	policy.AllowAttrs("type").Matching(regexp.MustCompile(`^button$`)).OnElements("button")
	policy.AllowAttrs("data-copy").Matching(regexp.MustCompile(`^true$`)).OnElements("button")
	policy.AllowAttrs("data-copy-label", "data-copied-label", "data-failed-label").Matching(label).OnElements("button")
	policy.AllowAttrs("class").Matching(regexp.MustCompile(`^tok-[a-z]{1,3}[0-9]?$`)).OnElements("span")
	policy.AllowElements("button")
	return policy
}
