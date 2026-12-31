package web

import (
	"bytes"
	"embed"
	"html/template"
	"net/http"
	"net/url"
	"path"
	"sort"
	"strconv"
	"strings"
	"sync/atomic"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/application/benchmarkpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/application/calculatorpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/redirect"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/benchmark"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/calculator"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/coursepaths"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/search"
)

// templates embeds pages, fragments, and discovery documents. P2 grows this
// set with real content surfaces; the layout primitives stay.
//
//go:embed templates/*.html templates/*.xml templates/*.txt
var templates embed.FS

// staticAssets embeds the vendored htmx runtime and the esbuild-bundled
// progress script. Both files must exist before go build runs; the
// build:assets target generates dist/progress.js from the app-root
// assets/js/progress.ts source. Runtime scripts live beside the server that
// serves them because go:embed paths must stay inside the source directory;
// the plan's app-root assets tree keeps the TypeScript authoring sources.
//
//go:embed assets/vendor/htmx.min.js assets/dist/progress.js assets/dist/copy.js assets/dist/last-updated.js assets/dist/mobile-nav-width.js assets/dist/search-dialog.js assets/dist/swap-focus.js assets/dist/calculator-request.js assets/dist/shell.js assets/favicon.svg assets/css/site.css assets/vendor/mermaid/mermaid.min.js assets/vendor/katex/katex.min.js assets/vendor/katex/katex.min.css assets/vendor/katex/fonts/*.woff2
var staticAssets embed.FS

// staticFiles allowlists the servable scripts and styles by request name
// and embedded path.
func staticFiles() map[string]string {
	return map[string]string{
		"htmx.min.js":           "assets/vendor/htmx.min.js",
		"progress.js":           "assets/dist/progress.js",
		"copy.js":               "assets/dist/copy.js",
		"last-updated.js":       "assets/dist/last-updated.js",
		"mobile-nav-width.js":   "assets/dist/mobile-nav-width.js",
		"search-dialog.js":      "assets/dist/search-dialog.js",
		"swap-focus.js":         "assets/dist/swap-focus.js",
		"calculator-request.js": "assets/dist/calculator-request.js",
		"shell.js":              "assets/dist/shell.js",
		"site.css":              "assets/css/site.css",
	}
}

// Deps wires the in-memory doubles behind the router. P2 swaps each double
// for its file-backed adapter without changing the route table.
type Deps struct {
	Content    *content.FakeStore
	Paths      *coursepaths.FakeStore
	Index      *search.Index
	Benchmark  *benchmark.Dataset
	Calculator calculator.Dataset
	Matrix     calculator.RoleMatrix
	Redirects  map[string]string
	// CatalogErr signals an unavailable source catalog (owned test fixture
	// only). Content and discovery handlers answer a generic 500 instead of
	// masking the outage as an empty page or a miss.
	CatalogErr error
	// Source digests the content and manifest trees this snapshot was loaded from, so an edited page issues a new
	// validator. The canned corpus, which the binary carries, leaves it empty.
	Source string
}

// Server is the bilingual site listener.
type Server struct {
	cfg   Config
	deps  Deps
	mux   *http.ServeMux
	pages *template.Template
	// generation names this server's build and content snapshot; every strong validator it issues carries it, so every
	// replica of one build serving the same content issues the same validators.
	generation string
	// assets is this server's copy of the script and style allowlist, and favicon the embedded path of its icon. Each
	// server holds its own, so a test can point one at a file the bundle lacks.
	assets  map[string]string
	favicon string
	// draining turns on once a shutdown has begun, and the readiness route answers 503 from then on.
	draining atomic.Bool
}

