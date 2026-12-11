package corpus_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// youtubeWitnessID is the video ID of the first Indonesian source with a youtube shortcode in the real corpus.
const youtubeWitnessID = "9h4FwIq4DNE"

// TestYouTubeShortcodeRendersAnAccessibleEmbed locks the embed the previous site renders: a wrapper that keeps a 16:9 frame,
// and an iframe with a title, the allow list, full-screen permission, and lazy loading. The domain is the privacy
// embed the lesson tests pin.
func TestYouTubeShortcodeRendersAnAccessibleEmbed(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage("{{< youtube "+youtubeWitnessID+" >}}", corpus.RenderContext{Locale: "id"}).HTML
	for _, want := range []string{
		`data-youtube-embed`,
		`<iframe`,
		`src="https://www.youtube-nocookie.com/embed/` + youtubeWitnessID + `"`,
		`title="YouTube video"`,
		`allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"`,
		`allowfullscreen`,
		`loading="lazy"`,
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("youtube embed lacks %s: %q", want, body)
		}
	}
}

// TestYouTubeShortcodeOmitsAMalformedID locks that an authored ID outside the YouTube ID alphabet produces neither an
// embed nor the shortcode's text, so authored input cannot inject an attribute or a URL.
func TestYouTubeShortcodeOmitsAMalformedID(t *testing.T) {
	t.Parallel()
	body := corpus.RenderPage(`{{< youtube a"b >}}`, corpus.RenderContext{Locale: "id"}).HTML
	if strings.Contains(body, "iframe") || strings.Contains(body, "youtube") {
		t.Fatalf("a malformed youtube ID produced an embed or its marker: %q", body)
	}
}
