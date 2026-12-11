package parity

import (
	"bytes"
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/png"
)

// ErrWidthMismatch reports two images of different widths. No pixel comparison
// can align columns that exist in only one image, so PixelDiff refuses them.
var ErrWidthMismatch = errors.New("images differ in width")

// Box is one differing region of a pixel diff: its top-left corner and size, in pixels.
type Box struct {
	X      int `json:"x"`
	Y      int `json:"y"`
	Width  int `json:"width"`
	Height int `json:"height"`
}

// PixelDiffReport is what `parity pixel-diff` prints: the share of differing
// pixels, the rows the taller image adds below the shorter one, and the
// bounding box of each connected differing region.
type PixelDiffReport struct {
	Ratio       float64 `json:"ratio"`
	ExtraHeight int     `json:"extraHeight"`
	Regions     []Box   `json:"regions"`
}

// PixelDiff compares two PNG images of the same width pixel by pixel. A pixel
// differs when any of its four channels differs by more than tolerance, in
// 8-bit steps. The rows both images share are compared; when one image is
// taller, its extra rows count as differing pixels and are reported as one
// full-width region below the shared rows. Regions are 4-connected runs of
// differing pixels in the shared rows, listed in the raster order of their
// first pixel.
func PixelDiff(a, b []byte, tolerance int) (PixelDiffReport, error) {
	first, err := png.Decode(bytes.NewReader(a))
	if err != nil {
		return PixelDiffReport{}, fmt.Errorf("first image: %w", err)
	}
	second, err := png.Decode(bytes.NewReader(b))
	if err != nil {
		return PixelDiffReport{}, fmt.Errorf("second image: %w", err)
	}
	firstSize, secondSize := first.Bounds().Size(), second.Bounds().Size()
	if firstSize.X != secondSize.X {
		return PixelDiffReport{}, fmt.Errorf("%w: %d and %d pixels", ErrWidthMismatch, firstSize.X, secondSize.X)
	}
	width := firstSize.X
	shared := min(firstSize.Y, secondSize.Y)
	extra := max(firstSize.Y, secondSize.Y) - shared
	differs := differingPixels(first, second, width, shared, tolerance)
	count := extra * width
	for _, d := range differs {
		if d {
			count++
		}
	}
	report := PixelDiffReport{
		Ratio:       float64(count) / float64(width*(shared+extra)),
		ExtraHeight: extra,
		Regions:     regions(differs, width, shared),
	}
	if extra > 0 {
		report.Regions = append(report.Regions, Box{X: 0, Y: shared, Width: width, Height: extra})
	}
	return report, nil
}

// differingPixels marks each pixel of the first width by height rows that the two
// images share, in raster order, when it differs beyond the tolerance.
func differingPixels(first, second image.Image, width, height, tolerance int) []bool {
	differs := make([]bool, width*height)
	for y := range height {
		for x := range width {
			p := first.At(first.Bounds().Min.X+x, first.Bounds().Min.Y+y)
			q := second.At(second.Bounds().Min.X+x, second.Bounds().Min.Y+y)
			differs[y*width+x] = pixelsDiffer(p, q, tolerance)
		}
	}
	return differs
}

// pixelsDiffer reports whether any channel of two pixels differs by more than tolerance in 8-bit steps.
func pixelsDiffer(p, q color.Color, tolerance int) bool {
	pr, pg, pb, pa := p.RGBA()
	qr, qg, qb, qa := q.RGBA()
	return channelDiffers(pr, qr, tolerance) ||
		channelDiffers(pg, qg, tolerance) ||
		channelDiffers(pb, qb, tolerance) ||
		channelDiffers(pa, qa, tolerance)
}

// channelDiffers compares two 16-bit channel values after reducing each to 8 bits.
func channelDiffers(p, q uint32, tolerance int) bool {
	const toEightBits = 8 // shift that keeps the top byte of a 16-bit channel
	d := int(p>>toEightBits) - int(q>>toEightBits)
	if d < 0 {
		d = -d
	}
	return d > tolerance
}

// regions returns the bounding box of each 4-connected run of differing pixels,
// in the raster order of each run's first pixel.
func regions(differs []bool, width, height int) []Box {
	seen := make([]bool, len(differs))
	boxes := []Box{}
	for start := range differs {
		if !differs[start] || seen[start] {
			continue
		}
		boxes = append(boxes, floodBox(differs, seen, start, width, height))
	}
	return boxes
}

// floodBox marks the 4-connected run of differing pixels that holds start as seen, and returns its bounding box.
func floodBox(differs, seen []bool, start, width, height int) Box {
	minX, minY := start%width, start/width
	maxX, maxY := minX, minY
	seen[start] = true
	stack := []int{start}
	for len(stack) > 0 {
		i := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		x, y := i%width, i/width
		minX, maxX = min(minX, x), max(maxX, x)
		minY, maxY = min(minY, y), max(maxY, y)
		for _, step := range [4][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}} {
			nx, ny := x+step[0], y+step[1]
			if nx < 0 || ny < 0 || nx >= width || ny >= height {
				continue
			}
			j := ny*width + nx
			if differs[j] && !seen[j] {
				seen[j] = true
				stack = append(stack, j)
			}
		}
	}
	return Box{X: minX, Y: minY, Width: maxX - minX + 1, Height: maxY - minY + 1}
}
