package wiring

import (
	"os"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
)

// OSEnvironment is the process-environment boundary of the launcher. It
// snapshots every launcher variable the binary honors with static
// os.LookupEnv reads, then serves the snapshot through the web.Environment
// seam, so config resolution and the seed keep reading injected values under
// test.
func OSEnvironment() web.Environment {
	const launcherVariables = 7 // the variables read below
	values := make(map[string]string, launcherVariables)
	if value, ok := os.LookupEnv("AYOKODING_WEB_PORT"); ok {
		values["AYOKODING_WEB_PORT"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_HOST"); ok {
		values["AYOKODING_WEB_HOST"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_CONTENT_DIR"); ok {
		values["AYOKODING_WEB_CONTENT_DIR"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_MANIFESTS_DIR"); ok {
		values["AYOKODING_WEB_MANIFESTS_DIR"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_SHOW_DRAFTS"); ok {
		values["AYOKODING_WEB_SHOW_DRAFTS"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_SITE_URL"); ok {
		values["AYOKODING_WEB_SITE_URL"] = value
	}
	if value, ok := os.LookupEnv("AYOKODING_WEB_FIXTURE"); ok {
		values["AYOKODING_WEB_FIXTURE"] = value
	}
	return func(key string) (string, bool) {
		value, ok := values[key]
		return value, ok
	}
}
