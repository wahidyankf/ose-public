package web

import (
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// lessonText holds the lesson chrome's labels for one locale, as the earlier TypeScript site's translations do.
type lessonText struct {
	context      string
	pageOf       string
	pagesDone    string
	previous     string
	next         string
	back         string
	markContinue string
}

func lessonTexts() map[string]lessonText {
	return map[string]lessonText{
		"en": {
			context:      "Lesson location",
			pageOf:       "Page {position} of {total}",
			pagesDone:    "{done} of {total} pages done",
			previous:     "Previous:",
			next:         "Next:",
			back:         "Back to the course",
			markContinue: "Mark complete & continue",
		},
		"id": {
			context:      "Lokasi pelajaran",
			pageOf:       "Halaman {position} dari {total}",
			pagesDone:    "{done} dari {total} halaman selesai",
			previous:     "Sebelumnya:",
			next:         "Berikutnya:",
			back:         "Kembali ke kursus",
			markContinue: "Tandai selesai & lanjutkan",
		},
	}
}

// isCourseLesson reports whether a page belongs to a course. A legacy archive page carries the legacy track as its course,
// but it is not a course lesson: it has no course sequence, progress card, or context bar, and its neighbours are its level.
func isCourseLesson(page content.Page) bool {
	return page.Course != "" && page.Course != content.KindLegacy
}

// lessonChrome is the course context around a lesson body: the course link and title, the lesson's place in the course
// sequence, and the target of the primary action. The labels follow the page's locale.
type lessonChrome struct {
	ContextLabel  string
	CourseURL     string
	CourseTitle   string
	PageOf        string
	PagesDone     string
	Keys          string
	Total         int
	PreviousLabel string
	NextLabel     string
	BackLabel     string
	ContinueLabel string
	PrimaryURL    string
	PrimarySub    string
}

// lessonChromeFor builds the chrome for one lesson. The previous and next lessons come from the course sequence; the
// course link is the fallback previous target when the lesson is the first of the course.
func (s *Server) lessonChromeFor(locale string, page content.Page, pathID string, pathActive bool, next pageLink) lessonChrome {
	text, ok := lessonTexts()[locale]
	if !ok {
		text = lessonTexts()["en"]
	}
	suffix := ""
	if pathActive {
		suffix = "?path=" + pathID
	}
	courseTitle := page.Course
	if root, found := s.deps.Content.Lookup(locale, "learn/courses/"+page.Course); found && root.Title != "" {
		courseTitle = root.Title
	}
	courseURL := "/" + locale + "/learn/courses/" + page.Course
	sequence := s.lessonSequence(locale, page.Course)
	position := 0
	for index, candidate := range sequence {
		if candidate.Path == page.Path {
			position = index + 1
			break
		}
	}
	chrome := lessonChrome{
		ContextLabel:  text.context,
		CourseURL:     courseURL + suffix,
		CourseTitle:   courseTitle,
		PageOf:        strings.NewReplacer("{position}", strconv.Itoa(position), "{total}", strconv.Itoa(len(sequence))).Replace(text.pageOf),
		PagesDone:     text.pagesDone,
		Keys:          pageKeysOf(sequence),
		Total:         len(sequence),
		PreviousLabel: text.previous,
		NextLabel:     text.next,
		BackLabel:     text.back,
		ContinueLabel: text.markContinue,
		PrimaryURL:    courseURL + suffix,
		PrimarySub:    text.back,
	}
	if next.URL != "" {
		chrome.PrimaryURL = next.URL
		chrome.PrimarySub = text.next + " " + next.Title
	}
	return chrome
}
