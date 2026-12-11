package bdd_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"io/fs"
	"slices"
	"strconv"
	"strings"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/paritycli"

	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// unitSitemap has three entries on the old origin, one of them a repeat.
const unitSitemap = `<urlset><url><loc>http://localhost:3101/en/browse</loc></url><url><loc>http://localhost:3101/en</loc></url><url><loc>http://localhost:3101/en</loc></url></urlset>`

const unitBase = "http://base.test"

// parityWorld is the state one scenario's steps share. Its host doubles answer
// from in-memory values, so the unit scope reads no disk and opens no socket.
type parityWorld struct {
	files    map[string]string
	replies  map[string]parity.Reply
	probed   []string
	stdout   bytes.Buffer
	stderr   bytes.Buffer
	code     int
	blockRun pixelRun
	noiseRun pixelRun
	tallRun  pixelRun
}

func registerParityToolsSteps(ctx *godog.ScenarioContext) {
	world := &parityWorld{files: map[string]string{}, replies: map[string]parity.Reply{}}
	ctx.Given(`^the old site's sitemap has three entries, one of them a repeat of another$`, world.sitemapHasAnEntryTwice)
	ctx.When(`^the URL inventory command runs over the sitemap$`, world.runInventory)
	ctx.Then(`^the inventory lists each page address once, in sorted order$`, world.inventoryListsEachPageOnceSorted)
	ctx.Step(`^no inventory entry names a host$`, world.inventoryNamesNoHost)
	ctx.Given(`^an inventory lists a page that answers 200 and a page that answers 404$`, world.inventoryListsTwoPages)
	ctx.When(`^the gap report runs against the base address$`, world.runGapReport)
	ctx.Then(`^the page that answers 200 is classified as passing$`, world.pageThatAnswers200Passes)
	ctx.Then(`^the page that answers 404 is classified as failing and grouped under its cause$`, world.pageThatAnswers404FailsWithCause)
	ctx.Step(`^no redirect is followed$`, world.eachURLWasProbedOnceAndNoRedirectFollowed)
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

// pixelRun is one pixel-diff run: its exit code and both output streams.
type pixelRun struct {
	code   int
	stdout string
	stderr string
}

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

// pixelPage encodes a 40 by 30 page, with each pixel set by paint, as PNG bytes.
func pixelPage(paint func(x, y int) color.RGBA) (string, error) {
	return pixelSized(40, 30, paint)
}

// pixelSized encodes a width by height page, with each pixel set by paint, as PNG bytes.
func pixelSized(width, height int, paint func(x, y int) color.RGBA) (string, error) {
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	for y := range height {
		for x := range width {
			img.SetRGBA(x, y, paint(x, y))
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return "", err
	}
	return buf.String(), nil
}

func (w *parityWorld) aPairWithOneBlockDiffering() error {
	before, err := pixelPage(func(int, int) color.RGBA { return pixelWhite() })
	if err != nil {
		return err
	}
	after, err := pixelPage(func(x, y int) color.RGBA {
		b := pixelBlockBox()
		if b.X <= x && x < b.X+b.Width && b.Y <= y && y < b.Y+b.Height {
			return pixelBlack()
		}
		return pixelWhite()
	})
	if err != nil {
		return err
	}
	w.files["/repo/block-a.png"] = before
	w.files["/repo/block-b.png"] = after
	return nil
}

func (w *parityWorld) aPairDifferingByNoise(maxDiff int) error {
	before, err := pixelPage(func(int, int) color.RGBA { return pixelWhite() })
	if err != nil {
		return err
	}
	noisy := uint8(255 - maxDiff) //nolint:gosec // maxDiff is a channel difference between 0 and 255
	after, err := pixelPage(func(x, y int) color.RGBA {
		if (x+y)%2 == 0 {
			return color.RGBA{noisy, noisy, noisy, 255}
		}
		return pixelWhite()
	})
	if err != nil {
		return err
	}
	w.files["/repo/noise-a.png"] = before
	w.files["/repo/noise-b.png"] = after
	return nil
}

func (w *parityWorld) comparesBothPairs(tolerance int) error {
	tol := strconv.Itoa(tolerance)
	w.blockRun = w.runPixelDiff("block-a.png", "block-b.png", tol)
	w.noiseRun = w.runPixelDiff("noise-a.png", "noise-b.png", tol)
	return nil
}

// runPixelDiff runs pixel-diff over two repository files with its own output buffers.
func (w *parityWorld) runPixelDiff(before, after, tolerance string) pixelRun {
	host := w.host()
	var stdout, stderr bytes.Buffer
	host.Stdout, host.Stderr = &stdout, &stderr
	code := paritycli.Run([]string{"pixel-diff", before, after, "--tolerance", tolerance}, host)
	return pixelRun{code: code, stdout: stdout.String(), stderr: stderr.String()}
}

// pixelRegions returns the regions one run printed, after it exited 0 with JSON output.
func pixelRegions(run pixelRun) ([]parity.Box, error) {
	if run.code != 0 {
		return nil, fmt.Errorf("pixel-diff exited %d: %s", run.code, run.stderr)
	}
	var report struct {
		Regions []parity.Box `json:"regions"`
	}
	if err := json.Unmarshal([]byte(run.stdout), &report); err != nil {
		return nil, fmt.Errorf("pixel-diff output is not JSON: %w: %s", err, run.stdout)
	}
	return report.Regions, nil
}

func (w *parityWorld) firstPairReportsTheBlock() error {
	regions, err := pixelRegions(w.blockRun)
	if err != nil {
		return err
	}
	want := []parity.Box{pixelBlockBox()}
	if !slices.Equal(regions, want) {
		return fmt.Errorf("block pair regions = %+v, want %+v", regions, want)
	}
	return nil
}

func (w *parityWorld) secondPairReportsNoRegion() error {
	regions, err := pixelRegions(w.noiseRun)
	if err != nil {
		return err
	}
	if len(regions) != 0 {
		return fmt.Errorf("noise pair regions = %+v, want none at the tolerance", regions)
	}
	return nil
}

// tallExtraRows is how many rows the taller image of the tall pair adds below the shared rows.
const tallExtraRows = 6

// tallSharedRows is the height of the shorter image of the tall pair, and so the rows both images share.
const tallSharedRows = 30

// pixelReport is the part of the pixel-diff JSON the tall-pair steps read.
type pixelReport struct {
	ExtraHeight int          `json:"extraHeight"`
	Regions     []parity.Box `json:"regions"`
}

func (w *parityWorld) aPairWhereTheSecondIsTaller() error {
	short, err := pixelSized(40, tallSharedRows, func(int, int) color.RGBA { return pixelWhite() })
	if err != nil {
		return err
	}
	tall, err := pixelSized(40, tallSharedRows+tallExtraRows, func(_, y int) color.RGBA {
		if y >= tallSharedRows {
			return pixelBlack()
		}
		return pixelWhite()
	})
	if err != nil {
		return err
	}
	w.files["/repo/tall-a.png"] = short
	w.files["/repo/tall-b.png"] = tall
	return nil
}

// sharedRowsAreIdentical checks the precondition of the tall pair: the rows both images share match pixel for pixel.
func (w *parityWorld) sharedRowsAreIdentical() error {
	first, err := decodePixelFile(w.files["/repo/tall-a.png"])
	if err != nil {
		return fmt.Errorf("first tall image: %w", err)
	}
	second, err := decodePixelFile(w.files["/repo/tall-b.png"])
	if err != nil {
		return fmt.Errorf("second tall image: %w", err)
	}
	for y := range tallSharedRows {
		for x := range 40 {
			if first.At(x, y) != second.At(x, y) {
				return fmt.Errorf("shared row %d differs at column %d", y, x)
			}
		}
	}
	return nil
}

func decodePixelFile(data string) (image.Image, error) {
	return png.Decode(strings.NewReader(data))
}

func (w *parityWorld) comparesTheTallPair() error {
	w.tallRun = w.runPixelDiff("tall-a.png", "tall-b.png", "0")
	return nil
}

// tallReport returns the report of the tall run, after it exited 0 with JSON output.
func (w *parityWorld) tallReport() (pixelReport, error) {
	if w.tallRun.code != 0 {
		return pixelReport{}, fmt.Errorf("pixel-diff exited %d: %s", w.tallRun.code, w.tallRun.stderr)
	}
	var report pixelReport
	if err := json.Unmarshal([]byte(w.tallRun.stdout), &report); err != nil {
		return pixelReport{}, fmt.Errorf("pixel-diff output is not JSON: %w: %s", err, w.tallRun.stdout)
	}
	return report, nil
}

func (w *parityWorld) noRegionInSharedRows() error {
	report, err := w.tallReport()
	if err != nil {
		return err
	}
	for _, box := range report.Regions {
		if box.Y < tallSharedRows {
			return fmt.Errorf("region %+v lies in the shared rows", box)
		}
	}
	return nil
}

func (w *parityWorld) extraHeightIsOneFullWidthRegion() error {
	report, err := w.tallReport()
	if err != nil {
		return err
	}
	want := []parity.Box{{X: 0, Y: tallSharedRows, Width: 40, Height: tallExtraRows}}
	if report.ExtraHeight != tallExtraRows || !slices.Equal(report.Regions, want) {
		return fmt.Errorf("extraHeight %d regions %+v, want %d and exactly %+v", report.ExtraHeight, report.Regions, tallExtraRows, want)
	}
	return nil
}

// host wires Run to the world's doubles. Every Sub call returns the same small
// route tree, and the working directory is the repository root marker's home.
func (w *parityWorld) host() paritycli.Host {
	return paritycli.Host{
		Working: "/repo",
		Sub: func(string) fs.FS {
			return fstest.MapFS{"repo-config.yml": {}, "[locale]/page.tsx": {}}
		},
		ReadFile: func(name string) ([]byte, error) {
			data, ok := w.files[name]
			if !ok {
				return nil, fs.ErrNotExist
			}
			return []byte(data), nil
		},
		WriteFile: func(string, []byte, fs.FileMode) error { return nil },
		Fetch: func(url string) (parity.Reply, error) {
			w.probed = append(w.probed, url)
			reply, ok := w.replies[url]
			if !ok {
				return parity.Reply{}, fmt.Errorf("no reply scripted for %s", url)
			}
			return reply, nil
		},
		Stdout: &w.stdout,
		Stderr: &w.stderr,
	}
}

func (w *parityWorld) sitemapHasAnEntryTwice() error {
	w.files["/repo/sitemap.xml"] = unitSitemap
	w.files["/repo/apps/ayokoding-web/internal/domain/redirect/testdata/www-redirects.json"] = "[]"
	return nil
}

func (w *parityWorld) runInventory() error {
	w.code = paritycli.Run([]string{"inventory", "--sitemap", "sitemap.xml", "--routes", "routes", "--source-revision", "fixture-rev"}, w.host())
	return nil
}

func (w *parityWorld) inventoryListsEachPageOnceSorted() error {
	if w.code != 0 {
		return fmt.Errorf("inventory exited %d: %s", w.code, w.stderr.String())
	}
	var inv parity.Inventory
	if err := json.Unmarshal(w.stdout.Bytes(), &inv); err != nil {
		return fmt.Errorf("inventory is not JSON: %w", err)
	}
	if !slices.IsSorted(inv.URLs) {
		return fmt.Errorf("urls are not sorted: %q", inv.URLs)
	}
	if deduped := slices.Compact(slices.Clone(inv.URLs)); len(deduped) != len(inv.URLs) {
		return fmt.Errorf("urls repeat an entry: %q", inv.URLs)
	}
	if !slices.Contains(inv.URLs, "/en") || !slices.Contains(inv.URLs, "/en/browse") {
		return fmt.Errorf("urls lack a sitemap page: %q", inv.URLs)
	}
	return nil
}

func (w *parityWorld) inventoryNamesNoHost() error {
	if strings.Contains(w.stdout.String(), "://") {
		return fmt.Errorf("inventory names a host: %s", w.stdout.String())
	}
	return nil
}

func (w *parityWorld) inventoryListsTwoPages() error {
	w.files["/repo/inventory.json"] = `{"sourceRevision":"fixture-rev","urls":["/en","/en/does-not-exist"],"redirects":[]}`
	w.replies[unitBase+"/en"] = parity.Reply{Status: 200}
	w.replies[unitBase+"/en/does-not-exist"] = parity.Reply{Status: 404}
	return nil
}

func (w *parityWorld) runGapReport() error {
	w.code = paritycli.Run([]string{"gap-report", "--inventory", "inventory.json", "--base-url", unitBase}, w.host())
	return nil
}

// rowFor returns the report row for one URL. A row is `| url | status | class | cause | unit |`.
func (w *parityWorld) rowFor(url string) (string, error) {
	if w.code != 0 {
		return "", fmt.Errorf("gap report exited %d: %s", w.code, w.stderr.String())
	}
	for line := range strings.SplitSeq(w.stdout.String(), "\n") {
		if strings.Contains(line, "| "+url+" |") {
			return line, nil
		}
	}
	return "", fmt.Errorf("report has no row for %s:\n%s", url, w.stdout.String())
}

func (w *parityWorld) pageThatAnswers200Passes() error {
	row, err := w.rowFor("/en")
	if err != nil {
		return err
	}
	if !strings.Contains(row, "| 200 | pass |") {
		return fmt.Errorf("200 page row = %q, want a passing 200", row)
	}
	return nil
}

func (w *parityWorld) pageThatAnswers404FailsWithCause() error {
	row, err := w.rowFor("/en/does-not-exist")
	if err != nil {
		return err
	}
	if !strings.Contains(row, "| 404 | fail | no tree route |") {
		return fmt.Errorf("404 page row = %q, want a failing 404 grouped under its cause", row)
	}
	return nil
}

func (w *parityWorld) eachURLWasProbedOnceAndNoRedirectFollowed() error {
	want := []string{unitBase + "/en", unitBase + "/en/does-not-exist"}
	if !slices.Equal(w.probed, want) {
		return fmt.Errorf("probes = %q, want each inventory URL once", w.probed)
	}
	return nil
}