// NewServer builds the route table.
func NewServer(cfg Config, deps Deps) *Server {
	if cfg.SiteURL == "" {
		cfg.SiteURL = DefaultSiteURL
	}
	server := &Server{cfg: cfg, deps: deps, mux: http.NewServeMux(), generation: generationOf(programDigest(), deps.Source, cfg.SiteURL), assets: staticFiles(), favicon: faviconAsset}
	server.pages = template.Must(template.New("pages").Funcs(template.FuncMap{"assetQuery": assetQuery}).ParseFS(templates,
		"templates/layout.html",
		"templates/home.html",
		"templates/card.html",
		"templates/browse.html",
		"templates/tools.html",
		"templates/learn.html",
		"templates/lesson.html",
		"templates/section.html",
		"templates/catalog.html",
		"templates/course.html",
		"templates/path.html",
		"templates/paths.html",
		"templates/benchmark.html",
		"templates/benchmark-fragment.html",
		"templates/calculator.html",
		"templates/calculator-fragment.html",
		"templates/calculator-cost.html",
		"templates/calculator-city.html",
		"templates/calculator-savings.html",
		"templates/calculator-minrole.html",
		"templates/notfound.html",
		"templates/error.html",
		"templates/search.html",
	))
	server.mux.HandleFunc("GET /sitemap.xml", server.handleSitemap)
	server.mux.HandleFunc("GET /feed.xml", server.handleFeed)
	server.mux.HandleFunc("GET /robots.txt", server.handleRobots)
	server.mux.HandleFunc("GET /healthz", server.handleHealthz)
	server.mux.HandleFunc("GET /readyz", server.handleReadyz)
	server.mux.HandleFunc("GET /htmx/search", server.handleSearchFragment)
	server.mux.HandleFunc("GET /htmx/benchmark", server.handleBenchmarkFragment)
	server.mux.HandleFunc("GET /htmx/calculator", server.handleCalculatorFragment)
	server.mux.HandleFunc("GET /assets/js/{file}", server.handleAsset)
	server.mux.HandleFunc("GET /assets/css/{file}", server.handleAsset)
	server.mux.HandleFunc("GET /assets/vendor/{rest...}", server.handleVendor)
	server.mux.HandleFunc("GET /favicon.ico", server.handleFavicon)
	server.mux.HandleFunc("GET /{locale}/search", server.handleSearch)
	server.mux.HandleFunc("GET /{locale}/browse", server.handleBrowse)
	server.mux.HandleFunc("GET /{locale}/tools", server.handleTools)
	server.mux.HandleFunc("GET /{locale}/tools/ai-benchmark", server.handleBenchmark)
	server.mux.HandleFunc("GET /{locale}/tools/cost-of-living-calculator", server.handleCalculator)
	server.mux.HandleFunc("GET /{locale}/learn", server.handleLearnHome)
	server.mux.HandleFunc("GET /{locale}/learn/courses", server.handleCatalog)
	server.mux.HandleFunc("GET /{locale}/learn/courses/{course}", server.handleCourse)
	server.mux.HandleFunc("GET /{locale}/learn/paths", server.handlePathsHub)
	server.mux.HandleFunc("GET /{locale}/learn/paths/{rest...}", server.handlePathOrCategory)
	// The generic content route serves every other authored source at its canonical path. The specific routes
	// above win over it, so a content page never answers at a specific route's address.
	server.mux.HandleFunc("GET /{locale}/{slug...}", server.handleTree)
	server.mux.HandleFunc("GET /{locale}", server.handleHome)
	return server
}

// Handler exposes the route table for in-process tests; no socket is bound.
// Ordered redirects run before page routing so historical URLs resolve with
// the exact next.config.ts precedence; the inventory and trailing-slash
// normalization follow before the mux serves canonical pages. The DR-48
// security headers wrap every answer, including the operational endpoints.
func (s *Server) Handler() http.Handler {
	return securityHeadersMiddleware(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		path := request.URL.Path
		if unsafeRequestPath(request) {
			s.notFound(writer, request, requestLocale(path))
			return
		}
		if destination, status, ok := redirect.ResolveOrderedRedirect(path); ok {
			s.redirect(writer, request, destination, status)
			return
		}
		if destination, err := CanonicalRedirect(s.deps.Redirects, path); err == nil {
			s.redirect(writer, request, destination, http.StatusPermanentRedirect)
			return
		}
		if len(path) > 1 && strings.HasSuffix(path, "/") {
			s.redirect(writer, request, strings.TrimSuffix(path, "/"), http.StatusPermanentRedirect)
			return
		}
		s.mux.ServeHTTP(writer, request)
	}))
}

// handleAsset serves an allowlisted script from the embedded bundle.
// Anything outside the allowlist — unknown names, other extensions, or path
// traversal attempts — resolves to the locale-aware missing-page response, so
// no filesystem location is ever disclosed.
func (s *Server) handleAsset(writer http.ResponseWriter, request *http.Request) {
	embedded, ok := s.assets[request.PathValue("file")]
	if !ok {
		s.notFound(writer, request, "en")
		return
	}
	body, err := staticAssets.ReadFile(embedded)
	if err != nil {
		s.serverError(writer)
		return
	}
	contentType := "application/javascript"
	if path.Ext(embedded) == ".css" {
		contentType = "text/css; charset=utf-8"
	}
	if s.assetPolicy(writer, request, embedded) {
		return
	}
	writer.Header().Set("Content-Type", contentType)
	_, _ = writer.Write(body)
}

// vendorContentTypes allowlists the vendored renderer library extensions.
// Anything else — manifests, maps, or traversal targets — resolves to the
// locale-aware missing-page response, so no source location is disclosed.
func vendorContentTypes() map[string]string {
	return map[string]string{
		".js":    "application/javascript",
		".css":   "text/css; charset=utf-8",
		".woff2": "font/woff2",
	}
}

// handleVendor serves one vendored renderer library (mermaid, KaTeX)
// embedded with the server. Files load on demand from hook-bearing pages
// only; the allowlist keeps the embedded tree from becoming file disclosure.
func (s *Server) handleVendor(writer http.ResponseWriter, request *http.Request) {
	rest := request.PathValue("rest")
	contentType, ok := vendorContentTypes()[path.Ext(rest)]
	if !ok {
		s.notFound(writer, request, "en")
		return
	}
	embedded := "assets/vendor/" + rest
	body, err := staticAssets.ReadFile(embedded)
	if err != nil {
		s.notFound(writer, request, "en")
		return
	}
	if s.assetPolicy(writer, request, embedded) {
		return
	}
	writer.Header().Set("Content-Type", contentType)
	_, _ = writer.Write(body) //nolint:gosec // body is an embedded static asset, served with its own content type
}

