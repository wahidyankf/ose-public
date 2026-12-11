package parity

import (
	"errors"
	"fmt"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"sync"
	"testing"
)

// crawlReply is one scripted answer of the crawl double.
type crawlReply struct {
	status   int
	location string
	err      error
}

// crawlSite answers each address from a script, and answers 404 for an address
// it holds no script for. It counts every request per address and the most
// requests it had in flight at once. It is safe for concurrent workers.
type crawlSite struct {
	mu          sync.Mutex
	replies     map[string]crawlReply
	requests    map[string]int
	inFlight    int
	maxInFlight int
}

func newCrawlSite(replies map[string]crawlReply) *crawlSite {
	return &crawlSite{replies: replies, requests: map[string]int{}}
}

// fetch is the redirect.ChainFetch the crawl is given.
func (s *crawlSite) fetch(path string) (int, string, error) {
	s.begin(path)
	defer s.end()
	reply, ok := s.replies[path]
	if !ok {
		return http.StatusNotFound, "", nil
	}
	return reply.status, reply.location, reply.err
}

func (s *crawlSite) begin(path string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.requests[path]++
	s.inFlight++
	s.maxInFlight = max(s.maxInFlight, s.inFlight)
}

func (s *crawlSite) end() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.inFlight--
}

// requested reports how many times the address was requested.
func (s *crawlSite) requested(path string) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.requests[path]
}

// requestedWithPrefix lists, sorted, every address with the prefix that was requested.
func (s *crawlSite) requestedWithPrefix(prefix string) []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	var addresses []string
	for address := range s.requests {
		if strings.HasPrefix(address, prefix) {
			addresses = append(addresses, address)
		}
	}
	slices.Sort(addresses)
	return addresses
}

func permanent(location string) crawlReply {
	return crawlReply{status: http.StatusPermanentRedirect, location: location}
}

// okReplies answers 200 for each path.
func okReplies(paths ...string) map[string]crawlReply {
	replies := make(map[string]crawlReply, len(paths))
	for _, path := range paths {
		replies[path] = crawlReply{status: http.StatusOK}
	}
	return replies
}

func TestCrawlInventoryChecksEveryURLAndReportsNoFailureOnACleanRun(t *testing.T) {
	t.Parallel()
	inv := Inventory{URLs: []string{"/en", "/en/learn", "/en/learn/alpha"}}
	site := newCrawlSite(okReplies(inv.URLs...))

	report := CrawlInventory(inv, site.fetch, 4)

	if report.Checked != 3 {
		t.Fatalf("Checked = %d, want 3 (one start per url)", report.Checked)
	}
	if len(report.Failures) != 0 {
		t.Fatalf("Failures = %+v, want none on a clean run", report.Failures)
	}
	for _, url := range inv.URLs {
		if n := site.requested(url); n != 1 {
			t.Fatalf("GET %s requested %d times, want once", url, n)
		}
	}
}

func TestCrawlInventoryAcceptsLiteralRedirectRowsAnsweredWithTheirExpectedHop(t *testing.T) {
	t.Parallel()
	inv := Inventory{
		URLs: []string{"/en"},
		Redirects: []Redirect{
			{Source: "/old-page", Status: 308, Location: "/en/new-page"},
			{Source: "/temp-page", Status: 307, Location: "/en/temp-target"},
		},
	}
	site := newCrawlSite(okReplies("/en", "/en/new-page", "/en/temp-target"))
	site.replies["/old-page"] = permanent("/en/new-page")
	site.replies["/temp-page"] = permanent("/en/temp-target")

	report := CrawlInventory(inv, site.fetch, 2)

	if report.Checked != 3 {
		t.Fatalf("Checked = %d, want 3 (one url and two literal sources)", report.Checked)
	}
	if len(report.Failures) != 0 {
		t.Fatalf("Failures = %+v, want none: a 307 row answered 308 with its location passes", report.Failures)
	}
}

