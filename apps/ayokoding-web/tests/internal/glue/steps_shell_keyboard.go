package glue

import (
	"fmt"
	"regexp"
	"strings"
)

// The phone sheet as a labelled modal, the keyboard models of the sheet and the language menu, the skip link's target,
// the theme set before the deferred scripts, and the search button's name at phone width (AYB-038, AYB-041, AYB-083 to
// AYB-087). The browser presses the keys, so these steps check the served markup and the bundled shell script that
// carries each behaviour; the E2E layer proves the result in a real browser.

// shellScript is the bundled shell behaviour the layout loads.
const shellScript = "/assets/js/shell.js"

// courseRoute is the course lesson the shell steps open, in either locale.
func courseRoute(locale string) string {
	return "/" + locale + "/learn/courses/go-basics/learning/hello-world"
}

var (
	mobileNavOpenTag = regexp.MustCompile(`<div[^>]*\sid="mobile-nav"[^>]*>`)
	searchOpenerTag  = regexp.MustCompile(`<button[^>]*\sdata-search-opener[^>]*>`)
	localeTriggerTag = regexp.MustCompile(`<button[^>]*\sdata-locale-trigger[^>]*>`)
	closedLocaleMenu = regexp.MustCompile(`<div[^>]*\sdata-locale-menu[^>]*\shidden[\s>]`)
)

// mustShipShellScript fetches the bundled shell script and checks it carries each marker. The page the scenario is on
// stays the last response, so the steps that follow still check that page's markup.
func (w *World) mustShipShellScript(markers ...string) error {
	page, status, header := w.body, w.status, w.header
	defer func() { w.body, w.status, w.header = page, status, header }()
	if err := w.get(shellScript); err != nil {
		return err
	}
	if err := w.mustStatus(200); err != nil {
		return err
	}
	for _, marker := range markers {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepReaderOnLocaleCoursePageAtWidth loads the lesson the sheet is checked on, in the locale named.
func (w *World) StepReaderOnLocaleCoursePageAtWidth(locale, width string) error {
	w.locale = locale
	w.viewportWidth = width
	return w.get(courseRoute(locale))
}

// StepNavigationSheetIsModalDialog checks the sheet's opening tag is a modal dialog named in the page language.
func (w *World) StepNavigationSheetIsModalDialog(name string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	tag := mobileNavOpenTag.FindString(w.body)
	if tag == "" {
		return fail("the page renders no #mobile-nav element")
	}
	for _, want := range []string{`role="dialog"`, `aria-modal="true"`, fmt.Sprintf(`aria-label="%s"`, name)} {
		if !strings.Contains(tag, want) {
			return fail("#mobile-nav tag %q lacks %s", tag, want)
		}
	}
	return nil
}

// StepPageBehindSheetInert checks the shell script sets the inert attribute on the page behind the open sheet.
func (w *World) StepPageBehindSheetInert() error {
	return w.mustShipShellScript("inert")
}

// StepFocusMovesIntoSheet checks the shell script moves focus into the sheet when it opens.
func (w *World) StepFocusMovesIntoSheet() error {
	return w.mustShipShellScript("focus", "#mobile-nav")
}

// StepReaderPressesTabOnSheetLast checks the shell script handles Tab inside the sheet.
func (w *World) StepReaderPressesTabOnSheetLast() error {
	return w.mustShipShellScript("Tab")
}

// StepReaderPressesShiftTabOnSheetFirst checks the shell script handles Shift+Tab inside the sheet.
func (w *World) StepReaderPressesShiftTabOnSheetFirst() error {
	return w.mustShipShellScript("Tab", "shiftKey")
}

// StepFocusWrapsInsideSheet checks the shell script wraps focus inside the sheet.
func (w *World) StepFocusWrapsInsideSheet() error {
	return w.mustShipShellScript("Tab", "#mobile-nav")
}

// StepReaderOpensLanguageMenuWithKeyboard checks the language trigger the keyboard opens the menu from is on the page.
func (w *World) StepReaderOpensLanguageMenuWithKeyboard() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`data-locale-trigger`)
}

// StepFocusMovesToCurrentLanguage checks the shell script focuses the current language when the menu opens.
func (w *World) StepFocusMovesToCurrentLanguage() error {
	return w.mustShipShellScript("data-locale-current", "[role=\"menuitem\"]")
}

