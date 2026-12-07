package glue

import (
	"html"
	"net/http"
	"path"
	"strings"
	"testing/fstest"
)

// The Continue card and the course start control (AYB-096 to AYB-100). The browser runs the card's and the start control's
// logic, so these steps prove what the server hands it: the catalog hooks with each course's page keys and links, each
// path's core, the start card, and the visit hooks the browser records from. The Playwright home proves the rendered
// behaviour.

// continueCourse and continuePath are the fixture course and path the Continue card steps read.
const (
	continueCourse = progressCourse
	continuePath   = "backend-id"
)

// tagAttr returns the value of attr on the tag that carries marker. It reports false when the marker or the attribute is
// missing, so a surface that stopped carrying the hook cannot pass.
func tagAttr(body, marker, attr string) (string, bool) {
	start := strings.Index(body, marker)
	if start < 0 {
		return "", false
	}
	tagStart := strings.LastIndex(body[:start], "<")
	tagEnd := strings.Index(body[start:], ">")
	if tagStart < 0 || tagEnd < 0 {
		return "", false
	}
	tag := body[tagStart : start+tagEnd]
	needle := attr + `="`
	at := strings.Index(tag, needle)
	if at < 0 {
		return "", false
	}
	rest := tag[at+len(needle):]
	end := strings.Index(rest, `"`)
	if end < 0 {
		return "", false
	}
	return html.UnescapeString(rest[:end]), true
}

// firstValueAfter returns the value of attr on the first tag that follows marker in the body.
func firstValueAfter(body, marker, attr string) (string, bool) {
	start := strings.Index(body, marker)
	if start < 0 {
		return "", false
	}
	rest := body[start:]
	needle := attr + `="`
	at := strings.Index(rest, needle)
	if at < 0 {
		return "", false
	}
	tail := rest[at+len(needle):]
	end := strings.Index(tail, `"`)
	if end < 0 {
		return "", false
	}
	return html.UnescapeString(tail[:end]), true
}

// containsString reports whether the list holds the value.
func containsString(list []string, value string) bool {
	for _, item := range list {
		if item == value {
			return true
		}
	}
	return false
}

// fetchLearnHome loads the Learn home, which holds the Continue card.
func (w *World) fetchLearnHome() (string, error) {
	if err := w.get("/en/learn"); err != nil {
		return "", err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return "", err
	}
	return w.body, nil
}

// englishOnlyCourse is the course the Indonesian resume scenario completes: the real corpus and the unit no-fixture
// double both give it English lessons and no Indonesian page (just-enough-python).
const englishOnlyCourse = "just-enough-python"

// englishOnlyCourseFiles is the unit adapter's stand-in for the English-only course's learning track: the no-fixture
// double stages the course index and its first lesson but no track section, and the sequence walk needs the section.
// The other adapters read the checked-in corpus, which has the section, so they stage nothing.
var englishOnlyCourseFiles = map[string]string{
	"en/learn/courses/just-enough-python/learning/_index.md": "---\ntitle: Learning\n---\n\nTrack index.\n",
}

// stageEnglishOnlyCourseFiles adds the track section to the unit adapter's fake repository.
func (w *World) stageEnglishOnlyCourseFiles() {
	if w.adapter != "unit" {
		return
	}
	repo := strings.TrimPrefix(unitRepoRoot, "/")
	for rel, body := range englishOnlyCourseFiles {
		w.unitTree[path.Join(repo, "apps/ayokoding-www/content", rel)] = &fstest.MapFile{Data: []byte(body)}
	}
}

// StepReaderCompletedFirstPageOfEnglishOnlyCourse starts the default corpus, completes the English-only course's first
// page, and remembers the visit, so the Indonesian Learn home can resume it (AYB-119, UWT-02).
func (w *World) StepReaderCompletedFirstPageOfEnglishOnlyCourse() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	w.stageEnglishOnlyCourseFiles()
	if err := w.launch(); err != nil {
		return err
	}
	w.progress = newProgressDouble()
	keys, err := w.fetchKeys("/en/learn/courses/"+englishOnlyCourse, "data-course-progress")
	if err != nil {
		return err
	}
	w.progress.mark(englishOnlyCourse + "/" + keys[0])
	w.rememberVisit(englishOnlyCourse, "")
	return nil
}

