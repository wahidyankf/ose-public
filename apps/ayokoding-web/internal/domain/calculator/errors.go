package calculator

import "errors"

// The errors this package returns. Callers that add detail wrap them, so each message reads as it did.
var (
	errNoSnapshotDate          = errors.New("calculator: dataset is missing snapshotDate")
	errNoCountries             = errors.New("calculator: dataset holds no countries")
	errNoCities                = errors.New("calculator: dataset holds no cities")
	errNoFxSnapshotDate        = errors.New("calculator: fx snapshot is missing fxSnapshotDate")
	errNoFxRates               = errors.New("calculator: fx snapshot holds no rates")
	errIncompleteCity          = errors.New("calculator: dataset holds an incomplete city")
	errCityUnknownCurrency     = errors.New("calculator: dataset holds a city with an unknown currency")
	errCountryWithoutID        = errors.New("calculator: dataset holds a country without an id")
	errCountryWithoutRate      = errors.New("calculator: dataset holds a country without an effective rate")
	errCityUnknownCountry      = errors.New("calculator: dataset holds a city with an unknown country")
	errUnknownCurrency         = errors.New("calculator: unknown currency")
	errNoCandidateCity         = errors.New("calculator: no candidate city")
	errUnknownSalaryCity       = errors.New("calculator: unknown salary city")
	errUnknownSalaryCountry    = errors.New("calculator: unknown salary country")
	errUnknownReferenceCity    = errors.New("calculator: unknown reference city")
	errUnknownReferenceCountry = errors.New("calculator: unknown reference country")
	errZeroCityRate            = errors.New("calculator: zero city rate")
)
