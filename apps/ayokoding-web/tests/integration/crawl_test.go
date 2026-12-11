package integration_test

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/redirect"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// committedInventory is the previous site's committed inventory, relative to
// this package directory.
const committedInventory = "../../../ayokoding-web-be-e2e/fixtures/www-url-inventory.json"

// maxPrintedFailures bounds the failure lines a failing crawl prints.
const maxPrintedFailures = 20

// crawlServer starts the launcher's default configuration over httptest on the
// real repository. It returns the server and a fetch that sends one GET per
// address and follows no redirect.
func crawlServer(t *testing.T) (*httptest.Server, redirect.ChainFetch) {
	t.Helper()
	working, err := os.Getwd()
	if err != nil {
		t.Fatalf("Getwd: %v", err)
	}
	noLauncher := func(string) (string, bool) { return "", false }
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, web.Sources{Environment: noLauncher, Root: os.DirFS, Working: working})
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	server := httptest.NewServer(web.NewServer(cfg, deps).Handler())
	t.Cleanup(server.Close)

	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}
	fetch := func(path string) (int, string, error) {
		response, err := httpGet(t, client, server.URL+path)
		if err != nil {
			return 0, "", err
		}
		if err := response.Body.Close(); err != nil {
			return 0, "", err
		}
		return response.StatusCode, response.Header.Get("Location"), nil
	}
	return server, fetch
}

// reportFailures prints the count of starts checked, then each failure with its
// URL, hops, first status, and reason, up to maxPrintedFailures lines, then the total.
func reportFailures(t *testing.T, report parity.CrawlReport) {
	t.Helper()
	t.Errorf("Checked = %d", report.Checked)
	for index, failure := range report.Failures {
		if index == maxPrintedFailures {
			break
		}
		t.Errorf("%s hops=%q first=%d: %s", failure.URL, failure.Hops, failure.FirstStatus, failure.Reason)
	}
	t.Errorf("total failures: %d", len(report.Failures))
}

// TestCrawlCommittedInventoryOverEveryURL crawls every start the committed
// inventory names against the running default configuration. Every start must
// answer 200, or reach 200 through at most five permanent redirects.
func TestCrawlCommittedInventoryOverEveryURL(t *testing.T) {
	t.Parallel()
	raw, err := os.ReadFile(committedInventory)
	if err != nil {
		t.Fatalf("committed inventory missing or unreadable at %s: %v", committedInventory, err)
	}
	inv, err := parity.ParseInventory(raw)
	if err != nil {
		t.Fatalf("ParseInventory %s: %v", committedInventory, err)
	}
	_, fetch := crawlServer(t)

	report := parity.CrawlInventory(inv, fetch, 8)

	if report.Checked < len(inv.URLs) {
		t.Fatalf("Checked = %d, want at least the %d urls of the inventory", report.Checked, len(inv.URLs))
	}
	t.Logf("Checked = %d of %d inventory urls, with %d redirect rows", report.Checked, len(inv.URLs), len(inv.Redirects))
	if len(report.Failures) != 0 {
		reportFailures(t, report)
		t.FailNow()
	}
}

// TestSitemapEntriesAnswerDirectly crawls each <loc> of the sitemap once, with
// no redirect follow. Every entry must answer 200 at once.
func TestSitemapEntriesAnswerDirectly(t *testing.T) {
	t.Parallel()
	server, fetch := crawlServer(t)
	response, err := httpGet(t, http.DefaultClient, server.URL+"/sitemap.xml")
	if err != nil {
		t.Fatalf("GET /sitemap.xml: %v", err)
	}
	raw, err := io.ReadAll(response.Body)
	closeBody(t, response)
	if err != nil {
		t.Fatalf("read /sitemap.xml: %v", err)
	}
	body := string(raw)
	entries := strings.Count(body, "<loc>")
	if entries == 0 {
		t.Fatalf("the sitemap lists no <loc> entries: %.200q", body)
	}

	report, err := parity.CrawlSitemap(raw, fetch, 8)
	if err != nil {
		t.Fatalf("CrawlSitemap: %v", err)
	}
	if report.Checked != entries {
		t.Fatalf("Checked = %d, want the %d <loc> entries of the sitemap", report.Checked, entries)
	}
	t.Logf("Checked = %d of %d sitemap entries", report.Checked, entries)
	if len(report.Failures) != 0 {
		reportFailures(t, report)
		t.FailNow()
	}
}