// StepReaderOpensIndonesianLearnHome opens the Indonesian Learn home (AYB-119).
func (w *World) StepReaderOpensIndonesianLearnHome() error {
	if err := w.get("/id/learn"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepContinueCardNamesEnglishOnlyCourse checks the Indonesian Learn home hands the card the English-only course's
// title and page list (AYB-119, UWT-02): without the fallback the hooks carry no keys and the card never resumes.
func (w *World) StepContinueCardNamesEnglishOnlyCourse() error {
	body, err := w.fetchIndonesianLearnHome()
	if err != nil {
		return err
	}
	title, _, _, _, err := courseCatalogHook(body, englishOnlyCourse)
	if err != nil {
		return err
	}
	if title == "" {
		return fail("the Continue card entry for %s has no title", englishOnlyCourse)
	}
	return nil
}

// StepContinueCardLinksEnglishOnlyNextPage checks the card's catalog gives the English-only course's next unfinished
// page its link, which is the link the primary control follows (AYB-119, UWT-02).
func (w *World) StepContinueCardLinksEnglishOnlyNextPage() error {
	body, err := w.fetchIndonesianLearnHome()
	if err != nil {
		return err
	}
	_, landing, keys, hrefs, err := courseCatalogHook(body, englishOnlyCourse)
	if err != nil {
		return err
	}
	want := nextUnfinishedHref(w.progress.load(), englishOnlyCourse, keys, hrefs, landing)
	if want != landing && !containsString(hrefs, want) {
		return fail("the next unfinished page %q is not in the Continue card links", want)
	}
	return nil
}

// fetchIndonesianLearnHome loads the Indonesian Learn home, which holds the Continue card.
func (w *World) fetchIndonesianLearnHome() (string, error) {
	if err := w.get("/id/learn"); err != nil {
		return "", err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return "", err
	}
	return w.body, nil
}

// fetchCourseLanding loads the fixture course landing, which holds the course start control.
func (w *World) fetchCourseLanding() (string, error) {
	if err := w.get(progressCoursePath); err != nil {
		return "", err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return "", err
	}
	return w.body, nil
}

// rememberVisit stores the course, and the path when given, as the last visit of the browser record.
func (w *World) rememberVisit(course, path string) {
	record := w.progress.load()
	record.LastCourse = course
	record.LastPath = path
	w.progress.save(record)
}

// nextUnfinishedHref is the link the course's next unfinished page opens, or the course landing when the reader has no
// page done or every page is done, the same rule the browser applies (AYB-096, AYB-100).
func nextUnfinishedHref(record progressRecord, course string, keys, hrefs []string, landing string) string {
	if completedOf(record, course, keys) == 0 {
		return landing
	}
	for index, key := range keys {
		done := false
		for _, stored := range record.Completed {
			if stored == course+"/"+key {
				done = true
				break
			}
		}
		if !done {
			return hrefs[index]
		}
	}
	return landing
}

// courseCatalogHook reads one course's catalog entry from the Learn home: its title, its landing, its page keys, and the
// link of each page in the same order.
func courseCatalogHook(body, course string) (title, landing string, keys, hrefs []string, err error) {
	marker := `data-continue-course="` + course + `"`
	title, okTitle := tagAttr(body, marker, "data-continue-title")
	landing, okLanding := tagAttr(body, marker, "data-continue-href")
	rawKeys, okKeys := tagAttr(body, marker, "data-continue-keys")
	rawHrefs, okHrefs := tagAttr(body, marker, "data-continue-hrefs")
	if !okTitle || !okLanding || !okKeys || !okHrefs || rawKeys == "" {
		return "", "", nil, nil, fail("the Learn home has no Continue card entry for %s", course)
	}
	keys = strings.Fields(rawKeys)
	hrefs = strings.Fields(rawHrefs)
	if len(hrefs) != len(keys) {
		return "", "", nil, nil, fail("the Continue card lists %d page keys and %d links for %s", len(keys), len(hrefs), course)
	}
	return title, landing, keys, hrefs, nil
}

// StepReaderCompletedFirstPageOfCourse stores the first page of the fixture course as completed and the course as the
// last one visited.
func (w *World) StepReaderCompletedFirstPageOfCourse() error {
	w.progress = newProgressDouble()
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	w.progress.mark(continueCourse + "/" + keys[0])
	w.rememberVisit(continueCourse, "")
	return nil
}

// StepReaderCompletedFirstPageOfCourseOpenedWithPath does what the course step does, and keeps the path the course was
// opened with.
func (w *World) StepReaderCompletedFirstPageOfCourseOpenedWithPath() error {
	if err := w.StepReaderCompletedFirstPageOfCourse(); err != nil {
		return err
	}
	w.rememberVisit(continueCourse, continuePath)
	return nil
}

// StepReaderCompletedEveryCoreCourseOfPath stores every listed page of each core course of the fixture path as completed,
// and the path as the one the reader is following.
func (w *World) StepReaderCompletedEveryCoreCourseOfPath() error {
	w.progress = newProgressDouble()
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	core, ok := tagAttr(body, `data-continue-path="`+continuePath+`"`, "data-continue-core")
	if !ok || core == "" {
		return fail("the Learn home lists no core courses for %s", continuePath)
	}
	courses := strings.Fields(core)
	for _, course := range courses {
		keys, err := w.fetchKeys("/en/learn/courses/"+course, "data-course-progress")
		if err != nil {
			return err
		}
		for _, key := range keys {
			w.progress.mark(course + "/" + key)
		}
	}
	record := w.progress.load()
	record.LastPath = continuePath
	record.LastCourse = courses[0]
	w.progress.save(record)
	return nil
}

// StepReaderOpensLearnHome loads the Learn home.
func (w *World) StepReaderOpensLearnHome() error {
	_, err := w.fetchLearnHome()
	return err
}

// StepContinueCardNamesCourse checks the Learn home hands the card the course's title and its page list.
func (w *World) StepContinueCardNamesCourse() error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	title, _, _, _, err := courseCatalogHook(body, continueCourse)
	if err != nil {
		return err
	}
	if title == "" {
		return fail("the Continue card entry for %s has no title", continueCourse)
	}
	return nil
}

// StepContinueCardLinksNextUnfinishedPage checks the card's catalog gives the next unfinished page of the remembered course
// its link, which is the link the primary control follows. The path, when the reader has one, is added in the browser.
func (w *World) StepContinueCardLinksNextUnfinishedPage() error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	_, landing, keys, hrefs, err := courseCatalogHook(body, continueCourse)
	if err != nil {
		return err
	}
	want := nextUnfinishedHref(w.progress.load(), continueCourse, keys, hrefs, landing)
	if want != landing && !containsString(hrefs, want) {
		return fail("the next unfinished page %q is not in the Continue card links", want)
	}
	return nil
}

