package web

import (
	"errors"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
)

func unreadableSource() ([]byte, error) { return nil, errors.New("embedded copy unreadable") }

func malformedSource() ([]byte, error) { return []byte("{"), nil }

// TestSharedBenchmarkServesTheEmbeddedDatasetWhenItLoads proves the shared benchmark loads its embedded copy.
func TestSharedBenchmarkServesTheEmbeddedDatasetWhenItLoads(t *testing.T) {
	if dataset := sharedBenchmark(shareddata.Benchmark); len(dataset.Models) == 0 {
		t.Fatal("the embedded benchmark dataset must load with its models")
	}
}

// TestSharedBenchmarkFallsBackToAnEmptyDatasetOnAFailedLoad proves an unreadable or malformed embedded copy yields an
// empty dataset, which renders as the intentional empty state, rather than fixture values or a crash.
func TestSharedBenchmarkFallsBackToAnEmptyDatasetOnAFailedLoad(t *testing.T) {
	for name, read := range map[string]func() ([]byte, error){"unreadable": unreadableSource, "malformed": malformedSource} {
		if dataset := sharedBenchmark(read); dataset == nil || len(dataset.Models) != 0 {
			t.Fatalf("%s benchmark copy must fall back to an empty dataset, got %+v", name, dataset)
		}
	}
}

// TestSharedCalculatorServesTheEmbeddedDatasetWhenItLoads proves the shared calculator loads its embedded copies.
func TestSharedCalculatorServesTheEmbeddedDatasetWhenItLoads(t *testing.T) {
	dataset, _ := sharedCalculator(shareddata.CostOfLiving, shareddata.Fx)
	if len(dataset.Cities) == 0 {
		t.Fatal("the embedded calculator dataset must load with its cities")
	}
}

// TestSharedCalculatorFallsBackToAnEmptyDatasetOnAFailedLoad proves each failed embedded copy, readable or not, yields
// an empty calculator rather than partial data.
func TestSharedCalculatorFallsBackToAnEmptyDatasetOnAFailedLoad(t *testing.T) {
	cases := map[string][2]func() ([]byte, error){
		"unreadable cost-of-living copy": {unreadableSource, shareddata.Fx},
		"unreadable FX copy":             {shareddata.CostOfLiving, unreadableSource},
		"malformed cost-of-living copy":  {malformedSource, shareddata.Fx},
		"malformed FX copy":              {shareddata.CostOfLiving, malformedSource},
	}
	for name, reads := range cases {
		dataset, matrix := sharedCalculator(reads[0], reads[1])
		if len(dataset.Cities) != 0 || len(matrix.Ladder) != 0 || len(matrix.Salaries) != 0 {
			t.Fatalf("%s must fall back to an empty calculator, got %d cities", name, len(dataset.Cities))
		}
	}
}
