package glue

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"regexp"
	"sort"
	"strings"
	"testing/fstest"
)

// entryContentRel and entryManifestsRel locate the default corpus below the repository root.
const (
	entryContentRel   = "apps/ayokoding-www/content"
	entryManifestsRel = "apps/ayokoding-www/manifests"
	// entryPathCardCap is the most career path cards the landing shows; the old landing's hero shows at most four.
	entryPathCardCap = 4
)

// entryUnitFiles stages, for the unit adapter, the top-level sections the landing and browse scenarios read: two
// English sections and three Indonesian ones, the counts the real corpus holds.
func entryUnitFiles() map[string]string {
	return map[string]string{
		"en/learn/_index.md":        "---\ntitle: Learn\nweight: 1\n---\n\nSection of learning.\n",
		"en/rants/_index.md":        "---\ntitle: Rants\nweight: 2\n---\n\nSection of opinions.\n",
		"id/belajar/_index.md":      "---\ntitle: Belajar\nweight: 1\n---\n\nBagian belajar.\n",
		"id/celoteh/_index.md":      "---\ntitle: Celoteh\nweight: 2\n---\n\nBagian celoteh.\n",
		"id/konten-video/_index.md": "---\ntitle: Konten Video\nweight: 3\n---\n\nBagian video.\n",
	}
}

// entryReply is the reply one index page gave in the current scenario.
type entryReply struct {
	status int
	body   string
}

// entryState carries one entry-page scenario from its Given steps through its Then steps.
type entryState struct {
	replies map[string]entryReply
}

// entrySection is one top-level section of a locale: its canonical slug and authored title.
type entrySection struct {
	slug  string
	title string
}

// entryPath is one careers path manifest of the repository: its identifier and title.
type entryPath struct {
	id    string
	title string
}

// entryTool is one tool link of the tools index: the link text and description each locale shows.
type entryTool struct {
	slug string
	link string
	desc string
}

// entryTools is the tools index copy, taken from the previous site's translations (features/i18n/core/translations.ts).
func entryTools() map[string][]entryTool {
	return map[string][]entryTool{
		"en": {
			{slug: "cost-of-living-calculator", link: "Cost of Living Calculator", desc: "Compare monthly living costs, savings, and the minimum role needed across cities."},
			{slug: "ai-benchmark", link: "AI Model Benchmark", desc: "Compare coding models by independently measured capability tier and API price, and find substitutes in Command Code or OpenCode Go."},
		},
		"id": {
			{slug: "cost-of-living-calculator", link: "Kalkulator Biaya Hidup", desc: "Bandingkan biaya hidup bulanan, tabungan, dan jabatan minimum yang dibutuhkan di berbagai kota."},
			{slug: "ai-benchmark", link: "Tolok Ukur Model AI", desc: "Bandingkan model koding berdasarkan tingkat kemampuan yang diukur independen dan harga API, serta cari pengganti di Command Code atau OpenCode Go."},
		},
	}
}

// entryLocales lists the two served locales in the order the scenarios name them.
func entryLocales() []string {
	return []string{"en", "id"}
}

