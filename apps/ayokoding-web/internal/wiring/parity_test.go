package wiring

import (
	"errors"
	"testing"
)

func TestParityHostWiresEveryField(t *testing.T) {
	h := ParityHost()
	if h.Working == "" || h.Sub == nil || h.ReadFile == nil || h.WriteFile == nil || h.Fetch == nil || h.Stdout == nil || h.Stderr == nil {
		t.Fatalf("ParityHost leaves a field unwired: %+v", h)
	}
}

// TestParityHostFailsLoudlyWithoutAWorkingDirectory proves the host refuses to wire a root it cannot resolve, rather
// than reporting a misleading repository error later.
func TestParityHostFailsLoudlyWithoutAWorkingDirectory(t *testing.T) {
	defer func() {
		if recover() == nil {
			t.Fatal("parityHost without a working directory must panic")
		}
	}()
	parityHost(func() (string, error) { return "", errors.New("working directory removed") })
}
