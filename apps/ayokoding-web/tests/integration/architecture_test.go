package integration_test

import (
	"go/parser"
	"go/token"
	"io/fs"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/architecture"
)

// TestProductionPackagesFollowTheLayers parses every production Go file under cmd and internal and checks each
// package's imports against the dependency rule in tests/architecture. Every production layer must hold a package, so a
// scan that finds nothing, or a layer emptied by a move, cannot pass.
func TestProductionPackagesFollowTheLayers(t *testing.T) {
	t.Parallel()
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller could not locate this test file")
	}
	appRoot := filepath.Dir(filepath.Dir(filepath.Dir(thisFile)))
	packages := productionImports(t, appRoot)
	populated := make(map[architecture.Layer]bool)
	rels := make([]string, 0, len(packages))
	for rel := range packages {
		rels = append(rels, rel)
	}
	sort.Strings(rels)
	for _, rel := range rels {
		populated[architecture.LayerOf(rel)] = true
		for _, violation := range architecture.Violations(rel, packages[rel]) {
			t.Errorf("%s: %s", rel, violation)
		}
	}
	for _, layer := range []architecture.Layer{
		architecture.LayerMain, architecture.LayerDomain, architecture.LayerApplication,
		architecture.LayerInbound, architecture.LayerOutbound, architecture.LayerWiring,
	} {
		if !populated[layer] {
			t.Errorf("no production package is in the %s layer", layer)
		}
	}
}

// productionImports maps each production package directory under cmd and internal, relative to the app root, to the
// sorted set of paths its non-test Go files import.
func productionImports(t *testing.T, appRoot string) map[string][]string {
	t.Helper()
	scan := importScan{appRoot: appRoot, fset: token.NewFileSet(), sets: map[string]map[string]bool{}}
	for _, top := range []string{"cmd", "internal"} {
		if err := filepath.WalkDir(filepath.Join(appRoot, top), scan.visit); err != nil {
			t.Fatalf("scan %s sources under %s: %v", top, appRoot, err)
		}
	}
	packages := make(map[string][]string, len(scan.sets))
	for rel, set := range scan.sets {
		imports := make([]string, 0, len(set))
		for imported := range set {
			imports = append(imports, imported)
		}
		sort.Strings(imports)
		packages[rel] = imports
	}
	return packages
}

// importScan collects, per package directory relative to the app root, the paths its non-test Go files import.
type importScan struct {
	appRoot string
	fset    *token.FileSet
	sets    map[string]map[string]bool
}

// visit records the imports of one non-test Go file; it is the WalkDir callback.
func (s importScan) visit(path string, entry fs.DirEntry, walkErr error) error {
	if walkErr != nil {
		return walkErr
	}
	if entry.IsDir() || filepath.Ext(path) != ".go" || strings.HasSuffix(path, "_test.go") {
		return nil
	}
	file, parseErr := parser.ParseFile(s.fset, path, nil, parser.ImportsOnly)
	if parseErr != nil {
		return parseErr
	}
	rel, relErr := filepath.Rel(s.appRoot, filepath.Dir(path))
	if relErr != nil {
		return relErr
	}
	rel = filepath.ToSlash(rel)
	if s.sets[rel] == nil {
		s.sets[rel] = map[string]bool{}
	}
	for _, spec := range file.Imports {
		imported, unquoteErr := strconv.Unquote(spec.Path.Value)
		if unquoteErr != nil {
			return unquoteErr
		}
		s.sets[rel][imported] = true
	}
	return nil
}