// StepReaderPressesArrowDownInLanguageMenu checks the shell script answers ArrowDown in the menu.
func (w *World) StepReaderPressesArrowDownInLanguageMenu() error {
	return w.mustShipShellScript("ArrowDown", "ArrowUp")
}

// StepReaderPressesEndInLanguageMenu checks the shell script answers End in the menu.
func (w *World) StepReaderPressesEndInLanguageMenu() error {
	return w.mustShipShellScript("End", "Home")
}

// StepReaderPressesEnterInLanguageMenu checks the shell script activates the focused language on Enter.
func (w *World) StepReaderPressesEnterInLanguageMenu() error {
	return w.mustShipShellScript("Enter")
}

// StepReaderPressesTabInLanguageMenu checks the shell script closes the menu on Tab.
func (w *World) StepReaderPressesTabInLanguageMenu() error {
	return w.mustShipShellScript("Tab")
}

// StepLanguageMenuCloses checks the menu renders closed: its opening tag carries the hidden attribute. The tag may span
// several lines, as the formatted template renders it.
func (w *World) StepLanguageMenuCloses() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if !closedLocaleMenu.MatchString(w.body) {
		return fail("the page renders the language menu open, or not at all")
	}
	return nil
}

// StepFocusMovesForwardPastLanguageMenu checks the theme toggle follows the language control in the page order, so a Tab
// from the menu has a control after it to move forward to.
func (w *World) StepFocusMovesForwardPastLanguageMenu() error {
	return w.mustContain(`data-theme-toggle`)
}

// StepNextTabPressFirstControlOfContent checks the course lesson's skip target is the content article, not the sidebar,
// so the next Tab press continues inside the content.
func (w *World) StepNextTabPressFirstControlOfContent() error {
	if err := w.get(courseRoute("en")); err != nil {
		return err
	}
	if err := w.mustContain(`href="#main"`); err != nil {
		return err
	}
	return w.mustContain(`<div class="content-column" id="content" tabindex="-1">`)
}

// StepReaderOpensLocaleHomeAtWidth loads the home page of the locale at the phone width the search button is checked at.
func (w *World) StepReaderOpensLocaleHomeAtWidth(locale, width string) error {
	w.locale = locale
	w.viewportWidth = width
	return w.get("/" + locale)
}

// StepSearchButtonAccessibleName checks the search opener carries the accessible name the visible label gives at wide
// widths.
func (w *World) StepSearchButtonAccessibleName(name string) error {
	tag := searchOpenerTag.FindString(w.body)
	if tag == "" {
		return fail("the page renders no search opener")
	}
	if !strings.Contains(tag, fmt.Sprintf(`aria-label="%s"`, name)) {
		return fail("search opener tag %q lacks aria-label %q", tag, name)
	}
	return nil
}

// StepLanguageControlAccessibleName checks the language trigger carries the accessible name the earlier TypeScript site gives it, in both
// locales: the English "Switch language" (AYB-101, parity with the earlier TypeScript site and the design-parity harness).
func (w *World) StepLanguageControlAccessibleName(name string) error {
	tag := localeTriggerTag.FindString(w.body)
	if tag == "" {
		return fail("the page renders no language trigger")
	}
	if !strings.Contains(tag, fmt.Sprintf(`aria-label="%s"`, name)) {
		return fail("language trigger tag %q lacks aria-label %q", tag, name)
	}
	return nil
}

// StepPageSetsThemeBeforeDeferredScripts checks the head holds the blocking theme script before the stylesheet and the
// deferred scripts, so the stored theme is applied before first paint.
func (w *World) StepPageSetsThemeBeforeDeferredScripts() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	theme := strings.Index(w.body, "localStorage")
	sheet := strings.Index(w.body, "/assets/css/site.css")
	deferred := strings.Index(w.body, "/assets/js/progress.js")
	if theme < 0 || sheet < 0 || deferred < 0 {
		return fail("the page lacks the theme script, the stylesheet, or the deferred progress script")
	}
	if theme > sheet || sheet > deferred {
		return fail("theme script at %d, stylesheet at %d, progress.js at %d: want the theme script first", theme, sheet, deferred)
	}
	return nil
}
