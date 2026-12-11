package corpus

import (
	"strings"
	"testing"
)

// TestPagePolicyAdmitsOnlyTheYouTubeEmbedFrame locks that the sanitiser keeps an iframe only when its source is a
// YouTube embed. A frame that points anywhere else is removed.
func TestPagePolicyAdmitsOnlyTheYouTubeEmbedFrame(t *testing.T) {
	t.Parallel()
	policy := pagePolicy()
	if got := policy.Sanitize(`<iframe src="https://evil.example/x" title="YouTube video"></iframe>`); strings.Contains(got, "evil.example") {
		t.Fatalf("a non-YouTube frame source survived the sanitiser: %q", got)
	}
	embed := `<div data-youtube-embed><iframe src="https://www.youtube-nocookie.com/embed/9h4FwIq4DNE" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
	if got := policy.Sanitize(embed); !strings.Contains(got, `src="https://www.youtube-nocookie.com/embed/9h4FwIq4DNE"`) {
		t.Fatalf("the YouTube embed did not survive the sanitiser: %q", got)
	}
}
