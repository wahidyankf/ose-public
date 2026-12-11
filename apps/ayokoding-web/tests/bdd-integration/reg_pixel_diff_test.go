package bddintegration_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/paritycli"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// The pixel-diff pairs are encoded at test time into the scenario's temporary
// directory with image and image/png, so the repository holds no image files.

// pixelBlockBox is the changed block of the block pair, in a 40 by 30 page.
func pixelBlockBox() parity.Box {
	return parity.Box{X: 8, Y: 6, Width: 12, Height: 9}
}

func pixelWhite() color.RGBA {
	return color.RGBA{255, 255, 255, 255}
}

func pixelBlack() color.RGBA {
	return color.RGBA{0, 0, 0, 255}
}

const (
	// pixelSharedRows is the height of the shorter image of the tall pair.
	pixelSharedRows = 30
	// pixelExtraRows is how many rows the taller image of the tall pair adds below the shared rows.
	pixelExtraRows = 6
)

// pixelDiffReport is the part of the pixel-diff JSON the steps read.
type pixelDiffReport struct {
	ExtraHeight int          `json:"extraHeight"`
	Regions     []parity.Box `json:"regions"`
}

// pixelRunResult is one pixel-diff run: its exit code and both output streams.
type pixelRunResult struct {
	code   int
	stdout string
	stderr string
}

// pixelDiffIntegration is the state one scenario's steps share. Its images live in
// the scenario's temporary directory, and each run uses the operating-system host.
type pixelDiffIntegration struct {
	t        *testing.T
	dir      string
	blockRun pixelRunResult
	noiseRun pixelRunResult
	tallRun  pixelRunResult
}

func registerPixelDiffSteps(t *testing.T, ctx *godog.ScenarioContext) {
	t.Helper()
	world := &pixelDiffIntegration{t: t, dir: t.TempDir()}
	ctx.Given(`^a pair of screenshots in which one block differs$`, world.aPairWithOneBlockDiffering)
	ctx.Given(`^a second pair of screenshots in which the pixels differ by at most (\d+) per channel$`, world.aPairDifferingByNoise)
	ctx.When(`^the pixel diff command compares both pairs at a tolerance of (\d+)$`, world.comparesBothPairs)
	ctx.Then(`^the first pair reports the bounding box of the differing block$`, world.firstPairReportsTheBlock)
	ctx.Then(`^the second pair reports no differing region$`, world.secondPairReportsNoRegion)
	ctx.Given(`^a pair of screenshots in which the second image is taller than the first by some rows$`, world.aPairWhereTheSecondIsTaller)
	ctx.Given(`^the rows the two images share are identical$`, world.sharedRowsAreIdentical)
	ctx.When(`^the pixel diff command compares the pair$`, world.comparesTheTallPair)
	ctx.Then(`^no differing region lies in the rows the two images share$`, world.noRegionInSharedRows)
	ctx.Then(`^the extra height of the taller image is reported as one full-width region$`, world.extraHeightIsOneFullWidthRegion)
}

// writePage encodes a width by height page, with each pixel set by paint, as a PNG file in the scenario directory.
// pixelPageWidth is the width of every page the scenarios write.
const pixelPageWidth = 40

