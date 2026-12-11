package calculator

import (
	"net/url"
	"testing"
)

// TestQueryNamedScopeCountsOnlyAScopeTheQueryNamed checks the named scope: a country or region the query names counts, a
// blank value does not, and a scope the city overrides does not count (the city wins over the country in the query).
func TestQueryNamedScopeCountsOnlyAScopeTheQueryNamed(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name  string
		query url.Values
		state CalculatorState
		want  NamedScope
	}{
		{"named country and region", url.Values{"region": {"asean"}, "country": {"id"}}, CalculatorState{Region: "asean", CountryID: "id"}, NamedScope{Country: true, Region: true}},
		{"city only names neither", url.Values{"city": {"london"}}, CalculatorState{CityID: "london", CountryID: "gb", Region: "europe"}, NamedScope{}},
		{"blank values name nothing", url.Values{"region": {" "}, "country": {""}}, CalculatorState{CountryID: "gb"}, NamedScope{}},
		{"a country the city overrides does not count", url.Values{"country": {"id"}, "city": {"singapore"}}, CalculatorState{CountryID: "sg"}, NamedScope{}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if got := QueryNamedScope(tc.query, tc.state); got != tc.want {
				t.Fatalf("QueryNamedScope = %+v, want %+v", got, tc.want)
			}
		})
	}
}
