// Package parity holds the parity checks between the earlier site and this app: the URL
// inventory, the redirect-chain crawl, the gap report, and the pixel diff. Every read and write
// goes through ports, so the checks run over in-memory doubles in unit tests.
package parity