// TestCrawlInventoryReportsEachIncompatibleStartWithItsHopsAndFirstStatus gives
// each failure kind one start, and checks the reason, the hops, and the first
// status, and that no address beyond the failing hop was requested.
func TestCrawlInventoryReportsEachIncompatibleStartWithItsHopsAndFirstStatus(t *testing.T) {
	t.Parallel()
	longChain := map[string]crawlReply{
		"/en/long":    permanent("/long/hop-1"),
		"/long/hop-1": permanent("/long/hop-2"),
		"/long/hop-2": permanent("/long/hop-3"),
		"/long/hop-3": permanent("/long/hop-4"),
		"/long/hop-4": permanent("/long/hop-5"),
		"/long/hop-5": permanent("/long/hop-6"),
		"/long/hop-6": {status: http.StatusOK},
	}
	cases := []struct {
		name         string
		inv          Inventory
		replies      map[string]crawlReply
		url          string
		hops         []string
		firstStatus  int
		reason       string
		notRequested string
	}{
		{
			name:        "a 404 url",
			inv:         Inventory{URLs: []string{"/en/missing"}},
			url:         "/en/missing",
			hops:        []string{"/en/missing"},
			firstStatus: http.StatusNotFound,
			reason:      "404",
		},
		{
			name:        "a redirect loop",
			inv:         Inventory{URLs: []string{"/en/loop"}},
			replies:     map[string]crawlReply{"/en/loop": permanent("/en/loop-b"), "/en/loop-b": permanent("/en/loop")},
			url:         "/en/loop",
			hops:        []string{"/en/loop", "/en/loop-b"},
			firstStatus: http.StatusPermanentRedirect,
			reason:      "loop",
		},
		{
			name:         "a sixth hop",
			inv:          Inventory{URLs: []string{"/en/long"}},
			replies:      longChain,
			url:          "/en/long",
			hops:         []string{"/en/long", "/long/hop-1", "/long/hop-2", "/long/hop-3", "/long/hop-4", "/long/hop-5"},
			firstStatus:  http.StatusPermanentRedirect,
			reason:       "hops",
			notRequested: "/long/hop-6",
		},
		{
			name:        "a 307 first hop on a temporary row",
			inv:         Inventory{Redirects: []Redirect{{Source: "/en/temp", Status: 307, Location: "/en/perm"}}},
			replies:     map[string]crawlReply{"/en/temp": {status: http.StatusTemporaryRedirect, location: "/en/perm"}},
			url:         "/en/temp",
			hops:        []string{"/en/temp"},
			firstStatus: http.StatusTemporaryRedirect,
			reason:      "307",
		},
		{
			name:        "a request error",
			inv:         Inventory{URLs: []string{"/en/down"}},
			replies:     map[string]crawlReply{"/en/down": {err: errors.New("connection refused")}},
			url:         "/en/down",
			hops:        []string{"/en/down"},
			firstStatus: 0,
			reason:      "connection refused",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			site := newCrawlSite(tc.replies)

			report := CrawlInventory(tc.inv, site.fetch, 1)

			if report.Checked != 1 {
				t.Fatalf("Checked = %d, want 1", report.Checked)
			}
			if len(report.Failures) != 1 {
				t.Fatalf("Failures = %+v, want exactly one", report.Failures)
			}
			failure := report.Failures[0]
			if failure.URL != tc.url {
				t.Fatalf("failure URL = %q, want %q", failure.URL, tc.url)
			}
			if !slices.Equal(failure.Hops, tc.hops) {
				t.Fatalf("hops = %q, want %q", failure.Hops, tc.hops)
			}
			if failure.FirstStatus != tc.firstStatus {
				t.Fatalf("first status = %d, want %d", failure.FirstStatus, tc.firstStatus)
			}
			if !strings.Contains(failure.Reason, tc.reason) {
				t.Fatalf("reason = %q, want it to name %q", failure.Reason, tc.reason)
			}
			if tc.notRequested != "" && site.requested(tc.notRequested) != 0 {
				t.Fatalf("GET %s was requested beyond the failing hop", tc.notRequested)
			}
		})
	}
}

