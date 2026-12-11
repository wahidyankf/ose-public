package tooldata

import (
	"errors"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
)

func unreadableSource() ([]byte, error) { return nil, errors.New("embedded copy unreadable") }

func malformedSource() ([]byte, error) { return []byte("{"), nil }

// TestLoadBenchmarkServesTheEmbeddedDatasetWhenItLoads proves the shared benchmark loads its embedded copy.
func TestLoadBenchmarkServesTheEmbeddedDatasetWhenItLoads(t *testing.T) {
	t.Parallel()
	if dataset := LoadBenchmark(shareddata.Benchmark); len(dataset.Models) == 0 {
		t.Fatal("the embedded benchmark dataset must load with its models")
	}
}

// TestLoadBenchmarkFallsBackToAnEmptyDatasetOnAFailedLoad proves an unreadable or malformed embedded copy yields an
// empty dataset, which renders as the intentional empty state, rather than fixture values or a crash.
func TestLoadBenchmarkFallsBackToAnEmptyDatasetOnAFailedLoad(t *testing.T) {
	t.Parallel()
	for name, read := range map[string]func() ([]byte, error){"unreadable": unreadableSource, "malformed": malformedSource} {
		if dataset := LoadBenchmark(read); dataset == nil || len(dataset.Models) != 0 {
			t.Fatalf("%s benchmark copy must fall back to an empty dataset, got %+v", name, dataset)
		}
	}
}

// TestLoadCalculatorServesTheEmbeddedDatasetWhenItLoads proves the shared calculator loads its embedded copies.
func TestLoadCalculatorServesTheEmbeddedDatasetWhenItLoads(t *testing.T) {
	t.Parallel()
	dataset, _ := LoadCalculator(shareddata.CostOfLiving, shareddata.Fx)
	if len(dataset.Cities) == 0 {
		t.Fatal("the embedded calculator dataset must load with its cities")
	}
}

// TestLoadCalculatorFallsBackToAnEmptyDatasetOnAFailedLoad proves each failed embedded copy, readable or not, yields
// an empty calculator rather than partial data.
func TestLoadCalculatorFallsBackToAnEmptyDatasetOnAFailedLoad(t *testing.T) {
	t.Parallel()
	cases := map[string][2]func() ([]byte, error){
		"unreadable cost-of-living copy": {unreadableSource, shareddata.Fx},
		"unreadable FX copy":             {shareddata.CostOfLiving, unreadableSource},
		"malformed cost-of-living copy":  {malformedSource, shareddata.Fx},
		"malformed FX copy":              {shareddata.CostOfLiving, malformedSource},
	}
	for name, reads := range cases {
		dataset, matrix := LoadCalculator(reads[0], reads[1])
		if len(dataset.Cities) != 0 || len(matrix.Ladder) != 0 || len(matrix.Salaries) != 0 {
			t.Fatalf("%s must fall back to an empty calculator, got %d cities", name, len(dataset.Cities))
		}
	}
}
