package parity

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errEmptySitemap = errors.New("crawl sitemap: the sitemap lists no locations")
)
