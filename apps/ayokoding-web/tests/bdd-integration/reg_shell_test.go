package bddintegration

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerShellSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.When(`^a reader opens the "([^"]*)" home page$`, world.StepReaderOpensHomePage)
	ctx.Then(`^the document language is "([^"]*)"$`, world.StepDocumentLanguage)
	ctx.Step(`^the header, footer, and primary controls use that language$`, world.StepHeaderFooterPrimaryControlsUseLanguage)
	ctx.Given(`^a reader is on a page with a translation in the other supported locale$`, world.StepReaderPageTranslationOtherSupportedLocale)
	ctx.When(`^the reader switches locale$`, world.StepReaderSwitchesLocale)
	ctx.Then(`^the translated page opens in the other locale$`, world.StepTranslatedPageOpensOtherLocale)
	ctx.Step(`^the active locale control matches the destination$`, world.StepActiveLocaleControlMatchesDestination)
	ctx.When(`^a keyboard reader activates the skip-to-content link$`, world.StepKeyboardReaderActivatesSkipContentLink)
	ctx.Then(`^focus moves to the main content$`, world.StepFocusMovesMainContent)
	ctx.Step(`^the page retains a visible focus indicator$`, world.StepPageRetainsVisibleFocusIndicator)
	ctx.When(`^a reader opens a representative course page at "(\d+)" pixels wide$`, world.StepReaderOpensRepresentativeCoursePageDPixelsWide)
	ctx.Then(`^the main content remains readable without horizontal document scrolling$`, world.StepMainContentRemainsReadableWithoutHorizontalDocum)
	ctx.Step(`^the navigation uses the layout intended for that viewport$`, world.StepNavigationUsesLayoutIntendedViewport)
	ctx.Given(`^a reader has opened the mobile navigation panel$`, world.StepReaderHasOpenedMobileNavigationPanel)
	ctx.When(`^the reader dismisses the panel with Escape$`, world.StepReaderDismissesPanelEscape)
	ctx.Then(`^the panel closes$`, world.StepPanelCloses)
	ctx.Step(`^focus returns to its opener$`, world.StepFocusReturnsOpener)
	ctx.Given(`^a reader has chosen the dark theme$`, world.StepReaderHasChosenDarkTheme)
	ctx.When(`^the reader reloads the page$`, world.StepReaderReloadsPage)
	ctx.Then(`^the page uses the dark theme$`, world.StepPageUsesDarkTheme)
	ctx.Step(`^theme text and controls remain accessible$`, world.StepThemeTextControlsRemainAccessible)
	ctx.Given(`^a reader has resized the desktop sidebar within the supported bounds$`, world.StepReaderHasResizedDesktopSidebarWithinSupportedBou)
	ctx.When(`^the reader opens another content page$`, world.StepReaderOpensAnotherContentPage)
	ctx.Then(`^the sidebar uses the saved width$`, world.StepSidebarUsesSavedWidth)
	ctx.Given(`^a course page whose sidebar section tree is taller than its article$`, world.StepCoursePageTreeTallerThanArticle)
	ctx.When(`^a reader opens that page at a desktop width$`, world.StepReaderOpensPageAtDesktopWidth)
	ctx.Then(`^the page is at least as tall as the sidebar tree reaches$`, world.StepPageAtLeastAsTallAsSidebarTree)
	ctx.Step(`^the content remains reachable at the current viewport size$`, world.StepContentRemainsReachableCurrentViewportSize)
	ctx.Then(`^the mobile navigation panel and its overlay are closed$`, world.StepMobileNavPanelAndOverlayClosed)
	registerShellMenuSteps(ctx, world)
}

func registerShellMenuSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^a reader is on the English browse page with a query string$`, world.StepReaderOnEnglishBrowseWithQuery)
	ctx.When(`^the reader opens the language menu$`, world.StepReaderOpensLanguageMenu)
	ctx.Then(`^the language menu lists English and Indonesia$`, world.StepLanguageMenuListsBothLanguages)
	ctx.Step(`^the current language is marked in the language menu$`, world.StepCurrentLanguageMarkedInLanguageMenu)
	ctx.When(`^the reader chooses Indonesia$`, world.StepReaderChoosesIndonesia)
	ctx.Then(`^the Indonesian browse page with the same query string opens$`, world.StepIndonesianBrowsePageOpens)
	ctx.Given(`^a reader is on a course page at "(\d+)" pixels wide$`, world.StepReaderOnCoursePageAtWidth)
	ctx.When(`^the reader opens the navigation sheet$`, world.StepReaderOpensNavigationSheet)
	ctx.Then(`^the navigation sheet lists the primary links$`, world.StepNavigationSheetListsPrimaryLinks)
	ctx.Step(`^the navigation sheet lists the content tree of the locale$`, world.StepNavigationSheetListsContentTree)
	ctx.Given(`^a reader has chosen the wide navigation sheet$`, world.StepReaderChoosesWideSheet)
	ctx.When(`^the reader opens the page again$`, world.StepReaderOpensPageAgain)
	ctx.Then(`^the navigation sheet is wide$`, world.StepNavigationSheetIsWide)
	ctx.Step(`^the navigation sheet offers the default and the wide widths$`, world.StepNavigationSheetOffersWidths)
}
