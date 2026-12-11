package web

import "testing"

// TestPathHue locks the earlier TypeScript site's accent mapping (its path-hue module, the
// DD-50 pairing): each careers arc and each skills subject has its documented hue, and a path outside the map has no
// hue. One case per old hue, so the five mapped hues are each proven. The sixth hue (sky) is the skills section accent,
// not a card hue, and is not tested here.
func TestPathHue(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name   string
		pathID string
		arc    string
		want   string
	}{
		{name: "interview-ready arc is honey", pathID: "careers/backend", arc: "interview-ready", want: "honey"},
		{name: "immediately-effective arc is teal", pathID: "careers/ai-engineer", arc: "immediately-effective", want: "teal"},
		{name: "fundamentally-strong arc is sage", pathID: "careers/architect", arc: "fundamentally-strong", want: "sage"},
		{name: "conventional-accounting subject is terracotta", pathID: "skills/conventional-accounting", want: "terracotta"},
		{name: "sharia-accounting subject is plum", pathID: "skills/sharia-accounting", want: "plum"},
		{name: "unmapped careers arc has no hue", pathID: "careers/other", arc: "unknown-arc", want: ""},
		{name: "unmapped skills subject has no hue", pathID: "skills/unknown-subject", want: ""},
		{name: "path outside careers and skills has no hue", pathID: "tools/other", want: ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if got := pathHue(tc.pathID, tc.arc); got != tc.want {
				t.Fatalf("pathHue(%q, %q) = %q, want %q", tc.pathID, tc.arc, got, tc.want)
			}
		})
	}
}
