package parity

import (
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"sync"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/redirect"
)

// MaxCrawlConcurrency is the most addresses a crawl keeps in flight at once.
const MaxCrawlConcurrency = 8

// KnownOldSiteDeadEnds is the allowlist of redirect starts the previous site also
// never served. Each start maps to the exact final address its chain ends on.
// A listed start may end 404 at that address, and only when its first hop is
// correct. Any other outcome still fails, and an entry whose start now ends 200
// fails as stale, so the list cannot rot.
func KnownOldSiteDeadEnds() map[string]string {
	return map[string]string{
		// The earlier TypeScript site answers this chain with 404 at the same final address
		// (evidence: https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P7-Crawl/c3-old-app-bare-roots.txt).
		"/en/learn/software-engineering/infrastructure/concepts": "/en/learn/legacy/software-engineering/infrastructure/by-concept",
		// The earlier TypeScript site answers this chain with 404 at the same final address
		// (evidence: https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P7-Crawl/c3-old-app-bare-roots.txt).
		"/en/learn/software-engineering/infrastructure/concepts/how-to": "/en/learn/legacy/software-engineering/infrastructure/by-example",
	}
}

// patternSuffix marks a redirect source or destination that holds a catch-all segment.
const patternSuffix = "/:path*"

// sampleSubPaths is how many inventory URLs under a pattern's destination a crawl samples.
const sampleSubPaths = 2

// CrawlFailure is one start of a crawl that is not compatible. Hops lists every
// address requested for that start, in order; the first is URL. FirstStatus is
// the status of the first answer. Status is the status of the last answer, and
// zero when the request itself failed. Reason says why the start failed.
type CrawlFailure struct {
	URL         string
	Hops        []string
	FirstStatus int
	Status      int
	Reason      string
}

// CrawlReport is the outcome of one crawl. Checked counts the starts requested.
// Failures lists the starts that are not compatible, sorted by URL.
type CrawlReport struct {
	Checked  int
	Failures []CrawlFailure
}

// CrawlInventory requests every start the inventory names, once each, and
// reports each start that is not compatible. A plain URL must answer 200 within
// five permanent redirects. A redirect row must answer 308 to its location; its
// declared status is not compared. A pattern row adds its bare root, which must
// answer 308 to the destination prefix, and up to two inventory URLs under that
// prefix, each requested at the source the pattern maps it from. A redirect start
// listed in KnownOldSiteDeadEnds may instead end 404 at its recorded address. The
// concurrency is clamped to 1 through MaxCrawlConcurrency.
func CrawlInventory(inv Inventory, fetch redirect.ChainFetch, concurrency int) CrawlReport {
	return crawlInventory(inv, fetch, concurrency, KnownOldSiteDeadEnds())
}

// crawlInventory is CrawlInventory with the dead-end allowlist given, so a test can name its own dead ends.
func crawlInventory(inv Inventory, fetch redirect.ChainFetch, concurrency int, deadEnds map[string]string) CrawlReport {
	starts := inventoryStarts(inv)
	return newCrawlReport(len(starts), runStarts(starts, fetch, concurrency, deadEnds))
}

// CrawlSitemap requests each sitemap location once, with no redirect follow,
// and reports each location that does not answer 200. It returns an error when
// the sitemap is malformed or lists no location.
func CrawlSitemap(sitemap []byte, fetch redirect.ChainFetch, concurrency int) (CrawlReport, error) {
	paths, err := sitemapPaths(sitemap)
	if err != nil {
		return CrawlReport{}, fmt.Errorf("crawl sitemap: %w", err)
	}
	if len(paths) == 0 {
		return CrawlReport{}, errEmptySitemap
	}
	starts := make([]crawlStart, 0, len(paths))
	for _, path := range paths {
		starts = append(starts, crawlStart{url: path, kind: directStart})
	}
	return newCrawlReport(len(starts), runStarts(starts, fetch, concurrency, KnownOldSiteDeadEnds())), nil
}

// ParseInventory decodes the committed inventory file. It is the one parser
// the gap report and the crawl share.
func ParseInventory(data []byte) (Inventory, error) {
	var inventory Inventory
	if err := json.Unmarshal(data, &inventory); err != nil {
		return Inventory{}, fmt.Errorf("decode inventory: %w", err)
	}
	return inventory, nil
}

