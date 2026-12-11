package main

import (
	"bytes"
	"io"
	"io/fs"
	"os"
	"slices"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/paritycli"
)

// runMain drives main through its seams with one host double and the given
// arguments, restores the process state, and returns the exit code main gave.
func runMain(t *testing.T, args []string, host paritycli.Host) int {
	t.Helper()
	code := -1
	savedExit, savedHost, savedArgs := exit, hostFor, os.Args
	t.Cleanup(func() { exit, hostFor, os.Args = savedExit, savedHost, savedArgs })
	exit = func(c int) { code = c }
	hostFor = func() paritycli.Host { return host }
	os.Args = append([]string{"parity"}, args...)
	main()
	return code
}

func repoHost(stderr *bytes.Buffer, read *[]string) paritycli.Host {
	return paritycli.Host{
		Working: "/repo",
		Sub:     func(string) fs.FS { return fstest.MapFS{"repo-config.yml": {}} },
		ReadFile: func(name string) ([]byte, error) {
			*read = append(*read, name)
			return nil, fs.ErrNotExist
		},
		Stdout: io.Discard,
		Stderr: stderr,
	}
}

//nolint:paralleltest // runMain swaps the package-level process seams, so it runs alone
func TestMainExitsNonZeroForAnUnknownSubcommandAndNamesIt(t *testing.T) {
	var stderr bytes.Buffer
	var read []string
	code := runMain(t, []string{"bogus"}, repoHost(&stderr, &read))
	if code == 0 {
		t.Fatal("exit 0 for an unknown subcommand, want a non-zero code")
	}
	if !strings.Contains(stderr.String(), "bogus") {
		t.Fatalf("stderr = %q, want it to name the subcommand", stderr.String())
	}
}

//nolint:paralleltest // runMain swaps the package-level process seams, so it runs alone
func TestMainReachesEachSubcommandThroughTheHost(t *testing.T) {
	tests := []struct {
		name     string
		args     []string
		wantRead string
	}{
		{
			name:     "inventory reads its sitemap through the host",
			args:     []string{"inventory", "--sitemap", "sitemap.xml", "--routes", "routes", "--source-revision", "abc123"},
			wantRead: "/repo/sitemap.xml",
		},
		{
			name:     "gap-report reads its inventory through the host",
			args:     []string{"gap-report", "--inventory", "inventory.json", "--base-url", "http://127.0.0.1:3102"},
			wantRead: "/repo/inventory.json",
		},
		{
			name:     "pixel-diff reads its first image through the host",
			args:     []string{"pixel-diff", "before.png", "after.png", "--tolerance", "8"},
			wantRead: "/repo/before.png",
		},
	}
	for _, testCase := range tests {
		t.Run(testCase.name, func(t *testing.T) {
			var stderr bytes.Buffer
			var read []string
			code := runMain(t, testCase.args, repoHost(&stderr, &read))
			if code == 0 {
				t.Fatalf("exit 0 with an unreadable input, want a non-zero code; stderr %q", stderr.String())
			}
			if !slices.Contains(read, testCase.wantRead) {
				t.Fatalf("host reads = %q, want %q", read, testCase.wantRead)
			}
		})
	}
}

//nolint:paralleltest // runMain swaps the package-level process seams, so it runs alone
func TestMainExitsTwoForAPixelDiffWithOneImage(t *testing.T) {
	var stderr bytes.Buffer
	var read []string
	code := runMain(t, []string{"pixel-diff", "before.png"}, repoHost(&stderr, &read))
	if code != 2 {
		t.Fatalf("exit %d for one image, want the usage code 2; stderr %q", code, stderr.String())
	}
}