func TestCrawlInventoryFailsALiteralRedirectWhoseFirstHopDiffers(t *testing.T) {
	t.Parallel()
	inv := Inventory{Redirects: []Redirect{{Source: "/old-page", Status: 308, Location: "/en/new-page"}}}
	site := newCrawlSite(map[string]crawlReply{
		"/old-page":      permanent("/en/other-page"),
		"/en/other-page": {status: http.StatusOK},
	})

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 {
		t.Fatalf("Failures = %+v, want exactly one for the differing first hop", report.Failures)
	}
	failure := report.Failures[0]
	if failure.URL != "/old-page" || len(failure.Hops) == 0 || failure.Hops[0] != "/old-page" {
		t.Fatalf("failure = %+v, want the start /old-page with hops beginning /old-page", failure)
	}
	for _, want := range []string{"/en/new-page", "/en/other-page"} {
		if !strings.Contains(failure.Reason, want) {
			t.Fatalf("reason = %q, want it to name expected and actual hop %q", failure.Reason, want)
		}
	}
}

func TestCrawlInventoryRequestsThePatternRootAndTwoSampleSubPathsAndNoMore(t *testing.T) {
	t.Parallel()
	inv := Inventory{
		URLs:      []string{"/en", "/en/learn", "/en/learn/alpha", "/en/learn/beta"},
		Redirects: []Redirect{{Source: "/old/:path*", Status: 308, Location: "/en/:path*"}},
	}
	site := newCrawlSite(okReplies("/en", "/en/learn", "/en/learn/alpha", "/en/learn/beta"))
	site.replies["/old"] = permanent("/en")
	site.replies["/old/learn"] = permanent("/en/learn")
	site.replies["/old/learn/alpha"] = permanent("/en/learn/alpha")

	report := CrawlInventory(inv, site.fetch, 3)

	if report.Checked != 7 {
		t.Fatalf("Checked = %d, want 7 (four urls, the root, and two samples)", report.Checked)
	}
	if len(report.Failures) != 0 {
		t.Fatalf("Failures = %+v, want none", report.Failures)
	}
	want := []string{"/old", "/old/learn", "/old/learn/alpha"}
	if got := site.requestedWithPrefix("/old"); !slices.Equal(got, want) {
		t.Fatalf("requests under /old = %q, want exactly %q", got, want)
	}
}

func TestCrawlInventoryFailsAPatternRootWhoseFirstHopDiffers(t *testing.T) {
	t.Parallel()
	inv := Inventory{
		URLs:      []string{"/en/learn"},
		Redirects: []Redirect{{Source: "/old/:path*", Status: 308, Location: "/en/:path*"}},
	}
	site := newCrawlSite(okReplies("/en/learn"))
	site.replies["/old"] = permanent("/en/elsewhere")
	site.replies["/old/learn"] = permanent("/en/learn")

	report := CrawlInventory(inv, site.fetch, 2)

	if len(report.Failures) != 1 || report.Failures[0].URL != "/old" {
		t.Fatalf("Failures = %+v, want exactly the bare root /old to fail", report.Failures)
	}
}

func TestCrawlInventoryRequestsOnlyTheBareRootForAPatternWithNoSampleURL(t *testing.T) {
	t.Parallel()
	inv := Inventory{
		URLs:      []string{"/en"},
		Redirects: []Redirect{{Source: "/gone/:path*", Status: 308, Location: "/elsewhere/:path*"}},
	}
	site := newCrawlSite(okReplies("/en", "/elsewhere"))
	site.replies["/gone"] = permanent("/elsewhere")

	report := CrawlInventory(inv, site.fetch, 2)

	if report.Checked != 2 {
		t.Fatalf("Checked = %d, want 2 (the url and the bare root)", report.Checked)
	}
	if len(report.Failures) != 0 {
		t.Fatalf("Failures = %+v, want none", report.Failures)
	}
	if got, want := site.requestedWithPrefix("/gone"), []string{"/gone"}; !slices.Equal(got, want) {
		t.Fatalf("requests under /gone = %q, want only %q", got, want)
	}
}