// faviconAsset is the embedded path of the site icon.
const faviconAsset = "assets/favicon.svg"

// handleFavicon serves the site icon so clean page loads stay console-error
// free. No locale or content negotiation applies; the icon is identical for
// every page.
func (s *Server) handleFavicon(writer http.ResponseWriter, request *http.Request) {
	body, err := staticAssets.ReadFile(s.favicon)
	if err != nil {
		s.serverError(writer)
		return
	}
	if s.revalidate(writer, request) {
		return
	}
	writer.Header().Set("Content-Type", "image/svg+xml")
	_, _ = writer.Write(body)
}

// altLink is one available translation of the current document.
type altLink struct {
	Locale string
	URL    string
}

// shell holds the localized chrome shared by HTML pages.
type shell struct {
	Lang             string
	Title            string
	Description      string
	Canonical        string
	Alternates       []altLink
	OtherLocale      string
	ThemeHook        bool
	ThemeToggleLabel string
	ThemeLightLabel  string
	ThemeDarkLabel   string
	ThemeSystemLabel string
	ResizeLabel      string
	// The phone navigation sheet: the locale's content tree, and the width control's copy.
	NavTree         []sidebarItem
	NavMenuLabel    string
	NavWidthLabel   string
	NavWidthHint    string
	NavWidthDefault string
	NavWidthWide    string
}

// markLabel resolves the lesson completion toggle label server-side so templates
// keep double-quoted attributes parseable; the browser island swaps the same
// two strings without touching markup.
func markLabel(locale string, mark bool) string {
	if locale == "id" {
		if mark {
			return "Tandai selesai"
		}
		return "Tandai belum selesai"
	}
	if mark {
		return "Mark as complete"
	}
	return "Mark as not complete"
}

// siteName is the home page's whole title and the suffix every other page title ends with (D51).
const siteName = "AyoKoding"

// documentTitle builds the <title> text: the page's own title followed by the site name, or the bare site name for the
// home page, as the earlier TypeScript site's root layout sets it.
func documentTitle(title string) string {
	if title == "" || title == siteName {
		return siteName
	}
	return title + " | " + siteName
}

// baseShell builds chrome for a locale, linking only available translations.
func (s *Server) baseShell(locale, title, description, canonical string) shell {
	other := "id"
	if locale == "id" {
		other = "en"
	}
	var alternates []altLink
	if IsSupportedLocale(other) {
		alternates = []altLink{{Locale: other, URL: s.cfg.SiteURL + "/" + other}}
	}
	labels := map[string]string{
		"toggle": "Toggle theme", "light": "Light", "dark": "Dark", "resize": "Resize panel",
	}
	if locale == "id" {
		labels = map[string]string{
			"toggle": "Ganti tema", "light": "Terang", "dark": "Gelap", "resize": "Ubah ukuran panel",
		}
	}
	// The copy of the phone navigation sheet: the old drawer's width control and its menu eyebrow.
	nav := map[string]string{
		"menu": "Menu", "width": "Drawer width", "default": "Default", "wide": "Wide",
		"hint": "Widen the drawer to read long path or course titles in full",
	}
	if locale == "id" {
		nav = map[string]string{
			"menu": "Menu", "width": "Lebar drawer", "default": "Standar", "wide": "Lebar",
			"hint": "Perlebar drawer untuk membaca judul jalur atau kursus yang panjang secara utuh",
		}
	}
	return shell{
		Lang: locale, Title: documentTitle(title), Description: description,
		Canonical: s.cfg.SiteURL + canonical, Alternates: alternates,
		OtherLocale: other, ThemeHook: true,
		ThemeToggleLabel: labels["toggle"], ThemeLightLabel: labels["light"],
		ThemeDarkLabel: labels["dark"], ThemeSystemLabel: localisedLabel(locale, "System", "Sistem"), ResizeLabel: labels["resize"],
		NavTree:      mobileNavTree(s.deps.Content, s.deps.Paths, locale),
		NavMenuLabel: nav["menu"], NavWidthLabel: nav["width"], NavWidthHint: nav["hint"],
		NavWidthDefault: nav["default"], NavWidthWide: nav["wide"],
	}
}

// render writes one HTML page with the shared shell. The page revalidates with its strong validator, and a matching
// If-None-Match gets 304 before the template runs. The template renders into a buffer first, so a failure answers the
// generic 500 with no validator and no partial page.
func (s *Server) render(writer http.ResponseWriter, request *http.Request, name string, data any) {
	if s.revalidate(writer, request) {
		return
	}
	var page bytes.Buffer
	if err := s.pages.ExecuteTemplate(&page, name, data); err != nil {
		writer.Header().Del("ETag")
		s.serverError(writer)
		return
	}
	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = writer.Write(page.Bytes())
}

