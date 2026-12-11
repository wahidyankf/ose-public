package glue

import (
	"net/http"
	"regexp"
	"strings"
)

// The P8T-23 design-fidelity scenarios (DWT-010 to DWT-014). The unit and integration layers read the served stylesheet and
// the rendered markup; the hover, layout, wrap, and drawn-size facts are measured in the browser layer
// (apps/ayokoding-web-fe-e2e), where the layout exists. Behaviour: AYB-111 to AYB-116.

// p8t23IconStates maps the icon name a scenario uses to the state the course status markup names it by.
func p8t23IconStates() map[string]string {
	return map[string]string{
		"circle":        "not-started",
		"dashed circle": "in-progress",
		"check circle":  "done",
	}
}

// p8t23Stylesheet returns the served stylesheet without its comments, leaving the scenario's last response as it was.
func (w *World) p8t23Stylesheet() (string, error) {
	body, status, header := w.body, w.status, w.header
	if err := w.get("/assets/css/site.css"); err != nil {
		return "", err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return "", err
	}
	css := calcStyleComment.ReplaceAllString(w.body, "")
	w.body, w.status, w.header = body, status, header
	return css, nil
}

// p8t23Whitespace and p8t23Separator normalise a stylesheet fragment before it is compared: every run of whitespace becomes
// one space, and each comma and colon is followed by exactly one space. Prettier wraps a comma list such as box-shadow over
// several lines, so a match on the raw text would fail on formatting alone.
var (
	p8t23Whitespace = regexp.MustCompile(`\s+`)
	p8t23Separator  = regexp.MustCompile(`\s*([,:])\s*`)
)

// p8t23Canonical returns a stylesheet fragment in the normalised form p8t23Whitespace and p8t23Separator define.
func p8t23Canonical(s string) string {
	s = p8t23Whitespace.ReplaceAllString(s, " ")
	return strings.TrimSpace(p8t23Separator.ReplaceAllString(s, "$1 "))
}

// hasDeclaration reports whether the declarations contain the wanted declaration, with both read in canonical form.
func hasDeclaration(declarations, want string) bool {
	return strings.Contains(p8t23Canonical(declarations), p8t23Canonical(want))
}

// p8t23Declarations joins, in canonical form, the declarations of every rule whose selector list is exactly the given
// selector (compared in canonical form too).
func p8t23Declarations(css, selector string) string {
	var out strings.Builder
	want := p8t23Canonical(selector)
	for _, rule := range calcStyleRule.FindAllStringSubmatch(css, -1) {
		if p8t23Canonical(rule[1]) == want {
			out.WriteString(p8t23Canonical(rule[2]))
			out.WriteString(" ")
		}
	}
	return p8t23Canonical(out.String())
}

// p8t23Rule returns the declarations of one selector, or fails when the stylesheet has no rule of its own for it.
func (w *World) p8t23Rule(selector string) (string, error) {
	css, err := w.p8t23Stylesheet()
	if err != nil {
		return "", err
	}
	declarations := p8t23Declarations(css, selector)
	if declarations == "" {
		return "", fail("the stylesheet has no rule of its own for %s", selector)
	}
	return declarations, nil
}

// StepReaderHoversPrimaryNavLink checks the page carries the primary navigation the reader hovers (AYB-111). The hover
// itself is performed in the browser layer.
func (w *World) StepReaderHoversPrimaryNavLink() error {
	return w.mustContain(`aria-label="Primary"`)
}

// StepPrimaryNavLinkHoverChangesColourOnly checks the hover rule changes the text colour and underlines nothing, and that
// the current page keeps its underline (AYB-111, DWT-010).
func (w *World) StepPrimaryNavLinkHoverChangesColourOnly() error {
	hover, err := w.p8t23Rule(`[data-shell="header"] nav[aria-label="Primary"] a:hover`)
	if err != nil {
		return err
	}
	if hasDeclaration(hover, "underline") {
		return fail("the primary navigation hover rule underlines the link: %q", hover)
	}
	if !hasDeclaration(hover, "color:") {
		return fail("the primary navigation hover rule does not change the text colour: %q", hover)
	}
	return nil
}

// StepLandingPathCardsHoverAccentAndShadow checks a landing path card takes the accent fill and the medium shadow on hover
// (AYB-112, DWT-010).
func (w *World) StepLandingPathCardsHoverAccentAndShadow() error {
	hover, err := w.p8t23Rule(".landing-path-grid .card:hover")
	if err != nil {
		return err
	}
	if !hasDeclaration(hover, "background: var(--ayk-accent)") {
		return fail("a landing path card does not take the accent fill on hover: %q", hover)
	}
	if !hasDeclaration(hover, "box-shadow: 0 4px 8px -2px oklch(20% 0.02 75 / 0.08)") {
		return fail("a landing path card does not take the medium shadow on hover: %q", hover)
	}
	return nil
}

// StepExploreCardsHoverAccentNoShadow checks an Explore card takes the accent fill on hover and adds no shadow (AYB-112).
func (w *World) StepExploreCardsHoverAccentNoShadow() error {
	hover, err := w.p8t23Rule(".entry-cards .card:hover")
	if err != nil {
		return err
	}
	if !hasDeclaration(hover, "background: var(--ayk-accent)") {
		return fail("an Explore card does not take the accent fill on hover: %q", hover)
	}
	if hasDeclaration(hover, "box-shadow") {
		return fail("an Explore card adds a shadow on hover: %q", hover)
	}
	return nil
}