func TestCrawlInventoryFailsEachStartOnceAndSortsFailuresByURL(t *testing.T) {
	t.Parallel()
	inv := Inventory{URLs: []string{"/en/zeta-missing", "/en/alpha-missing", "/en/ok"}}
	site := newCrawlSite(okReplies("/en/ok"))

	report := CrawlInventory(inv, site.fetch, 3)

	if report.Checked != 3 {
		t.Fatalf("Checked = %d, want 3", report.Checked)
	}
	var urls []string
	for _, failure := range report.Failures {
		urls = append(urls, failure.URL)
	}
	if want := []string{"/en/alpha-missing", "/en/zeta-missing"}; !slices.Equal(urls, want) {
		t.Fatalf("failure URLs = %q, want %q", urls, want)
	}
	for _, url := range inv.URLs {
		if n := site.requested(url); n != 1 {
			t.Fatalf("GET %s requested %d times, want one attempt and no retry", url, n)
		}
	}
}

func TestCrawlInventoryRequestsADuplicateStartOnce(t *testing.T) {
	t.Parallel()
	inv := Inventory{URLs: []string{"/en", "/en"}}
	site := newCrawlSite(okReplies("/en"))

	report := CrawlInventory(inv, site.fetch, 2)

	if report.Checked != 1 {
		t.Fatalf("Checked = %d, want 1 for a duplicated start", report.Checked)
	}
	if n := site.requested("/en"); n != 1 {
		t.Fatalf("GET /en requested %d times, want once", n)
	}
}

func TestCrawlInventoryKeepsConcurrencyWithinItsClamp(t *testing.T) {
	t.Parallel()
	var urls []string
	for index := range 24 {
		urls = append(urls, fmt.Sprintf("/en/page-%02d", index))
	}
	inv := Inventory{URLs: urls}
	cases := []struct {
		concurrency int
		maxInFlight int
		exact       bool
	}{
		{concurrency: 20, maxInFlight: MaxCrawlConcurrency},
		{concurrency: 1, maxInFlight: 1, exact: true},
		{concurrency: 0, maxInFlight: 1, exact: true},
	}
	for _, tc := range cases {
		t.Run(fmt.Sprintf("concurrency %d", tc.concurrency), func(t *testing.T) {
			t.Parallel()
			site := newCrawlSite(okReplies(urls...))

			report := CrawlInventory(inv, site.fetch, tc.concurrency)

			if report.Checked != len(urls) {
				t.Fatalf("Checked = %d, want %d", report.Checked, len(urls))
			}
			if len(report.Failures) != 0 {
				t.Fatalf("Failures = %+v, want none", report.Failures)
			}
			if tc.exact && site.maxInFlight != tc.maxInFlight {
				t.Fatalf("max in flight = %d, want exactly %d", site.maxInFlight, tc.maxInFlight)
			}
			if site.maxInFlight > tc.maxInFlight {
				t.Fatalf("max in flight = %d, want at most %d", site.maxInFlight, tc.maxInFlight)
			}
		})
	}
}

// deadEndStart is the old-site path the dead-end tests start their chains from.
const deadEndStart = "/old"

// allowDeadEnd lists deadEndStart in KnownOldSiteDeadEnds, ending at final, for the rest of the test.
func allowDeadEnd(t *testing.T, final string) {
	t.Helper()
	start := deadEndStart
	KnownOldSiteDeadEnds[start] = final
	t.Cleanup(func() { delete(KnownOldSiteDeadEnds, start) })
}

// deadEndSite is a pattern row whose bare root answers 308 to /en, which answers
// 308 to /legacy/dead. Nothing answers at /legacy/dead, so the chain ends 404 there.
func deadEndSite() (Inventory, *crawlSite) {
	inv := Inventory{Redirects: []Redirect{{Source: "/old/:path*", Status: 308, Location: "/en/:path*"}}}
	site := newCrawlSite(map[string]crawlReply{})
	site.replies["/old"] = permanent("/en")
	site.replies["/en"] = permanent("/legacy/dead")
	return inv, site
}

//nolint:paralleltest // allowDeadEnd swaps the package-level dead-end allow list, so it runs alone
func TestCrawlInventoryPassesAnAllowlistedDeadEndThatEndsAt404AtItsRecordedAddress(t *testing.T) {
	inv, site := deadEndSite()
	allowDeadEnd(t, "/legacy/dead")

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 0 {
		t.Fatalf("Failures = %+v, want none: the allowlisted dead end ends 404 at its recorded address", report.Failures)
	}
}

