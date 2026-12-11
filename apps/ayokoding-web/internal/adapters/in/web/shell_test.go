package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestHTMLResponsesRevalidate locks the production caching table for pages and discovery documents: each revalidates
// with a strong validator, and only the missing page is stored as no-store.
func TestHTMLResponsesRevalidate(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, target := range []string{
		"/en",
		"/en/learn/courses/go-basics/learning/hello-world",
		"/en/search?q=hello",
		"/sitemap.xml",
		"/feed.xml",
		"/robots.txt",
	} {
		recorder := request(t, handler, http.MethodGet, target)
		if got := recorder.Header().Get("Cache-Control"); got != "public, max-age=0, must-revalidate" {
			t.Fatalf("GET %s Cache-Control = %q, want public, max-age=0, must-revalidate", target, got)
		}
	}
	missing := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/nope")
	if got := missing.Header().Get("Cache-Control"); got != "no-store" {
		t.Fatalf("missing page Cache-Control = %q, want no-store", got)
	}
}

// TestRedirectsCacheOneHour applies the redirect rule of the production caching table to the 308s of the old URLs.
func TestRedirectsCacheOneHour(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, target := range []string{"/", "/EN?from=local", "/en/old-guide?from=local"} {
		recorder := request(t, handler, http.MethodGet, target)
		if recorder.Code != http.StatusPermanentRedirect {
			t.Fatalf("GET %s status = %d, want 308", target, recorder.Code)
		}
		if got := recorder.Header().Get("Cache-Control"); got != "public, max-age=3600" {
			t.Fatalf("GET %s Cache-Control = %q, want public, max-age=3600", target, got)
		}
	}
}

// TestNotFoundHidesSourcePaths locks the privacy contract: the localized
// missing-page experience never discloses filesystem locations, handler
// internals, or listener addresses.
func TestNotFoundHidesSourcePaths(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, target := range []string{
		"/en/learn/courses/go-basics/learning/nope",
		"/id/learn/go-basics/nope",
		"/en/definitely-missing",
		"/robots-missing.txt",
	} {
		recorder := request(t, handler, http.MethodGet, target)
		if recorder.Code != http.StatusNotFound {
			t.Fatalf("GET %s status = %d, want 404", target, recorder.Code)
		}
		for _, secret := range []string{"internal/", ".go:", "/home/", "127.0.0.1", "AYOKODING_WEB_"} {
			if strings.Contains(recorder.Body.String(), secret) {
				t.Fatalf("GET %s 404 body discloses %q", target, secret)
			}
		}
	}
}

// TestShellServesBothLocalesWithChrome locks AC-02 shell markers behind the
// route language: document language, header/footer/primary controls, skip
// link, focus indicator, viewport, responsive nav, theme hook, sidebar width,
// and the locale switch.
func TestShellServesBothLocalesWithChrome(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, locale := range []string{"en", "id"} {
		recorder := request(t, handler, http.MethodGet, "/"+locale)
		if recorder.Code != http.StatusOK {
			t.Fatalf("/%s status = %d, want 200", locale, recorder.Code)
		}
		body := recorder.Body.String()
		for _, marker := range []string{
			`lang="` + locale + `"`,
			`data-shell="header"`,
			`data-shell="footer"`,
			`<nav aria-label="Primary">`,
			`href="#main"`,
			`id="main"`,
			`:focus-visible`,
			`name="viewport"`,
			`data-nav="mobile"`,
			`data-theme`,
			`--sidebar-width: 240px`,
			`data-locale-switch`,
			`data-locale-active`,
			`data-search-dialog`,
			`data-search-input`,
			`progress.js`,
		} {
			if !strings.Contains(body, marker) {
				t.Fatalf("/%s shell misses %q", locale, marker)
			}
		}
		if got := recorder.Header().Get("Content-Type"); got != "text/html; charset=utf-8" {
			t.Fatalf("/%s Content-Type = %q, want text/html", locale, got)
		}
	}
}

// TestConfigRejectsInvalidFixtureEnv locks the launcher contract: an unknown
// fixture through the environment fails instead of booting a fallback.
func TestConfigRejectsInvalidFixtureEnv(t *testing.T) {
	t.Parallel()
	if _, err := resolve(nil, map[string]string{"AYOKODING_WEB_FIXTURE": "nope"}); err == nil {
		t.Fatal("unknown AYOKODING_WEB_FIXTURE must fail")
	}
}

// TestHeaderSearchShowsItsShortcutHintFromLargeScreens proves the header search control carries the shortcut hint the
// old search button shows from the large breakpoint (P6-Fix-Rest, the locale menu crop of P6S-02 overlaps it).
func TestHeaderSearchShowsItsShortcutHintFromLargeScreens(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en").Body.String()
	for _, marker := range []string{`data-search-opener`, `data-search-hint`, "⌘K"} {
		if !strings.Contains(body, marker) {
			t.Fatalf("header search misses %q", marker)
		}
	}
}

