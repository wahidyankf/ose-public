// Package tooldata is the outbound adapter that decodes the shared tool datasets into the benchmark and calculator
// models. A load that fails falls back to an empty dataset with a sanitized stderr note.
package tooldata

import (
	"fmt"
	"io"
	"os"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// LoadBenchmark loads the shared benchmark dataset from the embedded copy
// that read returns; the build:assets target vendors that copy from
// libs/ayokoding-data. A load failure falls back to an empty dataset (rendered
// as the intentional empty state) with a sanitized stderr note; it never serves
// fixture values as real results and never crashes the listener.
func LoadBenchmark(read func() ([]byte, error)) *benchmark.Dataset {
	raw, err := read()
	if err != nil {
		diagnosef(os.Stderr, "ayokoding-web: embedded benchmark data unreadable: %v\n", err)
		return &benchmark.Dataset{}
	}
	dataset, err := benchmark.LoadDataset(raw)
	if err != nil {
		diagnosef(os.Stderr, "ayokoding-web: shared benchmark data invalid: %v\n", err)
		return &benchmark.Dataset{}
	}
	return dataset
}

// LoadCalculator loads the shared cost-of-living dataset, FX snapshot, and
// role matrix from the embedded copies that readCost and readFx return, with
// the same fail-open contract as LoadBenchmark.
func LoadCalculator(readCost, readFx func() ([]byte, error)) (calculator.Dataset, calculator.RoleMatrix) {
	costRaw, costErr := readCost()
	fxRaw, fxErr := readFx()
	if costErr != nil || fxErr != nil {
		diagnosef(os.Stderr, "ayokoding-web: embedded calculator data unreadable: %v %v\n", costErr, fxErr)
		return calculator.Dataset{}, calculator.RoleMatrix{}
	}
	dataset, matrix, err := calculator.LoadDataset(costRaw, fxRaw)
	if err != nil {
		diagnosef(os.Stderr, "ayokoding-web: shared calculator data invalid: %v\n", err)
		return calculator.Dataset{}, calculator.RoleMatrix{}
	}
	return dataset, matrix
}

// diagnosef writes one diagnostic line to stderr. Stderr is the last channel a dataset failure has, so the write error is dropped here, once.
func diagnosef(stderr io.Writer, format string, args ...any) {
	_, _ = fmt.Fprintf(stderr, format, args...) //nolint:errcheck // stderr is the last channel; a failed diagnostic has nowhere left to go
}
