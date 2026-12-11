// Package paritycli is the inbound adapter of the owner's parity tooling, run through cmd/parity.
// It parses the inventory, gap-report, and pixel-diff subcommands and drives the parity checks.
// Every file and network read goes through a Host, so the commands run over in-memory doubles in
// unit tests.
package paritycli

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"path/filepath"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

const (
	// exitUsage is the exit status for a command line the tool cannot use.
	exitUsage = 2
	// outputFileMode is the permission each written report file gets: readable by all, writable by the owner.
	outputFileMode = 0o644
)

// Host is the process surface Run touches: the working directory, read-only
// trees, file reads and writes, one HTTP probe, and the two output streams.
// The composition root wires the operating system; unit tests supply doubles.
type Host struct {
	Working   string
	Sub       func(dir string) fs.FS
	ReadFile  func(name string) ([]byte, error)
	WriteFile func(name string, data []byte, perm fs.FileMode) error
	Fetch     func(url string) (parity.Reply, error)
	Stdout    io.Writer
	Stderr    io.Writer
}

const usage = `usage: parity <inventory|gap-report|pixel-diff> [flags]
  inventory   --sitemap FILE --source-revision REV --routes DIR [--export FILE] [--out FILE]
  gap-report  --inventory FILE --base-url URL
  pixel-diff  A.png B.png [--tolerance 0-255]`

// Run executes one subcommand and returns the process exit code. It is the
// whole behaviour of cmd/parity, so the godog suites can drive it with doubles.
// Usage errors exit 2; unreadable or malformed input exits 1.
func Run(args []string, process Host) int {
	if len(args) == 0 {
		diagnosef(process.Stderr, "%s\n", usage)
		return exitUsage
	}
	switch args[0] {
	case "inventory":
		return runInventory(args[1:], process)
	case "gap-report":
		return runGapReport(args[1:], process)
	case "pixel-diff":
		return runPixelDiff(args[1:], process)
	default:
		diagnosef(process.Stderr, "parity: unknown subcommand %q\n%s\n", args[0], usage)
		return exitUsage
	}
}

func runInventory(args []string, process Host) int {
	flags := flag.NewFlagSet("inventory", flag.ContinueOnError)
	flags.SetOutput(process.Stderr)
	sitemap := flags.String("sitemap", "", "the old site's saved /sitemap.xml (required)")
	revision := flags.String("source-revision", "", "the old app's git revision recorded in the inventory (required)")
	routes := flags.String("routes", "", "the old app's route tree (required)")
	export := flags.String("export", "apps/ayokoding-web/internal/domain/redirect/testdata/www-redirects.json", "the committed redirect export")
	out := flags.String("out", "", "write the inventory to this file instead of stdout")
	if err := flags.Parse(args); err != nil {
		return usageExit(err)
	}
	if *sitemap == "" || *revision == "" || *routes == "" {
		diagnosef(process.Stderr, "%s\n", "parity inventory: --sitemap, --source-revision and --routes are required")
		flags.Usage()
		return exitUsage
	}
	root, err := repoRoot(process)
	if err != nil {
		return reportError(process, err)
	}
	inputs, err := readInventoryInputs(process, root, *sitemap, *export)
	if err != nil {
		return reportError(process, err)
	}
	patterns, err := expandRoutes(process, root, *routes)
	if err != nil {
		return reportError(process, err)
	}
	inventory, err := parity.BuildInventory(inputs.sitemap, inputs.export, patterns, *revision)
	if err != nil {
		return reportError(process, err)
	}
	if err := emitInventory(process, root, *out, encodeInventory(inventory)); err != nil {
		return reportError(process, err)
	}
	return 0
}

// inventoryInputs holds the two files the inventory is built from.
type inventoryInputs struct {
	sitemap []byte
	export  []byte
}

// readInventoryInputs reads the saved sitemap and the committed redirect export.
func readInventoryInputs(process Host, root, sitemap, export string) (inventoryInputs, error) {
	sitemapData, err := process.ReadFile(resolve(root, sitemap))
	if err != nil {
		return inventoryInputs{}, err
	}
	exportData, err := process.ReadFile(resolve(root, export))
	if err != nil {
		return inventoryInputs{}, err
	}
	return inventoryInputs{sitemap: sitemapData, export: exportData}, nil
}

// expandRoutes lists the route patterns of the earlier TypeScript site's route tree.
func expandRoutes(process Host, root, routes string) ([]string, error) {
	return parity.RoutePatterns(process.Sub(resolve(root, routes)))
}

// encodeInventory renders the inventory as indented JSON with a final newline.
// Inventory holds only strings and integers, so MarshalIndent cannot fail and its error is discarded.
func encodeInventory(inventory parity.Inventory) []byte {
	data, _ := json.MarshalIndent(inventory, "", "  ") //nolint:errcheck,errchkjson // Inventory holds only strings and integers, so MarshalIndent cannot fail
	return append(data, '\n')
}

// emitInventory writes the encoded inventory to stdout, or to the out file
// resolved against the repository root.
func emitInventory(process Host, root, out string, data []byte) error {
	if out == "" {
		_, err := process.Stdout.Write(data)
		return err //nolint:wrapcheck // the CLI prints this error verbatim after "parity: ", as it did before the refactor
	}
	return process.WriteFile(resolve(root, out), data, outputFileMode)
}