func (s *Server) handleLearnHome(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	title, description := "Learn", ""
	if locale == "id" {
		title = "Belajar"
	}
	if node, ok := s.deps.Content.Lookup(locale, "learn"); ok {
		if node.Title != "" {
			title = node.Title
		}
		description = node.Description
	}
	courses := s.deps.Paths.Courses()
	categories := map[string]bool{}
	for _, course := range courses {
		categories[course.Category] = true
	}
	page := s.baseShell(locale, title, "Learn", "/"+locale+"/learn")
	// The Learn section's node opens its branch in the content sidebar, as the old Learn home shows it (P6L-01).
	learnNode, _ := s.deps.Content.Lookup(locale, "learn")
	s.render(writer, request, "learn", map[string]any{
		"Shell":             page,
		"Sidebar":           sidebarFor(s.deps.Content, s.deps.Paths, locale, learnNode, page.ResizeLabel),
		"Title":             title,
		"Description":       description,
		"Arcs":              s.learnArcs(locale),
		"Skills":            s.learnSkills(locale),
		"Continue":          s.continueCatalogFor(locale),
		"CatalogCourses":    len(courses),
		"CatalogCategories": len(categories),
	})
}

// unsafeRequestPath reports whether a request path carries an encoded separator, an encoded backslash, an encoded NUL,
// or a decoded backslash or NUL byte. Those requests answer the localized not-found page before the mux can resolve
// them. A literal dot segment keeps the mux's cleaning redirect, and an encoded dot segment reaches the generic route,
// where the safe-path rule refuses it.
func unsafeRequestPath(request *http.Request) bool {
	escaped := strings.ToLower(request.URL.EscapedPath())
	if strings.Contains(escaped, "%2f") || strings.Contains(escaped, "%5c") || strings.Contains(escaped, "%00") {
		return true
	}
	return strings.ContainsAny(request.URL.Path, "\\\x00")
}

// requestLocale returns the locale a request path names, or the default locale when it names none.
func requestLocale(requestPath string) string {
	segments := strings.Split(strings.TrimPrefix(requestPath, "/"), "/")
	if IsSupportedLocale(segments[0]) {
		return segments[0]
	}
	return "en"
}

// handleTree serves every authored source at its canonical path. A section lists its direct children; every other
// source renders with the lesson layout, so a course lesson keeps its progress and its previous and next links.
func (s *Server) handleTree(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	target := request.PathValue("slug")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	if !content.SafePath(target) {
		s.notFound(writer, request, locale)
		return
	}
	node, ok := s.deps.Content.Lookup(locale, target)
	if !ok {
		s.notFound(writer, request, locale)
		return
	}
	canonical := "/" + locale + "/" + target
	if node.IsSection {
		s.renderSection(writer, request, locale, target, node, canonical)
		return
	}
	pathID := request.URL.Query().Get("path")
	pathActive := pathID != "" && node.Course != "" && s.deps.Paths.PathContains(pathID, node.Course)
	crumbs := breadcrumbTrail(locale, node.Path)
	if learningPath, ok := s.deps.Paths.Path(pathID); pathActive && ok {
		crumbs = breadcrumbPathTrail(locale, pathID, learningPath.Title, node.Title)
	}
	prev, next := s.neighbors(locale, node, pathID, pathActive)
	page := s.baseShell(locale, node.Title, node.Description, canonical)
	data := map[string]any{
		"Shell":       page,
		"Page":        node,
		"Kind":        node.Kind,
		"BodyHTML":    template.HTML(s.deps.Content.DisplayHTML(node)), //nolint:gosec // DisplayHTML is sanitized by the page pipeline
		"PathID":      pathID,
		"PathActive":  pathActive,
		"TOC":         node.TOC,
		"PrevURL":     prev.URL,
		"NextURL":     next.URL,
		"Prev":        prev,
		"Next":        next,
		"MarkLabel":   markLabel(locale, true),
		"UnmarkLabel": markLabel(locale, false),
		"Sidebar":     sidebarFor(s.deps.Content, s.deps.Paths, locale, node, page.ResizeLabel),
		"Crumbs":      crumbs,
	}
	data["LastUpdated"], data["LastUpdatedInstant"] = lastUpdated(locale, node.Date)
	// Only a course lesson shows the course progress card, the context bar, and the mark-complete controls.
	data["CourseLesson"] = isCourseLesson(node)
	data["Chrome"] = s.lessonChromeFor(locale, node, pathID, pathActive, next)
	s.render(writer, request, "lesson", data)
}

// renderSection renders a section page: its authored body and a card for each child page.
func (s *Server) renderSection(writer http.ResponseWriter, request *http.Request, locale, target string, node content.Page, canonical string) {
	page := s.baseShell(locale, node.Title, node.Description, canonical)
	bodyHTML := s.deps.Content.DisplayHTML(node)
	data := map[string]any{
		"Shell":    page,
		"Title":    node.Title,
		"BodyHTML": template.HTML(bodyHTML), //nolint:gosec // DisplayHTML is sanitized by the page pipeline
		"Cards":    sectionCards(locale, s.deps.Content.Children(locale, target), bodyHTML),
		"Sidebar":  sidebarFor(s.deps.Content, s.deps.Paths, locale, node, page.ResizeLabel),
		"Crumbs":   breadcrumbTrail(locale, node.Path),
	}
	data["LastUpdated"], data["LastUpdatedInstant"] = lastUpdated(locale, node.Date)
	s.render(writer, request, "section", data)
}

