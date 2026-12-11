package corpus_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// A course overview is served at its own overview route, and a nested overview keeps its own route.
func TestRenderPageCourseOverviewLinkTargetsTheOverviewRoute(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("[Other course](../../other/overview.md)\n", lessonContext()).HTML
	if !strings.Contains(body, `href="/en/learn/courses/other/overview"`) {
		t.Fatalf("course overview link does not target the course route: %q", body)
	}
}

func TestRenderPageNestedOverviewLinkKeepsItsOwnRoute(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("[Capstone](./capstone/overview.md)\n", lessonContext()).HTML
	if !strings.Contains(body, `href="/en/learn/courses/web/learning/capstone/overview"`) {
		t.Fatalf("nested overview link lost its route: %q", body)
	}
}
