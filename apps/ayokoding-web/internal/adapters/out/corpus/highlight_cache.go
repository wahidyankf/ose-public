package corpus

import (
	"container/list"
	"io/fs"
	"sync"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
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
	return element.Value.(highlightEntry).html, true //nolint:errcheck,forcetypeassert // the list holds only highlightEntry values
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
		delete(c.entries, oldest.Value.(highlightEntry).full) //nolint:errcheck,forcetypeassert // the list holds only highlightEntry values
	}
}

// highlighter renders a loaded page's highlighted body on its first display and keeps the result in a bounded cache.
// It reads the source again through the corpus root, so the plain body search reads and the highlighted body a reader
// sees come from the same text.
type highlighter struct {
	source fs.FS
	cache  *highlightCache
}

// newHighlighter returns the highlighter that reads sources under the corpus root.
func newHighlighter(source fs.FS) *highlighter {
	return &highlighter{source: source, cache: newHighlightCache()}
}

// Highlight renders the page's source with highlighting, from the cache after the first read. It reports false for a
// page without a source, or whose source can no longer be read, so the catalog shows the plain body instead.
func (h *highlighter) Highlight(page content.Page) (string, bool) {
	if page.Source == "" {
		return "", false
	}
	if html, ok := h.cache.get(page.Source); ok {
		return html, true
	}
	raw, err := fs.ReadFile(h.source, page.Source)
	if err != nil {
		return "", false
	}
	_, body := content.SplitFrontmatter(string(raw))
	html := renderSource(page.Locale, page.Source, body, true).HTML
	h.cache.put(page.Source, html)
	return html, true
}
