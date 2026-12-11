package corpus

import (
	"bufio"
	"bytes"
	"errors"
	"strings"
	"testing"

	"github.com/alecthomas/chroma/v2"
	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/ast"
	"github.com/yuin/goldmark/text"
	"github.com/yuin/goldmark/util"
)

// untokenisable is a bundled lexer whose tokeniser fails, as a lexer whose rules do not compile would.
type untokenisable struct{ chroma.Lexer }

func (untokenisable) Tokenise(*chroma.TokeniseOptions, string) (chroma.Iterator, error) {
	return nil, errors.New("rules failed to compile")
}

// fencedBlockOf parses one fenced block and returns it with its source.
func fencedBlockOf(t *testing.T, source string) (*ast.FencedCodeBlock, []byte) {
	t.Helper()
	src := []byte(source)
	document := goldmark.DefaultParser().Parse(text.NewReader(src))
	block, ok := document.FirstChild().(*ast.FencedCodeBlock)
	if !ok {
		t.Fatalf("source %q does not open with a fenced block", source)
	}
	return block, src
}

// AYB-088: a block the bundled lexer cannot tokenise keeps its escaped source instead of losing it.
func TestCodeBodyFallsBackToEscapedSourceWhenTokenisingFails(t *testing.T) {
	t.Parallel()
	block, src := fencedBlockOf(t, "```go\npackage <main>\n```\n")
	var out bytes.Buffer
	writer := bufio.NewWriter(&out)
	writeCodeBody(writer, src, block, untokenisable{})
	if err := writer.Flush(); err != nil {
		t.Fatalf("flush: %v", err)
	}
	if got, want := out.String(), "package &lt;main&gt;\n"; got != want {
		t.Fatalf("fallback body = %q, want %q", got, want)
	}
	if strings.Contains(out.String(), "<span") {
		t.Fatalf("fallback body must carry no token spans: %q", out.String())
	}
}

var _ util.BufWriter = (*bufio.Writer)(nil)
