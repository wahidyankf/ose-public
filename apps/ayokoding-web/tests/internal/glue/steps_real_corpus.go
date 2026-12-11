package glue

// The P7-FE real-corpus steps (AC-22). Each witness is found by rule over the content the adapter reads: the unit
// adapter's in-memory double, or the integration adapter's real corpus on disk. The lesson rule walks each course in
// the order the app's lesson pager walks it, over the app's own content loader, so the neighbours are the app's own.

import (
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"regexp"
	"slices"
	"sort"
	"strings"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// realLessonDoubleFiles is the unit adapter's in-memory course for the lesson scenario. Only its middle lesson has a
// body heading and a fenced code block, so the rule must choose it over its neighbours.
func realLessonDoubleFiles() map[string]string {
	return map[string]string{
		"en/learn/courses/double-course/_index.md":               "---\ntitle: Double Course\ndescription: Two steps\ncategory: fundamentals\nformat: course\n---\n\nCourse index.\n",
		"en/learn/courses/double-course/learning/_index.md":      "---\ntitle: Learning\n---\n\nTrack index.\n",
		"en/learn/courses/double-course/learning/first-step.md":  "---\ntitle: First Step\nweight: 1\n---\n\nBody of the first step.\n",
		"en/learn/courses/double-course/learning/second-step.md": "---\ntitle: Second Step\nweight: 2\n---\n\n## Setup\n\nInstall the tools.\n\n```go\nfmt.Println(\"hello\")\n```\n\n## Run\n\nthe program.\n",
		"en/learn/courses/double-course/learning/third-step.md":  "---\ntitle: Third Step\nweight: 3\n---\n\nBody of the third step.\n",
	}
}

var (
	fencedBlock      = regexp.MustCompile("(?ms)^```.*?^```")
	fenceOpening     = regexp.MustCompile("(?m)^```")
	bodyHeadingLine  = regexp.MustCompile(`(?m)^## `)
	tocBlock         = regexp.MustCompile(`(?s)<nav aria-label="Table of contents" data-toc>.*?</nav>`)
	tocLink          = regexp.MustCompile(`href="#([^"]+)"`)
	codeBlockOpening = regexp.MustCompile(`<div data-code-block[^>]*>`)
	courseCard       = regexp.MustCompile(`<h3 class="course-card-title"><a href="([^"]+)">([^<]*)</a></h3>`)
	pathCard         = regexp.MustCompile(`<a class="path-card-title" href="([^"]+)">([^<]*)</a>`)
	pageHeading      = regexp.MustCompile(`<h1>([^<]*)</h1>`)
)

// lessonWitness is one lesson the rule found, with the lessons the app's course order gives it on each side.
type lessonWitness struct {
	route        string
	prev         string
	next         string
	bodyHeadings int
}

// learningWitness is one published learning lesson the progress rule found: its record key and its route.
type learningWitness struct {
	key   string
	route string
}

// cardVisit is one card link a When step followed, with the status and title heading of the page it opened.
type cardVisit struct {
	title   string
	target  string
	heading string
	status  int
}

// realCorpusState carries what the P7-FE scenarios found and followed in one scenario.
type realCorpusState struct {
	lesson      lessonWitness
	learning    learningWitness
	cards       []cardVisit
	draftRoutes []string
	draftVisits []cardVisit
}

// stageRealLessonDouble places the unit adapter's in-memory course under its fake repository.
func (w *World) stageRealLessonDouble() {
	repo := strings.TrimPrefix(unitRepoRoot, "/")
	for rel, body := range realLessonDoubleFiles() {
		w.unitTree[path.Join(repo, treeContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
	}
}

// bodyHeadingCount counts the level-two headings of a source outside its fenced code blocks.
func bodyHeadingCount(source string) int {
	return len(bodyHeadingLine.FindAllStringIndex(fencedBlock.ReplaceAllString(source, ""), -1))
}

// isCourseLessonRoute reports whether a page is a lesson served at course/kind/slug: a learning or drilling page of a
// course, other than the course's overview.
func isCourseLessonRoute(page content.Page) bool {
	lessonKind := page.Kind == "learning" || page.Kind == "drilling"
	return page.Course != "" && lessonKind && strings.Count(page.Path, "/") == 4 && path.Base(page.Path) != "overview"
}

// courseRoots lists the course index sections of the English tree, in route order.
func courseRoots(store *content.FakeStore) []content.Node {
	var roots []content.Node
	for _, node := range store.Children("en", "learn/courses") {
		if node.IsSection {
			roots = append(roots, node)
		}
	}
	sort.SliceStable(roots, func(i, j int) bool { return roots[i].Path < roots[j].Path })
	return roots
}

// firstNode returns the index of the first node the match accepts, or -1.
func firstNode(nodes []content.Node, match func(content.Node) bool) int {
	for index, node := range nodes {
		if match(node) {
			return index
		}
	}
	return -1
}

// lessonOrder is the order the app's lesson pager walks a course (internal/adapters/in/web lessonSequence): each level's siblings
// sort by weight then slug, sections recurse, and the order starts at the learning overview, else the first learning
// page, else the course overview.
func lessonOrder(store *content.FakeStore, root string) []content.Node {
	walk := []content.Node{}
	var visit func(parent string)
	visit = func(parent string) {
		children := store.Children("en", parent)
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
	start := firstNode(walk, func(node content.Node) bool { return node.Path == root+"/learning/overview" })
	if start == -1 {
		start = firstNode(walk, func(node content.Node) bool { return strings.HasPrefix(node.Path, root+"/learning/") })
	}
	if start == -1 {
		start = firstNode(walk, func(node content.Node) bool { return node.Path == root+"/overview" })
	}
	if start == -1 {
		return nil
	}
	return walk[start:]
}

// realLessonWitness applies the lesson rule to the English content the fsys holds: the first lesson, in course and
// course order, with a body heading, a fenced code block, and a lesson before and after it.
func realLessonWitness(fsys fs.FS) (lessonWitness, error) {
	store, err := corpus.LoadFS(fsys)
	if err != nil {
		return lessonWitness{}, fmt.Errorf("bdd: load content: %w", err)
	}
	for _, root := range courseRoots(store) {
		order := lessonOrder(store, root.Path)
		for index := 1; index+1 < len(order); index++ {
			page := order[index]
			if !isCourseLessonRoute(page) {
				continue
			}
			source, readErr := fs.ReadFile(fsys, "en/"+page.Path+".md")
			if readErr != nil {
				return lessonWitness{}, fmt.Errorf("bdd: read %s: %w", page.Path, readErr)
			}
			headings := bodyHeadingCount(string(source))
			if headings == 0 || !fenceOpening.Match(source) {
				continue
			}
			return lessonWitness{
				route:        "/en/" + page.Path,
				prev:         "/en/" + order[index-1].Path,
				next:         "/en/" + order[index+1].Path,
				bodyHeadings: headings,
			}, nil
		}
	}
	return lessonWitness{}, fail("no lesson in the real corpus has a body heading, a fenced code block, and a lesson on each side")
}

// realLearningLesson applies the progress rule: the first published learning lesson, in route order.
func realLearningLesson(fsys fs.FS) (learningWitness, error) {
	store, err := corpus.LoadFS(fsys)
	if err != nil {
		return learningWitness{}, fmt.Errorf("bdd: load content: %w", err)
	}
	var lessons []content.Page
	for _, page := range store.Visible("en") {
		if isCourseLessonRoute(page) && page.Kind == "learning" {
			lessons = append(lessons, page)
		}
	}
	if len(lessons) == 0 {
		return learningWitness{}, fail("no published learning lesson in the real corpus")
	}
	sort.SliceStable(lessons, func(i, j int) bool { return lessons[i].Path < lessons[j].Path })
	first := lessons[0]
	return learningWitness{key: first.Course + "/" + first.Slug, route: "/en/" + first.Path}, nil
}

// StepRealCorpusHasLessonBodyHeadingsFencedCodeBlockNeighbours starts the default corpus and finds the lesson by rule.
// The unit adapter stages its in-memory course first; the other adapters read the checked-in corpus.
func (w *World) StepRealCorpusHasLessonBodyHeadingsFencedCodeBlockNeighbours() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if w.adapter == "unit" {
		w.stageRealLessonDouble()
	}
	if err := w.launch(); err != nil {
		return err
	}
	witness, err := realLessonWitness(w.treeFS())
	if err != nil {
		return err
	}
	w.real.lesson = witness
	return nil
}

// StepLessonShowsTableOfContentsLinkingBodyHeadings checks the outline lists each body heading and links to its anchor.
func (w *World) StepLessonShowsTableOfContentsLinkingBodyHeadings() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	toc := tocBlock.FindString(w.body)
	if toc == "" {
		return fail("the lesson has no table of contents")
	}
	links := tocLink.FindAllStringSubmatch(toc, -1)
	if len(links) < w.real.lesson.bodyHeadings {
		return fail("table of contents has %d links for %d body headings", len(links), w.real.lesson.bodyHeadings)
	}
	for _, link := range links {
		if !strings.Contains(w.body, `id="`+link[1]+`"`) {
			return fail("table of contents link #%s has no body anchor", link[1])
		}
	}
	return nil
}

// StepCodeBlockOffersControlCopiesSourceText checks every code block carries a copy control.
func (w *World) StepCodeBlockOffersControlCopiesSourceText() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	blocks := len(codeBlockOpening.FindAllStringIndex(w.body, -1))
	copies := strings.Count(w.body, `data-copy="true"`)
	if blocks == 0 || copies < blocks {
		return fail("%d code blocks carry %d copy controls", blocks, copies)
	}
	return nil
}

// StepLessonLinksPreviousAndNextLesson checks the lesson pager links the lessons on each side of it.
func (w *World) StepLessonLinksPreviousAndNextLesson() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	prev := regexp.MustCompile(`(?s)href="` + regexp.QuoteMeta(w.real.lesson.prev) + `"[^>]*\bdata-prev\b`)
	if !prev.MatchString(w.body) {
		return fail("the lesson does not link its previous lesson %s", w.real.lesson.prev)
	}
	next := regexp.MustCompile(`(?s)href="` + regexp.QuoteMeta(w.real.lesson.next) + `"[^>]*\bdata-next\b`)
	if !next.MatchString(w.body) {
		return fail("the lesson does not link its next lesson %s", w.real.lesson.next)
	}
	return nil
}

