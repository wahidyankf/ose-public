package redirect

// The HTTP statuses the redirect rules and the chain walk speak, as plain numbers so the domain stays free of the
// transport package. They equal net/http's StatusOK, StatusPermanentRedirect and StatusTemporaryRedirect.
const (
	statusOK                = 200
	statusPermanentRedirect = 308
	statusTemporaryRedirect = 307
)

// redirectStatus maps a rule's permanence to the status it answers: 308 for a
// permanent rule and 307 for a temporary one.
func redirectStatus(permanent bool) int {
	if permanent {
		return statusPermanentRedirect
	}
	return statusTemporaryRedirect
}
