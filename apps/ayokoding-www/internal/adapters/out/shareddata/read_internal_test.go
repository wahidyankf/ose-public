package shareddata

import (
	"errors"
	"io/fs"
	"strings"
	"testing"
	"testing/fstest"
)

// TestReadNamesThePackageForAMissingDataset proves a dataset the bundle lacks fails with this package's name and
// keeps the not-exist cause, so the loader's diagnostic says where the read failed.
func TestReadNamesThePackageForAMissingDataset(t *testing.T) {
	t.Parallel()
	_, err := read(fstest.MapFS{}, "data/fx.json")
	if err == nil {
		t.Fatal("read of a missing dataset succeeded")
	}
	if !strings.HasPrefix(err.Error(), "shareddata: ") || !errors.Is(err, fs.ErrNotExist) {
		t.Fatalf("read error = %v, want a shareddata error wrapping fs.ErrNotExist", err)
	}
}
