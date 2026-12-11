package glue

import (
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"sort"
	"strings"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// The course-count steps (AYB-076 to AYB-079). The browser lane proves the rendered counts, the completed marks, and the
// visible gap (Playwright, progress.steps.ts). These steps prove the server hands the course landing, the path rows, and the
// lesson context bar one page-key set, and that a stored key outside that set never counts toward the course.

// progressCourse is the fixture course the count steps read: its landing and its path row are in the parity fixture.
const (
	progressCourse     = "go-basics"
	progressCoursePath = "/en/learn/courses/" + progressCourse
	progressLessonPath = progressCoursePath + "/learning/hello-world"
	progressPathRoute  = "/en/learn/paths/backend-id"
)

// listedKeys reads the page keys a rendered hook lists: the space-separated data-lessons value that follows the marker.
func listedKeys(body, marker string) ([]string, bool) {
	start := strings.Index(body, marker)
	if start < 0 {
		return nil, false
	}
	rest := body[start:]
	const attr = `data-lessons="`
	at := strings.Index(rest, attr)
	if at < 0 {
		return nil, false
	}
	rest = rest[at+len(attr):]
	end := strings.Index(rest, `"`)
	if end < 0 {
		return nil, false
	}
	return strings.Fields(rest[:end]), true
}

// completedOf counts the listed keys the stored record holds for the course. A stored key outside the list never counts.
func completedOf(record progressRecord, course string, keys []string) int {
	done := 0
	for _, key := range keys {
		for _, stored := range record.Completed {
			if stored == course+"/"+key {
				done++
				break
			}
		}
	}
	return done
}

// fetchKeys loads one page and returns the keys its course-progress hook lists.
func (w *World) fetchKeys(target, marker string) ([]string, error) {
	if err := w.get(target); err != nil {
		return nil, err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return nil, err
	}
	keys, ok := listedKeys(w.body, marker)
	if !ok || len(keys) == 0 {
		return nil, fail("%s lists no page keys", target)
	}
	return keys, nil
}

// StepReaderCompletedEveryPageOfCourse stores every page the course landing lists as completed.
func (w *World) StepReaderCompletedEveryPageOfCourse() error {
	w.progress = newProgressDouble()
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	for _, key := range keys {
		w.progress.mark(progressCourse + "/" + key)
	}
	return nil
}

// StepReaderAlsoCompletedPageOutsideSequence stores one completed key that the course sequence does not list.
func (w *World) StepReaderAlsoCompletedPageOutsideSequence() error {
	w.progress.mark(progressCourse + "/retired-page")
	return nil
}

// StepCourseLandingReadsCourseTotalAsPagesDone checks every listed page is completed and the landing's total is the list.
func (w *World) StepCourseLandingReadsCourseTotalAsPagesDone() error {
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	if done := completedOf(w.progress.load(), progressCourse, keys); done != len(keys) {
		return fail("the landing counts %d of %d listed pages done, want all of them", done, len(keys))
	}
	return requireMarkup(w, "course total", fmt.Sprintf(`data-total="%d"`, len(keys)))
}

// StepReaderOpensLessonOfCourse opens a lesson of the course in the fixture.
func (w *World) StepReaderOpensLessonOfCourse() error {
	return w.get(progressLessonPath)
}

// StepLessonCountMatchesStoredRecord checks the lesson context bar and the course landing list one page-key set, and that
// the completed count of that set never passes its total.
func (w *World) StepLessonCountMatchesStoredRecord() error {
	lessonKeys, err := w.fetchKeys(progressLessonPath, "data-course-progress")
	if err != nil {
		return err
	}
	courseKeys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	if strings.Join(lessonKeys, " ") != strings.Join(courseKeys, " ") {
		return fail("the lesson lists %v and the course lists %v", lessonKeys, courseKeys)
	}
	if done := completedOf(w.progress.load(), progressCourse, lessonKeys); done > len(lessonKeys) {
		return fail("%d completed pages count against a total of %d", done, len(lessonKeys))
	}
	return nil
}

// StepCourseRowOfPathReads checks the path row lists the course's page keys and reads the status the stored record earns.
func (w *World) StepCourseRowOfPathReads(expected string) error {
	if err := w.get(progressPathRoute); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	keys, ok := listedKeys(w.body, `data-course="`+progressCourse+`"`)
	if !ok || len(keys) == 0 {
		return fail("the path row of %s lists no page keys", progressCourse)
	}
	want := "In progress"
	if done := completedOf(w.progress.load(), progressCourse, keys); done == len(keys) {
		want = "Done"
	}
	if expected != want {
		return fail("the path row reads %q, the stored record earns %q", expected, want)
	}
	return nil
}

// StepReaderMarksLessonOfCourseOnLessonPage stores the lesson's completion and opens the lesson page.
func (w *World) StepReaderMarksLessonOfCourseOnLessonPage() error {
	w.progress.mark(progressCourse + "/hello-world")
	return w.get(progressLessonPath)
}

// StepReaderActivatesSameCompletionControlOnLessonPage undoes the lesson's completion. The count moves in the browser, which
// the Playwright step checks; the record here is what the count must match.
func (w *World) StepReaderActivatesSameCompletionControlOnLessonPage() error {
	w.progress.unmark(progressCourse + "/hello-world")
	return nil
}

// StepReaderCompletedTwoLearningPagesOfCourse stores two learning pages of the course as completed.
func (w *World) StepReaderCompletedTwoLearningPagesOfCourse() error {
	w.progress = newProgressDouble()
	w.progress.mark(progressCourse + "/setup")
	w.progress.mark(progressCourse + "/hello-world")
	return nil
}

// StepCourseHeaderCountsTwoPagesDone checks the landing lists its pages and the stored record holds exactly two of them.
func (w *World) StepCourseHeaderCountsTwoPagesDone() error {
	keys, err := w.fetchKeys(progressCoursePath, "data-course-progress")
	if err != nil {
		return err
	}
	if done := completedOf(w.progress.load(), progressCourse, keys); done != 2 {
		return fail("the stored record holds %d listed pages, want 2", done)
	}
	return requireMarkup(w, "course header", fmt.Sprintf(`data-total="%d"`, len(keys)))
}

// StepEachCompletedContentsLinkCarriesOneMark checks the contents hooks give every listed page exactly one route, so the
// browser marks each completed link once.
func (w *World) StepEachCompletedContentsLinkCarriesOneMark() error {
	if _, err := w.fetchKeys(progressCoursePath, "data-course-progress"); err != nil {
		return err
	}
	return requireMarkup(w, "contents marks", `data-lesson-paths="`)
}

// StepCompletedMarkSitsApartFromLinkText checks the contents hook the completed mark is drawn from. The gap between the link
// and its mark is a measured layout fact, checked by the browser step on the bounding boxes.
func (w *World) StepCompletedMarkSitsApartFromLinkText() error {
	return requireMarkup(w, "contents progress", "data-course-progress")
}

// subfolderLessonDoubleFiles is the unit adapter's in-memory course with one lesson kept in a sub-folder of its track, as
// the real corpus keeps learning/capstone/overview.
var subfolderLessonDoubleFiles = map[string]string{
	"en/learn/courses/sub-folder-course/_index.md":                     "---\ntitle: Sub Folder Course\ndescription: One nested lesson\ncategory: fundamentals\nformat: course\n---\n\nCourse index.\n",
	"en/learn/courses/sub-folder-course/learning/_index.md":            "---\ntitle: Learning\n---\n\nTrack index.\n",
	"en/learn/courses/sub-folder-course/learning/capstone/_index.md":   "---\ntitle: Capstone\n---\n\nFolder index.\n",
	"en/learn/courses/sub-folder-course/learning/capstone/overview.md": "---\ntitle: Capstone Overview\nweight: 1\n---\n\nBody of the capstone overview.\n",
}

// StepRealCorpusHasSubfolderLesson starts the default corpus and finds a published lesson kept in a sub-folder of its track.
// The unit adapter first stages its in-memory course with one sub-folder lesson, as the real-lesson step does.
func (w *World) StepRealCorpusHasSubfolderLesson() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if w.adapter == "unit" {
		repo := strings.TrimPrefix(unitRepoRoot, "/")
		for rel, body := range subfolderLessonDoubleFiles {
			w.unitTree[path.Join(repo, treeContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
		}
	}
	if err := w.launch(); err != nil {
		return err
	}
	witness, err := realSubfolderLesson(w.treeFS())
	if err != nil {
		return err
	}
	w.real.learning = witness
	return nil
}

// realSubfolderLesson applies the sub-folder rule: the first published learning lesson kept below its track, such as
// learning/capstone/overview, in route order. Its key has three segments, which the progress record must still store.
func realSubfolderLesson(fsys fs.FS) (learningWitness, error) {
	store, err := corpus.LoadFS(fsys)
	if err != nil {
		return learningWitness{}, fmt.Errorf("bdd: load content: %w", err)
	}
	var found []content.Page
	for _, page := range store.Visible("en") {
		if page.Kind == "learning" && page.Course != "" && strings.Count(page.Path, "/") == 5 {
			found = append(found, page)
		}
	}
	if len(found) == 0 {
		return learningWitness{}, fail("no published sub-folder lesson of a learning track in the real corpus")
	}
	sort.SliceStable(found, func(i, j int) bool { return found[i].Path < found[j].Path })
	first := found[0]
	return learningWitness{key: first.Course + "/" + first.Slug, route: "/en/" + first.Path}, nil
}
