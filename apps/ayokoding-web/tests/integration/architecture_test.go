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

// migrating lists the packages the hexagonal refactor has not moved into a layer yet, each with the step that moves
// it. Their violations are reported but tolerated; an entry that no longer exists or no longer violates fails the test,
// so the list only shrinks. The refactor ends with this list empty and deleted.
func migrating() map[string]string {
	return map[string]string{
		"cmd/ayokoding-web":         "step 9: main imports wiring and the web adapter",
		"cmd/parity":                "step 2: main imports wiring and the parity CLI adapter",
		"internal/content":          "step 3: domain/content, adapters/out/markdown, adapters/out/contentfs",
		"internal/coursepaths":      "step 4: domain/coursepaths, adapters/out/manifestfs",
		"internal/parity":           "step 2: application/parity, adapters/in/paritycli, adapters/out/httpfetch and osfiles",
		"internal/search":           "step 5: domain/search",
		"internal/tools/benchmark":  "step 7: domain/benchmark, application/benchmarkpage",
		"internal/tools/calculator": "step 6: domain/calculator, application/calculatorpage",
		"internal/tools/shareddata": "step 8: adapters/out/shareddata",
		"internal/web":              "steps 2 and 9: domain/redirect, adapters/in/web, wiring, adapters/out/fixture",
	}
}

// TestProductionPackagesFollowTheLayers parses every production Go file under cmd and internal and checks each
// package's imports against the dependency rule in tests/architecture.
func TestProductionPackagesFollowTheLayers(t *testing.T) {
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller could not locate this test file")
	}
	appRoot := filepath.Dir(filepath.Dir(filepath.Dir(thisFile)))
	packages := productionImports(t, appRoot)
	pending := migrating()
	rels := make([]string, 0, len(packages))
	for rel := range packages {
		rels = append(rels, rel)
	}
	sort.Strings(rels)
	for _, rel := range rels {
		violations := architecture.Violations(rel, packages[rel])
		step, isMigrating := pending[rel]
		delete(pending, rel)
		switch {
		case isMigrating && len(violations) == 0:
			t.Errorf("%s follows the layers now; remove it from the migration list (%s)", rel, step)
		case isMigrating:
			t.Logf("migrating %s (%s): %s", rel, step, strings.Join(violations, "; "))
		default:
			for _, violation := range violations {
				t.Errorf("%s: %s", rel, violation)
			}
		}
	}
	for rel, step := range pending {
		t.Errorf("migration entry %s (%s) names no production package; remove it", rel, step)
	}
}

// productionImports maps each production package directory under cmd and internal, relative to the app root, to the
// sorted set of paths its non-test Go files import.
func productionImports(t *testing.T, appRoot string) map[string][]string {
	t.Helper()
	fset := token.NewFileSet()
	sets := map[string]map[string]bool{}
	for _, top := range []string{"cmd", "internal"} {
		err := filepath.WalkDir(filepath.Join(appRoot, top), func(path string, entry fs.DirEntry, walkErr error) error {
			if walkErr != nil {
				return walkErr
			}
			if entry.IsDir() || filepath.Ext(path) != ".go" || strings.HasSuffix(path, "_test.go") {
				return nil
			}
			file, parseErr := parser.ParseFile(fset, path, nil, parser.ImportsOnly)
			if parseErr != nil {
				return parseErr
			}
			rel, relErr := filepath.Rel(appRoot, filepath.Dir(path))
			if relErr != nil {
				return relErr
			}
			rel = filepath.ToSlash(rel)
			if sets[rel] == nil {
				sets[rel] = map[string]bool{}
			}
			for _, spec := range file.Imports {
				imported, unquoteErr := strconv.Unquote(spec.Path.Value)
				if unquoteErr != nil {
					return unquoteErr
				}
				sets[rel][imported] = true
			}
			return nil
		})
		if err != nil {
			t.Fatalf("scan %s sources under %s: %v", top, appRoot, err)
		}
	}
	packages := make(map[string][]string, len(sets))
	for rel, set := range sets {
		imports := make([]string, 0, len(set))
		for imported := range set {
			imports = append(imports, imported)
		}
		sort.Strings(imports)
		packages[rel] = imports
	}
	return packages
}
