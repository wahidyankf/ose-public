package glue

// The language menu and the phone navigation sheet (P6-Fix-Shell, AYB-068 to AYB-070). The Unit and Integration layers
// read the served markup: a menu or a sheet that the page does not render fails its check. Opening a control is a
// browser action, so those steps only record the state; the markup checks carry the proof. The browser behaviour is
// proven at the E2E layer.

// StepReaderOnEnglishBrowseWithQuery loads the English browse page with a query string the menu must keep.
func (w *World) StepReaderOnEnglishBrowseWithQuery() error {
	w.locale = "en"
	return w.get("/en/browse?q=go")
}

// StepReaderOpensLanguageMenu records the open action; the menu's markup is checked by the next step.
func (w *World) StepReaderOpensLanguageMenu() error {
	return w.mustStatus(200)
}

// StepLanguageMenuListsBothLanguages checks the page renders a language menu whose items are both languages.
func (w *World) StepLanguageMenuListsBothLanguages() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	for _, marker := range []string{`data-locale-menu`, `role="menuitem"`, `hreflang="en"`, `hreflang="id"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepCurrentLanguageMarkedInLanguageMenu checks the menu marks the current language.
func (w *World) StepCurrentLanguageMarkedInLanguageMenu() error {
	return w.mustContain(`data-locale-current`)
}

// StepReaderChoosesIndonesia checks the menu holds the Indonesian switch and the shell script that keeps the reader's
// path and query string on it. The browser applies the path and the query string; the E2E layer proves the result, so
// this server-side step does not check a rendered href.
func (w *World) StepReaderChoosesIndonesia() error {
	if err := w.mustContain(`hreflang="id"`); err != nil {
		return err
	}
	// The minified script keeps the switch selector and the query-string property, which carry the rewrite.
	if err := w.mustShipShellScript(`data-locale-switch`, `.search`); err != nil {
		return err
	}
	w.locale = "id"
	return w.get("/id/browse?q=go")
}

// StepIndonesianBrowsePageOpens checks the Indonesian browse page is served in Indonesian.
func (w *World) StepIndonesianBrowsePageOpens() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`lang="id"`)
}

// StepReaderOnCoursePageAtWidth loads a course page and records the phone width the sheet is checked at.
func (w *World) StepReaderOnCoursePageAtWidth(width string) error {
	w.viewportWidth = width
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderOpensNavigationSheet records the open action; the sheet's markup is checked by the next steps.
func (w *World) StepReaderOpensNavigationSheet() error {
	return w.mustStatus(200)
}

// StepNavigationSheetListsPrimaryLinks checks the sheet holds the primary links inside a navigation landmark, and
// that its title is a heading, as the old drawer's is (the old open drawer has one landmark and one heading more).
func (w *World) StepNavigationSheetListsPrimaryLinks() error {
	if err := w.mustContain(`data-nav="mobile"`); err != nil {
		return err
	}
	if err := w.mustContain(`<nav aria-label="Mobile navigation"`); err != nil {
		return err
	}
	if err := w.mustContain(`<h2 data-nav-title>AyoKoding</h2>`); err != nil {
		return err
	}
	return w.mustContain(`href="/en/learn/courses"`)
}

// StepNavigationSheetListsContentTree checks the sheet renders the content tree of the locale.
func (w *World) StepNavigationSheetListsContentTree() error {
	return w.mustContain(`data-nav-tree`)
}

// StepReaderChoosesWideSheet records the reader's choice of the wide width (the browser stores it).
func (w *World) StepReaderChoosesWideSheet() error {
	w.settings["ayokoding-mobilenav-width"] = "360"
	return w.mustStatus(200)
}

// StepReaderOpensPageAgain loads the course page again, as the reader does after the choice.
func (w *World) StepReaderOpensPageAgain() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepNavigationSheetIsWide checks the page ships the width script and the wide preset the stored choice applies.
func (w *World) StepNavigationSheetIsWide() error {
	if err := w.mustContain(`data-width-preset="360"`); err != nil {
		return err
	}
	return w.mustContain(`mobile-nav-width.js`)
}

// StepNavigationSheetOffersWidths checks the sheet offers the default and the wide widths.
func (w *World) StepNavigationSheetOffersWidths() error {
	for _, marker := range []string{`data-width-preset="280"`, `data-width-preset="360"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}
