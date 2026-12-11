package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// outlineDeps is the fixture deps with a small content tree of the three page kinds the earlier TypeScript site's outline covers: a
// course lesson with a table of contents, a root plain page with a sibling, and a section with no table of contents.
func outlineDeps(t *testing.T) web.Deps {
	t.Helper()
	deps := web.SeedFixtureDeps("parity", web.CannedSources)
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", IsSection: true, Weight: 1},
		{
			Locale: "en", Course: "go-basics", Kind: "learning", Slug: "setup", Path: "learn/courses/go-basics/learning/setup",
			Title: "Setup", Weight: 1, BodyHTML: "<h2 id=\"steps\">Steps</h2><p>Go.</p>",
			TOC: []content.Heading{{Level: 2, ID: "steps", Text: "Steps"}},
		},
		{
			Locale: "en", Path: "about-ayokoding", Title: "About", Weight: 1,
			BodyHTML: "<h2 id=\"who\">Who</h2><p>About.</p>",
			TOC:      []content.Heading{{Level: 2, ID: "who", Text: "Who"}},
		},
		{Locale: "en", Path: "terms-and-conditions", Title: "Terms and Conditions", Weight: 2, BodyHTML: "<p>Terms.</p>"},
		{Locale: "en", Path: "notes", Title: "Notes", IsSection: true, Weight: 3, BodyHTML: "<p>Notes.</p>"},
	})
	return deps
}

// landmarkTag matches each landmark element in document order; the label is read from its attributes.
var (
	landmarkTag = regexp.MustCompile(`<(header|nav|main|aside|footer)\b([^>]*)>`)
	ariaLabel   = regexp.MustCompile(`aria-label="([^"]*)"`)
)

// landmarkOutline lists each exposed landmark as its element name and, when it has one, its accessible label. A
// landmark inside a hidden subtree, such as the closed phone sheet, is not exposed, so it is not listed.
func landmarkOutline(body string) []string {
	var outline []string
	for _, match := range landmarkTag.FindAllStringSubmatch(exposedMarkup(body), -1) {
		entry := match[1]
		if label := ariaLabel.FindStringSubmatch(match[2]); label != nil && label[1] != "" {
			entry += ":" + label[1]
		}
		outline = append(outline, entry)
	}
	return outline
}

func pageBody(t *testing.T, deps web.Deps, target string) string {
	t.Helper()
	handler := web.NewServer(web.Config{Port: 3102}, deps).Handler()
	recorder := request(t, handler, http.MethodGet, target)
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET %s status = %d, want 200", target, recorder.Code)
	}
	return recorder.Body.String()
}

// TestLandmarkOutlineMatchesTheOldAppForEachPageKind pins the landmark outline of the lesson, plain, and section
// pages to the earlier TypeScript site's order and labels (the harness Structure column). A page with no table of contents still has
// its empty table-of-contents column, as the old page does, and the closed mobile menu adds no landmark.
func TestLandmarkOutlineMatchesTheOldAppForEachPageKind(t *testing.T) {
	t.Parallel()
	deps := outlineDeps(t)
	cases := []struct {
		name   string
		target string
		want   []string
	}{
		{
			name:   "lesson with a table of contents in a course",
			target: "/en/learn/courses/go-basics/learning/setup",
			want: []string{
				"header", "nav:Primary", "main", "aside", "nav:Sidebar navigation", "nav:Breadcrumb",
				"nav:Lesson location", "nav:Page navigation", "aside", "nav:Table of contents", "footer", "nav:Footer",
			},
		},
		{
			name:   "plain page with a sibling and a table of contents",
			target: "/en/about-ayokoding",
			want: []string{
				"header", "nav:Primary", "main", "aside", "nav:Sidebar navigation", "nav:Breadcrumb",
				"nav:Page navigation", "aside", "nav:Table of contents", "footer", "nav:Footer",
			},
		},
		{
			name:   "section with no table of contents keeps its empty column",
			target: "/en/notes",
			want: []string{
				"header", "nav:Primary", "main", "aside", "nav:Sidebar navigation", "nav:Breadcrumb",
				"aside", "footer", "nav:Footer",
			},
		},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			t.Parallel()
			got := landmarkOutline(pageBody(t, deps, c.target))
			if strings.Join(got, " | ") != strings.Join(c.want, " | ") {
				t.Fatalf("landmarks of %s\n got: %q\nwant: %q", c.target, got, c.want)
			}
		})
	}
}

// TestPlainPagesPageThroughTheirSiblingsAndSectionsDoNot follows the earlier TypeScript site's computePrevNext: a root page links the
// neighbouring non-section pages of its level by weight, and a section has no previous or next link.
func TestPlainPagesPageThroughTheirSiblingsAndSectionsDoNot(t *testing.T) {
	t.Parallel()
	deps := outlineDeps(t)

	about := pageNavigation(pageBody(t, deps, "/en/about-ayokoding"))
	if !strings.Contains(about, `href="/en/terms-and-conditions"`) || !strings.Contains(about, "Terms and Conditions") {
		t.Fatal("about page must link its next sibling, terms and conditions, in its page navigation")
	}
	if strings.Contains(about, `class="page-nav-prev"`) {
		t.Fatal("about page is first in its level and must not link a previous page")
	}

	terms := pageNavigation(pageBody(t, deps, "/en/terms-and-conditions"))
	if !strings.Contains(terms, `href="/en/about-ayokoding"`) {
		t.Fatal("terms page must link its previous sibling, about, in its page navigation")
	}
	if strings.Contains(terms, `href="/en/notes"`) || strings.Contains(terms, `class="page-nav-next"`) {
		t.Fatal("terms page is last among the pages of its level and must not link a next page or the section")
	}

	notes := pageBody(t, deps, "/en/notes")
	if strings.Contains(notes, `aria-label="Page navigation"`) {
		t.Fatal("a section must render no page navigation")
	}
}

// pageNavigation returns the page navigation landmark of a body, or "" when the page renders none. The sidebar and the
// footer link other pages too, so the neighbour checks read this block alone.
func pageNavigation(body string) string {
	start := strings.Index(body, `<nav aria-label="Page navigation"`)
	if start < 0 {
		return ""
	}
	end := strings.Index(body[start:], "</nav>")
	if end < 0 {
		return body[start:]
	}
	return body[start : start+end]
}

// TestFooterListsTheAboutPageAndTheOpenSourceLine matches the old footer: its About column lists About AyoKoding
// before Terms and Conditions, its navigation is labelled Footer, and its copyright line names the open-source project.
func TestFooterListsTheAboutPageAndTheOpenSourceLine(t *testing.T) {
	t.Parallel()
	body := pageBody(t, outlineDeps(t), "/en/about-ayokoding")
	if !strings.Contains(body, `href="/en/about-ayokoding"`) || !strings.Contains(body, "About AyoKoding") {
		t.Fatal("the footer About column must link About AyoKoding")
	}
	if !strings.Contains(body, `<nav aria-label="Footer">`) {
		t.Fatal("the footer navigation must be labelled Footer, as the earlier TypeScript site labels it")
	}
	if !strings.Contains(body, "Open-Source Project") {
		t.Fatal("the footer copyright line must name the open-source project")
	}
}
