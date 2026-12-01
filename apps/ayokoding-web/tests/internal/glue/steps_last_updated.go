package glue

import (
	"regexp"
	"time"
)

// lastUpdatedRoutes names one dated page per kind for each driver: the canned fixture witnesses for the unit driver
// and the real-corpus witnesses for the integration driver.
var lastUpdatedRoutes = map[string]map[string]string{
	"unit": {
		"lesson":  "/en/learn/courses/go-basics/learning/hello-world",
		"section": "/en/learn/courses/go-basics/learning",
	},
	"integration": {
		"lesson":  "/en/learn/courses/just-enough-python/learning/beginner",
		"section": "/en/learn/courses/just-enough-python/learning",
	},
}

// lastUpdatedTime matches the server's last-updated element: the RFC 3339 instant, the client-zone hook, and the
// visible UTC date as text.
var lastUpdatedTime = regexp.MustCompile(`<time datetime="([^"]+)" data-last-updated>([^<]*)</time>`)

// StepPublishedPageHasPublicationInstant records the kind of dated page the scenario opens. The witness is chosen by
// the driver's route table, so the Given only names the kind.
func (w *World) StepPublishedPageHasPublicationInstant(kind string) error {
	w.lastUpdatedKind = kind
	return nil
}

// StepReaderBrowserZoneDiffers is the browser precondition for the zone scenario. The zone is applied in the browser,
// which this driver does not run, so the step records nothing and the browser scenario proves the difference.
func (w *World) StepReaderBrowserZoneDiffers() error {
	return nil
}

// StepReaderBrowserRunsNoJavaScript is the browser precondition for the no-JavaScript scenario. The server answers the
// same HTML either way, so the step records nothing and the browser scenario proves the fallback.
func (w *World) StepReaderBrowserRunsNoJavaScript() error {
	return nil
}

// StepReaderOpensDatedPage opens the dated page of the recorded kind.
func (w *World) StepReaderOpensDatedPage(kind string) error {
	w.lastUpdatedKind = kind
	routes, ok := lastUpdatedRoutes[w.adapter]
	if !ok {
		return fail("no last-updated witness for the %s adapter", w.adapter)
	}
	route, ok := routes[kind]
	if !ok {
		return fail("no dated %s witness", kind)
	}
	return w.get(route)
}

// lastUpdatedElement returns the datetime attribute and the visible text of the last-updated element. A page whose
// element lacks the client-zone hook fails here, and the message names the hook.
func (w *World) lastUpdatedElement() (string, string, error) {
	match := lastUpdatedTime.FindStringSubmatch(w.body)
	if match == nil {
		return "", "", fail("the last-updated date has no client-zone hook: its <time> must carry datetime and data-last-updated")
	}
	return match[1], match[2], nil
}

// StepLastUpdatedCarriesUTCInstant checks that the datetime is the RFC 3339 UTC form of the instant.
func (w *World) StepLastUpdatedCarriesUTCInstant() error {
	datetime, _, err := w.lastUpdatedElement()
	if err != nil {
		return err
	}
	instant, err := time.Parse(time.RFC3339, datetime)
	if err != nil {
		return fail("last-updated datetime %q is not RFC 3339: %v", datetime, err)
	}
	if want := instant.UTC().Format(time.RFC3339); datetime != want {
		return fail("last-updated datetime %q, want the UTC instant %q", datetime, want)
	}
	return nil
}

// StepVisibleLastUpdatedIsUTCDate checks that the visible text is the UTC calendar date of the instant.
func (w *World) StepVisibleLastUpdatedIsUTCDate() error {
	datetime, text, err := w.lastUpdatedElement()
	if err != nil {
		return err
	}
	instant, err := time.Parse(time.RFC3339, datetime)
	if err != nil {
		return fail("last-updated datetime %q is not RFC 3339: %v", datetime, err)
	}
	if want := instant.UTC().Format("January 2, 2006"); text != want {
		return fail("last-updated text %q, want the UTC date %q", text, want)
	}
	return nil
}

// StepVisibleLastUpdatedIsReaderZoneDate checks the server's share of the zone behaviour: the element the browser
// script rewrites is present with its instant. The formatting in the reader's zone is proven in the browser.
func (w *World) StepVisibleLastUpdatedIsReaderZoneDate() error {
	_, _, err := w.lastUpdatedElement()
	return err
}