// searchHintRulePattern captures the body of the base search hint rule, the rule that sets the hint's box and font.
var searchHintRulePattern = regexp.MustCompile(`(?s)\n\[data-search-hint\] \{(.*?)\n\}`)

// TestHeaderSearchHintMatchesTheOldKeyboardHint proves the header ⌘K hint has the old kbd box: a 16px line with its
// 1px border (18px outside), and the monospace face of the old font-mono class (P6C-09, header hint size).
func TestHeaderSearchHintMatchesTheOldKeyboardHint(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/assets/css/site.css")
	match := searchHintRulePattern.FindStringSubmatch(recorder.Body.String())
	if match == nil {
		t.Fatalf("stylesheet has no base [data-search-hint] rule")
	}
	for _, marker := range []string{"height: 1rem;", "font-family: ui-monospace"} {
		if !strings.Contains(match[1], marker) {
			t.Fatalf("[data-search-hint] rule misses %q; rule: %s", marker, match[1])
		}
	}
}

// TestSearchDialogShowsTheOldSearchIconBeforeItsInput proves the search dialog's input row starts with the search icon
// the old command input renders: a 16px icon at half opacity, before the input (P6C-09, the dialog frame and input row).
func TestSearchDialogShowsTheOldSearchIconBeforeItsInput(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en").Body.String()
	icon := strings.Index(body, `data-search-icon`)
	input := strings.Index(body, `data-search-shortcut`)
	if icon < 0 || input < 0 || icon > input {
		t.Fatalf("search dialog must show data-search-icon before its input; icon at %d, input at %d", icon, input)
	}
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	for _, marker := range []string{`div[data-search-card] [data-search-icon]`, "opacity: 0.5"} {
		if !strings.Contains(css, marker) {
			t.Fatalf("stylesheet misses the search icon marker %q", marker)
		}
	}
}

// TestSearchDialogMatchesTheOldCommandPalette proves the search dialog has the old command palette's parts (P6C-09,
// search dialog open): the localised placeholder, the sr-only "Command Palette" heading, a Close control, and the
// popover white card the old Command root paints (bg-popover, #ffffff), not the warm page background.
func TestSearchDialogMatchesTheOldCommandPalette(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	cases := map[string][]string{
		"/en": {`placeholder='Search...'`, `>Command Palette</h2>`, `data-search-close`, `aria-label="Close"`},
		"/id": {`placeholder='Cari...'`, `>Command Palette</h2>`, `data-search-close`, `aria-label="Close"`},
	}
	for path, markers := range cases {
		body := request(t, handler, http.MethodGet, path).Body.String()
		for _, marker := range markers {
			if !strings.Contains(body, marker) {
				t.Fatalf("%s search dialog misses %q", path, marker)
			}
		}
	}
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	start := strings.Index(css, "\ndiv[data-search-card] {")
	if start < 0 {
		t.Fatalf("stylesheet has no base div[data-search-card] rule")
	}
	rule := css[start:]
	rule = rule[:strings.Index(rule, "\n}")]
	if !strings.Contains(rule, "background: #ffffff;") {
		t.Fatalf("search card must paint the popover white #ffffff; rule: %s", rule)
	}
	// The dark card measures rgb(2 8 23) in the old capture (the shadcn dark background), so the dark override keeps it.
	darkStart := strings.Index(css, "[data-theme=\"dark\"] div[data-search-card] {")
	if darkStart < 0 {
		t.Fatalf("stylesheet has no dark div[data-search-card] rule")
	}
	darkRule := css[darkStart:]
	darkRule = darkRule[:strings.Index(darkRule, "\n}")]
	if !strings.Contains(darkRule, "background: #020817;") {
		t.Fatalf("dark search card must paint rgb(2 8 23) #020817; rule: %s", darkRule)
	}
	// The empty copy is the old CommandEmpty (py-6, one line): 24px above and below, with no paragraph margin.
	emptyStart := strings.Index(css, "\ndiv[data-search-card] [data-search-empty] {")
	if emptyStart < 0 {
		t.Fatalf("stylesheet has no div[data-search-card] [data-search-empty] rule")
	}
	emptyRule := css[emptyStart:]
	emptyRule = emptyRule[:strings.Index(emptyRule, "\n}")]
	if !strings.Contains(emptyRule, "margin: 0;") {
		t.Fatalf("empty search copy must drop the paragraph margin; rule: %s", emptyRule)
	}
	// The input row is the old h-12 wrapper with its border inside the 48px height (border-box), so the card is 66px.
	formStart := strings.Index(css, "\ndiv[data-search-card] form {")
	if formStart < 0 {
		t.Fatalf("stylesheet has no div[data-search-card] form rule")
	}
	formRule := css[formStart:]
	formRule = formRule[:strings.Index(formRule, "\n}")]
	if !strings.Contains(formRule, "box-sizing: border-box;") {
		t.Fatalf("search input row must size its border inside 3rem; rule: %s", formRule)
	}
}

