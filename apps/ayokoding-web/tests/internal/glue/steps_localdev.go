package glue

import (
	"net/http"
	"strings"
)

// StepRewriteStartsWithoutPortOverride runs the step "the rewrite starts without a port override".
func (w *World) StepRewriteStartsWithoutPortOverride() error {
	w.env = map[string]string{}
	return w.launch()
}

// StepRewriteServesBilingualEntryPagesPort3102 runs the step "the rewrite serves its bilingual entry pages on port
// 3102".
func (w *World) StepRewriteServesBilingualEntryPagesPort3102() error {
	if w.resolvedPort != 3102 {
		return fail("resolved port = %d, want 3102", w.resolvedPort)
	}
	if !w.listenerStarted {
		return fail("rewrite listener did not start")
	}
	if err := w.get("/en"); err != nil {
		return err
	}
	if err := w.mustContain(`lang="en"`); err != nil {
		return err
	}
	if err := w.get("/id"); err != nil {
		return err
	}
	return w.mustContain(`lang="id"`)
}

// StepAyokodingWebPortSetAvailableValidPort runs the step "AYOKODING_WEB_PORT is set to an available valid port".
func (w *World) StepAyokodingWebPortSetAvailableValidPort() error {
	port, err := w.freePort()
	if err != nil {
		return err
	}
	w.env = map[string]string{"AYOKODING_WEB_PORT": itoa(port)}
	return nil
}

// StepRewriteStarts runs the step "the rewrite starts".
func (w *World) StepRewriteStarts() error {
	return w.launch()
}

// StepRewriteListensPort runs the step "the rewrite listens on that port".
func (w *World) StepRewriteListensPort() error {
	want := w.env["AYOKODING_WEB_PORT"]
	if itoa(w.resolvedPort) != want {
		return fail("resolved port = %d, want %s", w.resolvedPort, want)
	}
	if !w.listenerStarted {
		return fail("rewrite listener did not start")
	}
	return w.get("/en")
}

// StepExistingSiteSConfiguredPortRemainsUnchanged runs the step "the existing site's configured port remains
// unchanged".
func (w *World) StepExistingSiteSConfiguredPortRemainsUnchanged() error {
	if w.adapter == "unit" {
		return nil
	}
	if !w.externalUp(3101) {
		if err := w.startExternal(3101); err != nil {
			return err
		}
	}
	return w.callRemote("http://127.0.0.1:3101", http.MethodGet, "/en", nil)
}

// StepAyokodingWebPortContainsOneValidPort runs the step "AYOKODING_WEB_PORT contains one valid port".
func (w *World) StepAyokodingWebPortContainsOneValidPort() error {
	port, err := w.freePort()
	if err != nil {
		return err
	}
	w.env = map[string]string{"AYOKODING_WEB_PORT": itoa(port)}
	return nil
}

// StepRewriteLauncherReceivesDifferentValidPortThrough runs the step "the rewrite launcher receives a different valid
// port through its explicit port flag".
func (w *World) StepRewriteLauncherReceivesDifferentValidPortThrough() error {
	other, err := w.freePort()
	if err != nil {
		return err
	}
	if itoa(other) == w.env["AYOKODING_WEB_PORT"] {
		other++
	}
	w.args = []string{"--port", itoa(other)}
	w.flagPort = itoa(other)
	return nil
}

// StepListensExplicitFlagSPort runs the step "it listens on the explicit flag's port".
func (w *World) StepListensExplicitFlagSPort() error {
	if err := w.launch(); err != nil {
		return err
	}
	if itoa(w.resolvedPort) != w.flagPort {
		return fail("resolved port = %d, want flag port %s", w.resolvedPort, w.flagPort)
	}
	return w.get("/en")
}

// StepDoesListenEnvironmentValueSPort runs the step "it does not listen on the environment value's port".
func (w *World) StepDoesListenEnvironmentValueSPort() error {
	if itoa(w.resolvedPort) == w.env["AYOKODING_WEB_PORT"] {
		return fail("rewrite used the environment port instead of the flag")
	}
	return nil
}

// StepOnlyGenericPortVariableContainsDifferentValidPor runs the step "only the generic PORT variable contains a
// different valid port".
func (w *World) StepOnlyGenericPortVariableContainsDifferentValidPor() error {
	w.env = map[string]string{"PORT": "4100"}
	return nil
}

// StepRewriteStartsWithoutPrefixedOverrideExplicitPort runs the step "the rewrite starts without a prefixed override
// or explicit port flag".
func (w *World) StepRewriteStartsWithoutPrefixedOverrideExplicitPort() error {
	return w.launch()
}

