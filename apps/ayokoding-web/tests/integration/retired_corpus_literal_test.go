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
	scan := literalScan{appRoot: appRoot, skip: thisFile, fset: token.NewFileSet()}
	err := filepath.WalkDir(appRoot, scan.visit)
	hits := scan.hits
	if err != nil {
		t.Fatalf("walk app sources under %s: %v", appRoot, err)
	}
	if len(hits) > 0 {
		t.Errorf("%d string literal(s) name the retired corpus directory:\n%s", len(hits), strings.Join(hits, "\n"))
	}
}

// literalScan collects the positions of Go string literals that name the retired corpus directory.
type literalScan struct {
	appRoot string
	skip    string
	fset    *token.FileSet
	hits    []string
}

// visit parses one Go file and records its matching literals; it is the WalkDir callback.
func (s *literalScan) visit(path string, entry fs.DirEntry, walkErr error) error {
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
	if filepath.Ext(path) != ".go" || path == s.skip {
		return nil
	}
	file, parseErr := parser.ParseFile(s.fset, path, nil, 0)
	if parseErr != nil {
		return parseErr
	}
	rel, relErr := filepath.Rel(s.appRoot, path)
	if relErr != nil {
		return relErr
	}
	ast.Inspect(file, func(node ast.Node) bool { return s.record(rel, node) })
	return nil
}

// record notes a string literal that names the retired corpus directory, and keeps inspecting.
func (s *literalScan) record(rel string, node ast.Node) bool {
	lit, isLit := node.(*ast.BasicLit)
	if !isLit || lit.Kind != token.STRING {
		return true
	}
	value, unquoteErr := strconv.Unquote(lit.Value)
	if unquoteErr != nil {
		value = lit.Value
	}
	if strings.Contains(value, retiredCorpusDir) {
		s.hits = append(s.hits, fmt.Sprintf("%s:%d", rel, s.fset.Position(lit.Pos()).Line))
	}
	return true
}
