package manifestfs

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errRootNotDirectory = errors.New("coursepaths: root is not a directory")
)
