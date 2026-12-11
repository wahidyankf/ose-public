package web

import (
	"slices"
	"testing"
)

func TestDefaultCorpusRootsLiveInsideTheApp(t *testing.T) {
	t.Parallel()
	if want := []string{"apps/ayokoding-web/content"}; !slices.Equal(contentCandidates(), want) {
		t.Errorf("contentCandidates = %q, want %q", contentCandidates(), want)
	}
	if want := []string{"apps/ayokoding-web/manifests"}; !slices.Equal(manifestsCandidates(), want) {
		t.Errorf("manifestsCandidates = %q, want %q", manifestsCandidates(), want)
	}
}