// StepRealCorpusHasCoursesCatalogPathsHub starts the default corpus, whose catalog and paths hub hold cards to follow.
func (w *World) StepRealCorpusHasCoursesCatalogPathsHub() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	return w.launch()
}

// followFirstCard opens a hub and follows the first card link it lists, keeping the status and title heading of the
// page the link opens.
func (w *World) followFirstCard(hub string, card *regexp.Regexp) (cardVisit, error) {
	if err := w.get(hub); err != nil {
		return cardVisit{}, err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return cardVisit{}, err
	}
	match := card.FindStringSubmatch(w.body)
	if match == nil {
		return cardVisit{}, fail("%s lists no card link", hub)
	}
	if err := w.get(match[1]); err != nil {
		return cardVisit{}, err
	}
	visit := cardVisit{title: match[2], target: match[1], status: w.status}
	if heading := pageHeading.FindStringSubmatch(w.body); heading != nil {
		visit.heading = heading[1]
	}
	return visit, nil
}

// StepLearnerFollowsCourseCardLinkPathCardLink follows the first course card of the catalog and the first path card of
// the paths hub.
func (w *World) StepLearnerFollowsCourseCardLinkPathCardLink() error {
	course, err := w.followFirstCard("/en/learn/courses", courseCard)
	if err != nil {
		return err
	}
	pathVisit, err := w.followFirstCard("/en/learn/paths", pathCard)
	if err != nil {
		return err
	}
	w.real.cards = []cardVisit{course, pathVisit}
	return nil
}

