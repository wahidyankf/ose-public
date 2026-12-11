package web_test

import "strings"

// upTo returns s up to its first marker. A missing marker panics, which fails the test that asked, as slicing at
// strings.Index's -1 did.
func upTo(s, marker string) string {
	index := strings.Index(s, marker)
	if index < 0 {
		panic("marker not found: " + marker)
	}
	return s[:index]
}

// startingAt returns s from its first marker on. A missing marker panics, which fails the test that asked.
func startingAt(s, marker string) string {
	index := strings.Index(s, marker)
	if index < 0 {
		panic("marker not found: " + marker)
	}
	return s[index:]
}
