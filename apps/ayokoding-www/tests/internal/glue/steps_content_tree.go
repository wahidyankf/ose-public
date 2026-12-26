package glue

import (
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"sort"
	"strconv"
	"strings"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/content"
)

// treeContentRel is the default corpus root below the repository root. The unit adapter stages the same relative
// layout under its fake repository.
const treeContentRel = "apps/ayokoding-www/content"

// treeSource is one published Markdown source of the corpus: its locale, its path below the locale with the .md
// extension, and its frontmatter title and weight.
type treeSource struct {
	locale string
	rel    string
	title  string
	weight int
}

// treeReply is the answer to one request of a content-tree scenario.
type treeReply struct {
	target string
	status int
	body   string
}

// treePage is one canonical address a Given step discovered, with the locale its page is served in.
type treePage struct {
	target string
	locale string
}

// treeState carries one content-tree scenario from its Given steps through its Then steps.
type treeState struct {
	pages     []treePage
	replies   []treeReply
	collapsed string
	canonical string
	section   string
	children  []string
	address   string
	marker    string
}

// treeUnitFiles is the in-memory corpus the unit adapter stages for every content-tree scenario. It holds one authored
// page of each kind the tree serves, a section with three direct children, a nested lesson, and a tools address that a
// specific route owns.
func treeUnitFiles() map[string]string {
	return map[string]string{
		"en/about-ayokoding.md":                                   "---\ntitle: About\n---\n\nBody of About.\n",
		"en/learn/courses/go-basics/_index.md":                    "---\ntitle: Go Basics\n---\n\nCourse index.\n",
		"en/learn/courses/go-basics/overview.md":                  "---\ntitle: Course Overview\n---\n\nBody of the course overview.\n",
		"en/learn/courses/go-basics/learning/_index.md":           "---\ntitle: Learning\n---\n\nTrack index.\n",
		"en/learn/courses/go-basics/learning/beginner.md":         "---\ntitle: Beginner\nweight: 1\n---\n\nBody of Beginner.\n",
		"en/learn/courses/go-basics/learning/alpha.md":            "---\ntitle: Alpha\nweight: 1\n---\n\nBody of Alpha.\n",
		"en/learn/courses/go-basics/learning/setup.md":            "---\ntitle: Setup\nweight: 0\n---\n\nBody of Setup.\n",
		"en/learn/courses/go-basics/learning/capstone/project.md": "---\ntitle: Capstone Project\n---\n\nBody of the capstone project.\n",
		"en/learn/courses/go-basics/drilling/_index.md":           "---\ntitle: Drilling\n---\n\n- [Drill Alpha](/en/learn/courses/go-basics/drilling/drill-alpha)\n- [Drill Beta](/en/learn/courses/go-basics/drilling/drill-beta)\n",
		"en/learn/courses/go-basics/drilling/drill-alpha.md":      "---\ntitle: Drill Alpha\nweight: 1\n---\n\nBody of Drill Alpha.\n",
		"en/learn/courses/go-basics/drilling/drill-beta.md":       "---\ntitle: Drill Beta\nweight: 2\n---\n\nBody of Drill Beta.\n",
		"en/learn/legacy/_index.md":                               "---\ntitle: Legacy\n---\n\nLegacy index.\n",
		"en/learn/legacy/software-engineering/notes.md":           "---\ntitle: Notes\n---\n\nBody of Notes.\n",
		"en/rants/2023/post.md":                                   "---\ntitle: A Post\n---\n\nBody of A Post.\n",
		"en/tools/ai-benchmark.md":                                "---\ntitle: Staged Content\n---\n\nBody of Staged Content.\n",
		"id/belajar/ikhtisar.md":                                  "---\ntitle: Ikhtisar\n---\n\nBody of Ikhtisar.\n",
	}
}

// treeFS is the content root the scenario reads: the staged unit corpus, or the real content tree.
func (w *World) treeFS() fs.FS {
	if w.adapter == "unit" {
		sub, err := fs.Sub(w.unitTree, strings.TrimPrefix(unitRepoRoot, "/")+"/"+treeContentRel)
		if err != nil {
			return refusedRoot{}
		}
		return sub
	}
	return realContentFS()
}

