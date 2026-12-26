package web_test

import (
	"strings"
	"testing"
)

// mustContain stops the test with failure when text lacks any of wants.
func mustContain(t *testing.T, text, failure string, wants ...string) {
	t.Helper()
	for _, want := range wants {
		if !strings.Contains(text, want) {
			t.Fatal(failure)
		}
	}
}

// mustNotContain stops the test with failure when text holds any of unwanted.
func mustNotContain(t *testing.T, text, failure string, unwanted ...string) {
	t.Helper()
	for _, value := range unwanted {
		if strings.Contains(text, value) {
			t.Fatal(failure)
		}
	}
}

// ruleHas stops the test when a CSS rule lacks any of wants, naming why the declarations matter and quoting the rule.
func ruleHas(t *testing.T, rule, failure string, wants ...string) {
	t.Helper()
	mustContain(t, rule, failure+"; rule: "+rule, wants...)
}