// startKind says what the first answer of a crawl start must be.
type startKind int

const (
	// chainStart must reach 200 through at most five permanent redirects.
	chainStart startKind = iota
	// redirectStart must answer 308 to its expected location, then reach 200 the same way.
	redirectStart
	// directStart must answer 200 at once, with no redirect followed.
	directStart
)

// crawlStart is one address a crawl requests, with the kind of answer it must give.
type crawlStart struct {
	url    string
	kind   startKind
	expect string // redirectStart only: the location the first answer names
}

// newCrawlReport sorts the failures by URL and returns the report.
func newCrawlReport(checked int, failures []CrawlFailure) CrawlReport {
	slices.SortFunc(failures, func(a, b CrawlFailure) int { return strings.Compare(a.URL, b.URL) })
	return CrawlReport{Checked: checked, Failures: failures}
}

// inventoryStarts lists each address the inventory names, once. The redirect
// starts come first, so a URL that is also a redirect source keeps the expectation.
func inventoryStarts(inv Inventory) []crawlStart {
	starts := make([]crawlStart, 0, len(inv.Redirects)+len(inv.URLs))
	for _, redirect := range inv.Redirects {
		starts = append(starts, redirectStarts(redirect, inv.URLs)...)
	}
	for _, url := range inv.URLs {
		starts = append(starts, crawlStart{url: url, kind: chainStart})
	}
	return uniqueStarts(starts)
}

// uniqueStarts keeps the first start of each address.
func uniqueStarts(starts []crawlStart) []crawlStart {
	seen := make(map[string]bool, len(starts))
	unique := make([]crawlStart, 0, len(starts))
	for _, start := range starts {
		if !seen[start.url] {
			seen[start.url] = true
			unique = append(unique, start)
		}
	}
	return unique
}

// redirectStarts lists the starts one redirect row adds. A literal source is one
// start, expected to answer 308 to its location. A pattern source adds its bare
// root, expected to answer 308 to the destination prefix, and its samples.
func redirectStarts(redirect Redirect, urls []string) []crawlStart {
	if !strings.HasSuffix(redirect.Source, patternSuffix) {
		return []crawlStart{{url: redirect.Source, kind: redirectStart, expect: redirect.Location}}
	}
	from := strings.TrimSuffix(redirect.Source, patternSuffix)
	to := strings.TrimSuffix(redirect.Location, patternSuffix)
	samples := sampleStarts(from, to, urls)
	starts := make([]crawlStart, 0, 1+len(samples))
	starts = append(starts, crawlStart{url: from, kind: redirectStart, expect: to})
	return append(starts, samples...)
}

// sampleStarts picks up to sampleSubPaths inventory URLs under the destination
// prefix, in inventory order. Each is requested at the source the pattern maps
// it from, and is expected to answer 308 to the URL itself.
func sampleStarts(from, toPrefix string, urls []string) []crawlStart {
	var starts []crawlStart
	for _, url := range urls {
		if len(starts) == sampleSubPaths {
			break
		}
		if sub, under := strings.CutPrefix(url, toPrefix+"/"); under {
			starts = append(starts, crawlStart{url: from + "/" + sub, kind: redirectStart, expect: url})
		}
	}
	return starts
}

// clampConcurrency keeps the worker count between 1 and MaxCrawlConcurrency.
func clampConcurrency(concurrency int) int {
	return min(max(concurrency, 1), MaxCrawlConcurrency)
}

// runStarts checks each start on a pool of workers and returns the failures in
// no particular order. The workers share only the queue of starts and the
// channel their failures return on.
func runStarts(starts []crawlStart, fetch redirect.ChainFetch, concurrency int, deadEnds map[string]string) []CrawlFailure {
	queue := make(chan crawlStart, len(starts))
	for _, start := range starts {
		queue <- start
	}
	close(queue)

	failed := make(chan CrawlFailure)
	var workers sync.WaitGroup
	for range clampConcurrency(concurrency) {
		workers.Go(func() {
			for start := range queue {
				if failure, bad := checkStart(start, fetch, deadEnds); bad {
					failed <- failure
				}
			}
		})
	}
	go func() {
		workers.Wait()
		close(failed)
	}()

	var failures []CrawlFailure
	for failure := range failed {
		failures = append(failures, failure)
	}
	return failures
}