// treeLaunch starts the default-corpus server for a content-tree scenario. The unit adapter first stages the unit
// corpus into its fake repository.
func (w *World) treeLaunch() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if w.adapter == "unit" {
		repo := strings.TrimPrefix(unitRepoRoot, "/")
		for rel, body := range treeUnitFiles() {
			w.unitTree[path.Join(repo, treeContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
		}
	}
	return w.launch()
}

// treeSources lists every published Markdown source under the content root, sorted by path. Drafts and sources
// without a title are left out, as the loader leaves them out of the served tree.
func (w *World) treeSources() ([]treeSource, error) {
	fsys := w.treeFS()
	var sources []treeSource
	err := fs.WalkDir(fsys, ".", func(name string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() || !strings.HasSuffix(name, ".md") {
			return nil
		}
		locale, rel, found := strings.Cut(name, "/")
		if !found {
			return nil
		}
		source, ok, readErr := readTreeSource(fsys, name)
		if readErr != nil {
			return readErr
		}
		if ok {
			source.locale, source.rel = locale, rel
			sources = append(sources, source)
		}
		return nil
	})
	sort.SliceStable(sources, func(i, j int) bool {
		return sources[i].locale+"/"+sources[i].rel < sources[j].locale+"/"+sources[j].rel
	})
	return sources, err
}

// readTreeSource parses one source's frontmatter and reports whether it is published.
func readTreeSource(fsys fs.FS, name string) (treeSource, bool, error) {
	raw, err := fs.ReadFile(fsys, name)
	if err != nil {
		return treeSource{}, false, err
	}
	front, _ := content.SplitFrontmatter(string(raw))
	meta, err := corpus.ParseFrontmatter(front)
	if err != nil {
		return treeSource{}, false, nil //nolint:nilerr // a source whose front matter does not parse is not a tree source
	}
	if draft, _ := meta["draft"].(bool); draft { //nolint:errcheck // a missing or non-boolean draft flag reads as published
		return treeSource{}, false, nil
	}
	title, _ := meta["title"].(string) //nolint:errcheck // a missing or non-string title reads as empty
	title = strings.TrimSpace(title)
	if title == "" {
		return treeSource{}, false, nil
	}
	weight := 0
	switch value := meta["weight"].(type) {
	case int:
		weight = value
	case string:
		weight, _ = strconv.Atoi(strings.TrimSpace(value)) //nolint:errcheck // a non-numeric weight sorts as zero
	}
	return treeSource{title: title, weight: weight}, true, nil
}

// address is the canonical route of a source: its path below the locale, without .md, with _index naming its folder.
func (s treeSource) address() string {
	route := strings.TrimSuffix(s.rel, ".md")
	if path.Base(route) == "_index" {
		route = path.Dir(route)
		if route == "." {
			route = ""
		}
	}
	if route == "" {
		return "/" + s.locale
	}
	return "/" + s.locale + "/" + route
}

// isIndex reports whether the source is a section's _index.md.
func (s treeSource) isIndex() bool {
	return path.Base(s.rel) == "_index.md"
}

// firstSource returns the first source, in path order, that matches.
func firstSource(sources []treeSource, match func(treeSource) bool) (treeSource, bool) {
	for _, source := range sources {
		if match(source) {
			return source, true
		}
	}
	return treeSource{}, false
}

// coursePart splits a source below locale/learn/courses/<course>/ into its segments, or returns nil.
func coursePart(s treeSource) []string {
	parts := strings.Split(s.rel, "/")
	if len(parts) < 4 || parts[0] != "learn" || parts[1] != "courses" {
		return nil
	}
	return parts[2:]
}

// StepTreeGivenFirstPageOfEachKind stages or finds the first page of each authored kind: a root page, a course
// overview, a section, a lesson, a nested lesson, a legacy page, a rants page, and an Indonesian page.
func (w *World) StepTreeGivenFirstPageOfEachKind() error {
	if err := w.treeLaunch(); err != nil {
		return err
	}
	sources, err := w.treeSources()
	if err != nil {
		return err
	}
	kinds := authoredKinds()
	w.tree = treeState{}
	for _, match := range kinds {
		source, ok := firstSource(sources, match)
		if !ok {
			return fail("the corpus holds no page of one authored kind")
		}
		w.tree.pages = append(w.tree.pages, treePage{target: source.address(), locale: source.locale})
	}
	return nil
}

// StepTreeWhenEachPageRequested requests the canonical address of each page the Given step discovered.
func (w *World) StepTreeWhenEachPageRequested() error {
	w.tree.replies = nil
	for _, page := range w.tree.pages {
		if err := w.get(page.target); err != nil {
			return err
		}
		w.tree.replies = append(w.tree.replies, treeReply{target: page.target, status: w.status, body: w.body})
	}
	return nil
}

// StepTreeThenEveryRequestAnswers200 checks every reply of the scenario answered 200.
func (w *World) StepTreeThenEveryRequestAnswers200() error {
	if len(w.tree.replies) == 0 {
		return fail("no request was made")
	}
	for _, reply := range w.tree.replies {
		if reply.status != http.StatusOK {
			return fail("GET %s status = %d, want 200", reply.target, reply.status)
		}
	}
	return nil
}

// StepTreeThenEachPageInItsLocale checks each reply names its page's locale in the document language.
func (w *World) StepTreeThenEachPageInItsLocale() error {
	for index, reply := range w.tree.replies {
		locale := w.tree.pages[index].locale
		if !strings.Contains(reply.body, `<html lang="`+locale+`"`) {
			return fail("GET %s is not served in locale %q", reply.target, locale)
		}
	}
	return nil
}

// StepTreeGivenNestedLesson finds a nested lesson, a lesson in a folder under its learning track, and the address
// it has with that folder left out. The collapsed address must name no source.
func (w *World) StepTreeGivenNestedLesson() error {
	if err := w.treeLaunch(); err != nil {
		return err
	}
	sources, err := w.treeSources()
	if err != nil {
		return err
	}
	known := map[string]bool{}
	for _, source := range sources {
		known[source.locale+"/"+source.rel] = true
	}
	for _, source := range sources {
		parts := coursePart(source)
		// isNestedLesson implies four parts; the length check states it where the parts are read.
		if len(parts) != 4 || !isNestedLesson(source) {
			continue
		}
		collapsedRel := path.Join("learn/courses", parts[0], "learning", path.Base(source.rel))
		if namesSource(known, source.locale, collapsedRel) {
			continue
		}
		w.tree.canonical = source.address()
		w.tree.collapsed = "/" + source.locale + "/" + collapsedRel
		return nil
	}
	return fail("the corpus holds no nested lesson whose collapsed address is free")
}

// StepTreeWhenCollapsedRequested requests the nested lesson with its folder left out.
func (w *World) StepTreeWhenCollapsedRequested() error {
	return w.get(w.tree.collapsed)
}

// StepTreeThenFullPathAnswers200 requests the nested lesson's full address and checks it answers 200.
func (w *World) StepTreeThenFullPathAnswers200() error {
	if err := w.get(w.tree.canonical); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepTreeGivenSectionChildren finds a section with at least two direct children and computes their expected order:
// by weight, then by title. The expected order comes from the frontmatter, not from the served page.
func (w *World) StepTreeGivenSectionChildren() error {
	if err := w.treeLaunch(); err != nil {
		return err
	}
	sources, err := w.treeSources()
	if err != nil {
		return err
	}
	for _, section := range sources {
		if !isLearningSection(section) {
			continue
		}
		children := orderedChildren(sources, section)
		if len(children) < 2 {
			continue
		}
		w.tree.section = "/en/" + path.Dir(section.rel)
		w.tree.children = childAddresses(children)
		return nil
	}
	return fail("the corpus holds no section with two direct children")
}

// StepTreeWhenSectionRequested requests the section's path.
func (w *World) StepTreeWhenSectionRequested() error {
	return w.get(w.tree.section)
}

// StepTreeThenSectionListsChildren checks the section answers 200 and links each expected child in order.
func (w *World) StepTreeThenSectionListsChildren() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	last := -1
	for _, child := range w.tree.children {
		href := fmt.Sprintf(`href="%s"`, child)
		position := strings.Index(w.body, href)
		if position < 0 {
			return fail("section misses the child link %s", href)
		}
		if position < last {
			return fail("child %s is listed out of weight and title order", child)
		}
		last = position
	}
	return nil
}

// StepTreeWhenPathRequested requests one path of a traversal or encoded-separator example.
func (w *World) StepTreeWhenPathRequested(target string) error {
	return w.get(target)
}

// StepTreeThenNoBodyNamesCorpusRoot checks the response names neither the fake repository nor the real content root.
func (w *World) StepTreeThenNoBodyNamesCorpusRoot() error {
	roots := []string{"apps/ayokoding", "unit-repo"}
	if w.adapter != "unit" {
		roots = append(roots, realContentDir())
	}
	for _, root := range roots {
		if strings.Contains(w.body, root) {
			return fail("response body names the corpus root %q", root)
		}
	}
	return nil
}

// StepTreeThenStatusNotFoundOrEdgeRefusal accepts the app's localized 404, or the 400 of an edge that refuses an encoded
// NUL byte before the app sees it. The Go runs reach the app directly, so they see the 404.
func (w *World) StepTreeThenStatusNotFoundOrEdgeRefusal() error {
	if w.status != http.StatusNotFound && w.status != http.StatusBadRequest {
		return fail("status = %d, want 404 or 400 (body %.200q)", w.status, w.body)
	}
	return nil
}

// StepTreeGivenSpecificAddress places a content page at the address of a specific route. The unit adapter stages the
// AI benchmark page; the integration adapter uses the real course catalog, which the real corpus indexes at the same
// address.
func (w *World) StepTreeGivenSpecificAddress() error {
	if err := w.treeLaunch(); err != nil {
		return err
	}
	w.tree.address = "/en/learn/courses"
	w.tree.marker = "<h1>Courses</h1>"
	if w.adapter == "unit" {
		w.tree.address = "/en/tools/ai-benchmark"
		w.tree.marker = `data-tool="benchmark"`
	}
	return nil
}

// StepTreeWhenAddressRequested requests the address a specific route owns.
func (w *World) StepTreeWhenAddressRequested() error {
	return w.get(w.tree.address)
}

// StepTreeThenSpecificPageAnswers checks the specific route answers 200 with its own page markup.
func (w *World) StepTreeThenSpecificPageAnswers() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(w.tree.marker)
}

