package wiring

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"io/fs"
)

// sourceDigest digests the trees one snapshot loads from: each file's path and bytes in lexical order, for every root in the
// order given, and the draft setting that decides which pages render. Replicas that load the same bytes digest them the
// same way. An edited, added, or removed file, or a changed draft setting, digests differently.
func sourceDigest(roots []fs.FS, showDrafts bool) (string, error) {
	hash := sha256.New()
	if _, err := fmt.Fprintf(hash, "drafts %t\n", showDrafts); err != nil {
		return "", fmt.Errorf("digest draft setting: %w", err)
	}
	for index, root := range roots {
		if _, err := fmt.Fprintf(hash, "root %d\n", index); err != nil {
			return "", fmt.Errorf("digest root %d: %w", index, err)
		}
		if err := digestTree(hash, root); err != nil {
			return "", fmt.Errorf("digest root %d: %w", index, err)
		}
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

// digestTree writes the path and bytes of every regular file under root into hash, in lexical order.
func digestTree(hash io.Writer, root fs.FS) error {
	err := fs.WalkDir(root, ".", func(name string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			return nil
		}
		body, readErr := fs.ReadFile(root, name)
		if readErr != nil {
			return fmt.Errorf("read %q: %w", name, readErr)
		}
		if _, writeErr := fmt.Fprintf(hash, "file %q %d\n", name, len(body)); writeErr != nil {
			return fmt.Errorf("digest %q: %w", name, writeErr)
		}
		if _, writeErr := hash.Write(body); writeErr != nil {
			return fmt.Errorf("digest %q: %w", name, writeErr)
		}
		return nil
	})
	if err != nil {
		return fmt.Errorf("walk tree: %w", err)
	}
	return nil
}
