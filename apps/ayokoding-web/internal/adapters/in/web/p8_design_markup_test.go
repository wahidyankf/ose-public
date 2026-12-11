package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// The P8T-18 design-fidelity markup (DWT-005, DWT-006, DWT-007). Each assertion reads the markup a browser acts on; the
// computed colours and sizes are checked in the browser layer. Behaviour: AYB-091, AYB-092, AYB-094.

// TestLandingPathBadgeCarriesTierHue (AYB-094): each path card's course-count badge names the card's hue, so the
// stylesheet can tint it as the old card's badge is tinted (DWT-005).
func TestLandingPathBadgeCarriesTierHue(t *testing.T) {
	t.Parallel()
	backend := coursepaths.LearningPath{ID: "careers/backend", Title: "Backend", Category: "careers", Arc: "interview-ready"}
	ai := coursepaths.LearningPath{
		ID: "careers/ai-engineer", Title: "AI Engineer", Category: "careers", Arc: "immediately-effective",
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), []coursepaths.LearningPath{backend, ai})).Handler()

	recorder := request(t, handler, http.MethodGet, "/en")
	if recorder.Code != http.StatusOK {
		t.Fatalf("en landing status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, hue := range []string{"honey", "teal"} {
		badge := regexp.MustCompile(`<span class="card-badge" data-hue-badge="` + hue + `"`)
		if !badge.MatchString(body) {
			t.Fatalf("landing path badge has no %s tier hue", hue)
		}
	}
}

// TestBenchmarkResetIsDisabledUntilAFilterIsSet (AYB-091): with no filter the reset control is the disabled span the
// old button is; once a tier is set it is the live link (DWT-007 c).
func TestBenchmarkResetIsDisabledUntilAFilterIsSet(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	bare := request(t, handler, http.MethodGet, "/htmx/benchmark?locale=en")
	if bare.Code != http.StatusOK {
		t.Fatalf("bare benchmark fragment status = %d, want 200", bare.Code)
	}
	disabled := regexp.MustCompile(`<span class="bench-reset[^"]*"[^>]*aria-disabled="true"[^>]*data-filter-reset`)
	if !disabled.MatchString(bare.Body.String()) {
		t.Fatal("the reset control must be a disabled span while no filter is set")
	}
	filtered := request(t, handler, http.MethodGet, "/htmx/benchmark?locale=en&tier=ultra")
	live := regexp.MustCompile(`<a\s+class="bench-reset"\s+href="/en/tools/ai-benchmark"\s+data-filter-reset`)
	if !live.MatchString(filtered.Body.String()) {
		t.Fatal("the reset control must be a live link once a filter is set")
	}
}

// TestBenchmarkTierHeadingsAndLimitedChipsCarryTheOldMarkup (AYB-092): each tier heading starts with its colour dot,
// and every limited-access chip carries the dashed class (DWT-007 d and f).
func TestBenchmarkTierHeadingsAndLimitedChipsCarryTheOldMarkup(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark")
	if recorder.Code != http.StatusOK {
		t.Fatalf("benchmark status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, tier := range []string{"ultra", "planning", "execution"} {
		heading := regexp.MustCompile(`<h3 id="ai-bench-tier-` + tier + `-heading">\s*<span class="bench-swatch bench-swatch-` + tier + `" aria-hidden="true"></span>`)
		if !heading.MatchString(body) {
			t.Fatalf("tier %s heading has no leading colour dot", tier)
		}
	}
	if !strings.Contains(body, `class="bench-chip bench-chip-limited"`) {
		t.Fatal("limited-access chips must carry the dashed class")
	}
	if strings.Contains(body, `class="bench-chip"`) && regexp.MustCompile(`class="bench-chip"\s*>\s*Limited access`).MatchString(body) {
		t.Fatal("a limited-access chip still has only the solid chip class")
	}
}