// StepTreeThenContentPageDoesNotAnswer checks the generic route's page markup is absent from the specific answer.
func (w *World) StepTreeThenContentPageDoesNotAnswer() error {
	if strings.Contains(w.body, "data-content-tree") {
		return fail("the generic content route answered at a specific route's address")
	}
	return nil
}

// directChildSources lists the visible direct children of a section directory in one locale: its pages, and the
// section indexes one folder below it. The section's own index is left out.
func directChildSources(sources []treeSource, locale, dir, self string) []treeSource {
	var children []treeSource
	for _, candidate := range sources {
		if candidate.locale != locale || candidate.rel == self {
			continue
		}
		if path.Dir(candidate.rel) == dir && !candidate.isIndex() {
			children = append(children, candidate)
		}
		if candidate.isIndex() && path.Dir(path.Dir(candidate.rel)) == dir {
			children = append(children, candidate)
		}
	}
	return children
}

// StepTreeGivenLinkedSection finds a section, in any locale, whose authored body links every one of its direct child
// pages, and records the section's path and its children's addresses.
func (w *World) StepTreeGivenLinkedSection() error {
	if err := w.treeLaunch(); err != nil {
		return err
	}
	sources, err := w.treeSources()
	if err != nil {
		return err
	}
	fsys := w.treeFS()
	for _, section := range sources {
		if !section.isIndex() {
			continue
		}
		children := directChildSources(sources, section.locale, path.Dir(section.rel), section.rel)
		if len(children) < 2 {
			continue
		}
		raw, err := fs.ReadFile(fsys, section.locale+"/"+section.rel)
		if err != nil {
			return err
		}
		if !linksEvery(string(raw), children) {
			continue
		}
		// Only a section the section template serves counts: the locale and learn home pages answer other templates.
		served, err := w.servesSectionTemplate(section.address())
		if err != nil {
			return err
		}
		if !served {
			continue
		}
		w.tree.section = section.address()
		w.tree.children = childAddresses(children)
		return nil
	}
	return fail("the corpus holds no section whose body links every direct child")
}

