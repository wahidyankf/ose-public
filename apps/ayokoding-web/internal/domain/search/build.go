package search

import (
	"html"
	"regexp"
	"strings"
	"sync"
	"unicode/utf8"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// bodyClip bounds the indexed text of one page to its opening 2000 characters, as the previous site's pre-built index
// does, so a long lesson costs a bounded amount of memory.
const bodyClip = 2000

// excerptClip bounds an excerpt that falls back to the opening text of a page.
const excerptClip = 150

// toolLocales are the locales the two tool pages are served in. The tool pages have no markdown source, so their
// entries are static.
func toolLocales() []string {
	return []string{"en", "id"}
}

var (
	tagPattern   = regexp.MustCompile(`<[^>]*>`)
	spacePattern = regexp.MustCompile(`\s+`)
)

// Build indexes the searchable pages of the content tree and the static tool entries of every locale. A lesson's
// section path is its course title, looked up in courseTitles, or else the page's section title. A page's body is its
// plain text, clipped to its opening characters. The excerpt is the page description, or else its opening text.
//
// Each page's entry depends only on that page and the read-only course titles, so the entries are built by up to
// workers goroutines; the caller sizes it, one per CPU in the server. Each worker writes the slots of its own pages,
// which keeps the entries in the tree's order, so the index is the same for any worker count.
func Build(pages []content.Page, courseTitles map[string]string, workers int) *Index {
	entries := make([]Entry, len(pages), len(pages)+2*len(toolLocales()))
	workers = min(max(workers, 1), len(pages))
	var wait sync.WaitGroup
	for worker := range workers {
		wait.Go(func() {
			for i := worker; i < len(pages); i += workers {
				entries[i] = pageEntry(pages[i], courseTitles)
			}
		})
	}
	wait.Wait()
	return NewIndex(append(entries, toolEntries()...))
}

// pageEntry turns one tree page into its index entry.
func pageEntry(page content.Page, courseTitles map[string]string) Entry {
	text := plainText(page.BodyHTML)
	section := page.SectionTitle
	kind := "page"
	if page.Course != "" {
		kind = "lesson"
		if title, ok := courseTitles[page.Course]; ok {
			section = title
		}
	}
	excerpt := page.Description
	if excerpt == "" {
		excerpt = clip(text, excerptClip)
	}
	return Entry{
		Title:   page.Title,
		Section: section,
		Excerpt: excerpt,
		URL:     "/" + page.Locale + "/" + page.Path,
		Locale:  page.Locale,
		Kind:    kind,
		Body:    clip(text, bodyClip),
	}
}

// toolNames are the names each locale's tools index shows for the two tools. A tool is indexed under its displayed name,
// so a reader's search for that name finds it (AYB-082). Each body keeps the keywords the earlier index used, so the old
// queries still find the tool.
func toolNames() map[string]struct {
	benchmark  string
	calculator string
} {
	return map[string]struct{ benchmark, calculator string }{
		"en": {benchmark: "AI Model Benchmark", calculator: "Cost of Living Calculator"},
		"id": {benchmark: "Tolok Ukur Model AI", calculator: "Kalkulator Biaya Hidup"},
	}
}

// toolEntries are the two interactive tool pages, in every locale they are served in.
func toolEntries() []Entry {
	const toolsPerLocale = 2 // the benchmark and the calculator
	entries := make([]Entry, 0, toolsPerLocale*len(toolLocales()))
	for _, locale := range toolLocales() {
		names := toolNames()[locale]
		entries = append(entries,
			Entry{Title: names.benchmark, Section: "Tools", Excerpt: "compare models", URL: "/" + locale + "/tools/ai-benchmark", Locale: locale, Kind: "tool", Body: "benchmark compare models"},
			Entry{Title: names.calculator, Section: "Tools", Excerpt: "living costs", URL: "/" + locale + "/tools/cost-of-living-calculator", Locale: locale, Kind: "tool", Body: "calculator living costs savings"},
		)
	}
	return entries
}

// plainText strips the markup of a rendered body, decodes its entities, and collapses its whitespace. Each tag becomes
// a space, so two words that sit either side of a tag stay two words.
func plainText(markup string) string {
	text := html.UnescapeString(tagPattern.ReplaceAllString(markup, " "))
	return strings.TrimSpace(spacePattern.ReplaceAllString(text, " "))
}

// clip returns the first limit characters of text.
func clip(text string, limit int) string {
	if utf8.RuneCountInString(text) <= limit {
		return text
	}
	return string([]rune(text)[:limit])
}