// TestHeaderSearchKeepsItsDarkThemeColours proves the header search control takes the old dark colours, so its
// light-theme fill does not show on a dark page (the locale menu crop reads the pill's bottom edge, P6S-02).
func TestHeaderSearchKeepsItsDarkThemeColours(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/assets/css/site.css")
	for _, marker := range []string{`[data-theme="dark"] [data-shell="header"] [data-search-opener]`, "rgb(30 41 59)", "rgb(148 163 184)", "rgb(248 250 252)"} {
		if !strings.Contains(recorder.Body.String(), marker) {
			t.Fatalf("stylesheet misses the dark search colours %q", marker)
		}
	}
}

// TestServerErrorPageCopiesTheOldErrorBoundary proves the 500 page carries the earlier TypeScript site's error boundary copy and a
// Try again control that reloads the same URL (P6P-04, D28). The page still names no source path or catalog detail.
func TestServerErrorPageCopiesTheOldErrorBoundary(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("unavailable-catalog", web.CannedSources)).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses").Body.String()
	for _, marker := range []string{
		"<h1>Something went wrong</h1>",
		"An error occurred while rendering this content.",
		`<a href="">Try again</a>`,
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("500 page misses %q", marker)
		}
	}
	for _, secret := range []string{"internal/", ".go", "/home/", "/tmp/", "content/", "catalog"} {
		if strings.Contains(body, secret) {
			t.Fatalf("500 page discloses %q", secret)
		}
	}
}

// TestServerErrorPageSitsInsideTheShell proves the 500 page renders inside the page shell, with the header, the main
// landmark, and the footer, as D28 requires, instead of as a bare document (P6P-04).
func TestServerErrorPageSitsInsideTheShell(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("unavailable-catalog", web.CannedSources)).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses").Body.String()
	for _, marker := range []string{
		`data-shell="header"`,
		`<main id="main"`,
		`data-shell="footer"`,
		"<h1>Something went wrong</h1>",
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("500 page is not inside the shell: misses %q", marker)
		}
	}
}

// TestMobileNavLinksAreTheOldDrawerEntries proves the drawer's menu holds the old drawer's two primary links, Learn and
// Tools, in each locale (P6S-03).
func TestMobileNavLinksAreTheOldDrawerEntries(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, tc := range []struct {
		locale string
		links  []string
	}{
		{"en", []string{`href="/en/browse">Learn</a>`, `href="/en/tools">Tools</a>`}},
		{"id", []string{`href="/id/browse">Belajar</a>`, `href="/id/tools">Alat</a>`}},
	} {
		body := request(t, handler, http.MethodGet, "/"+tc.locale).Body.String()
		for _, link := range tc.links {
			if !strings.Contains(body, link) {
				t.Fatalf("/%s mobile nav misses %q", tc.locale, link)
			}
		}
	}
}

// TestMobileNavKeepsItsDarkThemeColours proves the drawer takes the old dark tokens (background, foreground, muted
// foreground, and the secondary and border colour), so a dark page does not show a light drawer (P6S-03, D41).
func TestMobileNavKeepsItsDarkThemeColours(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/assets/css/site.css")
	for _, marker := range []string{`[data-theme="dark"] [data-nav="mobile"]`, "rgb(2 8 23)", "rgb(148 163 184)"} {
		if !strings.Contains(recorder.Body.String(), marker) {
			t.Fatalf("stylesheet misses the dark drawer colours %q", marker)
		}
	}
}

// TestMobileNavWidthPresetOutlineHasTheOldShadow proves the unpressed width preset carries the old outline button's
// shadow-xs, so its edge halo matches the old capture (P6S-03, the Wide preset; the pressed preset has no shadow).
func TestMobileNavWidthPresetOutlineHasTheOldShadow(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	start := strings.Index(css, "\n.mobile-nav-width-presets button[aria-pressed=\"false\"] {")
	if start < 0 {
		t.Fatalf("stylesheet has no unpressed width preset rule")
	}
	rule := css[start:]
	rule = rule[:strings.Index(rule, "\n}")]
	if !strings.Contains(rule, "box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);") {
		t.Fatalf("unpressed width preset must carry the old shadow-xs; rule: %s", rule)
	}
	// The dark outline button is bg-input/30 (rgb 30 41 59 at 30%) over the drawer: rgb(10 17 34) on the dark drawer.
	darkStart := strings.Index(css, "\n[data-theme=\"dark\"] [data-nav=\"mobile\"] .mobile-nav-width-presets button[aria-pressed=\"false\"] {")
	if darkStart < 0 {
		t.Fatalf("stylesheet has no dark unpressed width preset rule")
	}
	darkRule := css[darkStart:]
	darkRule = darkRule[:strings.Index(darkRule, "\n}")]
	if !strings.Contains(darkRule, "background: rgb(30 41 59 / 0.3);") {
		t.Fatalf("dark unpressed width preset must paint the old bg-input/30; rule: %s", darkRule)
	}
}
