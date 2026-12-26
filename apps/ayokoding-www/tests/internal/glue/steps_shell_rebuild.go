package glue

import "strings"

// The theme choice steps (old www responsive theme Outline). The server renders the toggle's options and the head script
// that resolves the choice; the browser applies the choice and the fe-e2e suite clicks it.

// StepReaderIsOnContentPage opens a lesson, a content page that carries the shell theme toggle.
func (w *World) StepReaderIsOnContentPage() error {
	w.locale = "en"
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderChoosesThemeFromToggle checks the toggle offers the theme as an option the reader can choose.
func (w *World) StepReaderChoosesThemeFromToggle(theme string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`data-theme-option="` + theme + `"`)
}

// StepPageIsSetToTheme checks the toggle offers the theme and, for the system choice, that the head script reads the
// operating setting.
func (w *World) StepPageIsSetToTheme(theme string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if err := w.mustContain(`data-theme-option="` + theme + `"`); err != nil {
		return err
	}
	if strings.EqualFold(theme, "system") {
		return w.mustContain("(prefers-color-scheme: dark)")
	}
	return nil
}
