package shareddata

import (
	"embed"
	"fmt"
	"io/fs"
)

//go:embed data/*.json
var datasets embed.FS

// Benchmark returns the embedded shared AI benchmark JSON.
func Benchmark() ([]byte, error) {
	return read(datasets, "data/ai-benchmark.json")
}

// CostOfLiving returns the embedded shared cost-of-living JSON.
func CostOfLiving() ([]byte, error) {
	return read(datasets, "data/cost-of-living.json")
}

// Fx returns the embedded shared FX snapshot JSON.
func Fx() ([]byte, error) {
	return read(datasets, "data/fx.json")
}

// read returns one dataset file, naming this package in the error of a file it cannot read.
func read(fsys fs.ReadFileFS, name string) ([]byte, error) {
	data, err := fsys.ReadFile(name)
	if err != nil {
		return nil, fmt.Errorf("shareddata: %w", err)
	}
	return data, nil
}
