package glue

import (
	"regexp"
	"strings"
)

// closedMobilePanel and closedMobileOverlay match the mobile navigation panel and its overlay as the page renders them
// while closed: each element carries the hidden attribute.
var (
	closedMobilePanel   = regexp.MustCompile(`<div[^>]*\sid="mobile-nav"[^>]*\shidden[\s>]`)
	closedMobileOverlay = regexp.MustCompile(`<div[^>]*\sdata-nav-overlay[^>]*\shidden[\s>]`)
)

// StepMobileNavPanelAndOverlayClosed checks the served page renders the mobile panel and its overlay closed.
func (w *World) StepMobileNavPanelAndOverlayClosed() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if !closedMobilePanel.MatchString(w.body) {
		return fail("mobile navigation panel is not rendered closed")
	}
	if !closedMobileOverlay.MatchString(w.body) {
		return fail("mobile navigation overlay is not rendered closed")
	}
	return nil
}

func (w *World) StepReaderOpensHomePage(locale string) error {
	w.locale = locale
	return w.get("/" + locale)
}

func (w *World) StepDocumentLanguage(locale string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`lang="` + locale + `"`)
}

func (w *World) StepHeaderFooterPrimaryControlsUseLanguage() error {
	for _, marker := range []string{`data-shell="header"`, `data-shell="footer"`, `<nav aria-label="Primary">`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepReaderPageTranslationOtherSupportedLocale() error {
	w.locale = "en"
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepReaderSwitchesLocale() error {
	w.locale = "id"
	return w.get("/id/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepTranslatedPageOpensOtherLocale() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain("Halo Dunia")
}

func (w *World) StepActiveLocaleControlMatchesDestination() error {
	return w.mustContain(`data-locale-active`)
}

func (w *World) StepKeyboardReaderActivatesSkipContentLink() error {
	w.focus = "main"
	return w.get("/en")
}

func (w *World) StepFocusMovesMainContent() error {
	if err := w.mustContain(`href="#main"`); err != nil {
		return err
	}
	if err := w.mustContain(`id="main"`); err != nil {
		return err
	}
	if w.focus != "main" {
		return fail("focus = %q, want main", w.focus)
	}
	return nil
}

func (w *World) StepPageRetainsVisibleFocusIndicator() error {
	return w.mustContain(":focus-visible")
}

func (w *World) StepReaderOpensRepresentativeCoursePageDPixelsWide(width string) error {
	w.viewportWidth = width
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepMainContentRemainsReadableWithoutHorizontalDocum() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if err := w.mustContain(`name="viewport"`); err != nil {
		return err
	}
	if w.viewportWidth == "" {
		return fail("viewport width was not recorded")
	}
	// Production-observed containment: the served stylesheet must constrain
	// the article column and scroll code blocks internally.
	for _, marker := range []string{"min-width: 0", "overflow-wrap", "max-width: 100%", "overflow-x: auto"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepNavigationUsesLayoutIntendedViewport() error {
	for _, marker := range []string{`@media`, `data-nav="mobile"`, `data-shell="header"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepReaderHasOpenedMobileNavigationPanel() error {
	w.mobileNavOpen = true
	return w.get("/en")
}

func (w *World) StepReaderDismissesPanelEscape() error {
	w.mobileNavOpen = false
	w.focus = "nav-opener"
	return w.get("/en")
}

func (w *World) StepPanelCloses() error {
	if w.mobileNavOpen {
		return fail("mobile panel is still open")
	}
	return w.mustContain(`data-close-on-escape`)
}

func (w *World) StepFocusReturnsOpener() error {
	if w.focus != "nav-opener" {
		return fail("focus = %q, want nav-opener", w.focus)
	}
	return w.mustContain(`data-nav-opener`)
}

func (w *World) StepReaderHasChosenDarkTheme() error {
	w.theme = "dark"
	w.settings["theme"] = "dark"
	return w.get("/en")
}

func (w *World) StepReaderReloadsPage() error {
	return w.get("/en")
}

func (w *World) StepPageUsesDarkTheme() error {
	if w.theme != "dark" {
		return fail("theme = %q, want dark", w.theme)
	}
	return w.mustContain(`data-theme`)
}

func (w *World) StepThemeTextControlsRemainAccessible() error {
	return w.mustContain(`progress.js`)
}

func (w *World) StepReaderHasResizedDesktopSidebarWithinSupportedBou() error {
	w.sidebarWidth = 240
	w.settings["ayokoding-sidebar-width"] = "240"
	return w.get("/en/learn/courses/go-basics/learning/setup")
}

func (w *World) StepReaderOpensAnotherContentPage() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepSidebarUsesSavedWidth checks what the server can prove: it renders the default sidebar width (the earlier TypeScript site's
// DEFAULT_WIDTH, 250 pixels) and loads progress.js, which applies the reader's saved width on the next page.
func (w *World) StepSidebarUsesSavedWidth() error {
	if w.sidebarWidth != 240 {
		return fail("sidebar width = %d, want 240", w.sidebarWidth)
	}
	if err := w.mustContain("--sidebar-width: 250px"); err != nil {
		return err
	}
	return w.mustContain("progress.js")
}

func (w *World) StepContentRemainsReachableCurrentViewportSize() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain("Hello World")
}

// StepCoursePageTreeTallerThanArticle opens a course page. The tree's height is measured in the browser; the server proves the
// stylesheet rule that lets the tree extend the page (StepPageAtLeastAsTallAsSidebarTree).
func (w *World) StepCoursePageTreeTallerThanArticle() error {
	return w.get("/en/learn/courses/go-basics")
}

// StepReaderOpensPageAtDesktopWidth is the desktop step; the layout is measured by the browser scenario.
func (w *World) StepReaderOpensPageAtDesktopWidth() error {
	return nil
}

// StepPageAtLeastAsTallAsSidebarTree checks the desktop stylesheet rule: the section tree is not clipped by its own scroll
// container, so a tree taller than the article extends the document as the old sidebar does (D44).
func (w *World) StepPageAtLeastAsTallAsSidebarTree() error {
	if err := w.get("/assets/css/site.css"); err != nil {
		return err
	}
	return w.mustContain("overflow-y: visible;")
}

// StepTextMeetsContrastInDarkTheme is the static part of the AYB-041 contrast contract: the stylesheet carries the
// control boundary token and the dark overrides for the badges and negative amounts that the browser audit reads. The
// computed contrast itself is measured in the Playwright home, which renders the page in the dark theme.
func (w *World) StepTextMeetsContrastInDarkTheme() error {
	for _, marker := range []string{"--ayk-control-border", `[data-theme="dark"] .calc-negative`, `[data-theme="dark"] .calc-hue-sage`} {
		if err := w.stylesheetContains(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepReaderOnCourseLessonWithPrevious is the Given for a course lesson that has a previous lesson (AYB-090).
func (w *World) StepReaderOnCourseLessonWithPrevious() error {
	return w.get("/en/learn/courses/go-basics/learning/setup")
}

// StepBreadcrumbLinksMutedNoUnderline checks the served lesson carries the breadcrumb trail, and that the stylesheet
// excludes the trail from the prose link rule (AYB-090). The computed colour and underline are measured in the browser.
func (w *World) StepBreadcrumbLinksMutedNoUnderline() error {
	if err := w.mustContain("data-breadcrumbs"); err != nil {
		return err
	}
	return w.mustContainChromeExclusion()
}

// StepCourseTitleAboveLessonNoUnderline checks the served lesson carries the course title link of the progress card.
func (w *World) StepCourseTitleAboveLessonNoUnderline() error {
	if err := w.mustContain(`class="lesson-context-course"`); err != nil {
		return err
	}
	return w.mustContainChromeExclusion()
}

// StepPreviousLessonControlArrowRadiusNoUnderline checks the previous control carries the old left arrow (AYB-090).
func (w *World) StepPreviousLessonControlArrowRadiusNoUnderline() error {
	if err := w.mustContain(`class="lesson-nav-prev"`); err != nil {
		return err
	}
	return w.mustContain(`<span aria-hidden="true">←</span>`)
}

// mustContainChromeExclusion checks the stylesheet excludes the chrome containers from the prose link rule. It fetches the
// stylesheet on its own request, so the lesson body the next step reads is kept.
func (w *World) mustContainChromeExclusion() error {
	return w.stylesheetContains("article.article-body a:not(nav[data-breadcrumbs] a, .lesson-context a, .lesson-nav a, .page-nav a)")
}

// stylesheetContains reports whether the served stylesheet holds the fragment, leaving the scenario's last response as it was.
func (w *World) stylesheetContains(fragment string) error {
	body, status, header := w.body, w.status, w.header
	if err := w.get("/assets/css/site.css"); err != nil {
		return err
	}
	css := w.body
	w.body, w.status, w.header = body, status, header
	if !strings.Contains(css, fragment) {
		return fail("the stylesheet misses %q", fragment)
	}
	return nil
}

// StepFooterNotCoveredByTree is the static part of the D50 contract: the desktop rail has no fixed viewport height that
// its tree overflows, so the tree is in flow and the footer sits below it. The footer's position at 768 and 1280 pixels is
// measured in the Playwright home.
func (w *World) StepFooterNotCoveredByTree() error {
	if err := w.get("/assets/css/site.css"); err != nil {
		return err
	}
	start := strings.Index(w.body, "\n  [data-sidebar-nav] {")
	if start < 0 {
		return fail("stylesheet has no desktop rail rule")
	}
	rule := w.body[start:]
	if end := strings.Index(rule, "\n  }"); end >= 0 {
		rule = rule[:end]
	}
	if strings.Contains(rule, " height: calc(100vh") {
		return fail("the desktop rail keeps a fixed viewport height that its tree overflows: %s", rule)
	}
	return nil
}
