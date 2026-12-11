package calculatorpage_test

import "slices"

// anyEmpty reports whether any of values is the empty string.
func anyEmpty(values ...string) bool {
	return slices.Contains(values, "")
}
