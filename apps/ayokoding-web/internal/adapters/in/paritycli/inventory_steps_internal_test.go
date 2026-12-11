package paritycli

import (
	"bytes"
	"encoding/json"
	"errors"
	"io/fs"
	"slices"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// failingFS refuses every open, standing in for an unreadable route tree.
type failingFS struct{}

func (failingFS) Open(string) (fs.File, error) { return nil, fs.ErrPermission }

func TestReadInventoryInputsReadsBothFilesThroughTheHost(t *testing.T) {
	t.Parallel()
	files := map[string]string{"/repo/sitemap.xml": "<urlset/>", "/repo/export.json": "[]"}
	host := newFakeRig(files, nil).host
	inputs, err := readInventoryInputs(host, "/repo", "sitemap.xml", "export.json")
	if err != nil {
		t.Fatalf("readInventoryInputs: %v", err)
	}
	if string(inputs.sitemap) != "<urlset/>" || string(inputs.export) != "[]" {
		t.Fatalf("inputs = %q and %q, want the sitemap and the export", inputs.sitemap, inputs.export)
	}
}

func TestReadInventoryInputsKeepsAbsolutePaths(t *testing.T) {
	t.Parallel()
	files := map[string]string{"/elsewhere/sitemap.xml": "<urlset/>", "/elsewhere/export.json": "[]"}
	host := newFakeRig(files, nil).host
	inputs, err := readInventoryInputs(host, "/repo", "/elsewhere/sitemap.xml", "/elsewhere/export.json")
	if err != nil {
		t.Fatalf("readInventoryInputs with absolute paths: %v", err)
	}
	if string(inputs.sitemap) != "<urlset/>" {
		t.Fatalf("sitemap = %q, want the file at the absolute path", inputs.sitemap)
	}
}

func TestReadInventoryInputsNamesEachMissingFile(t *testing.T) {
	t.Parallel()
	onlyExport := newFakeRig(map[string]string{"/repo/export.json": "[]"}, nil).host
	if _, err := readInventoryInputs(onlyExport, "/repo", "sitemap.xml", "export.json"); !errors.Is(err, fs.ErrNotExist) {
		t.Fatalf("missing sitemap: err = %v, want fs.ErrNotExist", err)
	}
	onlySitemap := newFakeRig(map[string]string{"/repo/sitemap.xml": "<urlset/>"}, nil).host
	if _, err := readInventoryInputs(onlySitemap, "/repo", "sitemap.xml", "export.json"); !errors.Is(err, fs.ErrNotExist) {
		t.Fatalf("missing export: err = %v, want fs.ErrNotExist", err)
	}
}

func TestExpandRoutesListsThePatternsOfTheRouteTree(t *testing.T) {
	t.Parallel()
	host := newFakeRig(nil, nil).host
	patterns, err := expandRoutes(host, "/repo", "routes")
	if err != nil {
		t.Fatalf("expandRoutes: %v", err)
	}
	slices.Sort(patterns)
	want := []string{"/en", "/en/browse", "/id", "/id/browse"}
	if !slices.Equal(patterns, want) {
		t.Fatalf("patterns = %q, want %q", patterns, want)
	}
}

func TestExpandRoutesReportsAnUnreadableRouteTree(t *testing.T) {
	t.Parallel()
	host := newFakeRig(nil, nil).host
	host.Sub = func(string) fs.FS { return failingFS{} }
	if _, err := expandRoutes(host, "/repo", "routes"); err == nil {
		t.Fatal("unreadable route tree returned no error")
	}
}

func TestRunInventoryRefusesAMissingRouteTree(t *testing.T) {
	t.Parallel()
	host, _, stderr, _ := fakeHost(nil, nil)
	if code := runInventory([]string{"--sitemap", "sitemap.xml", "--source-revision", "abc123"}, host); code != 2 {
		t.Fatalf("exit = %d, want 2 when --routes is missing", code)
	}
	if !strings.Contains(stderr.String(), "--routes") {
		t.Fatalf("stderr = %q, want the missing --routes named", stderr.String())
	}
}

func TestEncodeInventoryWritesIndentedJSONWithAFinalNewline(t *testing.T) {
	t.Parallel()
	inventory := parity.Inventory{SourceRevision: "abc123", URLs: []string{"/en"}, Redirects: []parity.Redirect{}}
	data := encodeInventory(inventory)
	if !bytes.HasSuffix(data, []byte("}\n")) {
		t.Fatalf("encoded inventory does not end with a closing brace and a newline: %q", data)
	}
	if !bytes.Contains(data, []byte("\n  \"urls\"")) {
		t.Fatalf("encoded inventory is not indented by two spaces: %s", data)
	}
	var back parity.Inventory
	if err := json.Unmarshal(data, &back); err != nil {
		t.Fatalf("encoded inventory is not JSON: %v", err)
	}
	if back.SourceRevision != "abc123" || !slices.Equal(back.URLs, []string{"/en"}) {
		t.Fatalf("decoded inventory = %+v, want the encoded values", back)
	}
}

func TestEmitInventoryWritesToStdoutWithoutAnOutFile(t *testing.T) {
	t.Parallel()
	host, stdout, _, written := fakeHost(nil, nil)
	if err := emitInventory(host, "/repo", "", []byte("{}\n")); err != nil {
		t.Fatalf("emitInventory to stdout: %v", err)
	}
	if stdout.String() != "{}\n" {
		t.Fatalf("stdout = %q, want the encoded inventory", stdout.String())
	}
	if len(written) != 0 {
		t.Fatalf("wrote files %v, want none when no out file is named", written)
	}
}

func TestEmitInventoryReportsAFailedStdoutWrite(t *testing.T) {
	t.Parallel()
	host := newFakeRig(nil, nil).host
	host.Stdout = failingWriter{}
	// The CLI prints this error verbatim after "parity: ", so its text is the writer's own, unwrapped.
	if err := emitInventory(host, "/repo", "", []byte("{}\n")); err == nil || err.Error() != "disk full" {
		t.Fatalf("failed stdout write returned %v, want the writer's own error", err)
	}
}

func TestEmitInventoryWritesTheOutFileAgainstTheRepositoryRoot(t *testing.T) {
	t.Parallel()
	host, _, _, written := fakeHost(nil, nil)
	if err := emitInventory(host, "/repo", "out/inventory.json", []byte("{}\n")); err != nil {
		t.Fatalf("emitInventory to a file: %v", err)
	}
	if written["/repo/out/inventory.json"] != "{}\n" {
		t.Fatalf("written = %v, want the inventory at the root-relative path", written)
	}
}

func TestEmitInventoryKeepsAnAbsoluteOutPath(t *testing.T) {
	t.Parallel()
	host, _, _, written := fakeHost(nil, nil)
	if err := emitInventory(host, "/repo", "/tmp/inventory.json", []byte("{}\n")); err != nil {
		t.Fatalf("emitInventory to an absolute path: %v", err)
	}
	if _, ok := written["/tmp/inventory.json"]; !ok {
		t.Fatalf("written = %v, want the inventory at the absolute path", written)
	}
}

func TestEmitInventoryReportsAFailedFileWrite(t *testing.T) {
	t.Parallel()
	host := newFakeRig(nil, nil).host
	host.WriteFile = func(string, []byte, fs.FileMode) error { return errors.New("disk full") }
	if err := emitInventory(host, "/repo", "inventory.json", []byte("{}\n")); err == nil {
		t.Fatal("failed file write returned no error")
	}
}