//nolint:paralleltest // allowDeadEnd swaps the package-level dead-end allow list, so it runs alone
func TestCrawlInventoryFailsAnAllowlistedDeadEndThatEndsAtADifferentAddress(t *testing.T) {
	inv, site := deadEndSite()
	allowDeadEnd(t, "/legacy/other")

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 {
		t.Fatalf("Failures = %+v, want exactly one", report.Failures)
	}
	failure := report.Failures[0]
	if failure.Status != http.StatusNotFound || strings.Contains(failure.Reason, "stale") {
		t.Fatalf("failure = %+v, want the 404 at /legacy/dead reported, not a stale entry", failure)
	}
}

//nolint:paralleltest // allowDeadEnd swaps the package-level dead-end allow list, so it runs alone
func TestCrawlInventoryFailsAnAllowlistedStartThatNowEnds200AsStale(t *testing.T) {
	inv, site := deadEndSite()
	site.replies["/legacy/dead"] = crawlReply{status: http.StatusOK}
	allowDeadEnd(t, "/legacy/dead")

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 || !strings.Contains(report.Failures[0].Reason, "stale") {
		t.Fatalf("Failures = %+v, want exactly one failure whose reason says the entry is stale", report.Failures)
	}
}

//nolint:paralleltest // allowDeadEnd swaps the package-level dead-end allow list, so it runs alone
func TestCrawlInventoryFailsAnAllowlistedDeadEndThatEnds500(t *testing.T) {
	inv, site := deadEndSite()
	site.replies["/legacy/dead"] = crawlReply{status: http.StatusInternalServerError}
	allowDeadEnd(t, "/legacy/dead")

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 || report.Failures[0].Status != http.StatusInternalServerError {
		t.Fatalf("Failures = %+v, want exactly one failure with the final status 500", report.Failures)
	}
}

func TestCrawlInventoryFailsANonAllowlistedRedirectStartThatEnds404(t *testing.T) {
	t.Parallel()
	inv, site := deadEndSite()

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 || report.Failures[0].URL != "/old" || report.Failures[0].Status != http.StatusNotFound {
		t.Fatalf("Failures = %+v, want the non-allowlisted /old to fail with the final 404", report.Failures)
	}
}

//nolint:paralleltest // allowDeadEnd swaps the package-level dead-end allow list, so it runs alone
func TestCrawlInventoryFailsAnAllowlistedStartWhoseFirstHopIsWrong(t *testing.T) {
	inv, site := deadEndSite()
	site.replies["/old"] = permanent("/elsewhere")
	allowDeadEnd(t, "/elsewhere")

	report := CrawlInventory(inv, site.fetch, 1)

	if len(report.Failures) != 1 || !strings.Contains(report.Failures[0].Reason, "first hop") {
		t.Fatalf("Failures = %+v, want the wrong first hop to fail even when allowlisted", report.Failures)
	}
}

func TestKnownOldSiteDeadEndsListsTheTwoOldAppDeadEnds(t *testing.T) {
	t.Parallel()
	want := map[string]string{
		"/en/learn/software-engineering/infrastructure/concepts":        "/en/learn/legacy/software-engineering/infrastructure/by-concept",
		"/en/learn/software-engineering/infrastructure/concepts/how-to": "/en/learn/legacy/software-engineering/infrastructure/by-example",
	}
	for start, final := range want {
		got, listed := KnownOldSiteDeadEnds[start]
		if !listed || got != final {
			t.Fatalf("KnownOldSiteDeadEnds[%q] = %q (listed %t), want %q", start, got, listed, final)
		}
	}
}