// StepTreeThenChildrenLinkedOnce checks the article links each child of the section exactly once: the authored body
// list is then the whole list, so no generated list repeats it. The sidebar sits outside the article and is not counted.
func (w *World) StepTreeThenChildrenLinkedOnce() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	start := strings.Index(w.body, "<article")
	end := strings.Index(w.body, "</article>")
	if start < 0 || end < start {
		return fail("the section page has no article")
	}
	article := w.body[start:end]
	for _, child := range w.tree.children {
		href := fmt.Sprintf(`href="%s"`, child)
		if count := strings.Count(article, href); count != 1 {
			return fail("the section content links child %s %d times, want once", child, count)
		}
	}
	return nil
}

// authoredKinds match the first page of each authored kind, in the order the scenario names them.
func authoredKinds() []func(treeSource) bool {
	return []func(treeSource) bool{
		isRootPage, isCourseOverview, isLearningSection, isLesson, isNestedLesson, isLegacyPage, isRantsPage,
		isIndonesianPage,
	}
}

// isRootPage matches an English page at the content root.
func isRootPage(s treeSource) bool {
	return s.locale == "en" && !strings.Contains(s.rel, "/") && !s.isIndex()
}

// isCourseOverview matches an English course overview.
func isCourseOverview(s treeSource) bool {
	parts := coursePart(s)
	return s.locale == "en" && len(parts) == 2 && parts[1] == "overview.md"
}

