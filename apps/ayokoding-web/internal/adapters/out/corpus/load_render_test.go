package corpus_test

import (
	"fmt"
	"strconv"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// TestLoadFSBodiesMatchAnInlineRender proves each displayed body equals a direct highlighted render of its own source.
// The loader renders every source plain ahead of the sequential loaders, on every core, so the shared sanitiser runs
// concurrently; run this under -race. The sources mix highlighted, plain, and Mermaid fences so each render path runs.
func TestLoadFSBodiesMatchAnInlineRender(t *testing.T) {
	const lessons = 40
	tree := fstest.MapFS{}
	sources := map[string]string{}
	for index := 0; index < lessons; index++ {
		number := strconv.Itoa(index)
		raw := "---\ntitle: Lesson " + number + "\nweight: 1\n---\n\n" +
			"Intro " + number + ".\n\n```go\npackage main\n\nvar n = " + number + "\n```\n\n" +
			"```python\nvalue = " + number + "\n```\n\n```text\nplain " + number + "\n```\n\n" +
			"```mermaid\ngraph TD; A-->B\n```\n"
		full := fmt.Sprintf("en/learn/courses/go-basics/learning/lesson-%02d.md", index)
		sources[full] = raw
		tree[full] = contentFile(raw)
	}
	store, err := corpus.LoadFS(tree)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	for index := 0; index < lessons; index++ {
		slug := fmt.Sprintf("lesson-%02d", index)
		path := "learn/courses/go-basics/learning/" + slug
		page, ok := pageAtPath(store.Published("en"), path)
		if !ok {
			t.Fatalf("the lesson %q is not published", path)
		}
		_, body := content.SplitFrontmatter(sources["en/"+path+".md"])
		want := corpus.RenderPage(body, corpus.RenderContext{Locale: "en", Slug: path, IsSection: false})
		shown := store.DisplayHTML(page)
		if shown != want.HTML {
			t.Fatalf("the displayed body of %q differs from its inline highlighted render", path)
		}
		if !strings.Contains(shown, `data-language="go"`) {
			t.Fatalf("the displayed body of %q lost its highlighted go block", path)
		}
	}
}

// pageAtPath returns the page whose canonical path is path.
func pageAtPath(pages []content.Page, path string) (content.Page, bool) {
	for _, page := range pages {
		if page.Path == path {
			return page, true
		}
	}
	return content.Page{}, false
}
