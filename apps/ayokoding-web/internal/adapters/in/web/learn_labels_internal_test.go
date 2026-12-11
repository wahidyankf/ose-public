package web

import "testing"

// TestLearnPathLabelsReadInEachLocale proves the path landing's phase titles, course counts, and core heading use the
// locale's words, and that one phase or one course takes the singular form.
func TestLearnPathLabelsReadInEachLocale(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name string
		got  string
		want string
	}{
		{name: "English phase title", got: phaseTitle(false, 2, "Depth"), want: "Phase 2 · Depth"},
		{name: "Indonesian phase title", got: phaseTitle(true, 2, "Kedalaman"), want: "Fase 2 · Kedalaman"},
		{name: "Indonesian course count", got: courseCountLabel(true, 3), want: "3 kursus"},
		{name: "English single course", got: courseCountLabel(false, 1), want: "1 course"},
		{name: "English course count", got: courseCountLabel(false, 3), want: "3 courses"},
		{name: "Indonesian single-phase core heading", got: coreHeadingLabel(true, 1, 0), want: "Jalur inti · 1 fase"},
		{name: "Indonesian core heading", got: coreHeadingLabel(true, 2, 0), want: "Jalur inti · 2 fase"},
		{name: "English single-phase core heading", got: coreHeadingLabel(false, 1, 0), want: "Core path · 1 phase"},
		{name: "English core heading", got: coreHeadingLabel(false, 2, 0), want: "Core path · 2 phases"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if tc.got != tc.want {
				t.Fatalf("got %q, want %q", tc.got, tc.want)
			}
		})
	}
}
