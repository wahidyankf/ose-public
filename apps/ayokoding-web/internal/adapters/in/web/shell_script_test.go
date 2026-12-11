package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestShellScriptIsLoadedDeferredAndServed proves the shell behaviour ships as its own bundled script, the layout loads it
// deferred, and the asset answers with the bundled script (AYB-038, AYB-068, AYB-083 to AYB-086).
func TestShellScriptIsLoadedDeferredAndServed(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()
	if !strings.Contains(body, `<script src="/assets/js/shell.js`) {
		t.Fatal("layout does not load shell.js")
	}
	tag := scriptTag(t, body, "/assets/js/shell.js")
	if !strings.Contains(tag, " defer") {
		t.Fatalf("shell.js tag %q is not deferred", tag)
	}
	script := request(t, handler, http.MethodGet, "/assets/js/shell.js")
	if script.Code != http.StatusOK {
		t.Fatalf("GET /assets/js/shell.js = %d, want 200", script.Code)
	}
	if script.Body.Len() == 0 {
		t.Fatal("shell.js is empty")
	}
}

// TestThemeScriptBlocksBeforeTheStylesheet proves the stored theme is applied by a blocking script at the top of head,
// before the stylesheet paints, and that the script falls back to the light default (AYB-041, P8T-16).
func TestThemeScriptBlocksBeforeTheStylesheet(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en").Body.String()
	theme := strings.Index(body, "localStorage")
	sheet := strings.Index(body, "/assets/css/site.css")
	if theme < 0 || sheet < 0 {
		t.Fatal("page lacks the theme script or the stylesheet link")
	}
	if theme > sheet {
		t.Fatalf("theme script at %d comes after the stylesheet at %d", theme, sheet)
	}
	start := strings.LastIndex(body[:theme], "<script")
	if start < 0 {
		t.Fatal("theme script is not an inline script element")
	}
	open := body[start:theme]
	if strings.Contains(open, "src=") || strings.Contains(open, "defer") || strings.Contains(open, "async") {
		t.Fatalf("theme script element %q is not blocking", open)
	}
	if !strings.Contains(body, `setAttribute("data-theme", theme === "dark" ? "dark" : "light")`) {
		t.Fatal("theme script does not set data-theme to dark or the light default")
	}
}

// TestPhoneSheetIsALabelledModalDialog proves the phone navigation sheet carries dialog semantics, named in the page
// language (AYB-083, P8T-06).
func TestPhoneSheetIsALabelledModalDialog(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for locale, name := range map[string]string{"en": "Navigation menu", "id": "Menu navigasi"} {
		body := request(t, handler, http.MethodGet, "/"+locale).Body.String()
		tag := openingTag(t, body, `id="mobile-nav"`)
		for _, want := range []string{`role="dialog"`, `aria-modal="true"`, `aria-label="` + name + `"`} {
			if !strings.Contains(tag, want) {
				t.Fatalf("%s: #mobile-nav tag %q lacks %s", locale, tag, want)
			}
		}
	}
}

// TestSearchOpenerHasAnAccessibleName proves the search opener keeps its visible label as its accessible name, so the name
// stays when the label is hidden at phone width (AYB-087, P8T-14).
func TestSearchOpenerHasAnAccessibleName(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for locale, name := range map[string]string{"en": "Search...", "id": "Cari..."} {
		body := request(t, handler, http.MethodGet, "/"+locale).Body.String()
		tag := openingTag(t, body, "data-search-opener")
		if !strings.Contains(tag, `aria-label="`+name+`"`) {
			t.Fatalf("%s: search opener tag %q lacks aria-label %q", locale, tag, name)
		}
	}
}

// TestLanguageControlNamesAreTheOldEnglishNameInBothLocales proves the language trigger and its menu keep the English name
// "Switch language" in Indonesian too, as the earlier TypeScript site names them (AYB-101). The control is found by that name,
// so a localized name would drop the open-menu row out of the browser checks (P8T-14 changed this to "Ganti bahasa").
func TestLanguageControlNamesAreTheOldEnglishNameInBothLocales(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for locale, name := range map[string]string{"en": "Switch language", "id": "Switch language"} {
		body := request(t, handler, http.MethodGet, "/"+locale).Body.String()
		if !strings.Contains(openingTag(t, body, "data-locale-trigger"), `aria-label="`+name+`"`) {
			t.Fatalf("%s: language trigger is not named %q", locale, name)
		}
		if !strings.Contains(openingTag(t, body, `id="locale-menu"`), `aria-label="`+name+`"`) {
			t.Fatalf("%s: language menu is not named %q", locale, name)
		}
	}
}

// TestSkipLinkTargetsTheContentColumnOnSidebarPages proves the skip link lands on the content column, which sits after the
// sidebar tree, and keeps the main landmark id (P8T-15).
func TestSkipLinkTargetsTheContentColumnOnSidebarPages(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world").Body.String()
	for _, want := range []string{`href="#main"`, `<main id="main" tabindex="-1"`, `<div class="content-column" id="content" tabindex="-1">`} {
		if !strings.Contains(body, want) {
			t.Fatalf("lesson page lacks %s", want)
		}
	}
	if strings.Index(body, `data-sidebar-nav`) > strings.Index(body, `id="content"`) {
		t.Fatal("the content target comes before the sidebar tree, so the sidebar would not be skipped")
	}
}

// openingTag returns the opening tag of the element that carries the marker.
func openingTag(t *testing.T, body, marker string) string {
	t.Helper()
	at := strings.Index(body, marker)
	if at < 0 {
		t.Fatalf("page lacks %s", marker)
	}
	start := strings.LastIndex(body[:at], "<")
	end := strings.Index(body[at:], ">")
	if start < 0 || end < 0 {
		t.Fatalf("no opening tag around %s", marker)
	}
	return body[start : at+end+1]
}

// scriptTag returns the script element that loads the source.
func scriptTag(t *testing.T, body, source string) string {
	t.Helper()
	at := strings.Index(body, source)
	if at < 0 {
		t.Fatalf("page does not load %s", source)
	}
	start := strings.LastIndex(body[:at], "<script")
	end := strings.Index(body[at:], ">")
	if start < 0 || end < 0 {
		t.Fatalf("no script element around %s", source)
	}
	return body[start : at+end+1]
}
