package parity

// The HTTP statuses the crawl and the gap report judge, as plain numbers so the use cases stay free of the transport
// package. They equal net/http's StatusOK, StatusPermanentRedirect and StatusNotFound.
const (
	statusOK                = 200
	statusPermanentRedirect = 308
	statusNotFound          = 404
)