// isLearningSection matches the index of an English course's learning track.
func isLearningSection(s treeSource) bool {
	parts := coursePart(s)
	return s.locale == "en" && len(parts) == 3 && parts[1] == "learning" && parts[2] == "_index.md"
}

// isLesson matches an English lesson directly in a learning track.
func isLesson(s treeSource) bool {
	parts := coursePart(s)
	return s.locale == "en" && len(parts) == 3 && parts[1] == "learning" && !s.isIndex()
}

// isNestedLesson matches an English lesson in a folder under its learning track.
func isNestedLesson(s treeSource) bool {
	parts := coursePart(s)
	return s.locale == "en" && len(parts) == 4 && parts[1] == "learning" && !s.isIndex()
}

// isLegacyPage matches an English legacy page.
func isLegacyPage(s treeSource) bool {
	return s.locale == "en" && strings.HasPrefix(s.rel, "learn/legacy/") && !s.isIndex()
}

// isRantsPage matches an English rants page.
func isRantsPage(s treeSource) bool {
	return s.locale == "en" && strings.HasPrefix(s.rel, "rants/") && !s.isIndex()
}

// isIndonesianPage matches any Indonesian page that is not an index.
func isIndonesianPage(s treeSource) bool {
	return s.locale == "id" && !s.isIndex()
}

// namesSource reports whether rel, as a page or a section index, names a known source in the locale.
func namesSource(known map[string]bool, locale, rel string) bool {
	return known[locale+"/"+rel+".md"] || known[locale+"/"+rel+"/_index.md"]
}

// orderedChildren lists a section's direct English children, pages beside its index and the indexes of the folders
// under it, by weight and then by title.
func orderedChildren(sources []treeSource, section treeSource) []treeSource {
	dir := path.Dir(section.rel)
	var children []treeSource
	for _, candidate := range sources {
		if candidate.locale != "en" || candidate.rel == section.rel {
			continue
		}
		if path.Dir(candidate.rel) == dir && !candidate.isIndex() {
			children = append(children, candidate)
		}
		if candidate.isIndex() && path.Dir(path.Dir(candidate.rel)) == dir {
			children = append(children, candidate)
		}
	}
	sort.SliceStable(children, func(i, j int) bool {
		if children[i].weight != children[j].weight {
			return children[i].weight < children[j].weight
		}
		return children[i].title < children[j].title
	})
	return children
}

// childAddresses lists the children's addresses in order.
func childAddresses(children []treeSource) []string {
	var addresses []string
	for _, child := range children {
		addresses = append(addresses, child.address())
	}
	return addresses
}

// linksEvery reports whether the body links each child by its address.
func linksEvery(body string, children []treeSource) bool {
	for _, child := range children {
		if !strings.Contains(body, "("+child.address()+")") {
			return false
		}
	}
	return true
}

// servesSectionTemplate reports whether the address answers 200 with the section template's article.
func (w *World) servesSectionTemplate(address string) (bool, error) {
	if err := w.get(address); err != nil {
		return false, err
	}
	return w.status == http.StatusOK && strings.Contains(w.body, "<article"), nil
}