// pageLink is a previous or next control: the destination URL and the title the control shows.
type pageLink struct {
	URL   string
	Title string
}

// neighbors resolves the previous and next controls. A course lesson takes them from the course's lesson sequence,
// which crosses every section of the course and keeps valid path context in its URLs. Any other page takes its
// neighbours among the non-section pages of its own level, as the earlier TypeScript site's computePrevNext does, and a section has none.
func (s *Server) neighbors(locale string, page content.Page, pathID string, pathActive bool) (pageLink, pageLink) {
	var prev, next pageLink
	if !isCourseLesson(page) {
		return s.levelNeighbors(locale, page)
	}
	sequence := s.lessonSequence(locale, page.Course)
	suffix := ""
	if pathActive {
		suffix = "?path=" + pathID
	}
	for index, sibling := range sequence {
		if sibling.Path != page.Path {
			continue
		}
		if index > 0 {
			prev = pageLink{URL: "/" + locale + "/" + sequence[index-1].Path + suffix, Title: sequence[index-1].Title}
		}
		if index+1 < len(sequence) {
			next = pageLink{URL: "/" + locale + "/" + sequence[index+1].Path + suffix, Title: sequence[index+1].Title}
		}
	}
	return prev, next
}

// levelNeighbors returns the non-section pages before and after a page among the pages of its own level, in the order
// the tree lists them. A section is never a neighbour. Sections do not reach this path: they render without a pager.
func (s *Server) levelNeighbors(locale string, page content.Page) (pageLink, pageLink) {
	var prev, next pageLink
	level := []content.Page{}
	index := -1
	for _, sibling := range s.deps.Content.Children(locale, levelParent(page.Path)) {
		if sibling.IsSection {
			continue
		}
		if sibling.Path == page.Path {
			index = len(level)
		}
		level = append(level, sibling)
	}
	if index > 0 {
		prev = pageLink{URL: "/" + locale + "/" + level[index-1].Path, Title: level[index-1].Title}
	}
	if index >= 0 && index+1 < len(level) {
		next = pageLink{URL: "/" + locale + "/" + level[index+1].Path, Title: level[index+1].Title}
	}
	return prev, next
}

// levelParent is the route path one level up, or "" for a page at the root of its locale.
func levelParent(path string) string {
	if before, _, found := strings.CutLast(path, "/"); found {
		return before
	}
	return ""
}

// lessonSequence walks a course depth first, the order the course navigation uses: siblings at each level sort by
// weight then slug, sections recurse, and pages list in that order. The sequence starts at the course's start page, the
// page the Start course link opens (courseStartPath), and is empty when none exists.
func (s *Server) lessonSequence(locale, course string) []content.Page {
	root := "learn/courses/" + course
	walk := []content.Page{}
	var visit func(parent string)
	visit = func(parent string) {
		children := s.deps.Content.Children(locale, parent)
		sort.SliceStable(children, func(i, j int) bool {
			if children[i].Weight != children[j].Weight {
				return children[i].Weight < children[j].Weight
			}
			return children[i].Slug < children[j].Slug
		})
		for _, child := range children {
			if child.IsSection {
				visit(child.Path)
				continue
			}
			walk = append(walk, child)
		}
	}
	visit(root)

	startPath := s.courseStartPath(locale, course)
	start := indexOfPage(walk, func(page content.Page) bool { return startPath != "" && page.Path == startPath })
	if start == -1 {
		return nil
	}
	return walk[start:]
}

// pageKeysOf is the space-separated page-key list a course hook carries: each page's progress slug, in sequence order.
// The browser stores a completed page as "course/key", so the list is what a surface counts the reader's record against.
func pageKeysOf(sequence []content.Page) string {
	keys := make([]string, 0, len(sequence))
	for _, page := range sequence {
		keys = append(keys, page.Slug)
	}
	return strings.Join(keys, " ")
}

// pagePathsOf is the route-path list of a sequence, in the same order as pageKeysOf. The contents hook carries it so the
// browser matches each listed page's contents link by its route: the track overview's key is its track slug, while its
// route is learning/overview.
func pagePathsOf(sequence []content.Page) string {
	paths := make([]string, 0, len(sequence))
	for _, page := range sequence {
		paths = append(paths, page.Path)
	}
	return strings.Join(paths, " ")
}

func indexOfPage(pages []content.Page, match func(content.Page) bool) int {
	for index, page := range pages {
		if match(page) {
			return index
		}
	}
	return -1
}

