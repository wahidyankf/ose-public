package web_test

import (
	"net/http"
	"regexp"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// TestLandingPathCardHeadingAndHueBar locks the landing path cards after P6-Fix-Shell: each card's name is an h3
// heading, and the card carries its arc's hue bar (the earlier TypeScript site's accent, decorative and paired with the name).
func TestLandingPathCardHeadingAndHueBar(t *testing.T) {
	t.Parallel()
	backend := coursepaths.LearningPath{ID: "careers/backend", Title: "Backend", Category: "careers", Arc: "interview-ready"}
	ai := coursepaths.LearningPath{
		ID: "careers/ai-engineer", Title: "AI Engineer", Category: "careers", Arc: "immediately-effective",
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), []coursepaths.LearningPath{backend, ai})).Handler()

	recorder := request(t, handler, "/en")
	if recorder.Code != http.StatusOK {
		t.Fatalf("en landing status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	cards := map[string]struct{ name, hue string }{
		"careers/backend":     {name: "Backend", hue: "honey"},
		"careers/ai-engineer": {name: "AI Engineer", hue: "teal"},
	}
	for cardID, card := range cards {
		heading := regexp.MustCompile(`<h3[^>]*>\s*` + regexp.QuoteMeta(card.name) + `\s*</h3>`)
		if !heading.MatchString(body) {
			t.Fatalf("path card %q has no h3 heading %q", cardID, card.name)
		}
		bar := `data-landing-path="` + cardID + `"`
		if !regexp.MustCompile(bar + `[^>]*>`).MatchString(body) {
			t.Fatalf("path card %q is not rendered", cardID)
		}
		hueBar := regexp.MustCompile(`data-hue-bar="` + card.hue + `"`)
		if !hueBar.MatchString(body) {
			t.Fatalf("path card %q has no %s hue bar", cardID, card.hue)
		}
	}
}
