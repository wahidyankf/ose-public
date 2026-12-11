package corpus

import (
	"io/fs"
	"path"
	"runtime"
	"strings"
	"sync"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// sourceRef names one authored markdown source by its locale and its full fs path.
type sourceRef struct {
	locale string
	full   string
}

// renderSource renders one source's body with its locale-relative render context. highlight selects token spans for
// the bundled languages. The loader renders plain bodies and the reader's highlighted body is rendered on demand, so
// both paths call it with the same context and a body renders the same wherever it is read.
func renderSource(locale, full, body string, highlight bool) RenderedBody {
	source := strings.TrimSuffix(strings.TrimPrefix(full, locale+"/"), ".md")
	return renderBody(body, RenderContext{Locale: locale, Slug: source, IsSection: path.Base(full) == "_index.md"}, highlight)
}

// prerender renders every markdown source of the locales plain, ahead of the sequential loaders, spread over all cores.
// The render is the costly step (sanitising and the Markdown pass), and a source renders from its own text alone, so
// the result is the same as an inline render. The loaders then take each body from the store, so page order, consumed
// tracking, and diagnostics stay as they were. Unreadable sources are left out here and reported by the loaders.
// Highlighting is not pre-rendered: it costs far more than the rest of the render and only a page a reader opens needs
// it, so it runs on demand in DisplayHTML.
func (l *loader) prerender(locales []string) {
	var refs []sourceRef
	for _, locale := range locales {
		for _, full := range listMarkdownFiles(l.fsys, locale) {
			refs = append(refs, sourceRef{locale: locale, full: full})
		}
	}
	bodies := make([]RenderedBody, len(refs))
	readable := make([]bool, len(refs))
	indexes := make(chan int)
	var workers sync.WaitGroup
	for worker := 0; worker < runtime.GOMAXPROCS(0); worker++ {
		workers.Add(1)
		go func() {
			defer workers.Done()
			for index := range indexes {
				bodies[index], readable[index] = renderFile(l.fsys, refs[index])
			}
		}()
	}
	for index := range refs {
		indexes <- index
	}
	close(indexes)
	workers.Wait()
	for index, ref := range refs {
		if readable[index] {
			l.rendered[ref.full] = bodies[index]
		}
	}
}

// renderFile reads one source and renders its body. It reports false when the source cannot be read.
func renderFile(fsys fs.FS, ref sourceRef) (RenderedBody, bool) {
	raw, err := fs.ReadFile(fsys, ref.full)
	if err != nil {
		return RenderedBody{}, false
	}
	_, body := content.SplitFrontmatter(string(raw))
	return renderSource(ref.locale, ref.full, body, false), true
}
