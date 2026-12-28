//go:build e2e

// Package e2e runs the parity CLI as the built process. Each test builds ./cmd/parity into a temporary directory, runs
// that file, and asserts the real stdout, stderr, and exit status. It proves the binary the release ships, not
// paritycli.Run called in process. The process and file work sits in the glue, the one place that touches the process.
package e2e_test

import (
	"bytes"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/tests/internal/glue"
)

// moduleRoot is the ayokoding-www module root, relative to this test package in tests/e2e.
const moduleRoot = "../.."

// exitUsage is the exit status the CLI returns for a command line it cannot use.
const exitUsage = 2

// repoConfig is the marker file the CLI walks up to when it resolves relative paths.
const repoConfig = "schema: test\n"

// pngOf encodes a flat 4x4 square of one colour as a PNG file.
func pngOf(t *testing.T, fill color.Color) []byte {
	t.Helper()
	canvas := image.NewRGBA(image.Rect(0, 0, 4, 4))
	for y := range 4 {
		for x := range 4 {
			canvas.Set(x, y, fill)
		}
	}
	var encoded bytes.Buffer
	if err := png.Encode(&encoded, canvas); err != nil {
		t.Fatal(err)
	}
	return encoded.Bytes()
}

// TestParityPixelDiffSucceedsOnIdenticalImages runs the built binary on two identical images and asserts the JSON
// report says there is no difference and the process exits 0.
func TestParityPixelDiffSucceedsOnIdenticalImages(t *testing.T) {
	t.Parallel()
	binary := glue.BuildCLI(t, moduleRoot, "./cmd/parity")
	red := color.RGBA{R: 200, G: 30, B: 30, A: 255}
	root := glue.StageDir(t, map[string][]byte{
		"repo-config.yml": []byte(repoConfig),
		"first.png":       pngOf(t, red),
		"second.png":      pngOf(t, red),
	})

	stdout, stderr, code := glue.RunCLI(t, binary, root, "pixel-diff", "first.png", "second.png")

	if code != 0 {
		t.Fatalf("exit status = %d, want 0; stderr: %s", code, stderr)
	}
	var report struct {
		Ratio       float64 `json:"ratio"`
		ExtraHeight int     `json:"extraHeight"`
	}
	if err := json.Unmarshal([]byte(stdout), &report); err != nil {
		t.Fatalf("stdout is not the JSON report: %v\n%s", err, stdout)
	}
	if report.Ratio != 0 || report.ExtraHeight != 0 {
		t.Fatalf("report = %+v, want no difference for identical images", report)
	}
}

// TestParityPixelDiffRefusesOneImage runs the built binary with one image path and asserts it exits with the usage
// status and names the two paths it needs on stderr.
func TestParityPixelDiffRefusesOneImage(t *testing.T) {
	t.Parallel()
	binary := glue.BuildCLI(t, moduleRoot, "./cmd/parity")
	root := glue.StageDir(t, map[string][]byte{
		"repo-config.yml": []byte(repoConfig),
		"first.png":       pngOf(t, color.Black),
	})

	stdout, stderr, code := glue.RunCLI(t, binary, root, "pixel-diff", "first.png")

	if code != exitUsage {
		t.Fatalf("exit status = %d, want %d; stdout: %s", code, exitUsage, stdout)
	}
	if !strings.Contains(stderr, "two image paths") {
		t.Fatalf("stderr = %q, want the two-image-paths diagnostic", stderr)
	}
}

// TestParityPixelDiffFailsOnMissingImage runs the built binary on an image that is not there and asserts a non-zero
// exit with the parity diagnostic on stderr and no report on stdout.
func TestParityPixelDiffFailsOnMissingImage(t *testing.T) {
	t.Parallel()
	binary := glue.BuildCLI(t, moduleRoot, "./cmd/parity")
	root := glue.StageDir(t, map[string][]byte{
		"repo-config.yml": []byte(repoConfig),
		"first.png":       pngOf(t, color.Black),
	})

	stdout, stderr, code := glue.RunCLI(t, binary, root, "pixel-diff", "first.png", "absent.png")

	if code == 0 {
		t.Fatalf("exit status = 0, want a failure for a missing image; stdout: %s", stdout)
	}
	if !strings.HasPrefix(stderr, "parity:") {
		t.Fatalf("stderr = %q, want the parity diagnostic", stderr)
	}
	if stdout != "" {
		t.Fatalf("stdout = %q, want no report", stdout)
	}
}
