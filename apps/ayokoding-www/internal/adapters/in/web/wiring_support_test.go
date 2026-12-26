package web_test

import (
	"io/fs"
	"testing/fstest"
)

func seedFile(body string) *fstest.MapFile {
	return &fstest.MapFile{Data: []byte(body)}
}

// unreadableFS is a source root the operating system refused: every open fails.
type unreadableFS struct{}

func (unreadableFS) Open(string) (fs.File, error) { return nil, fs.ErrPermission }
