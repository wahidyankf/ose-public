package web

import (
	"crypto/sha256"
	"io"
	"net/http"
	"os"
	"strings"
	"testing"
)

// TestTwoReplicasOfOneBuildIssueTheSameValidator proves a validator one server issues is honoured by a second server of
// the same build serving the same content. A load balancer places a reader on either replica, so a validator that names
// one replica's start time is rejected by the other, and the reader gets a full 200 for a page it already holds.
func TestTwoReplicasOfOneBuildIssueTheSameValidator(t *testing.T) {
	t.Parallel()
	deps := SeedFixtureDeps(FixtureParity, CannedSources())
	first := NewServer(Config{Port: DefaultPort}, deps).Handler()
	second := NewServer(Config{Port: DefaultPort}, deps).Handler()
	issued := cacheExchange(t, first, "/en/tools", nil)
	validator := issued.Header().Get("ETag")
	if validator == "" {
		t.Fatal("first replica issued no ETag for the page")
	}
	again := cacheExchange(t, second, "/en/tools", http.Header{"If-None-Match": {validator}})
	if again.Code != http.StatusNotModified || again.Body.Len() != 0 {
		t.Fatalf("second replica answered %d with %d body bytes to the first replica's validator, want 304 with no body",
			again.Code, again.Body.Len())
	}
}

// TestSnapshotsWithOtherContentOrOriginIssueOtherValidators proves a changed content snapshot or a changed site origin
// gives the same route a different validator, so a stored copy of the old page is never revalidated against a new one.
func TestSnapshotsWithOtherContentOrOriginIssueOtherValidators(t *testing.T) {
	t.Parallel()
	base := SeedFixtureDeps(FixtureParity, CannedSources())
	edited := base
	edited.Source = "edited-content"
	validatorOf := func(cfg Config, deps Deps) string {
		return cacheExchange(t, NewServer(cfg, deps).Handler(), "/en/tools", nil).Header().Get("ETag")
	}
	original := validatorOf(Config{Port: DefaultPort}, base)
	if got := validatorOf(Config{Port: DefaultPort}, edited); got == original {
		t.Fatalf("changed content issued the same validator %q", got)
	}
	if got := validatorOf(Config{Port: DefaultPort, SiteURL: "https://other.example.test"}, base); got == original {
		t.Fatalf("changed site origin issued the same validator %q", got)
	}
}

// TestGenerationNamesEveryInputOfTheRenderedBytes proves the generation is a function of the program digest, the source
// digest, and the site origin, and that a change to any one of them changes it.
func TestGenerationNamesEveryInputOfTheRenderedBytes(t *testing.T) {
	t.Parallel()
	base := generationOf("program", "source", "https://www.example.test")
	if again := generationOf("program", "source", "https://www.example.test"); again != base {
		t.Fatalf("same inputs gave generations %q and %q", base, again)
	}
	changed := map[string]string{
		"program": generationOf("other", "source", "https://www.example.test"),
		"source":  generationOf("program", "other", "https://www.example.test"),
		"origin":  generationOf("program", "source", "https://other.example.test"),
	}
	for input, got := range changed {
		if got == base {
			t.Fatalf("a changed %s kept the generation %q", input, base)
		}
	}
}

// TestDigestOfCoversTheWholeStream proves the digest reads every byte and reports a read that fails.
func TestDigestOfCoversTheWholeStream(t *testing.T) {
	t.Parallel()
	first, err := digestOf(strings.NewReader("ayokoding"))
	if err != nil {
		t.Fatalf("digest of a readable stream: %v", err)
	}
	again, err := digestOf(strings.NewReader("ayokoding"))
	if err != nil || again != first {
		t.Fatalf("same stream digested as %q and %q, %v", first, again, err)
	}
	other, err := digestOf(strings.NewReader("ayokodinG"))
	if err != nil || other == first {
		t.Fatalf("a changed stream digested as %q, %v; want a new digest", other, err)
	}
	if _, err := digestOf(failingReader{}); err == nil {
		t.Fatal("a failing read digested without an error")
	}
}

// failingReader refuses every read.
type failingReader struct{}

func (failingReader) Read([]byte) (int, error) { return 0, io.ErrUnexpectedEOF }

// TestDigestBinaryReportsAnUnlocatedOrUnreadableBinary proves a binary that cannot be located or opened is an error, and
// the running binary digests to a SHA-256.
func TestDigestBinaryReportsAnUnlocatedOrUnreadableBinary(t *testing.T) {
	t.Parallel()
	if _, err := digestBinary(func() (string, error) { return "", io.ErrUnexpectedEOF }); err == nil {
		t.Fatal("an unlocated binary digested without an error")
	}
	if _, err := digestBinary(func() (string, error) { return "/nonexistent/ayokoding-www", nil }); err == nil {
		t.Fatal("an unopenable binary digested without an error")
	}
	digest, err := digestBinary(os.Executable)
	if err != nil || len(digest) != sha256.Size*2 {
		t.Fatalf("running binary digest = %q, %v; want a SHA-256 hex digest", digest, err)
	}
}

// TestMustDigestFailsLoudlyAndProgramDigestIsTheBinary proves a process that cannot digest its own binary panics before it
// serves, and that the program digest of a running test binary is a SHA-256 hex digest.
func TestMustDigestFailsLoudlyAndProgramDigestIsTheBinary(t *testing.T) {
	t.Parallel()
	if !panics(func() { mustDigest(func() (string, error) { return "", io.ErrUnexpectedEOF }) }) {
		t.Fatal("an unreadable binary must stop the process")
	}
	if got := programDigest(); len(got) != sha256.Size*2 {
		t.Fatalf("program digest %q is not a SHA-256 hex digest", got)
	}
}

// panics reports whether run panicked.
func panics(run func()) bool {
	panicked := true
	func() {
		defer func() { panicked = recover() != nil }()
		run()
	}()
	return panicked
}
