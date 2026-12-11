package parity

import (
	"bytes"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"slices"
	"strings"
	"testing"
)

func white() color.RGBA {
	return color.RGBA{255, 255, 255, 255}
}

// encodePNG encodes an image as PNG bytes, the form PixelDiff reads.
func encodePNG(t *testing.T, img image.Image) []byte {
	t.Helper()
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	return buf.Bytes()
}

// pageImage builds a width by height page, with each pixel set by paint.
func pageImage(width, height int, paint func(x, y int) color.RGBA) *image.RGBA {
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	for y := range height {
		for x := range width {
			img.SetRGBA(x, y, paint(x, y))
		}
	}
	return img
}

// solid paints every pixel the same colour.
func solid(c color.RGBA) func(x, y int) color.RGBA {
	return func(int, int) color.RGBA { return c }
}

func TestPixelDiffReportsTheBoxOfAChangedBlock(t *testing.T) {
	t.Parallel()
	const width, height = 40, 30
	base := encodePNG(t, pageImage(width, height, solid(white())))
	changed := encodePNG(t, pageImage(width, height, func(x, y int) color.RGBA {
		if x >= 5 && x < 15 && y >= 7 && y < 13 {
			return color.RGBA{0, 0, 0, 255}
		}
		return white()
	}))
	report, err := PixelDiff(base, changed, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	want := []Box{{X: 5, Y: 7, Width: 10, Height: 6}}
	if !slices.Equal(report.Regions, want) {
		t.Fatalf("regions = %+v, want %+v", report.Regions, want)
	}
	if report.Ratio != 60.0/1200.0 {
		t.Fatalf("ratio = %v, want 60 of 1200 pixels", report.Ratio)
	}
}

func TestPixelDiffFindsTheSameRegionWhicheverImageComesFirst(t *testing.T) {
	t.Parallel()
	const width, height = 40, 30
	base := encodePNG(t, pageImage(width, height, solid(white())))
	changed := encodePNG(t, pageImage(width, height, func(x, y int) color.RGBA {
		if x >= 5 && x < 15 && y >= 7 && y < 13 {
			return color.RGBA{0, 0, 0, 255}
		}
		return white()
	}))
	forward, err := PixelDiff(base, changed, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	backward, err := PixelDiff(changed, base, 8)
	if err != nil {
		t.Fatalf("PixelDiff reversed: %v", err)
	}
	if !slices.Equal(forward.Regions, backward.Regions) || forward.Ratio != backward.Ratio {
		t.Fatalf("forward %+v and reversed %+v differ", forward, backward)
	}
}

func TestPixelDiffIgnoresNoiseOfAtMostTheToleranceEvenWhenItCoversThePage(t *testing.T) {
	t.Parallel()
	const width, height = 40, 30
	base := encodePNG(t, pageImage(width, height, solid(white())))
	noisy := encodePNG(t, pageImage(width, height, func(x, y int) color.RGBA {
		if (x+y)%2 == 0 {
			return color.RGBA{252, 252, 252, 255}
		}
		return white()
	}))
	report, err := PixelDiff(base, noisy, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	if len(report.Regions) != 0 || report.Ratio != 0 {
		t.Fatalf("noise of 3 per channel reported regions %+v ratio %v, want none at tolerance 8", report.Regions, report.Ratio)
	}
}

func TestPixelDiffReportsADifferenceJustAboveTheTolerance(t *testing.T) {
	t.Parallel()
	const width, height = 4, 4
	base := encodePNG(t, pageImage(width, height, solid(white())))
	shifted := encodePNG(t, pageImage(width, height, solid(color.RGBA{246, 255, 255, 255})))
	report, err := PixelDiff(base, shifted, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	want := []Box{{X: 0, Y: 0, Width: width, Height: height}}
	if !slices.Equal(report.Regions, want) {
		t.Fatalf("a difference of 9 at tolerance 8 gave regions %+v, want %+v", report.Regions, want)
	}
}

func TestPixelDiffReportsEachSeparateRegionInRasterOrder(t *testing.T) {
	t.Parallel()
	const width, height = 20, 20
	base := encodePNG(t, pageImage(width, height, solid(white())))
	changed := encodePNG(t, pageImage(width, height, func(x, y int) color.RGBA {
		inFirst := x < 2 && y < 2
		inSecond := x >= 10 && x < 13 && y >= 10 && y < 13
		if inFirst || inSecond {
			return color.RGBA{0, 0, 0, 255}
		}
		return white()
	}))
	report, err := PixelDiff(base, changed, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	want := []Box{{X: 0, Y: 0, Width: 2, Height: 2}, {X: 10, Y: 10, Width: 3, Height: 3}}
	if !slices.Equal(report.Regions, want) {
		t.Fatalf("regions = %+v, want %+v", report.Regions, want)
	}
}

// reportJSON encodes a report the way `parity pixel-diff` prints it and decodes it back into named fields,
// so a test can check the JSON keys the README documents.
func reportJSON(t *testing.T, report PixelDiffReport) map[string]any {
	t.Helper()
	data, err := json.Marshal(report)
	if err != nil {
		t.Fatalf("marshal report: %v", err)
	}
	var fields map[string]any
	if err := json.Unmarshal(data, &fields); err != nil {
		t.Fatalf("unmarshal report: %v", err)
	}
	return fields
}

func TestPixelDiffComparesTheOverlapOfATallerImageAndReportsItsExtraHeight(t *testing.T) {
	t.Parallel()
	const width = 6
	short := encodePNG(t, pageImage(width, 4, solid(white())))
	tall := encodePNG(t, pageImage(width, 7, func(x, y int) color.RGBA {
		if x == 1 && y == 2 {
			return color.RGBA{0, 0, 0, 255}
		}
		return white()
	}))
	for name, pair := range map[string][2][]byte{"taller second": {short, tall}, "taller first": {tall, short}} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			report, err := PixelDiff(pair[0], pair[1], 8)
			if err != nil {
				t.Fatalf("PixelDiff: %v", err)
			}
			want := []Box{{X: 1, Y: 2, Width: 1, Height: 1}, {X: 0, Y: 4, Width: width, Height: 3}}
			if !slices.Equal(report.Regions, want) {
				t.Fatalf("regions = %+v, want the overlap change and the full-width extra rows %+v", report.Regions, want)
			}
			if got := reportJSON(t, report)["extraHeight"]; got != float64(3) {
				t.Fatalf("extraHeight = %v, want 3", got)
			}
			if wantRatio := float64(1+3*width) / float64(width*7); report.Ratio != wantRatio {
				t.Fatalf("ratio = %v, want the overlap pixel and the extra rows of 7 rows, %v", report.Ratio, wantRatio)
			}
		})
	}
}

func TestPixelDiffReportsNoExtraHeightForImagesOfTheSameHeight(t *testing.T) {
	t.Parallel()
	a := encodePNG(t, pageImage(4, 4, solid(white())))
	b := encodePNG(t, pageImage(4, 4, solid(white())))
	report, err := PixelDiff(a, b, 8)
	if err != nil {
		t.Fatalf("PixelDiff: %v", err)
	}
	if got := reportJSON(t, report)["extraHeight"]; got != float64(0) {
		t.Fatalf("extraHeight = %v, want 0 for images of the same height", got)
	}
}

func TestPixelDiffRefusesImagesOfDifferentWidths(t *testing.T) {
	t.Parallel()
	a := encodePNG(t, pageImage(4, 4, solid(white())))
	b := encodePNG(t, pageImage(5, 4, solid(white())))
	_, err := PixelDiff(a, b, 8)
	if err == nil {
		t.Fatal("PixelDiff compared images of different widths without an error")
	}
	if !strings.Contains(err.Error(), "width") {
		t.Fatalf("error %q does not name the width mismatch", err)
	}
}

func TestPixelDiffRefusesBytesThatAreNotPNG(t *testing.T) {
	t.Parallel()
	good := encodePNG(t, pageImage(4, 4, solid(white())))
	if _, err := PixelDiff([]byte("not a png"), good, 8); err == nil {
		t.Fatal("PixelDiff accepted input that is not a PNG")
	}
	if _, err := PixelDiff(good, []byte("not a png"), 8); err == nil {
		t.Fatal("PixelDiff accepted a second input that is not a PNG")
	}
}