func (s *Server) handleCourse(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	courseID := request.PathValue("course")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	if !content.SafeSlug(courseID) {
		s.notFound(writer, request, locale)
		return
	}
	course, found := s.deps.Paths.Course(courseID)
	// A course with no published page in the locale has no landing there: the locale answers its localized not-found page.
	if !found || !s.publishedCourses(locale)[courseID] {
		s.notFound(writer, request, locale)
		return
	}
	pathID := request.URL.Query().Get("path")
	pathActive := pathID != "" && s.deps.Paths.PathContains(pathID, courseID)
	// The landing counts the lesson sequence the earlier TypeScript site uses, from the start page the Start course link opens.
	lessons := s.lessonSequence(locale, courseID)
	countPattern := "{done} of {total} pages done"
	if locale == "id" {
		countPattern = "{done} dari {total} halaman selesai"
	}
	shell := s.baseShell(locale, course.Title, course.Description, "/"+locale+"/learn/courses/"+courseID)
	node, found := s.deps.Content.Lookup(locale, "learn/courses/"+courseID)
	if !found {
		node = content.Node{Path: "learn/courses/" + courseID, Slug: courseID}
	}
	data := map[string]any{
		"Shell":         shell,
		"Course":        course,
		"Kind":          "learning",
		"CountPattern":  countPattern,
		"Prerequisites": s.deps.Paths.Prerequisites(courseID),
		"PrereqLinks":   s.prerequisiteLinks(locale, pathID, pathActive, courseID),
		"Readout":       courseReadout(locale, s.deps.Paths, pathID, pathActive, courseID),
		"Lessons":       lessons,
		"PathID":        pathID,
		"PathActive":    pathActive,
		"Header":        s.courseHeaderFor(locale, course, s.courseStartPath(locale, courseID), pathID, pathActive),
		"Sidebar":       sidebarFor(s.deps.Content, s.deps.Paths, locale, node, shell.ResizeLabel),
		"Crumbs":        breadcrumbTrail(locale, "learn/courses/"+courseID),
		"Body":          template.HTML(s.deps.Content.DisplayHTML(node)), //nolint:gosec // DisplayHTML is sanitized by the page pipeline
	}
	data["CountLabel"] = progressCountLabel(countPattern, len(lessons))
	data["Keys"] = pageKeysOf(lessons)
	data["Paths"] = pagePathsOf(lessons)
	data["StatusLabels"] = courseStatusLabelsFor(locale)
	data["SavedLabel"] = localisedLabel(locale, "Saved in this browser", "Tersimpan di browser ini")
	if !node.Date.IsZero() {
		data["LastUpdated"], data["LastUpdatedInstant"] = lastUpdated(locale, node.Date)
	}
	s.render(writer, request, "course", data)
}

func (s *Server) handleCatalog(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	groups := s.catalogGroups(locale)
	categories := len(groups)
	courses := len(s.deps.Paths.Courses())
	summary := strconv.Itoa(courses) + " " + plural(courses, "course", "courses") + " in " +
		strconv.Itoa(categories) + " " + plural(categories, "category", "categories") +
		". Times are estimates for reading each course and its code examples."
	if locale == "id" {
		summary = strconv.Itoa(courses) + " kursus dalam " + strconv.Itoa(categories) +
			" kategori. Waktu adalah perkiraan untuk membaca setiap kursus beserta contoh kodenya."
	}
	jumpLabel := "Course categories"
	if locale == "id" {
		jumpLabel = "Kategori kursus"
	}
	node, ok := s.deps.Content.Lookup(locale, "learn/courses")
	if !ok {
		node = content.Page{Path: "learn/courses", Slug: "courses"}
	}
	page := s.baseShell(locale, localisedLabel(locale, "Courses", "Kursus"), "Catalog", "/"+locale+"/learn/courses")
	data := map[string]any{
		"Shell":     page,
		"Groups":    groups,
		"Summary":   summary,
		"JumpLabel": jumpLabel,
		"Sidebar":   sidebarFor(s.deps.Content, s.deps.Paths, locale, node, page.ResizeLabel),
		"Crumbs":    breadcrumbTrail(locale, "learn/courses"),
	}
	s.render(writer, request, "catalog", data)
}

// handlePathsHub serves the paths hub: the careers arcs and the skills paths, as cards.
func (s *Server) handlePathsHub(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	title, description := "Paths", "Choose your path."
	if node, ok := s.deps.Content.Lookup(locale, "learn/paths"); ok {
		if node.Title != "" {
			title = node.Title
		}
		if node.Description != "" {
			description = node.Description
		}
	}
	page := s.baseShell(locale, title, "Paths", "/"+locale+"/learn/paths")
	data := map[string]any{
		"Shell":       page,
		"Title":       title,
		"Description": description,
		"Sections":    []pathSection{s.careersSection(locale, false), s.skillsSection(locale)},
		"BrowseHref":  "/" + locale + "/browse",
		"BrowseLabel": localisedLabel(locale, "Browse the full course library", "Jelajahi seluruh pustaka kursus"),
		"Sidebar":     sidebarFor(s.deps.Content, s.deps.Paths, locale, content.Node{}, page.ResizeLabel),
	}
	s.render(writer, request, "paths-hub", data)
}

