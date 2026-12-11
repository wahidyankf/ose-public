package glue

import (
	"path/filepath"
	"testing"
)

// SuiteBinary is the freshly built server binary for drivers that bind real
// listeners. Suites set it once during setup.
//
//nolint:gochecknoglobals // suite-wide fixture: the binary is built once per test process and every scenario runs it
var SuiteBinary string

// recordedRequest logs one client call for privacy assertions.
type recordedRequest struct {
	method string
	target string
	body   string
}

// Driver prepares the shared fixtures for one adapter.
type Driver interface {
	// Setup prepares shared servers; it returns a cleanup function.
	Setup(t *testing.T) (func(), error)
}

// UnitDriver runs the handler in process with in-memory doubles.
type UnitDriver struct{}

// Setup implements Driver.
func (UnitDriver) Setup(_ *testing.T) (func(), error) { return func() {}, nil }

// BinaryDriver runs a real binary on 127.0.0.1 with a fixed test port.
type BinaryDriver struct {
	Binary string
	base   string
}

// Setup implements Driver.
func (d *BinaryDriver) Setup(t *testing.T) (func(), error) {
	t.Helper()
	// The binary owns 3191 per the test-listener convention; start it once
	// for the suite and stop it after.
	proc, err := StartBinary(d.Binary, nil, map[string]string{"AYOKODING_WEB_PORT": "3191", "AYOKODING_WEB_FIXTURE": "parity"})
	if err != nil {
		return nil, err
	}
	d.base = "http://127.0.0.1:3191"
	if err := WaitReady(d.base+"/en", proc, readyPause); err != nil {
		proc.Stop()
		return nil, err
	}
	return proc.Stop, nil
}

// Corpus holds the canonical web behaviours, four levels above the suites.
func Corpus() []string {
	return []string{filepath.Join("..", "..", "..", "..", "specs", "apps", "ayokoding", "web", "behaviours")}
}

// Success is the godog status reported when every scenario passes.
const Success = 0
