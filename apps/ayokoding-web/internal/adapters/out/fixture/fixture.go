// Package fixture is the outbound adapter that serves the canned corpus: the fixture pages, the learning paths and
// courses, and the one fixture-only redirect. Handler unit tests, the BDD unit driver, and a selected fixture in the
// binary serve it.
package fixture

import (
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// Pages returns the canned content pages.
func Pages() []content.Page {
	return []content.Page{
		// The section indexes on the path to the go-basics lessons, so the sidebar tree has ancestors to open.
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", Description: "Career-oriented learning paths — ordered routes through the course library toward a specific professional outcome.", IsSection: true, Weight: 10},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", IsSection: true, Weight: 1, BodyHTML: "<ul><li><a href=\"/en/learn/courses/go-basics/learning/setup\">Setup</a></li><li><a href=\"/en/learn/courses/go-basics/learning/hello-world\">Hello World</a></li></ul>"},
		// Dated 2025-03-17T00:20:00+07:00, so its UTC date (March 16) differs from its authored date.
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", IsSection: true, Weight: 1, Date: time.Date(2025, 3, 17, 0, 20, 0, 0, time.FixedZone("UTC+7", 7*60*60))},
		{Locale: "en", Course: "go-basics", Slug: "hello-world", Title: "Hello World", Description: "First program", Date: time.Date(2025, 3, 16, 0, 20, 0, 0, time.UTC), Section: "start", SectionTitle: "Start", Weight: 1, BodyHTML: lessonBodyHTML(), TOC: []content.Heading{{ID: "setup", Text: "Setup", Level: 2}}},
		{Locale: "en", Course: "legacy", Slug: "software-engineering", Title: "Legacy Software Engineering", Description: "Archived canonical content", Section: "legacy", SectionTitle: "Legacy", Weight: 0, BodyHTML: "<p>Archived canonical content.</p>"},
		{Locale: "en", Course: "go-basics", Slug: "setup", Title: "Setup", Description: "Prepare tools", Section: "start", SectionTitle: "Start", Weight: 0, BodyHTML: "<p>Prepare.</p>"},
		{Locale: "en", Course: "go-basics", Slug: "draft-note", Title: "Draft", Description: "Unpublished", Weight: 2, Draft: true, BodyHTML: "<p>Draft.</p>"},
		{Locale: "en", Course: "web", Slug: "section-index", Title: "Section Index", Description: "Index", Section: "web", SectionTitle: "Web", Weight: 0, BodyHTML: "<a href=\"leaf#part\">relative link</a>"},
		{Locale: "en", Course: "web", Slug: "leaf", Title: "Leaf", Description: "Leaf page", Section: "web", SectionTitle: "Web", Weight: 1, BodyHTML: "<h2 id=\"part\">Part</h2>"},
		// The courses without learning pages keep their overview, as a real course does; without it they have no English landing.
		// The outline course has no learning pages yet.
		{Locale: "en", Course: "outline-only", Kind: content.KindCourse, Slug: "overview", Title: "Coming Soon", Description: "Planned", Weight: 1, BodyHTML: "<p>Planned.</p>"},
		{Locale: "en", Course: "go-web", Kind: content.KindCourse, Slug: "overview", Title: "Go Web", Description: "Serve HTTP", Weight: 1, BodyHTML: "<p>Serve HTTP.</p>"},
		{Locale: "id", Course: "go-basics", Slug: "hello-world", Title: "Halo Dunia", Description: "Program pertama", Section: "start", SectionTitle: "Mulai", Weight: 1, BodyHTML: "<h2 id=\"persiapan\">Persiapan</h2><p>Halo.</p>" + idLessonHooksHTML(), TOC: []content.Heading{{ID: "persiapan", Text: "Persiapan", Level: 2}}},
		{Locale: "id", Course: "go-basics", Slug: "setup", Title: "Persiapan", Description: "Siapkan alat", Section: "start", SectionTitle: "Mulai", Weight: 0, BodyHTML: "<p>Persiapan.</p>"},
	}
}