// handlePathOrCategory serves one variable-depth path landing, a careers arc, or a known path category (careers or
// skills). Any other identifier, a draft path index page included, answers the localized not-found page: only a known
// category with no published paths shows the empty state, from renderPathCategory.
func (s *Server) handlePathOrCategory(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	pathOrCategory := request.PathValue("rest")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	if !content.SafePath(pathOrCategory) {
		s.notFound(writer, request, locale)
		return
	}
	if path, ok := s.deps.Paths.Path(pathOrCategory); ok {
		s.renderPathLanding(writer, request, locale, pathOrCategory, path)
		return
	}
	if arc, ok := s.careersArc(locale, pathOrCategory); ok {
		s.renderArcLanding(writer, request, locale, arc)
		return
	}
	if pathOrCategory == coursepaths.CategoryCareers || pathOrCategory == coursepaths.CategorySkills {
		s.renderPathCategory(writer, request, locale, pathOrCategory)
		return
	}
	s.notFound(writer, request, locale)
}

// careersArc is the arc a careers/<arc> identifier names, when the arc has roles in the locale.
func (s *Server) careersArc(locale, pathOrCategory string) (string, bool) {
	arc, ok := strings.CutPrefix(pathOrCategory, "careers/")
	if ok && !strings.Contains(arc, "/") && len(s.arcRoles(locale, arc)) > 0 {
		return arc, true
	}
	return "", false
}

// renderPathLanding renders one learning path's landing: its syllabus, its authored body when the corpus has one, and
// the courses it assumes.
func (s *Server) renderPathLanding(writer http.ResponseWriter, request *http.Request, locale, pathOrCategory string, path coursepaths.LearningPath) {
	syllabus := s.syllabusFor(locale, path)
	body := template.HTML("") // sanitized by the page pipeline
	node, found := s.deps.Content.Lookup(locale, "learn/paths/"+pathOrCategory)
	if found {
		body = template.HTML(s.deps.Content.DisplayHTML(node)) //nolint:gosec // DisplayHTML is sanitized by the page pipeline
	} else {
		node = content.Page{Path: "learn/paths/" + pathOrCategory, Slug: pathOrCategory[strings.LastIndex(pathOrCategory, "/")+1:]}
	}
	shell := s.baseShell(locale, path.Title, path.Title, "/"+locale+"/learn/paths/"+pathOrCategory)
	data := map[string]any{
		"Shell":             shell,
		"Sidebar":           sidebarFor(s.deps.Content, s.deps.Paths, locale, node, shell.ResizeLabel),
		"Path":              path,
		"Goal":              s.learnGoal(locale == "id", path.Goals),
		"Body":              body,
		"Core":              syllabus.Core,
		"Extensions":        syllabus.Extensions,
		"Start":             syllabus.Start,
		"StartLabel":        syllabus.StartLabel,
		"CoreHeading":       syllabus.CoreHeading,
		"CoreProgress":      syllabus.CoreProgress,
		"CorePattern":       syllabus.CorePattern,
		"ExtensionsHeading": localisedLabel(locale, "Optional extensions", "Pendalaman opsional"),
		"ExtensionsNote": localisedLabel(locale,
			"Take these after the core, in any order, or when a topic interests you.",
			"Ambil setelah bagian inti, dalam urutan apa pun, atau saat topiknya menarik bagi Anda."),
		"Assumes":        s.assumedCourses(locale, path),
		"AssumesHeading": assumesHeading(locale == "id"),
		"AssumesIntro":   assumesIntro(locale == "id"),
	}
	s.render(writer, request, "path", data)
}

func (s *Server) handleSearch(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	// Query().Get keeps the first value for repeated fields, matching the
	// old codecs; an unparsable limit falls back to the default window.
	query := request.URL.Query()
	limit := 20
	if raw := query.Get("limit"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil {
			limit = parsed
		}
	}
	results := s.deps.Index.Search(query.Get("q"), locale, limit)
	data := map[string]any{
		"Shell":   s.baseShell(locale, localisedLabel(locale, "Search", "Cari"), "Search", "/"+locale+"/search"),
		"Results": results,
		"Query":   query.Get("q"),
		"Lang":    locale,
		// An empty search page prompts for a query instead of answering a failed search (UWT-12, AYB-122). The htmx
		// dialog fragment never sets Prompt, so its cleared and no-hit states are unchanged.
		"Prompt": strings.TrimSpace(query.Get("q")) == "",
	}
	s.render(writer, request, "search-page", data)
}

func (s *Server) handleBenchmark(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	page := benchmarkpage.BuildPage(s.deps.Benchmark, request.URL.Query(), locale)
	data := map[string]any{
		"Shell": s.baseShell(locale, page.Title, page.Subtitle, "/"+locale+"/tools/ai-benchmark"),
		"Page":  page,
	}
	s.render(writer, request, "benchmark", data)
}

// firstQueryValue reads the first value of a query key following the old
// codec's first-value-wins rule, falling back when the key is absent.
func firstQueryValue(query url.Values, key, fallback string) string {
	if values, ok := query[key]; ok && len(values) > 0 {
		return values[0]
	}
	return fallback
}

