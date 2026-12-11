package search

import (
	"slices"
	"strings"
)

const (
	// excerptLength is the most body text, in runes, an excerpt without a match shows.
	excerptLength = 150
	// excerptContext is how many runes an excerpt shows on each side of a match.
	excerptContext = 60
)

// resultLimit bounds one search response.
const resultLimit = 50

// Entry is one searchable unit: a lesson or a static tool page.
type Entry struct {
	Title   string
	Section string
	Excerpt string
	URL     string
	Locale  string
	Kind    string
	Body    string
}

// Index answers locale-scoped queries over its entries. Each entry's tokens are computed once, when the index is built,
// so a query tokenizes only its own terms. Build fills the index from the content tree.
type Index struct {
	entries []indexed
}

// indexed is an entry with its title and body tokens.
type indexed struct {
	entry       Entry
	titleTokens []string
	bodyTokens  []string
}

// NewIndex indexes the given entries as they are.
func NewIndex(entries []Entry) *Index {
	index := &Index{entries: make([]indexed, 0, len(entries))}
	for _, entry := range entries {
		index.entries = append(index.entries, indexed{
			entry:       entry,
			titleTokens: tokenize(entry.Title),
			bodyTokens:  tokenize(entry.Body + " " + entry.Section),
		})
	}
	return index
}

// Search returns locale-scoped forward-prefix matches, titles before bodies,
// de-duplicated, capped to limit (default 20, hard cap 50).
func (x *Index) Search(query, locale string, limit int) []Entry {
	terms := tokenize(query)
	if len(terms) == 0 {
		return nil
	}
	merged := x.matching(terms, locale)
	if limit = clampLimit(limit); len(merged) > limit {
		merged = merged[:limit]
	}
	for index := range merged {
		merged[index].Excerpt = queryExcerpt(merged[index], query)
	}
	return merged
}

// defaultResultLimit is how many results a search without a limit returns.
const defaultResultLimit = 20

// clampLimit applies the default limit to a limit that is not positive, and the hard cap to one above it.
func clampLimit(limit int) int {
	if limit <= 0 {
		return defaultResultLimit
	}
	return min(limit, resultLimit)
}

// matching lists the locale's entries the terms match, each address once: title matches first, then body matches.
func (x *Index) matching(terms []string, locale string) []Entry {
	var titles, bodies []Entry
	seen := map[string]bool{}
	for _, item := range x.entries {
		if item.entry.Locale != locale || seen[item.entry.URL] {
			continue
		}
		switch matchEntry(item, terms) {
		case matchTitle:
			seen[item.entry.URL] = true
			titles = append(titles, item.entry)
		case matchBody:
			seen[item.entry.URL] = true
			bodies = append(bodies, item.entry)
		case matchNone:
		}
	}
	return slices.Concat(titles, bodies)
}

// queryExcerpt is the text around the first match of the query in the entry's body, 60 characters either side, with an
// ellipsis on each cut side, as the earlier TypeScript site's excerpt does. An entry whose body lacks the query's text (a prefix-only
// match) shows the body's first 150 characters. An entry without a body keeps its own excerpt.
func queryExcerpt(entry Entry, query string) string {
	if entry.Body == "" {
		return entry.Excerpt
	}
	body := []rune(entry.Body)
	needle := []rune(strings.ToLower(strings.TrimSpace(query)))
	matchAt := indexRunes([]rune(strings.ToLower(entry.Body)), needle)
	if matchAt == -1 {
		if len(body) <= excerptLength {
			return entry.Body
		}
		return string(body[:excerptLength]) + "..."
	}
	start := max(0, matchAt-excerptContext)
	end := min(len(body), matchAt+len(needle)+excerptContext)
	excerpt := string(body[start:end])
	if start > 0 {
		excerpt = "..." + excerpt
	}
	if end < len(body) {
		excerpt += "..."
	}
	return excerpt
}

// indexRunes returns the first index of needle in haystack, or -1 when needle is absent. Search only calls it with a
// needle built from a query that tokenizes to at least one term, so the needle is never empty.
func indexRunes(haystack, needle []rune) int {
	for index := 0; index+len(needle) <= len(haystack); index++ {
		if string(haystack[index:index+len(needle)]) == string(needle) {
			return index
		}
	}
	return -1
}

type matchKind int

const (
	matchNone matchKind = iota
	matchTitle
	matchBody
)

// matchEntry reports whether every query term hits the entry's title or body by forward prefix, and whether a term
// hits its title, which ranks the entry first.
func matchEntry(item indexed, terms []string) matchKind {
	for _, term := range terms {
		if !hasPrefixToken(item.titleTokens, term) && !hasPrefixToken(item.bodyTokens, term) {
			return matchNone
		}
	}
	for _, term := range terms {
		if hasPrefixToken(item.titleTokens, term) {
			return matchTitle
		}
	}
	return matchBody
}

// hasPrefixToken reports whether any token starts with the term.
func hasPrefixToken(tokens []string, term string) bool {
	for _, token := range tokens {
		if strings.HasPrefix(token, term) {
			return true
		}
	}
	return false
}

// tokenize lowercases words for prefix comparison.
func tokenize(text string) []string {
	var tokens []string
	for token := range strings.FieldsSeq(strings.ToLower(text)) {
		trimmed := strings.Trim(token, ".,;:!?()[]{}\"'")
		if trimmed != "" {
			tokens = append(tokens, trimmed)
		}
	}
	return tokens
}
