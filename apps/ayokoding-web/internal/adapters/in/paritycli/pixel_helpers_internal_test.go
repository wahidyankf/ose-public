package paritycli

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"testing"
)

// The PNG builders the pixel-diff command tests feed through the host double; they mirror the ones beside the
// pixel-diff use case in internal/application/parity.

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
