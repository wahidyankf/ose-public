package web

import (
	"io/fs"
	"runtime"
	"sort"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// Read-only source roots the launcher honors. They mirror the documented
// .env.example settings. When unset, the default corpus is discovered from the
// repository root (see ResolveCorpus).
const (
	EnvContentDir   = "AYOKODING_WEB_CONTENT_DIR"
	EnvManifestsDir = "AYOKODING_WEB_MANIFESTS_DIR"
	envShowDrafts   = "AYOKODING_WEB_SHOW_DRAFTS"
)

// Sources is the port the seed reads launcher variables and source roots
// through. The binary passes the process environment and os.DirFS; unit
// tests pass recorded values and in-memory trees.
type Sources struct {
	Environment Environment
	Root        func(dir string) fs.FS
	// Working is the launcher's working directory, the start of the walk up to
	// repo-config.yml that discovers the default corpus roots.
	Working string
}

// CannedSources reads nothing: no launcher variables and no source roots, so
// the canned parity corpus serves.
func CannedSources() Sources {
	return Sources{Environment: noEnvironment}
}

// Canned is the data a fixture serves: the canned pages and learning paths, the fixture redirects, and the shared tool
// datasets. The fixture and shared-data adapters supply it through wiring.
type Canned struct {
	Pages      []content.Page
	Paths      *coursepaths.FakeStore
	Redirects  map[string]string
	Benchmark  *benchmark.Dataset
	Calculator calculator.Dataset
	Matrix     calculator.RoleMatrix
}

// FixtureDeps builds the Deps a fixture serves from the canned data: the canned corpus that handler unit tests and the
// BDD unit driver serve, and that a selected fixture serves in the binary. The "unavailable-catalog" fixture empties
// the catalog for the E2E unavailable mode. It reads no source roots; wiring overlays the file-backed roots.
func FixtureDeps(fixture string, sources Sources, data Canned) Deps {
	empty := fixture == FixtureUnavailableCatalog
	pages := data.Pages
	if empty {
		pages = nil
	}
	canned := content.NewFakeStore(pages)
	// The draft setting applies to the canned corpus too, not only to a
	// file-backed root, so AYOKODING_WEB_SHOW_DRAFTS=true always shows drafts.
	canned.ShowDrafts(ShowDraftsEnabled(sources.Environment))
	deps := Deps{
		Content:    canned,
		Paths:      data.Paths,
		Benchmark:  data.Benchmark,
		Redirects:  data.Redirects,
		Calculator: data.Calculator,
		Matrix:     data.Matrix,
	}
	deps.Index = search.Build(canned.Searchable(), CourseTitles(deps.Paths), runtime.GOMAXPROCS(0))
	if empty {
		deps.CatalogErr = errUnavailableCatalog
	}
	return deps
}

// ExplicitRoot returns the trimmed value of a source-root variable, or "" when
// the variable is unset or blank.
func ExplicitRoot(sources Sources, variable string) string {
	value, ok := sources.Environment(variable)
	if !ok {
		return ""
	}
	return strings.TrimSpace(value)
}

// CourseTitles names each course by its identifier. The search index shows a lesson under its course title.
func CourseTitles(paths *coursepaths.FakeStore) map[string]string {
	titles := map[string]string{}
	for _, course := range paths.Courses() {
		titles[course.ID] = course.Title
	}
	return titles
}

// SupportedLocaleList lists the served locales in stable order.
func SupportedLocaleList() []string {
	locales := make([]string, 0, len(supportedLocales()))
	for locale := range supportedLocales() {
		locales = append(locales, locale)
	}
	sort.Strings(locales)
	return locales
}

// ShowDraftsEnabled reports whether owned test or authoring fixtures may see
// draft content.
func ShowDraftsEnabled(environment Environment) bool {
	value, _ := environment(envShowDrafts)
	return strings.EqualFold(strings.TrimSpace(value), "true")
}
