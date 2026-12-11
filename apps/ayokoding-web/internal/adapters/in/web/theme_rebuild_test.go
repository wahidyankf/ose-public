package web_test

import (
	"strings"
	"testing"
)

// TestThemeToggleOffersLightDarkAndSystem proves the shell theme toggle offers light, dark, and system, and the head applies
// the system choice from the operating system (old www responsive, AYW-051).
func TestThemeToggleOffersLightDarkAndSystem(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/courses/go-basics")
	requireAll(t, "theme toggle", body, []string{
		"data-theme-toggle",
		`data-theme-option="light"`,
		`data-theme-option="dark"`,
		`data-theme-option="system"`,
		"(prefers-color-scheme: dark)",
	})
	if strings.Contains(body, "data-theme-name") {
		t.Fatal("the single-button theme label is still rendered")
	}
	idBody := getPage(t, rebuildDeps(), "/id/learn/paths")
	requireAll(t, "Indonesian theme toggle", idBody, []string{`data-theme-option="system"`, `aria-label="Sistem"`})
}
