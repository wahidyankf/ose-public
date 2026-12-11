package web

import (
	"errors"
	"io"
	"reflect"
	"strings"
	"testing"

	"golang.org/x/net/html"
)

// renderedCrumb is one item of a breadcrumb list, as its markup spells it, in document order. Text is the visible
// label of a crumb; the ellipsis item has no label of its own.
type renderedCrumb struct {
	Text     string
	Middle   bool
	Ellipsis bool
	Current  bool
}

// tokenAttr returns the value of the named attribute of a token, and whether the attribute is present.
func tokenAttr(tok html.Token, name string) (string, bool) {
	for _, attr := range tok.Attr {
		if attr.Key == name {
			return attr.Val, true
		}
	}
	return "", false
}

// stackTop returns the innermost open element name, or "" when no element is open.
func stackTop(stack []string) string {
	if len(stack) == 0 {
		return ""
	}
	return stack[len(stack)-1]
}

// readBreadcrumbNav tokenizes a page and reads its breadcrumb navigation with a strict tag-balance check. The tokenizer,
// not html.Parse, is used because the parser silently drops a stray end tag, which would hide the defect. Every end tag
// must close the innermost open element, only <li> may be a direct child of the <ol>, and the <li> start and end tags
// must pair up. Each <li> is read once, as one crumb.
func readBreadcrumbNav(t *testing.T, body string) []renderedCrumb {
	t.Helper()
	tokens := html.NewTokenizer(strings.NewReader(body))
	reader := crumbReader{t: t, stack: make([]string, 0, 8)}
	found := false
	for {
		if tokens.Next() == html.ErrorToken {
			if !errors.Is(tokens.Err(), io.EOF) {
				t.Fatalf("tokenizing the page: %v", tokens.Err())
			}
			break
		}
		tok := tokens.Token()
		if !found {
			found = reader.opensNav(tok)
			continue
		}
		if items, closed := reader.read(tok); closed {
			return items
		}
	}
	t.Fatalf("the page has no closed breadcrumb nav (data-breadcrumbs)")
	return nil
}

// crumbReader holds the state of one breadcrumb nav read: the open elements, the crumbs read so far, the crumb being
// read and its text, and the <li> start and end tag counts.
type crumbReader struct {
	t         *testing.T
	stack     []string
	items     []renderedCrumb
	item      *renderedCrumb
	text      strings.Builder
	listStart int
	listEnd   int
}

// opensNav reports whether tok opens the breadcrumb nav, and opens it.
func (r *crumbReader) opensNav(tok html.Token) bool {
	if tok.Type != html.StartTagToken || tok.Data != "nav" {
		return false
	}
	if _, ok := tokenAttr(tok, "data-breadcrumbs"); !ok {
		return false
	}
	r.stack = append(r.stack, "nav")
	return true
}

// read checks one token inside the nav. It returns the crumbs once the nav closes.
func (r *crumbReader) read(tok html.Token) ([]renderedCrumb, bool) {
	switch tok.Type {
	case html.ErrorToken, html.CommentToken, html.DoctypeToken:
		// Nothing in the breadcrumb markup to check.
	case html.TextToken:
		r.readText(tok)
	case html.StartTagToken, html.SelfClosingTagToken:
		r.readStart(tok)
	case html.EndTagToken:
		return r.readEnd(tok)
	}
	return nil, false
}

func (r *crumbReader) readText(tok html.Token) {
	if stackTop(r.stack) == "ol" && strings.TrimSpace(tok.Data) != "" {
		r.t.Errorf("text %q sits directly in <ol>, want only <li> children", tok.Data)
	}
	if r.item != nil {
		r.text.WriteString(tok.Data)
	}
}

func (r *crumbReader) readStart(tok html.Token) {
	if stackTop(r.stack) == "ol" && tok.Data != "li" {
		r.t.Errorf("<ol> has direct child <%s>, want only <li>", tok.Data)
	}
	if tok.Data == "li" {
		r.listStart++
		_, middle := tokenAttr(tok, "data-crumb-middle")
		_, ellipsis := tokenAttr(tok, "data-crumb-ellipsis")
		r.item = &renderedCrumb{Middle: middle, Ellipsis: ellipsis}
		r.text.Reset()
	} else if r.item != nil {
		if value, _ := tokenAttr(tok, "aria-current"); value == "page" {
			r.item.Current = true
		}
	}
	if tok.Type == html.StartTagToken {
		r.stack = append(r.stack, tok.Data)
	}
}

