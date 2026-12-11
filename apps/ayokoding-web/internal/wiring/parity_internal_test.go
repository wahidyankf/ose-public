package wiring

import (
	"errors"
	"testing"
)

func TestParityHostWiresEveryField(t *testing.T) {
	t.Parallel()
	h := ParityHost()
	if h.Working == "" || h.Sub == nil || h.ReadFile == nil || h.WriteFile == nil || h.Fetch == nil || h.Stdout == nil || h.Stderr == nil {
		t.Fatalf("ParityHost leaves a field unwired: %+v", h)
	}
}

// TestParityHostFailsLoudlyWithoutAWorkingDirectory proves the host refuses to wire a root it cannot resolve, rather
// than reporting a misleading repository error later.
func TestParityHostFailsLoudlyWithoutAWorkingDirectory(t *testing.T) {
	t.Parallel()
	if !didPanic(func() { parityHost(func() (string, error) { return "", errors.New("working directory removed") }) }) {
		t.Fatal("parityHost without a working directory must panic")
	}
}

// didPanic reports whether run panicked. The recover sits in its own frame, so a parallel test needs no defer.
func didPanic(run func()) bool {
	panicked := true
	func() {
		defer func() { _ = recover() }()
		run()
		panicked = false
	}()
	return panicked
}