func runGapReport(args []string, process Host) int {
	flags := flag.NewFlagSet("gap-report", flag.ContinueOnError)
	flags.SetOutput(process.Stderr)
	inventoryFile := flags.String("inventory", "", "the committed inventory file (required)")
	baseURL := flags.String("base-url", "", "the origin of the new app, for example http://127.0.0.1:3102 (required)")
	if err := flags.Parse(args); err != nil {
		return usageExit(err)
	}
	if *inventoryFile == "" || *baseURL == "" {
		diagnosef(process.Stderr, "%s\n", "parity gap-report: --inventory and --base-url are required")
		flags.Usage()
		return exitUsage
	}
	root, err := repoRoot(process)
	if err != nil {
		return reportError(process, err)
	}
	data, err := process.ReadFile(resolve(root, *inventoryFile))
	if err != nil {
		return reportError(process, err)
	}
	inventory, err := parity.ParseInventory(data)
	if err != nil {
		return reportError(process, fmt.Errorf("%s: %w", *inventoryFile, err))
	}
	results, err := parity.GapReport(inventory, strings.TrimSuffix(*baseURL, "/"), process.Fetch)
	if err != nil {
		return reportError(process, err)
	}
	if _, err := io.WriteString(process.Stdout, parity.RenderGapReport(results)); err != nil {
		return reportError(process, err)
	}
	return 0
}

// runPixelDiff compares two PNG files from the repository and prints the JSON report.
// The documented form names the two images first, so flags are parsed again after each image.
func runPixelDiff(args []string, process Host) int {
	flags := flag.NewFlagSet("pixel-diff", flag.ContinueOnError)
	flags.SetOutput(process.Stderr)
	tolerance := flags.Int("tolerance", 0, "the largest per-channel difference, 0 to 255, that still counts as the same pixel")
	images, err := pixelDiffImages(flags, args)
	if err != nil {
		return usageExit(err)
	}
	if len(images) != 2 || *tolerance < 0 || *tolerance > 255 {
		diagnosef(process.Stderr, "%s\n", "parity pixel-diff: two image paths and --tolerance 0 to 255 are required")
		flags.Usage()
		return exitUsage
	}
	first, second, err := readImagePair(process, images)
	if err != nil {
		return reportError(process, err)
	}
	report, err := parity.PixelDiff(first, second, *tolerance)
	if errors.Is(err, parity.ErrWidthMismatch) {
		diagnosef(process.Stderr, "parity pixel-diff: %v\n", err)
		return exitUsage
	}
	if err != nil {
		return reportError(process, err)
	}
	encoder := json.NewEncoder(process.Stdout)
	encoder.SetIndent("", "  ")
	if err := encoder.Encode(report); err != nil {
		return reportError(process, err)
	}
	return 0
}

// pixelDiffImages parses the flags around each image path, and returns the image paths in order.
func pixelDiffImages(flags *flag.FlagSet, args []string) ([]string, error) {
	var images []string
	for {
		if err := flags.Parse(args); err != nil {
			return nil, err //nolint:wrapcheck // the flag package has already printed the problem; usageExit reads it as is
		}
		if flags.NArg() == 0 {
			return images, nil
		}
		images = append(images, flags.Arg(0))
		args = flags.Args()[1:]
	}
}

// readImagePair reads the two images from the repository.
func readImagePair(process Host, images []string) ([]byte, []byte, error) {
	root, err := repoRoot(process)
	if err != nil {
		return nil, nil, err
	}
	first, err := process.ReadFile(resolve(root, images[0]))
	if err != nil {
		return nil, nil, err
	}
	second, err := process.ReadFile(resolve(root, images[1]))
	if err != nil {
		return nil, nil, err
	}
	return first, second, nil
}

// usageExit maps a flag-parsing failure to its exit code. The flag package has
// already printed the problem, and -h is a successful request for help.
func usageExit(err error) int {
	if errors.Is(err, flag.ErrHelp) {
		return 0
	}
	return exitUsage
}

func reportError(process Host, err error) int {
	diagnosef(process.Stderr, "parity: %v\n", err)
	return 1
}

// repoRoot walks up from the working directory to the nearest directory that
// holds repo-config.yml, so every relative flag resolves against the repository.
func repoRoot(process Host) (string, error) {
	dir := process.Working
	for {
		if _, err := fs.Stat(process.Sub(dir), "repo-config.yml"); err == nil {
			return dir, nil
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return "", fmt.Errorf("%w %s", errNoRepoConfig, process.Working)
		}
		dir = parent
	}
}

// resolve places a relative path under the repository root and keeps an
// absolute path as it is.
func resolve(root, name string) string {
	if filepath.IsAbs(name) {
		return name
	}
	return filepath.Join(root, name)
}

// diagnosef writes one diagnostic line to stderr. Stderr is the command's last channel, so the write error is dropped here, once.
func diagnosef(stderr io.Writer, format string, args ...any) {
	_, _ = fmt.Fprintf(stderr, format, args...) //nolint:errcheck // stderr is the last channel; a failed diagnostic has nowhere left to go
}
