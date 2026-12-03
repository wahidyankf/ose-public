package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// TestBenchTableWrapsItsNameHarnessAndScoreCellsLikeTheOldTable proves the AI benchmark table
// lets the model, note, and harness cells wrap as the old table does. The table's shared cell rule
// is nowrap, which stretched the harness column to one 612 px line at 375 and made the table 2132 px
// wide. The old table sets the model cell to min-w-36 (144 px) and the harness cell to min-w-40 text-xs
// (160 px), and stacks each score over its operator. The measured table was 10639 px tall in the old page
// against 8270 px in the new one.
func TestBenchTableWrapsItsNameHarnessAndScoreCellsLikeTheOldTable(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	model := cssBlock(t, css, ".bench-table-section th.bench-model")
	if !strings.Contains(model, "white-space: normal;") || !strings.Contains(model, "min-width: 9rem;") {
		t.Fatalf("model cell must wrap from a 9 rem minimum like the old min-w-36; rule: %s", model)
	}
	harness := cssBlock(t, css, ".bench-table-section td.bench-harnesses")
	if !strings.Contains(harness, "white-space: normal;") || !strings.Contains(harness, "min-width: 10rem;") ||
		!strings.Contains(harness, "font-size: 0.75rem;") {
		t.Fatalf("harness cell must wrap from a 10 rem minimum at text-xs like the old min-w-40 text-xs; rule: %s", harness)
	}
	score := cssBlock(t, css, ".bench-table-section .bench-score-link")
	if !strings.Contains(score, "flex-direction: column;") || !strings.Contains(score, "align-items: flex-end;") {
		t.Fatalf("score cell must stack the figure over its operator like the old cell; rule: %s", score)
	}
	note := cssBlock(t, css, ".bench-note")
	if !strings.Contains(note, "max-width: 12rem;") {
		t.Fatalf("model note must wrap at the old 12 rem mobile measure; rule: %s", note)
	}

	page := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()
	for _, class := range []string{`class="bench-model"`, `class="bench-harnesses"`, `class="bench-score-link"`} {
		if !strings.Contains(page, class) {
			t.Fatalf("benchmark table must carry %s on its cells", class)
		}
	}
}
