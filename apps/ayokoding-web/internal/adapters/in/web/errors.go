package web

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errUnknownAsset       = errors.New("ayokoding-web: layout links unknown asset")
	errUnembeddedAsset    = errors.New("ayokoding-web: layout links unembedded asset")
	errFlagNeedsValue     = errors.New("requires a value")
	errUnknownFlag        = errors.New("unknown flag")
	errUnknownFixture     = errors.New("unknown --fixture")
	errNoDefaultRootFound = errors.New("is unset and no default root can be found")
	errNoDefaultRoot      = errors.New("is unset and no default root exists")
)
