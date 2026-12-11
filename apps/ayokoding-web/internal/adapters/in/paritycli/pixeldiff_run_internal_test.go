package paritycli

import (
	"encoding/json"
	"image/color"
	"io/fs"
	"slices"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// pixelFiles holds a block pair, the first image changed by a 12 by 9 block, at the repository root.
func pixelFiles(t *testing.T) map[string]string {
	t.Helper()
	before := encodePNG(t, pageImage(40, 30, solid(white())))
	after := encodePNG(t, pageImage(40, 30, func(x, y int) color.RGBA {
		if x >= 8 && x < 20 && y >= 6 && y < 15 {
			return color.RGBA{0, 0, 0, 255}
		}
		return white()
	}))
	return map[string]string{
		"/repo/before.png": string(before),
		"/repo/after.png":  string(after),
	}
}

func TestRunPixelDiffPrintsTheRegionAsJSON(t *testing.T) {
	t.Parallel()
	host, stdout, stderr, _ := fakeHost(pixelFiles(t), nil)
	code := Run([]string{"pixel-diff", "before.png", "after.png", "--tolerance", "8"}, host)
	if code != 0 {
		t.Fatalf("exit %d, stderr %q", code, stderr.String())
	}
	var report parity.PixelDiffReport
	if err := json.Unmarshal(stdout.Bytes(), &report); err != nil {
		t.Fatalf("output is not JSON: %v: %s", err, stdout.String())
	}
	want := []parity.Box{{X: 8, Y: 6, Width: 12, Height: 9}}
	if !slices.Equal(report.Regions, want) {
		t.Fatalf("regions = %+v, want %+v", report.Regions, want)
	}
}

func TestRunPixelDiffAcceptsFlagsBeforeTheImages(t *testing.T) {
	t.Parallel()
	host, _, stderr, _ := fakeHost(pixelFiles(t), nil)
	if code := Run([]string{"pixel-diff", "--tolerance", "8", "before.png", "after.png"}, host); code != 0 {
		t.Fatalf("exit %d, stderr %q", code, stderr.String())
	}
}

func TestRunPixelDiffExitsTwoForAUsageError(t *testing.T) {
	t.Parallel()
	tests := map[string][]string{
		"one image":          {"pixel-diff", "before.png"},
		"three images":       {"pixel-diff", "before.png", "after.png", "extra.png"},
		"tolerance too high": {"pixel-diff", "before.png", "after.png", "--tolerance", "256"},
		"tolerance negative": {"pixel-diff", "before.png", "after.png", "--tolerance", "-1"},
		"unknown flag":       {"pixel-diff", "before.png", "after.png", "--bogus"},
	}
	for name, args := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			host, _, stderr, _ := fakeHost(pixelFiles(t), nil)
			if code := Run(args, host); code != 2 {
				t.Fatalf("exit %d, want 2; stderr %q", code, stderr.String())
			}
		})
	}
}

func TestRunPixelDiffHelpExitsZero(t *testing.T) {
	t.Parallel()
	host := newFakeRig(pixelFiles(t), nil).host
	if code := Run([]string{"pixel-diff", "-h"}, host); code != 0 {
		t.Fatalf("exit %d for -h, want 0", code)
	}
}

func TestRunPixelDiffExitsOneForAnUnreadableImage(t *testing.T) {
	t.Parallel()
	host, _, stderr, _ := fakeHost(pixelFiles(t), nil)
	if code := Run([]string{"pixel-diff", "missing.png", "after.png", "--tolerance", "8"}, host); code != 1 {
		t.Fatalf("exit %d, want 1; stderr %q", code, stderr.String())
	}
}

func TestRunPixelDiffExitsOneForAnUnreadableSecondImage(t *testing.T) {
	t.Parallel()
	host, _, stderr, _ := fakeHost(pixelFiles(t), nil)
	if code := Run([]string{"pixel-diff", "before.png", "missing.png"}, host); code != 1 {
		t.Fatalf("exit %d, want 1; stderr %q", code, stderr.String())
	}
}

func TestRunPixelDiffExitsOneForAnImageThatIsNotPNG(t *testing.T) {
	t.Parallel()
	files := pixelFiles(t)
	files["/repo/before.png"] = "not a png"
	host, _, stderr, _ := fakeHost(files, nil)
	if code := Run([]string{"pixel-diff", "before.png", "after.png"}, host); code != 1 {
		t.Fatalf("exit %d, want 1; stderr %q", code, stderr.String())
	}
}

func TestRunPixelDiffExitsOneWhenTheReportCannotBeWritten(t *testing.T) {
	t.Parallel()
	host := newFakeRig(pixelFiles(t), nil).host
	host.Stdout = failingWriter{}
	if code := Run([]string{"pixel-diff", "before.png", "after.png"}, host); code != 1 {
		t.Fatalf("exit %d, want 1 when stdout refuses the report", code)
	}
}

func TestRunPixelDiffExitsOneOutsideARepository(t *testing.T) {
	t.Parallel()
	host := newFakeRig(pixelFiles(t), nil).host
	host.Sub = func(string) fs.FS { return fstest.MapFS{} }
	if code := Run([]string{"pixel-diff", "before.png", "after.png"}, host); code != 1 {
		t.Fatalf("exit %d, want 1 with no repository root", code)
	}
}

func TestRunPixelDiffExitsTwoForImagesOfDifferentWidths(t *testing.T) {
	t.Parallel()
	files := map[string]string{
		"/repo/wide.png":   string(encodePNG(t, pageImage(41, 30, solid(white())))),
		"/repo/before.png": pixelFiles(t)["/repo/before.png"],
	}
	host, _, stderr, _ := fakeHost(files, nil)
	if code := Run([]string{"pixel-diff", "before.png", "wide.png"}, host); code != 2 {
		t.Fatalf("exit %d, want 2 for images of different widths; stderr %q", code, stderr.String())
	}
	if !strings.Contains(stderr.String(), "width") {
		t.Fatalf("stderr %q does not name the width mismatch", stderr.String())
	}
}

func TestRunPixelDiffPrintsTheExtraHeightOfATallerImage(t *testing.T) {
	t.Parallel()
	files := map[string]string{
		"/repo/short.png": string(encodePNG(t, pageImage(40, 30, solid(white())))),
		"/repo/tall.png":  string(encodePNG(t, pageImage(40, 36, solid(white())))),
	}
	host, stdout, stderr, _ := fakeHost(files, nil)
	if code := Run([]string{"pixel-diff", "short.png", "tall.png"}, host); code != 0 {
		t.Fatalf("exit %d, stderr %q", code, stderr.String())
	}
	var report struct {
		ExtraHeight int          `json:"extraHeight"`
		Regions     []parity.Box `json:"regions"`
	}
	if err := json.Unmarshal(stdout.Bytes(), &report); err != nil {
		t.Fatalf("output is not JSON: %v: %s", err, stdout.String())
	}
	want := []parity.Box{{X: 0, Y: 30, Width: 40, Height: 6}}
	if report.ExtraHeight != 6 || !slices.Equal(report.Regions, want) {
		t.Fatalf("extraHeight %d regions %+v, want 6 and %+v", report.ExtraHeight, report.Regions, want)
	}
}
