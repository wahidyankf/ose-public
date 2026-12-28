package web

import (
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/url"
	"path"
	"strconv"
	"strings"
)

// Default ports owned by this app.
const (
	DefaultPort = 3102
	TestPort    = 3191
)

// DefaultHost is the address the listener binds when no setting names another. Loopback keeps the deployed VM where it is.
const DefaultHost = "127.0.0.1"

// DefaultSiteURL is the public origin every absolute discovery URL is built from when no setting names another.
const DefaultSiteURL = "https://www.ayokoding.com"

// Supported locales served under /{locale}.
func supportedLocales() map[string]bool {
	return map[string]bool{"en": true, "id": true}
}

// Fixture modes accepted by the launcher.
const (
	FixtureParity             = "parity"
	FixtureUnavailableCatalog = "unavailable-catalog"
)

// Config is the validated runtime configuration. Fixture is empty when no
// fixture is selected, and the launcher then serves the real corpus.
type Config struct {
	Port int
	// Host is the IP address the listener binds. A container sets 0.0.0.0 so its published port is reachable.
	Host    string
	Fixture string
	// SiteURL is the origin every absolute URL is built from. The launcher validates it; NewServer defaults it.
	SiteURL string
}

// invalidPortError reports a malformed listener override.
type invalidPortError struct {
	source string
	value  string
}

func (e *invalidPortError) Error() string {
	return fmt.Sprintf("invalid %s %q: want integer 1-65535", e.source, e.value)
}

// parsePort validates one port override naming its source in diagnostics.
func parsePort(source, value string) (int, error) {
	port, err := strconv.Atoi(strings.TrimSpace(value))
	if err != nil || port < 1 || port > 65535 {
		return 0, &invalidPortError{source: source, value: value}
	}
	return port, nil
}

// invalidHostError reports a bind address that is not an IPv4 or IPv6 address literal.
type invalidHostError struct {
	source string
	value  string
}

func (e *invalidHostError) Error() string {
	return fmt.Sprintf("invalid %s %q: want an IPv4 or IPv6 address literal", e.source, e.value)
}

// parseHost validates one bind address and returns its canonical text.
func parseHost(source, value string) (string, error) {
	ip := net.ParseIP(strings.TrimSpace(value))
	if ip == nil {
		return "", &invalidHostError{source: source, value: value}
	}
	return ip.String(), nil
}

// invalidSiteURLError reports a site origin that is not an absolute http or https origin.
type invalidSiteURLError struct {
	source string
	value  string
}

func (e *invalidSiteURLError) Error() string {
	return fmt.Sprintf("invalid %s %q: want an absolute http or https origin with no path, query, fragment, or user information", e.source, e.value)
}

// parseSiteURL validates one site origin and returns it without a single trailing slash.
func parseSiteURL(source, value string) (string, error) {
	trimmed := strings.TrimSuffix(value, "/")
	parsed, err := url.Parse(trimmed)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" ||
		parsed.User != nil || parsed.Path != "" || parsed.RawQuery != "" || parsed.ForceQuery || parsed.Fragment != "" {
		return "", &invalidSiteURLError{source: source, value: value}
	}
	return trimmed, nil
}

// Environment reads one launcher variable. The binary passes wiring.OSEnvironment;
// unit tests and the BDD glue pass a recorded map, so no process state moves.
type Environment func(key string) (string, bool)

// noEnvironment reports every launcher variable as unset.
func noEnvironment(string) (string, bool) { return "", false }

// ResolveConfig resolves an explicit --port flag, then AYOKODING_WEB_PORT,
// then 3102. Bare PORT is ignored by repository convention. --fixture, then
// AYOKODING_WEB_FIXTURE, selects a canned corpus variant for test and authoring
// fixtures; with neither set, no fixture is selected and the real corpus serves.
// The environment is injected so the resolution reads no process state under test.
func ResolveConfig(args []string, environment Environment) (Config, error) {
	flags, err := parseLauncherFlags(args)
	if err != nil {
		return Config{}, err
	}
	cfg := Config{Port: DefaultPort, Host: DefaultHost, SiteURL: DefaultSiteURL}
	if cfg.Port, err = resolvePort(flags, environment); err != nil {
		return Config{}, err
	}
	if cfg.Host, err = resolveHost(environment); err != nil {
		return Config{}, err
	}
	if cfg.SiteURL, err = resolveSiteURL(flags, environment); err != nil {
		return Config{}, err
	}
	if cfg.Fixture, err = resolveFixture(flags, environment); err != nil {
		return Config{}, err
	}
	return cfg, nil
}

// launcherFlags are the values the command line gave. siteSet records an explicit --site-url, even an empty one.
type launcherFlags struct {
	port, fixture, site string
	siteSet             bool
}

// slot is where the value of a known flag goes, and nil for an unknown flag.
func (f *launcherFlags) slot(name string) *string {
	switch name {
	case "--port":
		return &f.port
	case "--fixture":
		return &f.fixture
	case "--site-url":
		f.siteSet = true
		return &f.site
	}
	return nil
}

