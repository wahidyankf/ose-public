package benchmark

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errNoLastUpdated  = errors.New("benchmark: dataset is missing lastUpdated")
	errNoModels       = errors.New("benchmark: dataset holds no models")
	errNoSpecs        = errors.New("benchmark: dataset holds no benchmark specs")
	errNoTiers        = errors.New("benchmark: dataset holds no tiers")
	errNoMinScored    = errors.New("benchmark: dataset holds no minimum scored benchmark count")
	errIncompleteSpec = errors.New("benchmark: dataset holds an incomplete benchmark spec")
	errNoHarnessNames = errors.New("benchmark: dataset holds no harness display names")
	errModelWithoutID = errors.New("benchmark: dataset holds a model without an id")
)