// Paths returns the canned learning-path store: two career paths, five courses, and one malformed manifest.
func Paths() *coursepaths.FakeStore {
	return coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{
			{ID: "backend-id", Title: "Backend", Category: "careers", Assumes: []string{"just-enough-python"}, Phases: []coursepaths.Phase{
				{Name: "Fundamentals", Kind: "core", Courses: []string{"go-basics"}},
				{Name: "Practice", Kind: "core", Courses: []string{"go-web"}},
				{Name: "Extras", Kind: "extension", Courses: []string{"web"}},
			}},
			{ID: "solo-id", Title: "Solo", Category: "careers", Phases: []coursepaths.Phase{
				{Name: "Only", Kind: "core", Courses: []string{"web"}},
			}},
		},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "course", Effort: "4 weeks", Category: "fundamentals"},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "course", Effort: "6 weeks", Category: "fundamentals", Prerequisites: []string{"go-basics", "legacy"}},
			{ID: "outline-only", Title: "Coming Soon", Description: "Planned", Format: "course", Effort: "TBD", Category: "fundamentals", Outline: true},
			{ID: "web", Title: "Web", Description: "Build for the web", Format: "course", Effort: "2 weeks", Category: "fundamentals"},
			{ID: "legacy", Title: "Legacy Software Engineering", Description: "Archived canonical content", Format: "course", Effort: "1 week", Category: "fundamentals"},
		},
		[]string{"broken-manifest.json"},
	)
}

// Redirects is the one fixture-only old address (tech-docs/006 G2). Only a selected fixture serves it; the default
// corpus answers through the ordered redirect table alone, so the canned map never reaches production.
func Redirects(name string) map[string]string {
	if name == "" {
		return nil
	}
	return map[string]string{"/en/old-guide": "/en/learn/courses/go-basics/learning/hello-world"}
}

// idLessonHooksHTML mirrors the hook-bearing enrichment on the Indonesian
// fixture lesson so renderer proof covers both locales. Markers stay
// identical across locales; only the authored tab panel copy is localized.
func idLessonHooksHTML() string {
	return `<div class="tabs"><div class="tab-panel">panel authored yang dipilih</div></div>` +
		`<span class="math-inline">inline mathematical notation</span>` +
		`<span class="math-display">display mathematical notation</span>` +
		`<div class="mermaid" role="img" aria-label="diagram" data-chart="graph TD; A-->B">an accessible SVG diagram</div>` +
		content.YouTubeEmbedHTML("9h4FwIq4DNE")
}

// lessonBodyHTML is the canned rich lesson used by rendering scenarios. P2
// generates it through the goldmark pipeline; the markers are the contract.
func lessonBodyHTML() string {
	return `` +
		`<h2 id="setup">Setup</h2><p>Hello.</p>` +
		`<table><tr><td>cell</td></tr></table>` +
		`<ul class="task-list"><li>step</li></ul>` +
		`<details><summary>more</summary><p>raw details</p></details>` +
		`<div class="admonition callout"><p>labeled admonition and authored body</p></div>` +
		`<div class="tabs"><div class="tab-panel">selected tab's authored panel</div></div>` +
		`<ol class="steps"><li>ordered numbered learning steps</li></ol>` +
		content.YouTubeEmbedHTML("9h4FwIq4DNE") +
		`<span class="math-inline">inline mathematical notation</span>` +
		`<span class="math-display">display mathematical notation</span>` +
		`<div class="mermaid" role="img" aria-label="diagram" data-chart="graph TD; A-->B">an accessible SVG diagram</div>` +
		`<pre data-language="go"><code>package main // source
	
	func main() {}</code></pre><button data-copy="true" data-copy-label="Copy" data-copied-label="Copied" data-failed-label="Copy failed">Copy</button>` +
		`<p>wrapping inline <code>averylonginlinetokenthatmustwrapwithinthearticlereadingcolumn</code> continues</p>` +
		`<pre class="wide"><code>wide fenced block that scrolls internally without widening the document column width</code></pre>`
}
