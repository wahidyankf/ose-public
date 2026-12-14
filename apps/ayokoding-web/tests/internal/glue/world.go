package glue

import (
	"net" //nolint:depguard // the integration and e2e adapters open loopback sockets; the unit adapter opens none
	"net/http"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/redirect"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// World carries one scenario from Given through Then.
type World struct {
	adapter         string
	cfg             web.Config
	handler         http.Handler
	env             map[string]string
	args            []string
	status          int
	header          http.Header
	body            string
	requests        []recordedRequest
	resolvedPort    int
	listenerStarted bool
	startErr        error
	// baseURL routes client calls to a scenario server; empty means the
	// in-process handler (unit).
	baseURL string
	// stops cleans up scenario-owned servers and stubs.
	stops []func()
	// external records coexistence listeners (unit fakes, integration stubs).
	external map[int]bool
	// progress browser doubles: rewrite origin, existing-site origin, and
	// unrelated site settings that reset must preserve.
	progress         *progressDouble
	existingProgress *progressDouble
	settings         map[string]string
	progressPage     string
	focus            string
	// tool journey state.
	journey string
	// path journey state.
	pathID      string
	courseID    string
	history     []string
	r6FirstBody string
	// search journey state.
	searchOpen   bool
	searchQuery  string
	searchTyped  string
	searchPicked string
	// shell journey state.
	locale        string
	theme         string
	sidebarWidth  int
	mobileNavOpen bool
	viewportWidth string
	// content journey state.
	diagnostic string
	shortcode  string
	structure  string
	clipboard  string
	// local-dev journey state.
	flagPort string
	hashes   map[string]string
	// content-tree journey state.
	tree treeState
	// entry-page journey state: the reply each locale's index page gave.
	entry entryState
	// caching journey state: the validators, responses, and target of the production-caching scenarios.
	caching cachingState
	// url-compatibility journey state: the chain start, and the chain outcome.
	chainStart  string
	chainResult redirect.ChainResult
	chainErr    error
	// crawl journey state: the inventory a crawl walks, its outcome, and the
	// outcome of the sitemap crawl.
	inventory       parity.Inventory
	crawl           parity.CrawlReport
	sitemapCrawl    parity.CrawlReport
	sitemapCrawlErr error
	// realCorpus marks a default-corpus scenario that launches with no fixture.
	realCorpus bool
	// real holds the witnesses the P7-FE real-corpus scenarios found by rule.
	real realCorpusState
	// courseStart is the Start course journey: the Start target the scenario followed.
	courseStart courseStartState
	// exitCode and exitStderr keep a refused launch for its Then step.
	exitCode   int
	exitStderr string
	// learn-entry page and htmx fragment replies of the current scenario.
	learnPage string
	fragments []fragmentReply
	// portSeq numbers the unit adapter's free ports; corpusSeq numbers its
	// in-memory corpus roots; unitTree holds those roots (unit adapter only).
	portSeq   int
	corpusSeq int
	unitTree  fstest.MapFS
	// lifecycle state: the server the scenario drives, its in-memory listener (unit), the app process and its port
	// (integration and e2e), the request in progress, the shutdown result, and the responses of a header scenario.
	server       *web.Server
	mem          *memServer
	process      *Process
	processPort  int
	inflight     net.Conn
	inflightHead []byte
	shutdownErr  chan error
	replies      []headerReply
}

// NewWorld builds the per-scenario state for the named adapter. The default
// configuration is resolved from an empty scenario record, never the process.
func NewWorld(adapter string) *World {
	cfg, err := web.ResolveConfig(nil, scenarioEnvironment(nil))
	if err != nil {
		panic("glue: the empty launcher configuration must resolve: " + err.Error())
	}
	cfg.Port = web.DefaultPort
	deps := wiring.SeedFixtureDeps("parity", web.CannedSources())
	server := web.NewServer(cfg, deps)
	return &World{
		unitTree:         fstest.MapFS{},
		adapter:          adapter,
		cfg:              cfg,
		server:           server,
		handler:          server.Handler(),
		env:              map[string]string{},
		external:         map[int]bool{},
		progress:         newProgressDouble(),
		existingProgress: newProgressDouble(),
		settings:         map[string]string{"theme": "light", "ayokoding-sidebar-width": "240"},
		locale:           "en",
		theme:            "light",
		sidebarWidth:     240,
	}
}