// checkStart requests one start and returns its failure, if its answer is not compatible.
func checkStart(start crawlStart, fetch redirect.ChainFetch, deadEnds map[string]string) (CrawlFailure, bool) {
	trace := &walk{fetch: fetch}
	var reason string
	switch start.kind {
	case directStart:
		reason = trace.direct(start.url)
	case redirectStart:
		reason = trace.redirect(start.url, start.expect)
	case chainStart:
		reason = trace.chain(start.url)
	}
	reason = deadEndVerdict(start, trace, reason, deadEnds)
	if reason == "" {
		return CrawlFailure{}, false
	}
	return trace.failure(start.url, reason), true
}

// deadEndVerdict applies the dead-end allowlist, KnownOldSiteDeadEnds outside tests, to a start's reason. A listed start
// that reaches 200 is stale. A listed redirect start ending 404 at its recorded
// address is accepted. Any other outcome keeps its reason.
func deadEndVerdict(start crawlStart, trace *walk, reason string, deadEnds map[string]string) string {
	final, listed := deadEnds[start.url]
	switch {
	case !listed:
		return reason
	case reason == "":
		return fmt.Sprintf("stale allowlist entry: %s now answers 200; remove it from KnownOldSiteDeadEnds", start.url)
	case start.kind == redirectStart && trace.endsAt(final, statusNotFound):
		return ""
	default:
		return reason
	}
}

// crawlAnswer is one response: its status and the location it names.
type crawlAnswer struct {
	status   int
	location string
}

// walk records the requests one start makes: each address in order, and the
// status each answered, zero when the request failed. It belongs to one start.
type walk struct {
	fetch    redirect.ChainFetch
	hops     []string
	statuses []int
	held     *crawlAnswer // a first answer already requested, given to the chain once
}

// request makes one GET and records it.
func (w *walk) request(path string) (crawlAnswer, error) {
	status, location, err := w.fetch(path)
	if err != nil {
		status = 0
	}
	w.hops = append(w.hops, path)
	w.statuses = append(w.statuses, status)
	return crawlAnswer{status: status, location: location}, err
}

// get is the fetch the redirect chain takes. It returns the held answer once, so
// the start's first address is requested only once.
func (w *walk) get(path string) (int, string, error) {
	if w.held != nil {
		held := *w.held
		w.held = nil
		return held.status, held.location, nil
	}
	got, err := w.request(path)
	return got.status, got.location, err
}

// direct checks a directStart: one request, which must answer 200.
func (w *walk) direct(path string) string {
	got, err := w.request(path)
	if err != nil {
		return err.Error()
	}
	if got.status != statusOK {
		return fmt.Sprintf("answered %d, want 200", got.status)
	}
	return ""
}

// chain checks a chainStart by following its permanent redirects to a 200.
func (w *walk) chain(path string) string {
	if _, err := redirect.FollowRedirectChain(w.get, path); err != nil {
		return err.Error()
	}
	return ""
}

// redirect checks a redirectStart: its first answer must be 308 to expect, and
// the chain from there must reach 200.
func (w *walk) redirect(path, expect string) string {
	got, err := w.request(path)
	if err != nil {
		return err.Error()
	}
	if got.status != statusPermanentRedirect {
		return fmt.Sprintf("answered %d, want 308 to %q", got.status, expect)
	}
	if got.location != expect {
		return fmt.Sprintf("first hop is %q, want %q", got.location, expect)
	}
	w.held = &got
	return w.chain(path)
}

// endsAt reports whether the walk passed its first hop, so it recorded a second
// address, and its last answer was status at address. A redirect start records
// a second address only after its first hop is the expected location.
func (w *walk) endsAt(address string, status int) bool {
	last := len(w.hops) - 1
	return last >= 1 && w.hops[last] == address && w.statuses[last] == status
}

// failure builds the failure of a start whose walk gave the reason. Every check
// makes at least one request before it can give a reason.
func (w *walk) failure(url, reason string) CrawlFailure {
	return CrawlFailure{
		URL:         url,
		Hops:        w.hops,
		FirstStatus: w.statuses[0],
		Status:      w.statuses[len(w.statuses)-1],
		Reason:      reason,
	}
}