// StepContinueCardLinksNextUnfinishedPageWithPath checks the same link, and that the card names the path it was opened with.
func (w *World) StepContinueCardLinksNextUnfinishedPageWithPath() error {
	if err := w.StepContinueCardLinksNextUnfinishedPage(); err != nil {
		return err
	}
	if path, ok := tagAttr(w.body, `data-continue-path="`+continuePath+`"`, "data-continue-href"); !ok || path != "/en/learn/paths/"+continuePath {
		return fail("the Continue card does not carry the path %s", continuePath)
	}
	return nil
}

// StepContinueCardReads checks the server renders the named card text, the card every reader sees before the browser
// script runs.
func (w *World) StepContinueCardReads(expected string) error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	if !strings.Contains(body, `data-continue-card`) || !strings.Contains(body, expected) {
		return fail("the Continue card does not read %q", expected)
	}
	return nil
}

// StepContinueCardReadsAndNamesPath checks the card reads the named text and names the remembered path.
func (w *World) StepContinueCardReadsAndNamesPath(expected string) error {
	if err := w.StepContinueCardReads(expected); err != nil {
		return err
	}
	return w.StepContinueCardNamesPath()
}

// StepContinueCardNamesPath checks the card carries the remembered path's title and the path's core for the browser.
func (w *World) StepContinueCardNamesPath() error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	if title, ok := tagAttr(body, `data-continue-path="`+continuePath+`"`, "data-continue-title"); !ok || title == "" {
		return fail("the Continue card entry for %s has no title", continuePath)
	}
	return nil
}

// StepContinueCardPrimaryLinksCareerPaths checks the start card's primary control opens the career paths.
func (w *World) StepContinueCardPrimaryLinksCareerPaths() error {
	if _, err := w.fetchLearnHome(); err != nil {
		return err
	}
	return requireMarkup(w, "start card", `href="/en/learn#career-paths"`, `data-progress-control="continue-primary"`)
}

// StepContinueCardSaysCoreFinished checks the stored record finishes every core course of the path, which is the state the
// card reads as "You finished the core of".
func (w *World) StepContinueCardSaysCoreFinished() error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	core, ok := tagAttr(body, `data-continue-path="`+continuePath+`"`, "data-continue-core")
	if !ok || core == "" {
		return fail("the Learn home lists no core courses for %s", continuePath)
	}
	record := w.progress.load()
	for _, course := range strings.Fields(core) {
		keys, err := w.fetchKeys("/en/learn/courses/"+course, "data-course-progress")
		if err != nil {
			return err
		}
		if completedOf(record, course, keys) != len(keys) {
			return fail("core course %s is not finished, so the core is not complete", course)
		}
	}
	if !strings.Contains(body, `data-continue-finished-label="`) {
		return fail("the Learn home card has no finished-core label")
	}
	return nil
}

