package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// cssBlock returns the declarations of the first rule whose selector line is exactly selector, so a test can assert one
// rule's properties. It fails the test when the rule is missing.
func cssBlock(t *testing.T, css, selector string) string {
	t.Helper()
	start := strings.Index(css, "\n"+selector+" {")
	if start < 0 {
		t.Fatalf("stylesheet has no rule %q", selector)
	}
	block := css[start+1:]
	return block[:strings.Index(block, "\n}")]
}

// TestCourseHeaderLinksKeepTheirOwnColours proves the course header's start button and its path pills are not painted
// as article links. The article link rule (blue, underlined) has a higher specificity than the header rules, so the
// start label rendered blue on the blue button and the pills were underlined. The old course header keeps the button
// label near-white and the pills plain (P6-Fix-Rest, course landing 375 and 1280).
func TestCourseHeaderLinksKeepTheirOwnColours(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/assets/css/site.css")
	css := recorder.Body.String()

	start := cssBlock(t, css, "article.article-body a.course-start-link")
	for _, want := range []string{"color: var(--ayk-primary-fg);", "text-decoration: none;"} {
		if !strings.Contains(start, want) {
			t.Fatalf("course start button must override the article link colour with %q; rule: %s", want, start)
		}
	}

	pill := cssBlock(t, css, "article.article-body .course-paths a")
	for _, want := range []string{"color: inherit;", "text-decoration: none;"} {
		if !strings.Contains(pill, want) {
			t.Fatalf("course path pills must override the article link style with %q; rule: %s", want, pill)
		}
	}
}

// TestCourseHeaderPathListHasNoBullets proves the path pills list drops the article list's markers and indent. The
// article list rule sets the disc marker and left padding; the old header pills sit at the content edge, not indented.
func TestCourseHeaderPathListHasNoBullets(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	list := cssBlock(t, css, "article.article-body .course-paths ul")
	for _, want := range []string{"list-style: none;", "padding: 0;"} {
		if !strings.Contains(list, want) {
			t.Fatalf("course path list must drop the article list style with %q; rule: %s", want, list)
		}
	}
}

// TestCourseHeaderPathsLabelIsTheOldMutedLabel proves the paths block takes the old "This course is part of" block:
// text-sm in a block with mt-8, a semibold muted label at 14px with mb-2, and text-xs pills. The prose h2 rule (1.5rem,
// 2em margins) made the label a page heading, which is most of the course landing height gap at 375 and 1280.
func TestCourseHeaderPathsLabelIsTheOldMutedLabel(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, "article.article-body .course-paths")
	for _, want := range []string{"margin-top: 2rem;", "font-size: 0.875rem;"} {
		if !strings.Contains(block, want) {
			t.Fatalf("course paths block must take the old mt-8 text-sm with %q; rule: %s", want, block)
		}
	}

	label := cssBlock(t, css, "article.article-body .course-paths h2")
	for _, want := range []string{"font-size: 0.875rem;", "line-height: 1.25rem;", "font-weight: 600;", "margin: 0 0 0.5rem;", "color: var(--ayk-muted-fg);"} {
		if !strings.Contains(label, want) {
			t.Fatalf("course paths label must take the old semibold muted label with %q; rule: %s", want, label)
		}
	}

	pill := cssBlock(t, css, "article.article-body .course-paths a")
	for _, want := range []string{"font-size: 0.75rem;", "line-height: 1rem;"} {
		if !strings.Contains(pill, want) {
			t.Fatalf("course path pills must be the old text-xs with %q; rule: %s", want, pill)
		}
	}
}

// TestCourseProgressBlockIsTheOldSummaryBox proves the course progress block takes the old CourseProgressSummary box: a
// bordered 4rem column with a status row, a 2px bar, and the storage line (P6L-03, D42).
func TestCourseProgressBlockIsTheOldSummaryBox(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, "article.article-body section.course-progress")
	for _, want := range []string{"margin-top: 1rem;", "display: flex;", "height: 4rem;", "border: 1px solid var(--ayk-border);"} {
		if !strings.Contains(block, want) {
			t.Fatalf("course progress block must take the old summary box with %q; rule: %s", want, block)
		}
	}
}

// TestCourseLessonListHasNoCardFrame proves the course landing's lesson list takes no card frame, as the old landing's
// contents take none (P6L-03, D42).
func TestCourseLessonListHasNoCardFrame(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, "article.article-body section[data-course-lessons]")
	for _, want := range []string{"background: none;", "border: 0;", "padding: 0;", "margin: 0;"} {
		if !strings.Contains(block, want) {
			t.Fatalf("course lesson list must drop the card frame with %q; rule: %s", want, block)
		}
	}
}