func (w *pixelDiffIntegration) writePage(name string, height int, paint func(x, y int) color.RGBA) error {
	width := pixelPageWidth
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	for y := range height {
		for x := range width {
			img.SetRGBA(x, y, paint(x, y))
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(w.dir, name), buf.Bytes(), 0o644)
}

func (w *pixelDiffIntegration) aPairWithOneBlockDiffering() error {
	if err := w.writePage("block-a.png", 30, func(int, int) color.RGBA { return pixelWhite() }); err != nil {
		return err
	}
	return w.writePage("block-b.png", 30, func(x, y int) color.RGBA {
		b := pixelBlockBox()
		if b.X <= x && x < b.X+b.Width && b.Y <= y && y < b.Y+b.Height {
			return pixelBlack()
		}
		return pixelWhite()
	})
}

func (w *pixelDiffIntegration) aPairDifferingByNoise(maxDiff string) error {
	limit, err := strconv.Atoi(maxDiff)
	if err != nil {
		return err
	}
	if err := w.writePage("noise-a.png", 30, func(int, int) color.RGBA { return pixelWhite() }); err != nil {
		return err
	}
	noisy := uint8(255 - limit) //nolint:gosec // n is a channel difference between 0 and 255
	return w.writePage("noise-b.png", 30, func(x, y int) color.RGBA {
		if (x+y)%2 == 0 {
			return color.RGBA{noisy, noisy, noisy, 255}
		}
		return pixelWhite()
	})
}

func (w *pixelDiffIntegration) comparesBothPairs(tolerance string) error {
	w.blockRun = w.run("block-a.png", "block-b.png", tolerance)
	w.noiseRun = w.run("noise-a.png", "noise-b.png", tolerance)
	return nil
}

func (w *pixelDiffIntegration) aPairWhereTheSecondIsTaller() error {
	if err := w.writePage("tall-a.png", pixelSharedRows, func(int, int) color.RGBA { return pixelWhite() }); err != nil {
		return err
	}
	return w.writePage("tall-b.png", pixelSharedRows+pixelExtraRows, func(_, y int) color.RGBA {
		if y >= pixelSharedRows {
			return pixelBlack()
		}
		return pixelWhite()
	})
}

// sharedRowsAreIdentical checks the precondition of the tall pair: the rows both images share match pixel for pixel.
func (w *pixelDiffIntegration) sharedRowsAreIdentical() error {
	first, err := w.decode("tall-a.png")
	if err != nil {
		return err
	}
	second, err := w.decode("tall-b.png")
	if err != nil {
		return err
	}
	for y := range pixelSharedRows {
		for x := range 40 {
			if first.At(x, y) != second.At(x, y) {
				return fmt.Errorf("shared row %d differs at column %d", y, x)
			}
		}
	}
	return nil
}

func (w *pixelDiffIntegration) decode(name string) (image.Image, error) {
	data, err := os.ReadFile(filepath.Join(w.dir, name))
	if err != nil {
		return nil, err
	}
	return png.Decode(bytes.NewReader(data))
}

func (w *pixelDiffIntegration) comparesTheTallPair() error {
	w.tallRun = w.run("tall-a.png", "tall-b.png", "0")
	return nil
}

// run runs pixel-diff over two files of the scenario directory with the operating-system host.
func (w *pixelDiffIntegration) run(before, after, tolerance string) pixelRunResult {
	host := wiring.ParityHost()
	var stdout, stderr bytes.Buffer
	host.Stdout, host.Stderr = &stdout, &stderr
	code := paritycli.Run([]string{
		"pixel-diff",
		filepath.Join(w.dir, before),
		filepath.Join(w.dir, after),
		"--tolerance", tolerance,
	}, host)
	return pixelRunResult{code: code, stdout: stdout.String(), stderr: stderr.String()}
}

// reportOf returns the report of one run, after it exited 0 with JSON output.
func reportOf(run pixelRunResult) (pixelDiffReport, error) {
	if run.code != 0 {
		return pixelDiffReport{}, fmt.Errorf("pixel-diff exited %d: %s", run.code, run.stderr)
	}
	var report pixelDiffReport
	if err := json.Unmarshal([]byte(run.stdout), &report); err != nil {
		return pixelDiffReport{}, fmt.Errorf("pixel-diff output is not JSON: %w: %s", err, run.stdout)
	}
	return report, nil
}

func (w *pixelDiffIntegration) firstPairReportsTheBlock() error {
	report, err := reportOf(w.blockRun)
	if err != nil {
		return err
	}
	want := []parity.Box{pixelBlockBox()}
	if !slices.Equal(report.Regions, want) {
		return fmt.Errorf("block pair regions = %+v, want %+v", report.Regions, want)
	}
	return nil
}

func (w *pixelDiffIntegration) secondPairReportsNoRegion() error {
	report, err := reportOf(w.noiseRun)
	if err != nil {
		return err
	}
	if len(report.Regions) != 0 {
		return fmt.Errorf("noise pair regions = %+v, want none at the tolerance", report.Regions)
	}
	return nil
}

func (w *pixelDiffIntegration) noRegionInSharedRows() error {
	report, err := reportOf(w.tallRun)
	if err != nil {
		return err
	}
	for _, box := range report.Regions {
		if box.Y < pixelSharedRows {
			return fmt.Errorf("region %+v lies in the shared rows", box)
		}
	}
	return nil
}

func (w *pixelDiffIntegration) extraHeightIsOneFullWidthRegion() error {
	report, err := reportOf(w.tallRun)
	if err != nil {
		return err
	}
	want := []parity.Box{{X: 0, Y: pixelSharedRows, Width: 40, Height: pixelExtraRows}}
	if report.ExtraHeight != pixelExtraRows || !slices.Equal(report.Regions, want) {
		return fmt.Errorf("extraHeight %d regions %+v, want %d and exactly %+v", report.ExtraHeight, report.Regions, pixelExtraRows, want)
	}
	return nil
}
