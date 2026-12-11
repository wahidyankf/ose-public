package web

import (
	"math"
	"net/http"
	"sort"
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// landingPathCardCap is the most career path cards the landing shows. The old landing's hero shows at most four.
const landingPathCardCap = 4

// careersArcHue and skillsSubjectHue are the earlier TypeScript site's accent mapping (path-hue.ts, DD-50). Each careers arc and each
// skills subject carries one of the six hues; the hue is decorative and sits beside the path's name.
func careersArcHue() map[string]string {
	return map[string]string{
		"interview-ready":       "honey",
		"immediately-effective": "teal",
		"fundamentally-strong":  "sage",
	}
}

func skillsSubjectHue() map[string]string {
	return map[string]string{
		"conventional-accounting": "terracotta",
		"conventional-erp":        "terracotta",
		"sharia-accounting":       "plum",
		"sharia-erp":              "plum",
	}
}

// pathHue resolves a path's accent hue from its id and arc. A path outside both mappings has no hue, and its card shows
// no bar.
func pathHue(pathID, arc string) string {
	if strings.HasPrefix(pathID, "careers/") {
		return careersArcHue()[arc]
	}
	if after, ok := strings.CutPrefix(pathID, "skills/"); ok {
		subject, _, _ := strings.Cut(after, "/")
		return skillsSubjectHue()[subject]
	}
	return ""
}

// entryCopy is the locale text of the entry pages, taken from the previous site's translations (features/i18n/core).
type entryCopy struct {
	HeroHeading    string
	HeroIntro      string
	PathsHeading   string
	ExploreHeading string
	BlurbFallback  string
	BrowseTitle    string
	BrowseIntro    string
	ToolsTitle     string
	CalcLink       string
	CalcDesc       string
	BenchLink      string
	BenchDesc      string
	TeaserKicker   string
	TeaserTitle    string
	TeaserDesc     string
	TeaserCTA      string
	PathsStart     string
	PathsCompare   string
	PathsSkills    string
	PathsBrowse    string
}

// entryCopies holds the copy of each served locale.
func entryCopies() map[string]entryCopy {
	return map[string]entryCopy{
		"en": {
			HeroHeading:    "Learn to build software, the clear way.",
			HeroIntro:      "AyoKoding is an open, bilingual learning hub for software engineering — practical guides, worked examples, and free tools that grow with you.",
			PathsHeading:   "Choose your path",
			ExploreHeading: "Explore",
			BlurbFallback:  "Explore this section.",
			BrowseTitle:    labelBrowseEN,
			BrowseIntro:    "Browse every AyoKoding section in one place.",
			ToolsTitle:     labelToolsEN,
			CalcLink:       "Cost of Living Calculator",
			CalcDesc:       "Compare monthly living costs, savings, and the minimum role needed across cities.",
			BenchLink:      "AI Model Benchmark",
			BenchDesc:      "Compare coding models by independently measured capability tier and API price, and find substitutes in Command Code or OpenCode Go.",
			TeaserKicker:   labelToolsEN,
			TeaserTitle:    "Cost of Living Calculator",
			TeaserDesc:     "Compare monthly living costs, savings, and the minimum role you need across cities.",
			TeaserCTA:      "Open the calculator",
			PathsStart:     "Start",
			PathsCompare:   "Compare all paths",
			PathsSkills:    "Explore skills paths",
			PathsBrowse:    "Browse the full course library",
		},
		"id": {
			HeroHeading:    "Belajar membangun perangkat lunak, dengan cara yang jelas.",
			HeroIntro:      "AyoKoding adalah pusat belajar terbuka dwibahasa untuk rekayasa perangkat lunak — panduan praktis, contoh nyata, dan alat gratis yang tumbuh bersama Anda.",
			PathsHeading:   "Pilih jalur Anda",
			ExploreHeading: labelBrowseID,
			BlurbFallback:  "Jelajahi bagian ini.",
			BrowseTitle:    labelBrowseID,
			BrowseIntro:    "Jelajahi seluruh bagian AyoKoding dalam satu tempat.",
			ToolsTitle:     labelToolsID,
			CalcLink:       "Kalkulator Biaya Hidup",
			CalcDesc:       "Bandingkan biaya hidup bulanan, tabungan, dan jabatan minimum yang dibutuhkan di berbagai kota.",
			BenchLink:      "Tolok Ukur Model AI",
			BenchDesc:      "Bandingkan model koding berdasarkan tingkat kemampuan yang diukur independen dan harga API, serta cari pengganti di Command Code atau OpenCode Go.",
			TeaserKicker:   labelToolsID,
			TeaserTitle:    "Kalkulator Biaya Hidup",
			TeaserDesc:     "Bandingkan biaya hidup bulanan, tabungan, dan peran minimum yang Anda butuhkan di berbagai kota.",
			TeaserCTA:      "Buka kalkulator",
			PathsStart:     "Mulai",
			PathsCompare:   "Bandingkan semua jalur",
			PathsSkills:    "Jelajahi jalur keterampilan",
			PathsBrowse:    "Jelajahi seluruh pustaka kursus",
		},
	}
}

// entryCard is one link card: where it leads, its title, and an optional description. A landing path card also has a
// badge (its course count) and an action line (the start label).
type entryCard struct {
	Href        string
	Title       string
	Description string
	Meta        string
	Action      string
}

// landingOverride is the curated order and blurb of one top-level section (the old landing's
// LANDING_SECTION_OVERRIDES). A section without an override keeps tree order behind the ordered ones.
type landingOverride struct {
	order int
	blurb string
}

// The landing order of the sections that have one; every other section follows them.
const (
	landingOrderLearn = iota + 1
	landingOrderRants
)

// landingOverrides is keyed by locale, then by the section's canonical slug.
func landingOverrides() map[string]map[string]landingOverride {
	return map[string]map[string]landingOverride{
		"en": {
			"learn": {order: landingOrderLearn, blurb: "Languages, architecture, system design — by example."},
			"rants": {order: landingOrderRants, blurb: "Opinionated takes — a first-class section."},
		},
		"id": {
			"belajar": {order: landingOrderLearn, blurb: "Bahasa, arsitektur, dan desain sistem — lewat contoh."},
			"celoteh": {order: landingOrderRants, blurb: "Opini lugas — bagian kelas satu."},
		},
	}
}

// sectionEntry is one top-level section card of the landing or the browse page.
type sectionEntry struct {
	Slug string
	Card entryCard
	// Hue is the path's accent hue on the landing's path cards; empty for a section card.
	Hue string
}

// toolEntry is one tool card of the tools index.
type toolEntry struct {
	ID   string
	Card entryCard
}

// topLevelSections lists the visible top-level sections of a locale in tree order.
func (s *Server) topLevelSections(locale string) []content.Node {
	var sections []content.Node
	for _, node := range s.deps.Content.Children(locale, "") {
		if node.IsSection {
			sections = append(sections, node)
		}
	}
	return sections
}

// landingSections lists the top-level sections of the landing: curated sections first in their order, then the rest in
// tree order, each with its curated blurb or the locale's fallback.
func (s *Server) landingSections(locale string) []sectionEntry {
	overrides := landingOverrides()[locale]
	orderOf := func(slug string) int {
		if override, ok := overrides[slug]; ok {
			return override.order
		}
		return math.MaxInt
	}
	sections := s.topLevelSections(locale)
	sort.SliceStable(sections, func(i, j int) bool {
		return orderOf(sections[i].Path) < orderOf(sections[j].Path)
	})
	entries := make([]sectionEntry, 0, len(sections))
	for _, node := range sections {
		blurb := entryCopies()[locale].BlurbFallback
		if override, ok := overrides[node.Path]; ok {
			blurb = override.blurb
		}
		entries = append(entries, sectionEntry{
			Slug: node.Path,
			Card: entryCard{Href: "/" + locale + "/" + node.Path, Title: node.Title, Description: blurb},
		})
	}
	return entries
}

// browseSections lists every top-level section of a locale in tree order, each with the locale's fallback blurb.
func (s *Server) browseSections(locale string) []sectionEntry {
	sections := s.topLevelSections(locale)
	entries := make([]sectionEntry, 0, len(sections))
	for _, node := range sections {
		entries = append(entries, sectionEntry{
			Slug: node.Path,
			Card: entryCard{Href: "/" + locale + "/" + node.Path, Title: node.Title, Description: entryCopies()[locale].BlurbFallback},
		})
	}
	return entries
}

// landingPaths lists the careers path cards of the landing, from the loaded manifests, up to the card cap.
func (s *Server) landingPaths(locale string) []sectionEntry {
	var entries []sectionEntry
	for _, learningPath := range s.deps.Paths.Paths() {
		if learningPath.Category != coursepaths.CategoryCareers {
			continue
		}
		if len(entries) == landingPathCardCap {
			break
		}
		entries = append(entries, sectionEntry{
			Slug: learningPath.ID,
			Hue:  pathHue(learningPath.ID, learningPath.Arc),
			Card: entryCard{
				Href:        "/" + locale + "/learn/paths/" + learningPath.ID,
				Title:       learningPath.Title,
				Description: s.arcTitle(locale, learningPath.Arc),
				Meta:        "~" + strconv.Itoa(pathCourseCount(learningPath)) + " courses",
				Action:      entryCopies()[locale].PathsStart,
			},
		})
	}
	return entries
}

// pathCourseCount counts the courses of a path across its phases, the figure the old hero card shows as its badge.
func pathCourseCount(learningPath coursepaths.LearningPath) int {
	count := 0
	for _, phase := range learningPath.Phases {
		count += len(phase.Courses)
	}
	return count
}

// childCards turns the children of a section into link cards, each with its own description.
func childCards(locale string, children []content.Node) []entryCard {
	cards := make([]entryCard, 0, len(children))
	for _, child := range children {
		cards = append(cards, entryCard{Href: "/" + locale + "/" + child.Path, Title: child.Title, Description: child.Description})
	}
	return cards
}

// handleHome serves the locale landing: the hero, the careers path cards, the top-level section cards, and the tools
// teaser. An unsupported locale answers the not-found page; an unavailable catalog answers a generic 500.
func (s *Server) handleHome(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	text := entryCopies()[locale]
	s.render(writer, request, "home", map[string]any{
		"Shell":    s.baseShell(locale, "AyoKoding", text.HeroIntro, "/"+locale),
		"Copy":     text,
		"Paths":    s.landingPaths(locale),
		"Sections": s.landingSections(locale),
	})
}

// handleBrowse serves the browse page: every top-level section of the locale, in tree order.
func (s *Server) handleBrowse(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	if s.unavailable(writer) {
		return
	}
	text := entryCopies()[locale]
	page := s.baseShell(locale, text.BrowseTitle, text.BrowseIntro, "/"+locale+"/browse")
	s.render(writer, request, "browse", map[string]any{
		"Shell":    page,
		"Copy":     text,
		"Sections": s.browseSections(locale),
		"Sidebar":  sidebarFor(s.deps.Content, s.deps.Paths, locale, content.Node{}, page.ResizeLabel),
		"Crumbs":   browseTrail(locale),
	})
}

// handleTools serves the tools index: both tools with the locale's link text and description.
func (s *Server) handleTools(writer http.ResponseWriter, request *http.Request) {
	locale := request.PathValue("locale")
	if !IsSupportedLocale(locale) {
		s.notFound(writer, request, "en")
		return
	}
	text := entryCopies()[locale]
	tools := []toolEntry{
		{ID: "cost-of-living-calculator", Card: entryCard{Href: "/" + locale + "/tools/cost-of-living-calculator", Title: text.CalcLink, Description: text.CalcDesc}},
		{ID: "ai-benchmark", Card: entryCard{Href: "/" + locale + "/tools/ai-benchmark", Title: text.BenchLink, Description: text.BenchDesc}},
	}
	s.render(writer, request, "tools", map[string]any{
		"Shell": s.baseShell(locale, text.ToolsTitle, text.ToolsTitle, "/"+locale+"/tools"),
		"Copy":  text,
		"Tools": tools,
	})
}