// handleBenchmarkFragment serves the htmx benchmark partial without layout:
// the same decoded fragment the full page embeds. Invalid nested fields and
// unexpected keys yield the inline invalid-filters state, never a crash.
func (s *Server) handleBenchmarkFragment(writer http.ResponseWriter, request *http.Request) {
	locale := fragmentLocale(request)
	query := request.URL.Query()
	query.Del("locale")
	fragment := benchmarkpage.DecodeFragment(query, s.deps.Benchmark, locale)
	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	s.setPolicy(writer, cacheNoStore)
	writer.Header().Set("Hx-Push-Url", pagePushURL("/"+locale+"/tools/ai-benchmark", fragment.Encoded, fragment.Invalid))
	if err := s.pages.ExecuteTemplate(writer, "benchmark-fragment", fragment); err != nil {
		s.serverError(writer)
	}
}

// pagePushURL is the shareable page URL htmx pushes after a fragment swap:
// the canonical page route with codec-ordered, defaults-omitted state. An
// invalid fragment suppresses the push so the raw fragment URL never lands
// in the address bar; reloading the pushed URL renders the full page.
func pagePushURL(page, encoded string, invalid bool) string {
	if invalid {
		return "false"
	}
	if encoded == "" {
		return page
	}
	return page + "?" + encoded
}

func (s *Server) handleCalculator(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	page := calculatorpage.BuildPage(s.deps.Calculator, s.deps.Matrix, request.URL.Query(), locale)
	data := map[string]any{
		"Shell": s.baseShell(locale, page.Title, "Living costs", "/"+locale+"/tools/cost-of-living-calculator"),
		"Page":  page,
	}
	s.render(writer, request, "calculator", data)
}

// handleCalculatorFragment serves the htmx calculator partial without
// layout: the same decoded fragment the full page embeds. Invalid nested
// fields and unexpected keys yield the inline invalid-filters state, and a
// disengaged baseline yields the intentional empty state.
func (s *Server) handleCalculatorFragment(writer http.ResponseWriter, request *http.Request) {
	locale := firstQueryValue(request.URL.Query(), "locale", "en")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	query := request.URL.Query()
	query.Del("locale")
	// htmx names the control that sent the request, so a country change and a region change decode differently.
	fragment := calculatorpage.DecodeFragmentFor(query, s.deps.Calculator, s.deps.Matrix, locale, request.Header.Get("Hx-Trigger-Name"))
	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	s.setPolicy(writer, cacheNoStore)
	writer.Header().Set("Hx-Push-Url", pagePushURL("/"+locale+"/tools/cost-of-living-calculator", fragment.Encoded, fragment.Invalid))
	if err := s.pages.ExecuteTemplate(writer, "calculator-fragment", fragment); err != nil {
		s.serverError(writer)
	}
}

func (s *Server) notFound(writer http.ResponseWriter, request *http.Request, locale string) {
	_ = request
	s.setPolicy(writer, cacheNoStore)
	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	writer.WriteHeader(http.StatusNotFound)
	page := s.baseShell(locale, localisedLabel(locale, "Not Found", "Tidak ditemukan"), "Missing page", "/"+locale)
	_ = s.pages.ExecuteTemplate(writer, "notfound", map[string]any{ //nolint:errcheck // the 404 status is already sent; a body error cannot change the answer
		"Shell":   page,
		"Sidebar": sidebarFor(s.deps.Content, s.deps.Paths, locale, content.Node{}, page.ResizeLabel),
	})
}

// serverUnavailableHTML is the generic failure page. It copies the earlier TypeScript site's error boundary copy and its Try again
// control, which reloads the same URL (P6P-04, D28). It names no source path, listener, environment value, or
// browser state.
const serverUnavailableHTML = `<!doctype html>` +
	`<html lang="en"><head><title>Something went wrong | AyoKoding</title></head>` +
	`<body><h1>Something went wrong</h1>` +
	`<p>An error occurred while rendering this content.</p>` +
	`<p><a href="">Try again</a></p></body></html>`

// unavailable answers the generic 500 when the source catalog is down and
// reports whether it did, so handlers share one failure branch.
func (s *Server) unavailable(writer http.ResponseWriter) bool {
	if s.deps.CatalogErr == nil {
		return false
	}
	s.serverError(writer)
	return true
}

// serverError answers a generic 500 for an unavailable catalog instead of
// masking the outage as an empty page or a miss.
func (s *Server) serverError(writer http.ResponseWriter) {
	s.setPolicy(writer, cacheNoStore)
	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	writer.WriteHeader(http.StatusInternalServerError)
	// The page renders inside the shell (D28). If the shell itself cannot render, the bare copy still answers.
	var page bytes.Buffer
	if err := s.pages.ExecuteTemplate(&page, "error", map[string]any{
		"Shell": s.baseShell("en", "Something went wrong", "An error occurred while rendering this content.", "/en"),
	}); err != nil {
		_, _ = writer.Write([]byte(serverUnavailableHTML))
		return
	}
	_, _ = writer.Write(page.Bytes())
}

// BeginDrain marks the server as draining. The launcher calls it before Shutdown, so the readiness route turns down
// before the listener closes and the deploy slots stop routing new traffic to this process.
func (s *Server) BeginDrain() {
	s.draining.Store(true)
}
