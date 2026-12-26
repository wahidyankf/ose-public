package redirect

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errUnexpectedAnswer = errors.New("answered")
)
