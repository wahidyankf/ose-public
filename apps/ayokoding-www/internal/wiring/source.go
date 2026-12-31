package wiring

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"io/fs"
)

// sourceTree is one root a snapshot loads from, with the files of that root the loader reads. files lists them from the
// root, so the digest reads exactly what a page can come from.
type sourceTree struct {
	root  fs.FS
	files func(fsys fs.FS) []string
}

// sourceDigest digests the trees one snapshot loads from, in the order given: for each root, every file the loader reads
// from it, by path, with its bytes or a mark that the loader could not read it, and the draft setting that decides which
// pages render. Files the loader skips are not digested, and an unreadable file digests as a mark, so the digest fails
// on nothing the loader tolerates. Replicas that load the same bytes digest them the same way. An edited, added, or
// removed source, a source that becomes readable, or a changed draft setting digests differently.
func sourceDigest(trees []sourceTree, showDrafts bool) (string, error) {
	hash := sha256.New()
	if _, err := fmt.Fprintf(hash, "drafts %t\n", showDrafts); err != nil {
		return "", fmt.Errorf("digest draft setting: %w", err)
	}
	for index, tree := range trees {
		if _, err := fmt.Fprintf(hash, "root %d\n", index); err != nil {
			return "", fmt.Errorf("digest root %d: %w", index, err)
		}
		if err := digestTree(hash, tree); err != nil {
			return "", fmt.Errorf("digest root %d: %w", index, err)
		}
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

// digestTree writes each file the tree's lister returns into hash, in that order: its path and bytes, or a mark when the
// file cannot be read, which is the case the loader excludes.
func digestTree(hash io.Writer, tree sourceTree) error {
	for _, name := range tree.files(tree.root) {
		body, err := fs.ReadFile(tree.root, name)
		if err != nil {
			if _, writeErr := fmt.Fprintf(hash, "unreadable %q\n", name); writeErr != nil {
				return fmt.Errorf("digest %q: %w", name, writeErr)
			}
			continue
		}
		if _, writeErr := fmt.Fprintf(hash, "file %q %d\n", name, len(body)); writeErr != nil {
			return fmt.Errorf("digest %q: %w", name, writeErr)
		}
		if _, writeErr := hash.Write(body); writeErr != nil {
			return fmt.Errorf("digest %q: %w", name, writeErr)
		}
	}
	return nil
}
