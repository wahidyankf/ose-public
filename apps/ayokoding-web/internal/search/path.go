package search

import "strings"

// Path is a result's section path in the old search dialog's form: the URL's segments without the locale and without
// the page's own slug, each dash-separated word capitalised, joined with " / ". A root page has no path.
func (e Entry) Path() string {
	trimmed := strings.TrimPrefix(e.URL, "/"+e.Locale)
	trimmed = strings.Trim(trimmed, "/")
	if trimmed == "" {
		return ""
	}
	parts := strings.Split(trimmed, "/")
	if len(parts) <= 1 {
		return ""
	}
	sections := make([]string, 0, len(parts)-1)
	for _, part := range parts[:len(parts)-1] {
		words := strings.Split(part, "-")
		for i, word := range words {
			if word != "" {
				words[i] = strings.ToUpper(word[:1]) + word[1:]
			}
		}
		sections = append(sections, strings.Join(words, " "))
	}
	return strings.Join(sections, " / ")
}