// StepEachLinkOpensPageTitleHeadingCardTitle checks each followed link opened a page whose title heading is its card title.
func (w *World) StepEachLinkOpensPageTitleHeadingCardTitle() error {
	if len(w.real.cards) != 2 {
		return fail("the scenario followed %d card links, want 2", len(w.real.cards))
	}
	for _, visit := range w.real.cards {
		if visit.status != http.StatusOK {
			return fail("card target %s answered %d", visit.target, visit.status)
		}
		if visit.heading != visit.title {
			return fail("card target %s heading %q, card title %q", visit.target, visit.heading, visit.title)
		}
	}
	return nil
}

// StepRealCorpusHasPublishedLearningLesson starts the default corpus and finds a published learning lesson by rule.
func (w *World) StepRealCorpusHasPublishedLearningLesson() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if err := w.launch(); err != nil {
		return err
	}
	witness, err := realLearningLesson(w.treeFS())
	if err != nil {
		return err
	}
	w.real.learning = witness
	return nil
}

// StepReaderMarksThatLessonCompleteReloadsIt completes the witnessed lesson in the progress double and reloads it.
func (w *World) StepReaderMarksThatLessonCompleteReloadsIt() error {
	w.progress.mark(w.real.learning.key)
	return w.get(w.real.learning.route)
}

