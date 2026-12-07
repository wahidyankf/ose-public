package glue

import (
	"regexp"
	"strings"
)

// The P8T-18 design-fidelity scenarios (DWT-005, DWT-006, DWT-007). The unit and integration layers read the rendered
// markup a reader's browser acts on: the reset control, the school-type selection, the tier heading dot, the limited
// chip class, and the landing badge hue. The computed colours, borders, and sizes are checked in the browser layer
// (apps/ayokoding-web-fe-e2e), where the layout exists.

var (
	filterResetTag     = regexp.MustCompile(`<(?:a|span)\b[^>]*\bdata-filter-reset\b[^>]*>`)
	tierSectionTag     = regexp.MustCompile(`data-tier-section="[^"]*"`)
	tierHeadingSwatch  = regexp.MustCompile(`<h3\s+id="ai-bench-tier-[^"]*-heading"[^>]*>\s*<span\s+class="bench-swatch[^"]*"[^>]*></span>`)
	limitedChipSpan    = regexp.MustCompile(`(?s)<span\s+class="([^"]*)"\s*>\s*Limited access\s*</span`)
	landingBadge       = regexp.MustCompile(`<span\s+class="card-badge"[^>]*>`)
	landingHueBadge    = regexp.MustCompile(`<span\s+class="card-badge"\s+data-hue-badge="(honey|teal|sage|terracotta|plum|sky)"[^>]*>`)
	checkedInputTag    = regexp.MustCompile(`<input\b[^>]*\bchecked\b[^>]*>`)
	calcFilterResetTag = regexp.MustCompile(`data-filter-reset`)
)

// filterResetControl returns the reset control of the benchmark or the calculator filter form, or fails when the page has none.
func (w *World) filterResetControl() (string, error) {
	tag := filterResetTag.FindString(w.body)
	if tag == "" {
		return "", fail("the page has no reset control (body %.300q)", w.body)
	}
	return tag, nil
}

// StepResetFiltersControlShownDisabled checks the reset control is the disabled form: a span with aria-disabled="true", not a link.
func (w *World) StepResetFiltersControlShownDisabled() error {
	tag, err := w.filterResetControl()
	if err != nil {
		return err
	}
	if !strings.HasPrefix(tag, "<span") || !strings.Contains(tag, `aria-disabled="true"`) {
		return fail("the reset control is not shown disabled: %s", tag)
	}
	return nil
}

// StepResetFiltersControlEnabled checks the reset control is a live link to the bare benchmark page.
func (w *World) StepResetFiltersControlEnabled() error {
	tag, err := w.filterResetControl()
	if err != nil {
		return err
	}
	if !strings.HasPrefix(tag, "<a") || !strings.Contains(tag, `href="/en/tools/ai-benchmark"`) || strings.Contains(tag, "aria-disabled") {
		return fail("the reset control is not an enabled link: %s", tag)
	}
	return nil
}

// StepEachTierHeadingShowsColourDot checks every tier section heading starts with its coloured swatch, before the tier name.
func (w *World) StepEachTierHeadingShowsColourDot() error {
	sections := len(tierSectionTag.FindAllString(w.body, -1))
	if sections == 0 {
		return fail("the benchmark page shows no tier section")
	}
	if swatches := len(tierHeadingSwatch.FindAllString(w.body, -1)); swatches != sections {
		return fail("%d tier sections but %d tier headings show a colour dot", sections, swatches)
	}
	return nil
}

// StepEachLimitedChipIsDashed checks every limited-access chip carries the dashed-border class, and that the page has one.
func (w *World) StepEachLimitedChipIsDashed() error {
	matches := limitedChipSpan.FindAllStringSubmatch(w.body, -1)
	if len(matches) == 0 {
		return fail("the benchmark page shows no limited-access chip")
	}
	for _, match := range matches {
		if !strings.Contains(" "+match[1]+" ", " bench-chip-limited ") {
			return fail("a limited-access chip is not dashed: class %q", match[1])
		}
	}
	return nil
}

// StepNoResetControlBesideArea checks the default calculator shows no reset control at all, as the old page shows none beside Area.
func (w *World) StepNoResetControlBesideArea() error {
	if calcFilterResetTag.MatchString(w.body) {
		return fail("the default calculator shows a reset control beside the area choice")
	}
	return nil
}

// StepNoSchoolTypeOptionSelected checks the disabled school-type group shows no radio as checked; its value stays in the hidden input.
func (w *World) StepNoSchoolTypeOptionSelected() error {
	group, err := w.calcSchoolTypeGroup()
	if err != nil {
		return err
	}
	if checked := checkedInputTag.FindString(group); checked != "" {
		return fail("a disabled school-type option still shows as selected: %s", checked)
	}
	return nil
}

// StepEachLandingBadgeIsHued checks every landing path card badge names its path's tier hue, so the badge takes the tint.
func (w *World) StepEachLandingBadgeIsHued() error {
	badges := landingBadge.FindAllString(w.body, -1)
	if len(badges) == 0 {
		return fail("the landing page shows no path course-count badge")
	}
	hued := landingHueBadge.FindAllString(w.body, -1)
	if len(hued) != len(badges) {
		return fail("%d path badges but %d carry a tier hue", len(badges), len(hued))
	}
	return nil
}

// StepLandingPathPillKeepsSideRhythm checks the landing path pill keeps the card's side rhythm on both sides, like the
// title and description above it, so its wash never touches the card's edge on a narrow phone (AYB-120, UWT-04).
func (w *World) StepLandingPathPillKeepsSideRhythm() error {
	declarations, err := w.p8t23Rule(".landing-path-grid .card-badge")
	if err != nil {
		return err
	}
	for _, want := range []string{"margin: 0 1.5rem 0.375rem", "justify-self: stretch"} {
		if !hasDeclaration(declarations, want) {
			return fail("the landing path pill misses %q (rule %q)", want, declarations)
		}
	}
	return nil
}
