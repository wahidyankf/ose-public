package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCourseLandingStructureMatchesTheOldLanding proves the course landing's header and contents take the old
// landing's spacing, not the prose defaults. The box dump of both landings at 375 and 1280 (P6-Fix-Rest, course
// landing) found four causes: the lead paragraph kept the article paragraph margin, so the meta row sat 4 px low; the
// progress card was 66 px against the old 64 px because its border sat outside the 4 rem height; the paths list took
// the prose list margin and 28 px rows where the old pills sit in 20 px rows, so the paths block was 80 px against 48
// px; and the Course contents heading took the prose h2 margins (48 px above, 24 px below) where the old heading is
// mb-4 under the header's mb-8.
func TestCourseLandingStructureMatchesTheOldLanding(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, courseLandingDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	page := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics").Body.String()

	if strings.Contains(page, `data-course-lessons`) {
		t.Fatalf("the course landing must not render a separate lesson list; the old landing lists its contents only in the body")
	}
	if !strings.Contains(page, `<h2 class="course-contents-heading">Course contents</h2>`) {
		t.Fatalf("the Course contents heading must carry course-contents-heading so its margins are the old mb-4")
	}

	lead := cssBlock(t, css, "article.article-body p.course-lead")
	if !strings.Contains(lead, "margin: 0;") {
		t.Fatalf("the lead paragraph must drop the article paragraph margin like the old lead; rule: %s", lead)
	}

	progress := cssBlock(t, css, "article.article-body section.course-progress")
	if !strings.Contains(progress, "box-sizing: border-box;") {
		t.Fatalf("the progress card must keep its 4 rem height with the border inside, as the old h-16 box does; rule: %s", progress)
	}

	heading := cssBlock(t, css, "article.article-body h2.course-contents-heading")
	if !strings.Contains(heading, "margin: 0 0 1rem;") {
		t.Fatalf("the Course contents heading must take the old mb-4 with no top margin under the header; rule: %s", heading)
	}

	paths := cssBlock(t, css, "article.article-body .course-paths ul")
	if !strings.Contains(paths, "margin: 0;") {
		t.Fatalf("the paths list must drop the article list margin like the old pill row; rule: %s", paths)
	}

	if strings.Contains(page, "data-canonical-nav") {
		t.Fatalf("the course landing must not add a bottom navigation block below Last updated; the old landing has none, and the breadcrumb already links the catalog")
	}

	item := cssBlock(t, css, "article.article-body .course-paths li")
	if !strings.Contains(item, "height: 1.25rem;") || !strings.Contains(item, "margin: 0;") || !strings.Contains(item, "line-height: 1.25rem;") {
		t.Fatalf("a paths item must take the old text-sm 20 px line with no item margin; rule: %s", item)
	}
}

// TestCoursePathsBlockIsANavigationLandmark proves the paths block of a course that belongs to a path is a named
// navigation, as the old "This course is part of" block is. The new block was a plain section, so the course landing had
// one landmark less than the old one at 375 and at 768 and 1280. P6-Fix-Rest, course landing.
func TestCoursePathsBlockIsANavigationLandmark(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/courses/go-basics")
	if !strings.Contains(body, `<nav aria-label="This course is part of" class="course-paths">`) {
		t.Fatal("the course's paths block must be a named navigation landmark, as the old course page's block is")
	}
}
