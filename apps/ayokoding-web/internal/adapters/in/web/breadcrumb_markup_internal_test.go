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
	var (
		stack     = make([]string, 0, 8)
		items     []renderedCrumb
		item      *renderedCrumb
		text      strings.Builder
		listStart int
		listEnd   int
		found     bool
	)
	for {
		if tokens.Next() == html.ErrorToken {
			if !errors.Is(tokens.Err(), io.EOF) {
				t.Fatalf("tokenizing the page: %v", tokens.Err())
			}
			break
		}
		tok := tokens.Token()
		if !found {
			if tok.Type == html.StartTagToken && tok.Data == "nav" {
				if _, ok := tokenAttr(tok, "data-breadcrumbs"); ok {
					found = true
					stack = append(stack, "nav")
				}
			}
			continue
		}
		switch tok.Type {
		case html.ErrorToken, html.CommentToken, html.DoctypeToken:
			// Nothing in the breadcrumb markup to check.
		case html.TextToken:
			if stackTop(stack) == "ol" && strings.TrimSpace(tok.Data) != "" {
				t.Errorf("text %q sits directly in <ol>, want only <li> children", tok.Data)
			}
			if item != nil {
				text.WriteString(tok.Data)
			}
		case html.StartTagToken, html.SelfClosingTagToken:
			if stackTop(stack) == "ol" && tok.Data != "li" {
				t.Errorf("<ol> has direct child <%s>, want only <li>", tok.Data)
			}
			if tok.Data == "li" {
				listStart++
				_, middle := tokenAttr(tok, "data-crumb-middle")
				_, ellipsis := tokenAttr(tok, "data-crumb-ellipsis")
				item = &renderedCrumb{Middle: middle, Ellipsis: ellipsis}
				text.Reset()
			} else if item != nil {
				if value, _ := tokenAttr(tok, "aria-current"); value == "page" {
					item.Current = true
				}
			}
			if tok.Type == html.StartTagToken {
				stack = append(stack, tok.Data)
			}
		case html.EndTagToken:
			if tok.Data == "li" {
				listEnd++
			}
			if len(stack) == 0 || stackTop(stack) != tok.Data {
				t.Errorf("unmatched end tag </%s> in the breadcrumb nav, open element is <%s>", tok.Data, stackTop(stack))
				continue
			}
			stack = stack[:len(stack)-1]
			if tok.Data == "li" && item != nil {
				if !item.Ellipsis {
					item.Text = strings.Join(strings.Fields(text.String()), " ")
				}
				items = append(items, *item)
				item = nil
			}
			if len(stack) == 0 {
				if listStart != listEnd {
					t.Errorf("breadcrumb nav has %d <li> start tags and %d </li> end tags, want them equal", listStart, listEnd)
				}
				return items
			}
		}
	}
	t.Fatalf("the page has no closed breadcrumb nav (data-breadcrumbs)")
	return nil
}

// TestBreadcrumbNavIsWellFormedAndListsEachCrumbOnce renders real pages through the server handler, one per trail shape:
// a deep lesson trail with the ellipsis, a two-crumb browse page, a path-context lesson, and the same deep and two-crumb
// shapes in the id locale. Each breadcrumb list must be well formed and list every crumb once, in order.
func TestBreadcrumbNavIsWellFormedAndListsEachCrumbOnce(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	cases := []struct {
		name   string
		target string
		want   []renderedCrumb
	}{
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
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			got := readBreadcrumbNav(t, getDocument(t, server, tc.target))
			if !reflect.DeepEqual(got, tc.want) {
				t.Errorf("GET %s breadcrumbs = %+v, want %+v", tc.target, got, tc.want)
			}
		})
	}
}
