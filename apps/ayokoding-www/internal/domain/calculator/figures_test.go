package calculator_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/calculator"
)

// The expected values below are the earlier TypeScript site's own results, recorded by running its functions in
// https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P6-Fix-Calc/old-savings-vectors.md. They are not hand arithmetic.

// TestAnnualGross checks AnnualGross against the old grossMonthlyToAnnual, including a negative monthly value.
func TestAnnualGross(t *testing.T) {
	t.Parallel()
	cases := []struct {
		monthly float64
		want    float64
	}{
		{0, 0},
		{1, 12},
		{1234.5, 14814},
		{5000, 60000},
		{-250, -3000},
	}
	for _, tc := range cases {
		if got := calculator.AnnualGross(tc.monthly); got != tc.want {
			t.Errorf("AnnualGross(%v) = %v, want %v", tc.monthly, got, tc.want)
		}
	}
}

// TestTotalComp checks TotalComp (annual gross plus the reference role's non-salary comp) against the old
// totalCompAnnual, with the full-precision inputs the old run printed.
func TestTotalComp(t *testing.T) {
	t.Parallel()
	cases := []struct {
		annual    float64
		nonSalary float64
		want      float64
	}{
		{60000, 34848, 94848},
		{60000, 1192.08, 61192.08},
		{0, 0, 0},
	}
	for _, tc := range cases {
		if got := calculator.TotalComp(tc.annual, tc.nonSalary); got != tc.want {
			t.Errorf("TotalComp(%v, %v) = %v, want %v", tc.annual, tc.nonSalary, got, tc.want)
		}
	}
}

// TestPercentOfNet checks PercentOfNet against the old pct: the rounded part over the whole times 100, rounded half
// toward positive infinity, and an em dash when the whole is zero or negative.
func TestPercentOfNet(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name  string
		part  float64
		whole float64
		want  string
	}{
		{"half value rounds up", 1, 40, "3%"},
		{"negative half value rounds toward positive infinity", -1, 40, "-2%"},
		{"negative part", -30, 1000, "-3%"},
		{"zero whole gives the em dash", 10, 0, "—"},
		{"negative whole gives the em dash", -5, -100, "—"},
		{"exact quarter", 50, 200, "25%"},
		{"two thirds rounds up", 2, 3, "67%"},
		{"full-precision savings share", 846.3807999999999, 4500, "19%"},
		{"negative essential savings share", -773.6192, 2880, "-27%"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if got := calculator.PercentOfNet(tc.part, tc.whole); got != tc.want {
				t.Errorf("PercentOfNet(%v, %v) = %q, want %q", tc.part, tc.whole, got, tc.want)
			}
		})
	}
}