// StepRewriteListensPort3102 runs the step "the rewrite listens on port 3102".
func (w *World) StepRewriteListensPort3102() error {
	if w.resolvedPort != 3102 {
		return fail("resolved port = %d, want 3102 (bare PORT ignored)", w.resolvedPort)
	}
	return w.get("/en")
}

// StepAyokodingWebPortSetInvalidPortValue runs the step "AYOKODING_WEB_PORT is set to an invalid port value".
func (w *World) StepAyokodingWebPortSetInvalidPortValue() error {
	w.env = map[string]string{"AYOKODING_WEB_PORT": "abc"}
	w.args = nil
	return nil
}

// unitStartupFailsNamingPort launches in process, unless a launch already failed, and checks the start error names
// AYOKODING_WEB_PORT.
func (w *World) unitStartupFailsNamingPort() error {
	if w.startErr == nil {
		if err := w.launch(); err != nil {
			return err
		}
	}
	if w.startErr == nil {
		return fail("invalid port was accepted")
	}
	if !strings.Contains(w.startErr.Error(), "AYOKODING_WEB_PORT") {
		return fail("diagnostic %q misses AYOKODING_WEB_PORT", w.startErr)
	}
	return nil
}

// StepStartupFailsDiagnosticNamingAyokodingWebPort runs the step "startup fails with a diagnostic naming
// AYOKODING_WEB_PORT".
func (w *World) StepStartupFailsDiagnosticNamingAyokodingWebPort() error {
	if w.adapter == "unit" {
		return w.unitStartupFailsNamingPort()
	}
	code, stderr, err := w.launchExpectExit()
	if err != nil {
		return err
	}
	if code == 0 {
		return fail("invalid port exited 0")
	}
	if !strings.Contains(stderr, "AYOKODING_WEB_PORT") {
		return fail("stderr %q misses AYOKODING_WEB_PORT", stderr)
	}
	return nil
}

// StepRewriteListenerStartsFallbackPort runs the step "no rewrite listener starts on a fallback port".
func (w *World) StepRewriteListenerStartsFallbackPort() error {
	if w.listenerStarted {
		return fail("a fallback listener started despite invalid config")
	}
	return nil
}

// StepSharedMarkdownManifestsHaveRecordedByteHashes fingerprints the shared
// corpus. The unit adapter reads no sibling checkout, so it records nothing.
func (w *World) StepSharedMarkdownManifestsHaveRecordedByteHashes() error {
	w.hashes = map[string]string{}
	if w.adapter != "unit" {
		w.hashes = realSharedHashes()
	}
	if len(w.hashes) == 0 && w.adapter != "unit" {
		return fail("no shared sources found to hash")
	}
	return nil
}

// StepDeveloperStartsRewriteBrowsesCoursePages runs the step "a developer starts the rewrite and browses its course
// pages".
func (w *World) StepDeveloperStartsRewriteBrowsesCoursePages() error {
	if err := w.launch(); err != nil {
		return err
	}
	for _, target := range []string{"/en", "/en/learn/courses", "/en/learn/courses/go-basics/learning/hello-world"} {
		if err := w.get(target); err != nil {
			return err
		}
	}
	return nil
}

// unitLeavesSourcesUntouched checks the unit adapter sent only reads, kept the file-backed root unset, and served the
// canned fixture rather than the developer checkout.
func (w *World) unitLeavesSourcesUntouched() error {
	for _, request := range w.requests {
		if request.method != http.MethodGet {
			return fail("unit request %s %s would mutate sources", request.method, request.target)
		}
	}
	// Unit must never touch the developer corpus: the file-backed root
	// stays unset so the canned fixture serves.
	if value, ok := w.env["AYOKODING_WEB_CONTENT_DIR"]; ok && strings.TrimSpace(value) != "" {
		return fail("AYOKODING_WEB_CONTENT_DIR=%q is set in unit context; unit must use the fixture", value)
	}
	// Fixture-only slug resolves; a real-corpus-only slug 404s, proving
	// the unit handler serves the fixture, not the developer checkout.
	if err := w.get("/en/learn/courses/go-basics/learning/hello-world"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.get("/en/learn/courses/just-enough-python"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusNotFound)
}

// StepMarkdownManifestByteHashesRemainUnchanged runs the step "the Markdown and manifest byte hashes remain
// unchanged".
func (w *World) StepMarkdownManifestByteHashesRemainUnchanged() error {
	if w.adapter == "unit" {
		return w.unitLeavesSourcesUntouched()
	}
	if changed := realSharedDrift(w.hashes); changed != "" {
		return fail("shared source changed: %s", changed)
	}
	return nil
}

// itoa renders a port without importing strconv in every step file.
func itoa(port int) string {
	if port == 0 {
		return "0"
	}
	digits := []byte{}
	for value := port; value > 0; value /= 10 {
		digits = append([]byte{byte('0' + value%10)}, digits...)
	}
	return string(digits)
}