func (r *crumbReader) readEnd(tok html.Token) ([]renderedCrumb, bool) {
	if tok.Data == "li" {
		r.listEnd++
	}
	if len(r.stack) == 0 || stackTop(r.stack) != tok.Data {
		r.t.Errorf("unmatched end tag </%s> in the breadcrumb nav, open element is <%s>", tok.Data, stackTop(r.stack))
		return nil, false
	}
	r.stack = r.stack[:len(r.stack)-1]
	if tok.Data == "li" && r.item != nil {
		if !r.item.Ellipsis {
			r.item.Text = strings.Join(strings.Fields(r.text.String()), " ")
		}
		r.items = append(r.items, *r.item)
		r.item = nil
	}
	if len(r.stack) > 0 {
		return nil, false
	}
	if r.listStart != r.listEnd {
		r.t.Errorf("breadcrumb nav has %d <li> start tags and %d </li> end tags, want them equal", r.listStart, r.listEnd)
	}
	return r.items, true
}

// TestBreadcrumbNavIsWellFormedAndListsEachCrumbOnce renders real pages through the server handler, one per trail shape:
// a deep lesson trail with the ellipsis, a two-crumb browse page, a path-context lesson, and the same deep and two-crumb
// shapes in the id locale. Each breadcrumb list must be well formed and list every crumb once, in order.
func TestBreadcrumbNavIsWellFormedAndListsEachCrumbOnce(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	for _, tc := range breadcrumbTrailCases() {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			got := readBreadcrumbNav(t, getDocument(t, server, tc.target))
			if !reflect.DeepEqual(got, tc.want) {
				t.Errorf("GET %s breadcrumbs = %+v, want %+v", tc.target, got, tc.want)
			}
		})
	}
}

// breadcrumbTrailCase is one trail shape: the page to render and the crumbs its breadcrumb nav must list.
type breadcrumbTrailCase struct {
	name   string
	target string
	want   []renderedCrumb
}

// breadcrumbTrailCases are the trail shapes in both locales.
func breadcrumbTrailCases() []breadcrumbTrailCase {
	return []breadcrumbTrailCase{
		{
			name:   "deep lesson trail",
			target: "/en/learn/courses/go-basics/learning/hello-world",
			want: []renderedCrumb{
				{Text: "Home"},
				{Ellipsis: true},
				{Text: "Browse", Middle: true},
				{Text: "Learn", Middle: true},
				{Text: "Courses", Middle: true},
				{Text: "Go basics", Middle: true},
				{Text: "Learning"},
			},
		},
		{
			name:   "two-crumb browse page",
			target: "/en/browse",
			want: []renderedCrumb{
				{Text: "Home"},
				{Text: "Browse", Current: true},
			},
		},
		{
			name:   "path-context lesson",
			target: "/en/learn/courses/go-basics/learning/setup?path=backend-id",
			want: []renderedCrumb{
				{Text: "Home"},
				{Ellipsis: true},
				{Text: "Learn", Middle: true},
				{Text: "Backend", Middle: true},
				{Text: "Setup", Current: true},
			},
		},
		{
			name:   "id-locale deep lesson trail",
			target: "/id/learn/courses/go-basics/learning/hello-world",
			want: []renderedCrumb{
				{Text: "Beranda"},
				{Ellipsis: true},
				{Text: "Jelajahi", Middle: true},
				{Text: "Learn", Middle: true},
				{Text: "Courses", Middle: true},
				{Text: "Go basics", Middle: true},
				{Text: "Learning"},
			},
		},
		{
			name:   "id-locale two-crumb browse page",
			target: "/id/browse",
			want: []renderedCrumb{
				{Text: "Beranda"},
				{Text: "Jelajahi", Current: true},
			},
		},
	}
}