// crawlSitemapOf builds a sitemap whose locations are paths on the old origin.
func crawlSitemapOf(paths ...string) []byte {
	var body strings.Builder
	body.WriteString(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`)
	for _, path := range paths {
		body.WriteString("<url><loc>http://localhost:3102" + path + "</loc></url>")
	}
	body.WriteString("</urlset>")
	return []byte(body.String())
}

func TestCrawlSitemapPassesEveryEntryThatAnswers200WithOneRequestEach(t *testing.T) {
	t.Parallel()
	paths := []string{"/en", "/en/learn", "/en/learn/alpha"}
	site := newCrawlSite(okReplies(paths...))

	report, err := CrawlSitemap(crawlSitemapOf(paths...), site.fetch, 2)
	if err != nil {
		t.Fatalf("CrawlSitemap: %v", err)
	}
	if report.Checked != 3 || len(report.Failures) != 0 {
		t.Fatalf("report = %+v, want three checked entries and no failures", report)
	}
	for _, path := range paths {
		if n := site.requested(path); n != 1 {
			t.Fatalf("GET %s requested %d times, want once", path, n)
		}
	}
}

func TestCrawlSitemapFailsAnEntryThatAnswers308WithoutFollowingIt(t *testing.T) {
	t.Parallel()
	site := newCrawlSite(okReplies("/en"))
	site.replies["/en/moved"] = permanent("/en/moved-to")
	site.replies["/en/moved-to"] = crawlReply{status: http.StatusOK}

	report, err := CrawlSitemap(crawlSitemapOf("/en", "/en/moved"), site.fetch, 2)
	if err != nil {
		t.Fatalf("CrawlSitemap: %v", err)
	}
	if len(report.Failures) != 1 {
		t.Fatalf("Failures = %+v, want exactly the 308 entry", report.Failures)
	}
	failure := report.Failures[0]
	if failure.URL != "/en/moved" || failure.FirstStatus != http.StatusPermanentRedirect {
		t.Fatalf("failure = %+v, want /en/moved with first status 308", failure)
	}
	if !slices.Equal(failure.Hops, []string{"/en/moved"}) {
		t.Fatalf("hops = %q, want only the entry itself", failure.Hops)
	}
	if n := site.requested("/en/moved-to"); n != 0 {
		t.Fatalf("the sitemap check followed the redirect %d times, want none", n)
	}
}

func TestCrawlSitemapFailsAnEntryThatAnswers404(t *testing.T) {
	t.Parallel()
	site := newCrawlSite(okReplies("/en"))

	report, err := CrawlSitemap(crawlSitemapOf("/en", "/en/gone"), site.fetch, 2)
	if err != nil {
		t.Fatalf("CrawlSitemap: %v", err)
	}
	if len(report.Failures) != 1 || report.Failures[0].URL != "/en/gone" {
		t.Fatalf("Failures = %+v, want exactly /en/gone", report.Failures)
	}
	if report.Failures[0].FirstStatus != http.StatusNotFound {
		t.Fatalf("first status = %d, want 404", report.Failures[0].FirstStatus)
	}
}

func TestCrawlSitemapReturnsAnErrorForAnEmptyOrMalformedSitemap(t *testing.T) {
	t.Parallel()
	site := newCrawlSite(nil)
	cases := map[string][]byte{
		"empty":     []byte(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`),
		"malformed": []byte(`<urlset><url><loc>http://localhost:3102/en</url>`),
	}
	for name, sitemap := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			if _, err := CrawlSitemap(sitemap, site.fetch, 2); err == nil {
				t.Fatalf("CrawlSitemap on the %s sitemap returned no error", name)
			}
		})
	}
}

func TestParseInventoryDecodesTheCommittedShapeAndRejectsBadJSON(t *testing.T) {
	t.Parallel()
	good := []byte(`{"sourceRevision":"abc123","urls":["/en"],"redirects":[{"source":"/old","status":308,"location":"/en"}]}`)
	inv, err := ParseInventory(good)
	if err != nil {
		t.Fatalf("ParseInventory good JSON: %v", err)
	}
	want := Inventory{
		SourceRevision: "abc123",
		URLs:           []string{"/en"},
		Redirects:      []Redirect{{Source: "/old", Status: 308, Location: "/en"}},
	}
	if !reflect.DeepEqual(inv, want) {
		t.Fatalf("inventory = %+v, want %+v", inv, want)
	}
	if _, err := ParseInventory([]byte(`{"urls": [`)); err == nil {
		t.Fatal("ParseInventory bad JSON returned no error")
	}
}