// parseLauncherFlags reads each flag as --name=value or as --name followed by its value.
func parseLauncherFlags(args []string) (launcherFlags, error) {
	var flags launcherFlags
	for index := 0; index < len(args); index++ {
		argument := args[index]
		name, value, hasValue := strings.Cut(argument, "=")
		target := flags.slot(name)
		if target == nil {
			return launcherFlags{}, fmt.Errorf("%w %q", errUnknownFlag, argument)
		}
		if !hasValue {
			index++
			if index >= len(args) {
				return launcherFlags{}, fmt.Errorf("flag %s %w", name, errFlagNeedsValue)
			}
			value = args[index]
		}
		*target = value
	}
	return flags, nil
}

// resolvePort takes --port, then AYOKODING_WEB_PORT, then the default port.
func resolvePort(flags launcherFlags, environment Environment) (int, error) {
	if flags.port != "" {
		return parsePort("--port", flags.port)
	}
	if value, ok := environment("AYOKODING_WEB_PORT"); ok {
		return parsePort("AYOKODING_WEB_PORT", value)
	}
	return DefaultPort, nil
}

// resolveHost takes AYOKODING_WEB_HOST, then the loopback default. No command-line flag names the host.
func resolveHost(environment Environment) (string, error) {
	if value, ok := environment("AYOKODING_WEB_HOST"); ok {
		return parseHost("AYOKODING_WEB_HOST", value)
	}
	return DefaultHost, nil
}

// resolveSiteURL takes --site-url, then AYOKODING_WEB_SITE_URL, then the default origin.
func resolveSiteURL(flags launcherFlags, environment Environment) (string, error) {
	if flags.siteSet {
		return parseSiteURL("--site-url", flags.site)
	}
	if value, ok := environment("AYOKODING_WEB_SITE_URL"); ok {
		return parseSiteURL("AYOKODING_WEB_SITE_URL", value)
	}
	return DefaultSiteURL, nil
}

// resolveFixture takes --fixture, then AYOKODING_WEB_FIXTURE. No fixture serves the real corpus.
func resolveFixture(flags launcherFlags, environment Environment) (string, error) {
	fixture := flags.fixture
	if fixture == "" {
		if value, ok := environment("AYOKODING_WEB_FIXTURE"); ok {
			fixture = value
		}
	}
	switch fixture {
	case "", FixtureParity, FixtureUnavailableCatalog:
		return fixture, nil
	default:
		return "", fmt.Errorf("%w %q: want parity or unavailable-catalog", errUnknownFixture, fixture)
	}
}

// IsSupportedLocale reports whether locale has translated routes.
func IsSupportedLocale(locale string) bool {
	return supportedLocales()[locale]
}

// repoMarker names the repository root: the nearest ancestor of the working
// directory that holds it.
const repoMarker = "repo-config.yml"

// contentCandidates and manifestsCandidates list the default roots relative to
// the repository root. The first existing candidate wins.
func contentCandidates() []string {
	return []string{"apps/ayokoding-www/content"}
}

func manifestsCandidates() []string {
	return []string{"apps/ayokoding-www/manifests"}
}

// Corpus names the two source roots a default start reads.
type Corpus struct {
	ContentDir   string
	ManifestsDir string
}

// ResolveCorpus resolves both default source roots. Each root is the variable
// the launcher names when it is set, else the first existing default candidate
// under the nearest repository root. Either root must be readable, or startup
// is refused.
func ResolveCorpus(sources Sources) (Corpus, error) {
	content, err := resolveSourceRoot(sources, EnvContentDir, contentCandidates())
	if err != nil {
		return Corpus{}, err
	}
	manifests, err := resolveSourceRoot(sources, EnvManifestsDir, manifestsCandidates())
	if err != nil {
		return Corpus{}, err
	}
	return Corpus{ContentDir: content, ManifestsDir: manifests}, nil
}

// resolveSourceRoot is the single place-specific path check behind the default
// corpus. It returns the root the variable names when that is set. Otherwise it
// walks up from the working directory to the repository marker, then takes the
// first candidate that exists under it. Every root it returns must be readable.
func resolveSourceRoot(sources Sources, variable string, candidates []string) (string, error) {
	readable := func(dir string) (string, error) {
		if _, err := fs.ReadDir(sources.Root(dir), "."); err != nil {
			return "", fmt.Errorf("%s root %q cannot be read: %w", variable, dir, err)
		}
		return dir, nil
	}
	if named := ExplicitRoot(sources, variable); named != "" {
		return readable(named)
	}
	if sources.Working == "" {
		return "", fmt.Errorf("%s %w: the working directory is unknown", variable, errNoDefaultRootFound)
	}
	repo := ""
	for dir := sources.Working; repo == ""; dir = path.Dir(dir) {
		if _, err := fs.Stat(sources.Root(dir), repoMarker); err == nil {
			repo = dir
		} else if path.Dir(dir) == dir {
			return "", fmt.Errorf("%s %w: no %s holds or contains %s", variable, errNoDefaultRootFound, repoMarker, sources.Working)
		}
	}
	for _, relative := range candidates {
		dir := path.Join(repo, relative)
		if info, err := fs.Stat(sources.Root(dir), "."); err == nil && info.IsDir() {
			return readable(dir)
		}
	}
	return "", fmt.Errorf("%s %w under %s (tried %s)", variable, errNoDefaultRoot, repo, strings.Join(candidates, ", "))
}

var errNoRedirect = errors.New("no redirect")

// CanonicalRedirect maps legacy inventory paths to canonical destinations.
func CanonicalRedirect(redirects map[string]string, path string) (string, error) {
	if destination, ok := redirects[path]; ok {
		return destination, nil
	}
	return "", errNoRedirect
}
