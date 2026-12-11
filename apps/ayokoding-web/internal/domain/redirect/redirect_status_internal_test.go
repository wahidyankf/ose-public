package redirect

import (
	"net/http"
	"testing"
)

// TestRedirectStatusFollowsPermanence pins the status each rule answers: 308 for a
// permanent rule and 307 for a temporary one. The production table holds no
// temporary rule now, so this test is the only check of the 307 branch.
func TestRedirectStatusFollowsPermanence(t *testing.T) {
	t.Parallel()
	if got := redirectStatus(true); got != http.StatusPermanentRedirect {
		t.Fatalf("permanent rule status = %d, want 308", got)
	}
	if got := redirectStatus(false); got != http.StatusTemporaryRedirect {
		t.Fatalf("temporary rule status = %d, want 307", got)
	}
}
