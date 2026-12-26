package paritycli

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errNoRepoConfig = errors.New("no repo-config.yml at or above")
)
