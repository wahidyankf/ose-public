package web

import "net/http"

// redirectStatus maps a rule's permanence to the status it answers: 308 for a
// permanent rule and 307 for a temporary one.
func redirectStatus(permanent bool) int {
	if permanent {
		return http.StatusPermanentRedirect
	}
	return http.StatusTemporaryRedirect
}
