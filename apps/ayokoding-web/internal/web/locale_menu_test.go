package web_test

import (
	"strings"
	"testing"
)

// TestLocaleMenuLabelsMatchTheOldSwitcher pins the language names in the locale menu and on the trigger to the old
// switcher's LOCALE_LABELS: "English" and "Bahasa Indonesia". The Indonesian name is the widest item, so its width sets
// the menu box the design-parity crop measures (P6-Fix-Shell, P6S-02).
func TestLocaleMenuLabelsMatchTheOldSwitcher(t *testing.T) {
	deps := outlineDeps(t)
	cases := []struct {
		target string
		want   []string
	}{
		{"/en", []string{`<span class="locale-label">English</span>`, `>English</a>`, `>Bahasa Indonesia</a>`}},
		{"/id", []string{`<span class="locale-label">Bahasa Indonesia</span>`, `>English</a>`, `>Bahasa Indonesia</a>`}},
	}
	for _, c := range cases {
		body := pageBody(t, deps, c.target)
		for _, want := range c.want {
			if !strings.Contains(body, want) {
				t.Fatalf("GET %s: the locale switcher lacks %q (the old switcher's LOCALE_LABELS)", c.target, want)
			}
		}
	}
}