// StepThatLessonRemainsMarkedComplete checks the reloaded lesson answers 200 and its completion survived the reload.
func (w *World) StepThatLessonRemainsMarkedComplete() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if slices.Contains(w.progress.load().Completed, w.real.learning.key) {
		return nil
	}
	return fail("completed pages do not hold %q after the reload", w.real.learning.key)
}

// draftPathDoubleFiles is the unit adapter's in-memory pair of draft path index pages, the two the real corpus holds.
func draftPathDoubleFiles() map[string]string {
	return map[string]string{
		"en/learn/paths/skills/e2e-fixture-alpha/_index.md": "---\ntitle: E2E Fixture Alpha\ndescription: Draft fixture path\ndraft: true\n---\n\nDraft index.\n",
		"en/learn/paths/skills/e2e-fixture-beta/_index.md":  "---\ntitle: E2E Fixture Beta\ndescription: Draft fixture path\ndraft: true\n---\n\nDraft index.\n",
	}
}

// draftFrontmatter matches the draft flag set on a source's own line.
var draftFrontmatter = regexp.MustCompile(`(?m)^draft:\s*true\s*$`)

// realDraftPathRoutes applies the draft rule: each English path index page whose source is marked draft, in route order.
// A draft is unpublished, so the rule reads the source files rather than the served tree.
func realDraftPathRoutes(fsys fs.FS) ([]string, error) {
	var routes []string
	err := fs.WalkDir(fsys, "en/learn/paths", func(name string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() || entry.Name() != "_index.md" {
			return nil
		}
		source, readErr := fs.ReadFile(fsys, name)
		if readErr != nil {
			return readErr
		}
		if draftFrontmatter.Match(source) {
			routes = append(routes, "/"+path.Dir(name))
		}
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("bdd: walk path index pages: %w", err)
	}
	if len(routes) == 0 {
		return nil, fail("no draft path index page in the real corpus")
	}
	sort.Strings(routes)
	return routes, nil
}

// stageRealDraftDouble places the unit adapter's draft path index pages under its fake repository.
func (w *World) stageRealDraftDouble() {
	repo := strings.TrimPrefix(unitRepoRoot, "/")
	for rel, body := range draftPathDoubleFiles() {
		w.unitTree[path.Join(repo, treeContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
	}
}

// StepRealCorpusHoldsDraftPathIndexPages starts the default corpus and finds its draft path index pages by rule. The unit
// adapter stages its in-memory drafts first; the other adapters read the checked-in corpus.
func (w *World) StepRealCorpusHoldsDraftPathIndexPages() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if w.adapter == "unit" {
		w.stageRealDraftDouble()
	}
	if err := w.launch(); err != nil {
		return err
	}
	routes, err := realDraftPathRoutes(w.treeFS())
	if err != nil {
		return err
	}
	w.real.draftRoutes = routes
	return nil
}

// StepLearnerOpensEachDraftPathIndex opens each draft route the Given found and keeps the status each one answers.
func (w *World) StepLearnerOpensEachDraftPathIndex() error {
	if len(w.real.draftRoutes) == 0 {
		return fail("the scenario found no draft path index page")
	}
	w.real.draftVisits = nil
	for _, route := range w.real.draftRoutes {
		if err := w.get(route); err != nil {
			return err
		}
		w.real.draftVisits = append(w.real.draftVisits, cardVisit{target: route, status: w.status})
	}
	return nil
}

// StepEachDraftPathIndexAnswers404 checks every draft route the When step opened answers not found.
func (w *World) StepEachDraftPathIndexAnswers404() error {
	if len(w.real.draftVisits) != len(w.real.draftRoutes) {
		return fail("the scenario opened %d draft routes, want %d", len(w.real.draftVisits), len(w.real.draftRoutes))
	}
	for _, visit := range w.real.draftVisits {
		if visit.status != http.StatusNotFound {
			return fail("draft route %s answered %d, want 404", visit.target, visit.status)
		}
	}
	return nil
}

// StepDraftPathIndexesNotInSitemapOrFeed checks the sitemap and the feed each answer 200 and name no draft route.
func (w *World) StepDraftPathIndexesNotInSitemapOrFeed() error {
	for _, document := range []string{"/sitemap.xml", "/feed.xml"} {
		if err := w.get(document); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
		for _, route := range w.real.draftRoutes {
			if err := w.mustNotContain(route); err != nil {
				return err
			}
		}
	}
	return nil
}
