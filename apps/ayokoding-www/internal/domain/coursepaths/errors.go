package coursepaths

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errPathPrefix            = errors.New("must start with careers/ or skills/")
	errInvalidSegment        = errors.New("has an invalid segment")
	errCourseIDShape         = errors.New("must be kebab-case without slashes")
	errNoArc                 = errors.New("must declare an arc")
	errNoTitleOrDescription  = errors.New("must declare a title and description")
	errUnknownRestructure    = errors.New("carries an unknown restructure marker")
	errRestructureNotAllowed = errors.New("carries a restructure marker it is not allowed")
	errMustKeepAllCourses    = errors.New("must keep its single all-courses phase until its restructure")
	errNoPhases              = errors.New("must declare at least one phase")
	errPhaseInvalidID        = errors.New("has a phase with an invalid id")
	errPhaseNoTitle          = errors.New("has a phase without a title")
	errPhaseKind             = errors.New("has a phase with kind")
	errOutcomeNoCan          = errors.New("has a phase outcome without a can statement")
	errCoreNoOutcome         = errors.New("has a core phase without an outcome")
	errPhaseNoCourses        = errors.New("has a phase without courses")
)
