package integration_test

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"io/fs"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"testing"
)

// retiredCorpusDir is the retiring app directory. It is built by concatenation
// so that this file names it in no string literal.
const retiredCorpusDir = "ayokoding" + "-www"

// TestAppGoSourcesNameNoRetiredCorpusPath fails on any Go string literal in the
// app that names the retired directory. Comments are not string literals and
// do not count.
func TestAppGoSourcesNameNoRetiredCorpusPath(t *testing.T) {
	t.Parallel()
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller could not locate this test file")
	}
	// thisFile is tests/integration/<name>_test.go; the app root is three directories above the file.
	appRoot := filepath.Dir(filepath.Dir(filepath.Dir(thisFile)))
	fset := token.NewFileSet()
	var hits []string
	err := filepath.WalkDir(appRoot, func(path string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			switch entry.Name() {
			case "dist", "node_modules":
				return filepath.SkipDir
			}
			return nil
		}
		if filepath.Ext(path) != ".go" || path == thisFile {
			return nil
		}
		file, parseErr := parser.ParseFile(fset, path, nil, 0)
		if parseErr != nil {
			return parseErr
		}
		rel, relErr := filepath.Rel(appRoot, path)
		if relErr != nil {
			return relErr
		}
		ast.Inspect(file, func(node ast.Node) bool {
			lit, isLit := node.(*ast.BasicLit)
			if !isLit || lit.Kind != token.STRING {
				return true
			}
			value, unquoteErr := strconv.Unquote(lit.Value)
			if unquoteErr != nil {
				value = lit.Value
			}
			if strings.Contains(value, retiredCorpusDir) {
				hits = append(hits, fmt.Sprintf("%s:%d", rel, fset.Position(lit.Pos()).Line))
			}
			return true
		})
		return nil
	})
	if err != nil {
		t.Fatalf("walk app sources under %s: %v", appRoot, err)
	}
	if len(hits) > 0 {
		t.Errorf("%d string literal(s) name the retired corpus directory:\n%s", len(hits), strings.Join(hits, "\n"))
	}
}
