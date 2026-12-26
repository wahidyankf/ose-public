package web_test

import (
	"testing"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
)

// TestShutdownBudgetIsTwentyFiveSeconds pins the graceful drain bound at 25 seconds, below the host unit's 30-second stop
// timeout, so the application decides that a drain has failed before systemd kills the process.
func TestShutdownBudgetIsTwentyFiveSeconds(t *testing.T) {
	t.Parallel()
	if web.ShutdownBudget != 25*time.Second {
		t.Fatalf("ShutdownBudget = %s, want 25s", web.ShutdownBudget)
	}
}