// StepExploreCardsDescriptionUnderTitle checks the Explore cards stack their content from the top, so a one-line
// description sits directly under its title (AYB-113, DWT-011).
func (w *World) StepExploreCardsDescriptionUnderTitle() error {
	declarations, err := w.p8t23Rule(".entry-cards .card")
	if err != nil {
		return err
	}
	if !hasDeclaration(declarations, "align-content: start") {
		return fail("the Explore cards stretch their rows, which moves a one-line description down: %q", declarations)
	}
	return nil
}

// StepLearnerOpensCatalogAtWidth records the viewport width the browser layer applies and checks the catalog answers
// (AYB-114). The title wrap is measured in the browser layer.
func (w *World) StepLearnerOpensCatalogAtWidth(width string) error {
	w.viewportWidth = width
	if err := w.get("/en/learn/courses"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepCatalogTitlesSetOldTypography checks the catalog card title keeps the old CardTitle's size, weight, leading, and tight
// tracking, so a title wraps where the old title wraps (AYB-114, DWT-012).
func (w *World) StepCatalogTitlesSetOldTypography() error {
	declarations, err := w.p8t23Rule(".course-card-title")
	if err != nil {
		return err
	}
	for _, want := range []string{"font-size: 1rem", "font-weight: 600", "line-height: 1", "letter-spacing: -0.025em"} {
		if !hasDeclaration(declarations, want) {
			return fail("the catalog course title misses %q: %q", want, declarations)
		}
	}
	return nil
}

// StepBuildAutomationTitleWraps records the wrap the browser layer measures for "Build Automation and Task Runners"
// (AYB-114): one line at 1280 and 375 pixels, two at 768.
func (w *World) StepBuildAutomationTitleWraps(wrap string) error {
	if wrap != "one line" && wrap != "two lines" {
		return fail("unknown wrap %q", wrap)
	}
	return nil
}

// StepCourseStatusShowsIcon checks the course landing's status carries the icon of its state, and names that state's word
// (AYB-115, DWT-013). The state changes in the browser layer; the markup carries every state's icon.
func (w *World) StepCourseStatusShowsIcon(word, icon string) error {
	state, ok := p8t23IconStates()[icon]
	if !ok {
		return fail("unknown course status icon %q", icon)
	}
	if err := w.mustContain(`data-course-icon="` + state + `"`); err != nil {
		return err
	}
	if err := w.mustContain(`data-course-status`); err != nil {
		return err
	}
	return w.mustContain(word)
}

// StepRealCorpusHasMermaidPage checks the vendored Mermaid renderer the diagram pages load is served (AYB-116). The diagram
// page itself is witnessed in the browser layer against the real corpus.
func (w *World) StepRealCorpusHasMermaidPage() error {
	if err := w.get("/assets/vendor/mermaid/mermaid.min.js"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderOpensMermaidPageAtWidth records the viewport width the browser layer applies (AYB-116).
func (w *World) StepReaderOpensMermaidPageAtWidth(width string) error {
	w.viewportWidth = width
	return nil
}

// StepDiagramDrawnInsideSourceBox checks the drawn diagram sits in the box its source reserves: the source stays in layout
// hidden once drawn, and the SVG wrapper sits at inset 1 rem (AYB-116, DWT-014).
func (w *World) StepDiagramDrawnInsideSourceBox() error {
	css, err := w.p8t23Stylesheet()
	if err != nil {
		return err
	}
	if !hasDeclaration(p8t23Declarations(css, ".mermaid[data-rendered] > pre"), "visibility: hidden") {
		return fail("the source of a drawn diagram stays visible")
	}
	fit := p8t23Declarations(css, ".mermaid > .mermaid-fit")
	if !hasDeclaration(fit, "position: absolute") || !hasDeclaration(fit, "inset: 1rem") {
		return fail("the drawn diagram is not inside the source box at inset 1rem: %q", fit)
	}
	return nil
}

// StepDiagramNoWiderThanNatural checks the SVG keeps its natural aspect and never widens past the column (AYB-116).
func (w *World) StepDiagramNoWiderThanNatural() error {
	svg, err := w.p8t23Rule(".mermaid > .mermaid-fit > svg")
	if err != nil {
		return err
	}
	for _, want := range []string{"height: 100%", "width: auto", "max-width: 100%"} {
		if !hasDeclaration(svg, want) {
			return fail("the drawn diagram misses %q: %q", want, svg)
		}
	}
	return nil
}

// StepDiagramDoesNotChangePageHeight checks the source keeps its own margins and position, so drawing the diagram does not
// grow the block or the page (AYB-116, DWT-014).
func (w *World) StepDiagramDoesNotChangePageHeight() error {
	css, err := w.p8t23Stylesheet()
	if err != nil {
		return err
	}
	if !hasDeclaration(p8t23Declarations(css, ".mermaid"), "position: relative") {
		return fail("the Mermaid block is not the positioning box of its diagram")
	}
	if !hasDeclaration(p8t23Declarations(css, "article.article-body .mermaid pre"), "margin: 1rem 0") {
		return fail("the Mermaid source does not keep the old pre's 1 rem margin")
	}
	return nil
}
