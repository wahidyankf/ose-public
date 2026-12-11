package glue

import (
	"net/http"
	"regexp"
)

// cardStatusWord matches a path card's progress status word, the words the progress line shows before any reader progress.
var cardStatusWord = regexp.MustCompile(`data-path-status[^>]*>(Not started|In progress|Done|Belum dimulai|Sedang berjalan|Selesai)<`)

// cardHoursLine matches a path card's estimated time, "About N h", which the card states after its size.
var cardHoursLine = regexp.MustCompile(`path-card-meta">[^<]*core phase[^<]*· About [0-9.]+ h<`)

// cardViewPathAction matches the path card's closing link, which reads View path with an arrow.
var cardViewPathAction = regexp.MustCompile(`class="path-card-action" href="[^"]+">View path →</a>`)

// StepRealCorpusHasSkillsPathsInPathsHub stages the skills paths the scenario reads; the real corpus holds them.
func (w *World) StepRealCorpusHasSkillsPathsInPathsHub() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	return w.launch()
}

// StepLearnerOpensSkillsCategoryLanding opens the skills category landing.
func (w *World) StepLearnerOpensSkillsCategoryLanding() error {
	return w.get("/en/learn/paths/skills")
}

// StepEachSkillsCardShowsRampMilestonesInOrder checks each skills card's ramp strip names the three milestones in order.
func (w *World) StepEachSkillsCardShowsRampMilestonesInOrder(first, second, third string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if count(w.body, "data-ramp-strip") < 1 {
		return fail("the skills landing has no ramp milestone strip")
	}
	start := indexOf(w.body, "data-ramp-strip")
	strip := w.body[start:]
	if end := indexOf(strip, "</ol>"); end >= 0 {
		strip = strip[:end]
	}
	a, b, c := indexOf(strip, ">"+first+"<"), indexOf(strip, ">"+second+"<"), indexOf(strip, ">"+third+"<")
	if a < 0 || b < a || c < b {
		return fail("ramp strip milestones out of order: %s=%d %s=%d %s=%d", first, a, second, b, third, c)
	}
	return nil
}

// StepRealCorpusHasPathWithDescriptionCoreAndHours stages a path with a description, one core phase, and a course estimate.
func (w *World) StepRealCorpusHasPathWithDescriptionCoreAndHours() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	return w.launch()
}

// StepLearnerOpensPathsHub opens the paths hub in English.
func (w *World) StepLearnerOpensPathsHub() error {
	return w.get("/en/learn/paths")
}

// StepThatPathCardShowsItsDescription checks the path card carries a description, the card's who-the-path-is-for line.
func (w *World) StepThatPathCardShowsItsDescription() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`class="path-card-description">`)
}

// StepCardStatesSizeAndEstimatedTime checks the card states its size in core phases and its estimated time.
func (w *World) StepCardStatesSizeAndEstimatedTime() error {
	if !cardHoursLine.MatchString(w.body) {
		meta := ""
		if at := indexOf(w.body, "path-card-meta"); at >= 0 {
			meta = w.body[at:min(len(w.body), at+160)]
		}
		return fail("no path card states its core-phase size and its estimated time; first meta %q", meta)
	}
	return nil
}

// StepCardStatesProgressInWords checks the card's progress status is a word, not a bar alone.
func (w *World) StepCardStatesProgressInWords() error {
	if !cardStatusWord.MatchString(w.body) {
		return fail("no path card states its progress in words")
	}
	return nil
}

// StepCardEndsWithViewPathLink checks the card ends with its View path link.
func (w *World) StepCardEndsWithViewPathLink() error {
	if !cardViewPathAction.MatchString(w.body) {
		return fail("no path card ends with a View path link")
	}
	return nil
}

// StepPublishedPathHasOneCorePhase points the scenario at the parity fixture's one-core-phase path.
func (w *World) StepPublishedPathHasOneCorePhase() error {
	w.pathID = "solo-id"
	return nil
}

// StepThatPathCardReadsAndNever checks the card reads the singular and never the plural.
func (w *World) StepThatPathCardReadsAndNever(want, never string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain(want); err != nil {
		return err
	}
	return w.mustNotContain(never)
}

// StepPathAssumesCourseWithNoIndonesianPage points the scenario at the fixture path that assumes a course with no page in
// Indonesian.
func (w *World) StepPathAssumesCourseWithNoIndonesianPage() error {
	w.pathID = "backend-id"
	return nil
}

// StepLearnerOpensPathLandingInIndonesian opens the scenario's path landing in Indonesian.
func (w *World) StepLearnerOpensPathLandingInIndonesian() error {
	return w.get("/id/learn/paths/" + w.pathID)
}

// StepAssumedCourseLinkReadsItsTitle checks the note links the assumed course by its readable title.
func (w *World) StepAssumedCourseLinkReadsItsTitle() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(">Just Enough Python</a>")
}

// StepNoAssumedLinkShowsRawSlug checks no note link shows the raw course slug.
func (w *World) StepNoAssumedLinkShowsRawSlug() error {
	return w.mustNotContain(">just-enough-python</a>")
}

// StepLearnerOpensPathsHubAt opens the paths hub at the route the scenario names.
func (w *World) StepLearnerOpensPathsHubAt(route string) error {
	return w.get(route)
}

// StepHubCourseLibraryLinkReads checks the hub's course library link reads the named text.
func (w *World) StepHubCourseLibraryLinkReads(text string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(text)
}

// StepLearnerOpensPathThatAssumesCourses opens the fixture path that assumes courses, in Indonesian.
func (w *World) StepLearnerOpensPathThatAssumesCourses() error {
	return w.get("/id/learn/paths/backend-id")
}

// StepBeforeYouStartHeadingReads checks the note heading in the locale.
func (w *World) StepBeforeYouStartHeadingReads(heading string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("<h2>" + heading + "</h2>")
}

// StepCourseInActivePathDeclaresPrerequisitesInAndOut sets the fixture course with one prerequisite in the active path and
// one outside it.
func (w *World) StepCourseInActivePathDeclaresPrerequisitesInAndOut() error {
	w.courseID = "go-web"
	w.pathID = "backend-id"
	return nil
}

// StepLearnerOpensCourseInPathContext opens the course in the path context the Given named.
func (w *World) StepLearnerOpensCourseInPathContext() error {
	return w.get("/en/learn/courses/" + w.courseID + "?path=" + w.pathID)
}

// StepInPathPrerequisiteKeepsPathContext checks the in-path prerequisite link carries the path context.
func (w *World) StepInPathPrerequisiteKeepsPathContext() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`href="/en/learn/courses/go-basics?path=` + w.pathID + `"`)
}

// StepOutsidePrerequisiteOpensCanonicalPage checks the outside prerequisite link has no path context.
func (w *World) StepOutsidePrerequisiteOpensCanonicalPage() error {
	if err := w.mustContain(`href="/en/learn/courses/legacy"`); err != nil {
		return err
	}
	return w.mustNotContain("legacy?path=")
}

// StepReaderOnPhoneOpensCourseInPath opens the course in the path the scenario names, on a phone.
func (w *World) StepReaderOnPhoneOpensCourseInPath(course, path string) error {
	w.courseID = course
	w.pathID = path
	return w.get("/en/learn/courses/" + course + "?path=" + path)
}

// StepPathReadoutReads checks the path readout states the named position text.
func (w *World) StepPathReadoutReads(text string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("data-path-readout"); err != nil {
		return err
	}
	return w.mustContain(text)
}
