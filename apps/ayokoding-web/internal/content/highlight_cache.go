package content

import (
	"container/list"
	"io/fs"
	"sync"
)

// highlightLimit bounds how many highlighted bodies the store keeps. Each entry is one page's reader HTML, so the cache
// holds the lessons a reader has just opened and no more.
const highlightLimit = 32

// highlightEntry is one cached highlighted body, keyed by its source path.
type highlightEntry struct {
	full string
	html string
}

// highlightCache is a least-recently-used set of highlighted bodies. It is safe for concurrent readers.
type highlightCache struct {
	mutex   sync.Mutex
	entries map[string]*list.Element
	order   *list.List
}

// newHighlightCache returns an empty cache.
func newHighlightCache() *highlightCache {
	return &highlightCache{entries: map[string]*list.Element{}, order: list.New()}
}

// get returns the body cached for a source and marks it most recently used.
func (c *highlightCache) get(full string) (string, bool) {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	element, ok := c.entries[full]
	if !ok {
		return "", false
	}
	c.order.MoveToFront(element)
	return element.Value.(highlightEntry).html, true
}

// put caches a body for a source, evicting the least recently used entries beyond highlightLimit. A body already cached
// for the source is kept, so two readers racing on one page share the first render.
func (c *highlightCache) put(full, html string) {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	if element, ok := c.entries[full]; ok {
		c.order.MoveToFront(element)
		return
	}
	c.entries[full] = c.order.PushFront(highlightEntry{full: full, html: html})
	for c.order.Len() > highlightLimit {
		oldest := c.order.Back()
		c.order.Remove(oldest)
		delete(c.entries, oldest.Value.(highlightEntry).full)
	}
}

// DisplayHTML returns the body HTML a reader sees. The loader keeps each page's body plain, which is what search reads
// and carries the same text, so a loaded page's code blocks gain their token spans here: its source is rendered with
// highlighting on the first read and the result joins a bounded cache. A seeded page has no source and shows its
// BodyHTML. When the source can no longer be read, the page shows its plain body rather than nothing.
func (s *FakeStore) DisplayHTML(page Page) string {
	if page.source == (sourceRef{}) {
		return page.BodyHTML
	}
	if html, ok := s.highlights.get(page.source.full); ok {
		return html
	}
	raw, err := fs.ReadFile(s.source, page.source.full)
	if err != nil {
		return page.BodyHTML
	}
	_, body := SplitFrontmatter(string(raw))
	html := renderSource(page.source.locale, page.source.full, body, true).HTML
	s.highlights.put(page.source.full, html)
	return html
}
