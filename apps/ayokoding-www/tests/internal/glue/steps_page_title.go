package glue

// pageTitleRoutes maps each page name in the page title scenarios to its route under the locale (AYB-103, AYB-104).
func pageTitleRoutes() map[string]string {
	return map[string]string{
		"home":           "",
		"lesson":         "/learn/courses/go-basics/learning/hello-world",
		"calculator":     "/tools/cost-of-living-calculator",
		"benchmark":      "/tools/ai-benchmark",
		"tools index":    "/tools",
		"browse":         "/browse",
		"learn home":     "/learn",
		"catalog":        "/learn/courses",
		"paths":          "/learn/paths",
		"search":         "/search",
		"not found":      "/no-such-page",
		"path landing":   "/learn/paths/backend-id",
		"course landing": "/learn/courses/go-basics",
	}
}

// StepReaderRequestsTitledPageInLocale opens one named page of the page title corpus in a locale.
func (w *World) StepReaderRequestsTitledPageInLocale(page, locale string) error {
	route, ok := pageTitleRoutes()[page]
	if !ok {
		return fail("no route is named for the page %q", page)
	}
	w.locale = locale
	return w.get("/" + locale + route)
}

// StepPageTitleIs checks the served document title is exactly the expected text, so the page name and the site-name
// suffix are both asserted.
func (w *World) StepPageTitleIs(title string) error {
	return w.mustContain("<title>" + title + "</title>")
}