// entryStage places the unit corpus of the entry-page scenarios in the fake repository. Only the unit adapter stages
// files; the other adapters read the real corpus.
func (w *World) entryStage() {
	if w.adapter != "unit" {
		return
	}
	repo := strings.TrimPrefix(unitRepoRoot, "/")
	for rel, body := range entryUnitFiles() {
		w.unitTree[path.Join(repo, entryContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
	}
}

// entryLaunch starts the default corpus for an entry-page scenario, with the unit sections staged first.
func (w *World) entryLaunch() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	w.entryStage()
	return w.launch()
}

// entryRepoFS is the repository the entry-page scenarios read: the fake repository for the unit adapter, the real one
// otherwise.
func (w *World) entryRepoFS() fs.FS {
	if w.adapter == "unit" {
		sub, err := fs.Sub(w.unitTree, strings.TrimPrefix(unitRepoRoot, "/"))
		if err != nil {
			return refusedRoot{}
		}
		return sub
	}
	return realRepoFS()
}

// entrySections lists the top-level sections of a locale in tree order (weight, then title), read from the same
// content tree the adapter serves. Drafts and sources without a title are left out, as the tree leaves them out.
func (w *World) entrySections(locale string) ([]entrySection, error) {
	sources, err := w.treeSources()
	if err != nil {
		return nil, err
	}
	type ordered struct {
		entrySection

		weight int
	}
	var found []ordered
	for _, source := range sources {
		slug, isIndex := strings.CutSuffix(source.rel, "/_index.md")
		if source.locale != locale || !isIndex || strings.Contains(slug, "/") {
			continue
		}
		section := entrySection{slug: slug, title: source.title}
		found = append(found, ordered{entrySection: section, weight: source.weight})
	}
	sort.SliceStable(found, func(i, j int) bool {
		if found[i].weight != found[j].weight {
			return found[i].weight < found[j].weight
		}
		return found[i].title < found[j].title
	})
	sections := make([]entrySection, 0, len(found))
	for _, section := range found {
		sections = append(sections, section.entrySection)
	}
	return sections, nil
}

// entryCareerPaths lists the careers path manifests of the repository, in lexical file order.
func (w *World) entryCareerPaths() ([]entryPath, error) {
	manifests, err := fs.Sub(w.entryRepoFS(), entryManifestsRel)
	if err != nil {
		return nil, err
	}
	var paths []entryPath
	err = fs.WalkDir(manifests, ".", func(name string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() || path.Ext(name) != ".json" {
			return nil
		}
		raw, readErr := fs.ReadFile(manifests, name)
		if readErr != nil {
			return readErr
		}
		var manifest struct {
			PathID string `json:"pathId"`
			Title  string `json:"title"`
		}
		if decodeErr := json.Unmarshal(raw, &manifest); decodeErr != nil {
			return fmt.Errorf("manifest %s: %w", name, decodeErr)
		}
		if strings.HasPrefix(manifest.PathID, "careers/") {
			paths = append(paths, entryPath{id: manifest.PathID, title: manifest.Title})
		}
		return nil
	})
	return paths, err
}

// entryExpectedPaths is the careers paths the landing shows: every careers manifest, up to the card cap.
func (w *World) entryExpectedPaths() ([]entryPath, error) {
	paths, err := w.entryCareerPaths()
	if err != nil {
		return nil, err
	}
	if len(paths) > entryPathCardCap {
		paths = paths[:entryPathCardCap]
	}
	return paths, nil
}

// entryOtherLocale names the locale a page must not link to.
func entryOtherLocale(locale string) string {
	if locale == "en" {
		return "id"
	}
	return "en"
}

// StepEntryGivenSectionsAndPaths starts the default corpus, whose sections and careers manifests the landing reads.
func (w *World) StepEntryGivenSectionsAndPaths() error {
	return w.entryLaunch()
}

// StepEntryWhenLandingRequested requests the English landing page.
func (w *World) StepEntryWhenLandingRequested() error {
	return w.get("/en")
}

// StepEntryThenCardForEachSectionAndPath checks that the landing carries a card for each top-level section and for
// each landing path.
func (w *World) StepEntryThenCardForEachSectionAndPath() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	sections, err := w.entrySections("en")
	if err != nil {
		return err
	}
	if len(sections) == 0 {
		return fail("the corpus holds no English top-level section")
	}
	for _, section := range sections {
		if checkErr := w.mustContain(fmt.Sprintf("data-landing-section=%q", section.slug)); checkErr != nil {
			return checkErr
		}
	}
	paths, err := w.entryExpectedPaths()
	if err != nil {
		return err
	}
	if len(paths) == 0 {
		return fail("the manifests define no landing path")
	}
	for _, landing := range paths {
		if err := w.mustContain(fmt.Sprintf("data-landing-path=%q", landing.id)); err != nil {
			return err
		}
	}
	return nil
}

// StepEntryThenNoCardForMissingItem checks that the landing has no card beyond the sections and paths the corpus and
// the manifests hold.
func (w *World) StepEntryThenNoCardForMissingItem() error {
	sections, err := w.entrySections("en")
	if err != nil {
		return err
	}
	if got := strings.Count(w.body, "data-landing-section="); got != len(sections) {
		return fail("landing shows %d section cards, the corpus holds %d", got, len(sections))
	}
	paths, err := w.entryExpectedPaths()
	if err != nil {
		return err
	}
	if got := strings.Count(w.body, "data-landing-path="); got != len(paths) {
		return fail("landing shows %d path cards, the manifests define %d", got, len(paths))
	}
	return nil
}

