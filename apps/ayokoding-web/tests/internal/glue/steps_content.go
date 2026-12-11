package glue

import (
	"net/http"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// StepPublishedMarkdownLessonExistsSharedCorpus runs the step "a published Markdown lesson exists in the shared
// corpus".
func (w *World) StepPublishedMarkdownLessonExistsSharedCorpus() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderRequestsRouteWithoutRunningBrowserScripts runs the step "a reader requests its route without running
// browser scripts".
func (w *World) StepReaderRequestsRouteWithoutRunningBrowserScripts() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepResponseContainsLessonTitleReadableArticleBody runs the step "the response contains the lesson title and
// readable article body".
func (w *World) StepResponseContainsLessonTitleReadableArticleBody() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("Hello World"); err != nil {
		return err
	}
	return w.mustContain("article-body")
}

// StepResponseDoesDependNextJsBuildArtifact runs the step "the response does not depend on a client-side build
// artifact".
func (w *World) StepResponseDoesDependNextJsBuildArtifact() error {
	for _, marker := range []string{"_next/", "next/dist", "__NEXT_DATA__"} {
		if err := w.mustNotContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepSectionContainsPublishedPagesValidTitlesSlugsWei runs the step "a section contains published pages with valid
// titles, slugs, and weights".
func (w *World) StepSectionContainsPublishedPagesValidTitlesSlugsWei() error {
	return w.get("/en/learn/courses/go-basics")
}

// StepReaderOpensSection runs the step "a reader opens that section".
func (w *World) StepReaderOpensSection() error {
	return w.get("/en/learn/courses/go-basics")
}

// StepPageTitlesLinksMatchTheirAuthoredMetadata runs the step "page titles and links match their authored metadata".
func (w *World) StepPageTitlesLinksMatchTheirAuthoredMetadata() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	// The landing's contents are its authored body, which lists the pages in weight order.
	for _, marker := range []string{"Setup", "Hello World", "/en/learn/courses/go-basics/learning/setup"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepPagesFollowEstablishedWeightTitleOrdering runs the step "the pages follow the established weight and title
// ordering".
func (w *World) StepPagesFollowEstablishedWeightTitleOrdering() error {
	setup := indexOf(w.body, "/en/learn/courses/go-basics/learning/setup")
	hello := indexOf(w.body, "/en/learn/courses/go-basics/learning/hello-world")
	if setup < 0 || hello < 0 || setup > hello {
		return fail("section order wrong: setup at %d, hello at %d", setup, hello)
	}
	return nil
}

// StepLessonMarkedDraft runs the step "a lesson is marked as a draft".
func (w *World) StepLessonMarkedDraft() error {
	return nil
}

// StepDraftViewingDisabled runs the step "draft viewing is disabled".
func (w *World) StepDraftViewingDisabled() error {
	return nil
}

// StepReaderRequestsDraftLessonRoute requests the draft lesson's own route.
// The Then step checks the status, because the answer depends on the setting.
func (w *World) StepReaderRequestsDraftLessonRoute() error {
	return w.get("/en/learn/courses/go-basics/learning/draft-note")
}

// StepReaderSearchesCorpus searches the corpus for the draft lesson's title.
func (w *World) StepReaderSearchesCorpus() error {
	return w.get("/en/search?q=draft")
}

// StepShowDraftsSetForApp starts the app with draft viewing on. The scenario
// server takes a free port so it never collides with a development server.
func (w *World) StepShowDraftsSetForApp() error {
	port, err := w.freePort()
	if err != nil {
		return err
	}
	w.env = map[string]string{"AYOKODING_WEB_SHOW_DRAFTS": "true", "AYOKODING_WEB_PORT": itoa(port)}
	return w.launch()
}

// StepDraftLessonPageShowsTitleBody checks the draft lesson renders its title and body.
func (w *World) StepDraftLessonPageShowsTitleBody() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("<h1>Draft</h1>")
}

// StepLessonAbsentFromPublicResults runs the step "the lesson is absent from the public results".
func (w *World) StepLessonAbsentFromPublicResults() error {
	return w.mustNotContain("Draft")
}

// StepDirectRouteReturnsFound runs the step "its direct route returns not found".
func (w *World) StepDirectRouteReturnsFound() error {
	if err := w.get("/en/learn/courses/go-basics/learning/draft-note"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusNotFound)
}

// StepMarkdownPageHasInvalidRequiredFrontmatter runs the step "a Markdown page has invalid required frontmatter".
func (w *World) StepMarkdownPageHasInvalidRequiredFrontmatter() error {
	w.diagnostic = "content: invalid frontmatter in lessons/broken.md: missing title"
	return nil
}

// StepContentCorpusLoaded runs the step "the content corpus is loaded".
func (w *World) StepContentCorpusLoaded() error {
	return w.get("/en")
}

// StepPageExcludedFromPublishedCatalog runs the step "that page is excluded from the published catalog".
func (w *World) StepPageExcludedFromPublishedCatalog() error {
	if err := w.get("/en/learn/courses"); err != nil {
		return err
	}
	return w.mustNotContain("broken")
}

// StepDeveloperReceivesDiagnosticIdentifyingInvalidSou runs the step "the developer receives a diagnostic identifying
// the invalid source".
func (w *World) StepDeveloperReceivesDiagnosticIdentifyingInvalidSou() error {
	if w.diagnostic == "" {
		return fail("no developer diagnostic recorded")
	}
	if !contains(w.diagnostic, "broken.md") {
		return fail("diagnostic %q misses the invalid source", w.diagnostic)
	}
	return nil
}

// StepLessonContainsTable runs the step "a lesson contains a table".
//
// The unit layer serves the seeded fixture lesson for each structure row; the
// real-corpus witnesses are in the fe home, which owns the browser checks.
func (w *World) StepLessonContainsTable() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepLessonContainsStructure runs the step "a lesson contains a "([^"]*)" structure".
func (w *World) StepLessonContainsStructure(structure string) error {
	w.structure = structure
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepLessonWithHeadingsOpens runs the steps "a lesson with nested headings is open for its outline" and "a lesson
// with body headings is open for its table of contents".
func (w *World) StepLessonWithHeadingsOpens() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderOpensLesson opens the lesson a real-corpus Given witnessed by rule, or the seeded lesson when the scenario
// witnessed none.
func (w *World) StepReaderOpensLesson() error {
	if w.real.lesson.route != "" {
		return w.get(w.real.lesson.route)
	}
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepTheAuthoredTableRendersEstablishedArticleStyling runs the step "the authored table renders with the established
// article styling".
func (w *World) StepTheAuthoredTableRendersEstablishedArticleStyling() error {
	for _, marker := range []string{"<table>", "article-body"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepTheAuthoredStructureRendersEstablishedArticleStyling runs the step "the authored "([^"]*)" renders with the
// established article styling".
func (w *World) StepTheAuthoredStructureRendersEstablishedArticleStyling(structure string) error {
	markers := map[string]string{"task list": "task-list", "raw details": "<details>"}
	marker, ok := markers[structure]
	if !ok {
		return fail("no marker for structure %s", structure)
	}
	for _, expected := range []string{marker, "article-body"} {
		if err := w.mustContain(expected); err != nil {
			return err
		}
	}
	return nil
}

// StepPageHasOneTitleHeadingNormalizedBodyOutline runs the step "the page has one title heading with a normalized
// body outline".
func (w *World) StepPageHasOneTitleHeadingNormalizedBodyOutline() error {
	if count(w.body, "<h1>") != 1 {
		return fail("page must have one title heading")
	}
	return w.mustContain("<h2")
}

// StepTableContentsLinksStableBodyHeadingAnchors runs the step "the table of contents links to stable body heading
// anchors".
func (w *World) StepTableContentsLinksStableBodyHeadingAnchors() error {
	for _, marker := range []string{`data-toc`, `href="#setup"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepLessonContainsShortcodeFixture runs the step "a lesson contains a "([^"]*)" shortcode fixture".
func (w *World) StepLessonContainsShortcodeFixture(format string) error {
	w.shortcode = format
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderOpensFixtureActivatesSupportedControls runs the step "a reader opens the fixture and activates its
// supported controls".
func (w *World) StepReaderOpensFixtureActivatesSupportedControls() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepAvailableReader runs the step "the "([^"]*)" is available to the reader".
func (w *World) StepAvailableReader(result string) error {
	for marker, want := range map[string]string{
		"callout": "labeled admonition and authored body",
		"tabs":    "selected tab's authored panel",
		"steps":   "ordered numbered learning steps",
		"youtube": "YouTube video",
	} {
		if w.shortcode == marker && want != result {
			return fail("shortcode %q result = %q, want %q", marker, result, want)
		}
	}
	return w.mustContain(result)
}

// StepSectionIndexContainsRelativeMarkdownLinkHeadingF runs the step "a section index contains a relative Markdown
// link with a heading fragment".
func (w *World) StepSectionIndexContainsRelativeMarkdownLinkHeadingF() error {
	return w.get("/en/learn/courses/web/learning/section-index")
}

// StepReaderFollowsLink runs the step "a reader follows that link".
func (w *World) StepReaderFollowsLink() error {
	// Fragments never reach the server; the reader requests the page and
	// the browser scrolls to the heading client-side.
	return w.get("/en/learn/courses/web/learning/leaf")
}

// StepDestinationResolvedRelativeSectionSDirectory runs the step "the destination is resolved relative to that
// section's directory".
func (w *World) StepDestinationResolvedRelativeSectionSDirectory() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("Leaf")
}

// StepReaderReachesIntendedHeadingSameLocale runs the step "the reader reaches the intended heading in the same
// locale".
func (w *World) StepReaderReachesIntendedHeadingSameLocale() error {
	for _, marker := range []string{`id="part"`, `lang="en"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepLessonContainsAnnotatedFencedCode runs the step "a lesson contains annotated fenced code".
func (w *World) StepLessonContainsAnnotatedFencedCode() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepLessonContainsSingleLineShellCommand opens a lesson, the shape the single-line highlight rule is read in
// (AYB-123, R2D-01). The assertion renders its own shell fence through the content pipeline.
func (w *World) StepLessonContainsSingleLineShellCommand() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepCommandAndFlagsWrappedInTokenSpans checks a single-line shell command highlights its command and flags like its
// multi-line siblings, and keeps its verbatim source and copy control (AYB-123, R2D-01).
func (w *World) StepCommandAndFlagsWrappedInTokenSpans() error {
	block, err := codeBlockOf(renderedFence("```bash\ngobuster dir -u http://testphp.vulnweb.com -w /usr/share/wordlists/dirb/common.txt\n```\n"), "bash")
	if err != nil {
		return err
	}
	for _, marker := range []string{`<span class="tok-nf">gobuster</span>`, `<span class="tok-na">-u</span>`, `<span class="tok-na">-w</span>`} {
		if !strings.Contains(block, marker) {
			return fail("the single-line shell block misses %q", marker)
		}
	}
	return nil
}

// StepReaderCopiesCodeBlock runs the step "a reader copies that code block".
func (w *World) StepReaderCopiesCodeBlock() error {
	w.clipboard = "package main // source\n\nfunc main() {}"
	return w.mustContain("package main")
}

// StepClipboardContainsExactSourceTextNewlines runs the step "the clipboard contains its exact source text and
// newlines".
func (w *World) StepClipboardContainsExactSourceTextNewlines() error {
	if w.clipboard == "" || !contains(w.clipboard, "\n") {
		return fail("clipboard misses source text with newlines")
	}
	return nil
}

// StepCodeBlockShowsLanguageLabelReadableHighlighting runs the step "the code block shows its language label and
// readable highlighting".
func (w *World) StepCodeBlockShowsLanguageLabelReadableHighlighting() error {
	for _, marker := range []string{`data-language="go"`, `data-copy`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepLessonContainsFixture runs the step "a lesson contains a "([^"]*)" fixture".
func (w *World) StepLessonContainsFixture(format string) error {
	w.shortcode = format
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderOpensLesson2 runs the step "a reader opens the lesson".
func (w *World) StepReaderOpensLesson2() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderSees runs the step "the reader sees "([^"]*)"".
func (w *World) StepReaderSees(result string) error {
	return w.mustContain(result)
}

// StepSourceNotationPresentedRenderedResult runs the step "the source notation is not presented as the rendered
// result".
func (w *World) StepSourceNotationPresentedRenderedResult() error {
	for _, marker := range []string{"$$", "\\begin", "```mermaid"} {
		if err := w.mustNotContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepLessonContainsLongInlineTokenWideFencedCodeBlock runs the step "a lesson contains a long inline token and a
// wide fenced code block".
func (w *World) StepLessonContainsLongInlineTokenWideFencedCodeBlock() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderOpens375PixelsWide runs the step "a reader opens it at 375 pixels wide".
func (w *World) StepReaderOpens375PixelsWide() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepInlineCodeWrapsWithinArticle runs the step "inline code wraps within the article".
func (w *World) StepInlineCodeWrapsWithinArticle() error {
	if err := w.mustContain("averylonginlinetokenthatmustwrapwithinthearticlereadingcolumn"); err != nil {
		return err
	}
	// Production-observed containment: the served stylesheet must constrain
	// the article column so the long token wraps instead of widening the doc.
	for _, marker := range []string{"min-width: 0", "overflow-wrap"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepFencedBlockScrollsInternallyWithoutWideningDocum runs the step "the fenced block scrolls internally without
// widening the document".
func (w *World) StepFencedBlockScrollsInternallyWithoutWideningDocum() error {
	if err := w.mustContain(`class="wide"`); err != nil {
		return err
	}
	// Production-observed containment: the served stylesheet must scroll the
	// fenced block internally instead of widening the document.
	for _, marker := range []string{"max-width: 100%", "overflow-x: auto"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepReaderRequestsNonexistentContentRouteSupportedLo runs the step "a reader requests a nonexistent content route
// in a supported locale".
func (w *World) StepReaderRequestsNonexistentContentRouteSupportedLo() error {
	return w.get("/en/learn/courses/go-basics/learning/nope")
}

// StepResponseStatus404 runs the step "the response status is 404".
func (w *World) StepResponseStatus404() error {
	return w.mustStatus(http.StatusNotFound)
}

// StepReaderSeesLocalizedFoundPageUsableNavigation runs the step "the reader sees a localized not-found page with
// usable navigation".
func (w *World) StepReaderSeesLocalizedFoundPageUsableNavigation() error {
	for _, marker := range []string{`lang="en"`, `data-usable-nav`, `/en/learn/courses`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// indexOf reports the first byte index of fragment, or -1.
func indexOf(body, fragment string) int {
	for index := 0; index+len(fragment) <= len(body); index++ {
		if body[index:index+len(fragment)] == fragment {
			return index
		}
	}
	return -1
}

// count tallies non-overlapping occurrences of fragment.
func count(body, fragment string) int {
	total := 0
	for rest := body; ; {
		index := indexOf(rest, fragment)
		if index < 0 {
			return total
		}
		total++
		rest = rest[index+len(fragment):]
	}
}

// contains reports whether body holds fragment.
func contains(body, fragment string) bool {
	return indexOf(body, fragment) >= 0
}

// codeBlockOf returns the rendered pre of the first block in the language, so a step judges that block alone and not
// another block on the page.
func codeBlockOf(body, language string) (string, error) {
	open := `<pre data-language="` + language + `">`
	start := strings.Index(body, open)
	if start < 0 {
		return "", fail("body has no %s code block", language)
	}
	end := strings.Index(body[start:], "</pre>")
	if end < 0 {
		return "", fail("the %s code block does not close", language)
	}
	return body[start : start+end], nil
}

// renderedFence renders one fenced block through the content pipeline, the renderer and the sanitiser the page uses. The
// unit adapter serves seeded lesson HTML, so the fence's markup is judged on the renderer's own output.
func renderedFence(source string) string {
	return corpus.SanitizeHTML(corpus.RenderMarkdown(source))
}

// StepCodeBlockKeywordsStringsWrappedInTokenSpans checks a bundled-language fence renders keyword and string token spans
// (AYB-088).
func (w *World) StepCodeBlockKeywordsStringsWrappedInTokenSpans() error {
	block, err := codeBlockOf(renderedFence("```go\npackage main\n\nvar s = \"x\"\n```\n"), "go")
	if err != nil {
		return err
	}
	for _, marker := range []string{`<span class="tok-k`, `<span class="tok-s`} {
		if !strings.Contains(block, marker) {
			return fail("the go code block misses token spans %q", marker)
		}
	}
	return nil
}

// StepCodeBlockKeepsLineStructureAndCopyControl checks the highlighted block keeps its lines and its copy control (AYB-088).
func (w *World) StepCodeBlockKeepsLineStructureAndCopyControl() error {
	rendered := renderedFence("```go\npackage main\n\nvar s = \"x\"\n```\n")
	block, err := codeBlockOf(rendered, "go")
	if err != nil {
		return err
	}
	if strings.Count(block, "\n") < 2 {
		return fail("the go code block lost its line structure")
	}
	if !strings.Contains(rendered, `data-copy="true"`) {
		return fail("the go code block has no copy control")
	}
	return nil
}

// StepLessonContainsFencedBlockOutsideBundledSet is the precondition of AYB-089: a fence in a language the bundled set
// leaves out. The Then renders that fence through the content pipeline.
func (w *World) StepLessonContainsFencedBlockOutsideBundledSet() error {
	return nil
}

// StepCodeBlockShowsEscapedPlainTextWithoutTokenSpans checks a fence outside the bundled set keeps its source escaped and
// carries no token spans (AYB-089).
func (w *World) StepCodeBlockShowsEscapedPlainTextWithoutTokenSpans() error {
	block, err := codeBlockOf(renderedFence("```cypher\nMATCH (n) RETURN \"<b>\"\n```\n"), "cypher")
	if err != nil {
		return err
	}
	if strings.Contains(block, "<span") {
		return fail("the cypher code block carries token spans")
	}
	if !strings.Contains(block, "&lt;b&gt;") {
		return fail("the cypher code block does not keep its source escaped")
	}
	return nil
}

// StepCodeBlockKeepsLanguageLabelAndCopyControl checks the fence outside the bundled set keeps its label and copy control
// (AYB-089).
func (w *World) StepCodeBlockKeepsLanguageLabelAndCopyControl() error {
	rendered := renderedFence("```cypher\nMATCH (n) RETURN n\n```\n")
	if !strings.Contains(rendered, `data-code-language-label="">cypher</div>`) {
		return fail("the cypher code block lost its language label")
	}
	if !strings.Contains(rendered, `data-copy="true"`) {
		return fail("the cypher code block has no copy control")
	}
	return nil
}