// StepContinueCardPrimaryLinksPathPage checks the finished path's primary control opens the path page.
func (w *World) StepContinueCardPrimaryLinksPathPage() error {
	body, err := w.fetchLearnHome()
	if err != nil {
		return err
	}
	if href, ok := tagAttr(body, `data-continue-path="`+continuePath+`"`, "data-continue-href"); !ok || href != "/en/learn/paths/"+continuePath {
		return fail("the path entry links to %q, want the path page", href)
	}
	return nil
}

// StepReaderOpensCourseLandingWithPath opens the fixture course landing in its path.
func (w *World) StepReaderOpensCourseLandingWithPath() error {
	if err := w.get(progressCoursePath + "?path=" + continuePath); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepVisitRecordNamesCourseAndPath checks the course page carries the visit hook the browser records from: the course,
// and the path the page was opened with.
func (w *World) StepVisitRecordNamesCourseAndPath() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	course, ok := tagAttr(w.body, "data-progress-visit", "data-course")
	if !ok || course != continueCourse {
		return fail("the visit hook names course %q, want %s", course, continueCourse)
	}
	path, ok := tagAttr(w.body, "data-progress-visit", "data-path")
	if !ok || path != continuePath {
		return fail("the visit hook names path %q, want %s", path, continuePath)
	}
	return nil
}

// StepVisitRecordNamesCourseWithoutPath checks the lesson page carries the visit hook for its course with no path.
func (w *World) StepVisitRecordNamesCourseWithoutPath() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	course, ok := tagAttr(w.body, "data-progress-visit", "data-course")
	if !ok || course != continueCourse {
		return fail("the visit hook names course %q, want %s", course, continueCourse)
	}
	path, ok := tagAttr(w.body, "data-progress-visit", "data-path")
	if !ok || path != "" {
		return fail("the visit hook names path %q, want none", path)
	}
	return nil
}

// StepCourseStartNamesNextUnfinishedPage checks the start control carries the continue label, and the next unfinished
// page's link in the course's page list.
func (w *World) StepCourseStartNamesNextUnfinishedPage(expected string) error {
	body, err := w.fetchCourseLanding()
	if err != nil {
		return err
	}
	if label, ok := tagAttr(body, "data-course-start", "data-continue-label"); !ok || label != expected {
		return fail("the start control continue label is %q, want %q", label, expected)
	}
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	next := nextUnfinishedKey(w.progress.load(), continueCourse, keys)
	if next == "" {
		return fail("the reader has no unfinished page of %s", continueCourse)
	}
	if _, ok := tagAttr(body, `data-key="`+next+`"`, "data-href"); !ok {
		return fail("the start control's page list lacks the next unfinished page %s", next)
	}
	return nil
}

// StepCourseStartLinksNextPage checks the start control opens the next unfinished page, the page its list names.
func (w *World) StepCourseStartLinksNextPage() error {
	body, err := w.fetchCourseLanding()
	if err != nil {
		return err
	}
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	next := nextUnfinishedKey(w.progress.load(), continueCourse, keys)
	if href, ok := tagAttr(body, `data-key="`+next+`"`, "data-href"); !ok || href == "" {
		return fail("the next unfinished page %s has no link", next)
	}
	return nil
}

// StepCourseStartReads checks the start control carries the label the reader's progress earns.
func (w *World) StepCourseStartReads(expected string) error {
	body, err := w.fetchCourseLanding()
	if err != nil {
		return err
	}
	if !strings.Contains(body, `data-review-label="`+expected+`"`) && !strings.Contains(body, `data-continue-label="`+expected+`"`) {
		return fail("the start control does not carry the label %q", expected)
	}
	return nil
}

// StepCourseStartLinksFirstPage checks the start control's review link is the course's first page, which its page list
// lists first.
func (w *World) StepCourseStartLinksFirstPage() error {
	body, err := w.fetchCourseLanding()
	if err != nil {
		return err
	}
	first, ok := firstValueAfter(body, `data-course-pages`, "data-href")
	if !ok || first == "" {
		return fail("the course page list has no first page link")
	}
	start, ok := tagAttr(body, "course-start-link", "href")
	if !ok || start != first {
		return fail("the start control links to %q, want the first page %q", start, first)
	}
	return nil
}

// nextUnfinishedKey is the first listed page key the reader has not completed, or "" when every listed page is done.
func nextUnfinishedKey(record progressRecord, course string, keys []string) string {
	for _, key := range keys {
		done := false
		for _, stored := range record.Completed {
			if stored == course+"/"+key {
				done = true
				break
			}
		}
		if !done {
			return key
		}
	}
	return ""
}