// StepEntryGivenTwoAndThreeSections starts the default corpus and checks the section counts the scenario names: two
// English sections and three Indonesian ones.
func (w *World) StepEntryGivenTwoAndThreeSections() error {
	if err := w.entryLaunch(); err != nil {
		return err
	}
	counts := map[string]int{"en": 2, "id": 3}
	for _, locale := range entryLocales() {
		sections, err := w.entrySections(locale)
		if err != nil {
			return err
		}
		if len(sections) != counts[locale] {
			return fail("%s tree holds %d top-level sections, want %d", locale, len(sections), counts[locale])
		}
	}
	return nil
}

// entryRequestEach requests one target per locale and keeps each reply for the Then step.
func (w *World) entryRequestEach(target func(locale string) string) error {
	w.entry = entryState{replies: map[string]entryReply{}}
	for _, locale := range entryLocales() {
		if err := w.get(target(locale)); err != nil {
			return err
		}
		w.entry.replies[locale] = entryReply{status: w.status, body: w.body}
	}
	return nil
}

// StepEntryWhenBrowseRequested requests the browse page of each locale.
func (w *World) StepEntryWhenBrowseRequested() error {
	return w.entryRequestEach(func(locale string) string { return "/" + locale + "/browse" })
}

// StepEntryThenBrowseListsSections checks that each browse page lists exactly its locale's top-level sections, in tree
// order, with links in that locale.
func (w *World) StepEntryThenBrowseListsSections() error {
	for _, locale := range entryLocales() {
		reply := w.entry.replies[locale]
		if reply.status != 200 {
			return fail("%s browse status = %d, want 200", locale, reply.status)
		}
		sections, err := w.entrySections(locale)
		if err != nil {
			return err
		}
		cards := regexp.MustCompile(`data-browse-section="([^"]*)"`).FindAllStringSubmatch(reply.body, -1)
		if len(cards) != len(sections) {
			return fail("%s browse lists %d sections, the tree holds %d", locale, len(cards), len(sections))
		}
		for index, section := range sections {
			if cards[index][1] != section.slug {
				return fail("%s browse section %d is %q, want %q", locale, index, cards[index][1], section.slug)
			}
			if !strings.Contains(reply.body, fmt.Sprintf("href=%q", "/"+locale+"/"+section.slug)) {
				return fail("%s browse misses the link to %q", locale, section.slug)
			}
		}
		if strings.Contains(reply.body, fmt.Sprintf("href=%q", "/"+entryOtherLocale(locale)+"/")) {
			return fail("%s browse links into the other locale", locale)
		}
	}
	return nil
}

// StepEntryWhenToolsRequested requests the tools index of each locale.
func (w *World) StepEntryWhenToolsRequested() error {
	return w.entryRequestEach(func(locale string) string { return "/" + locale + "/tools" })
}

// StepEntryThenBothToolsAppear checks that each tools index names both tools with the locale's link text and
// description, and none of the other locale's text.
func (w *World) StepEntryThenBothToolsAppear() error {
	for _, locale := range entryLocales() {
		reply := w.entry.replies[locale]
		if reply.status != 200 {
			return fail("%s tools status = %d, want 200", locale, reply.status)
		}
		for _, tool := range entryTools()[locale] {
			for _, text := range []string{tool.link, tool.desc, fmt.Sprintf("href=%q", "/"+locale+"/tools/"+tool.slug)} {
				if !strings.Contains(reply.body, text) {
					return fail("%s tools misses %q", locale, text)
				}
			}
		}
		for _, tool := range entryTools()[entryOtherLocale(locale)] {
			if strings.Contains(reply.body, tool.link) {
				return fail("%s tools shows the other locale's link text %q", locale, tool.link)
			}
		}
	}
	return nil
}

// StepEntryThenEachToolLinkOpens follows each tool link of each tools index and checks that it answers 200.
func (w *World) StepEntryThenEachToolLinkOpens() error {
	links := regexp.MustCompile(`href="(/(?:en|id)/tools/[^"]+)"`)
	for _, locale := range entryLocales() {
		seen := map[string]bool{}
		var targets []string
		for _, match := range links.FindAllStringSubmatch(w.entry.replies[locale].body, -1) {
			if !seen[match[1]] {
				seen[match[1]] = true
				targets = append(targets, match[1])
			}
		}
		if len(targets) != len(entryTools()[locale]) {
			return fail("%s tools index links %d tool pages, want %d", locale, len(targets), len(entryTools()[locale]))
		}
		for _, target := range targets {
			if err := w.get(target); err != nil {
				return err
			}
			if err := w.mustStatus(200); err != nil {
				return fmt.Errorf("%s: %w", target, err)
			}
		}
	}
	return nil
}
