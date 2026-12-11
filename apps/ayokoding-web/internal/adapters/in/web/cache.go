package web

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"path"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Cache policies by response class, per the production caching table (tech-docs 006). This file is the only place that
// writes Cache-Control: a handler names its class, and the helper writes the policy for the running mode.
const (
	cacheRevalidate = "public, max-age=0, must-revalidate"
	cacheImmutable  = "public, max-age=31536000, immutable"
	cacheRedirect   = "public, max-age=3600"
	cacheNoStore    = "no-store"
)

// versionLength is the number of hex characters of an asset's content hash that fingerprint its URL.
const versionLength = 12

// newGeneration returns the snapshot generation of one server. The content store loads once at start, so a reload is a
// restart, and a restart changes the generation and therefore every validator.
func newGeneration() string {
	return strconv.FormatInt(time.Now().UnixNano(), 36)
}

// policy returns the Cache-Control value of a response of the given class. Fixture mode keeps no-store on every
// response, so authoring reloads stay observable.
func (s *Server) policy(class string) string {
	if s.cfg.Fixture != "" {
		return cacheNoStore
	}
	return class
}

// setPolicy writes the Cache-Control of one response of the given class.
func (s *Server) setPolicy(writer http.ResponseWriter, class string) {
	writer.Header().Set("Cache-Control", s.policy(class))
}

// validator derives the strong ETag of one route under this server's generation. Two routes never share one, because
// the route is part of the hash.
func (s *Server) validator(request *http.Request) string {
	sum := sha256.Sum256([]byte(request.URL.RequestURI()))
	return `"` + s.generation + "-" + hex.EncodeToString(sum[:8]) + `"`
}

// revalidate gives a GET response its revalidation policy and strong validator. A request whose If-None-Match names the
// current validator is answered 304 with no body, and revalidate reports true so the caller writes nothing more. Fixture
// mode issues no validator at all.
func (s *Server) revalidate(writer http.ResponseWriter, request *http.Request) bool {
	s.setPolicy(writer, cacheRevalidate)
	if s.cfg.Fixture != "" {
		return false
	}
	etag := s.validator(request)
	writer.Header().Set("ETag", etag)
	if !ifNoneMatch(request.Header.Get("If-None-Match"), etag) {
		return false
	}
	writer.WriteHeader(http.StatusNotModified)
	return true
}

// ifNoneMatch reports whether an If-None-Match header names the given strong validator. It reads a comma-separated list,
// accepts the weak form of the same tag, and accepts the wildcard.
func ifNoneMatch(header, etag string) bool {
	for candidate := range strings.SplitSeq(header, ",") {
		candidate = strings.TrimPrefix(strings.TrimSpace(candidate), "W/")
		if candidate == "*" || candidate == etag {
			return true
		}
	}
	return false
}

// assetVersions memoizes the content hash of each embedded file, so a page render does not hash a bundle again.
//
//nolint:gochecknoglobals // a process-wide memo of immutable embedded files; every server shares it
var assetVersions sync.Map

// assetVersion returns the content hash that fingerprints one embedded file, or "" when no such file is embedded.
func assetVersion(embedded string) string {
	if known, ok := assetVersions.Load(embedded); ok {
		return known.(string) //nolint:errcheck,forcetypeassert // the map stores only strings
	}
	body, err := staticAssets.ReadFile(embedded)
	if err != nil {
		return ""
	}
	sum := sha256.Sum256(body)
	version := hex.EncodeToString(sum[:])[:versionLength]
	assetVersions.Store(embedded, version)
	return version
}

// servedAssets is the shared script and style allowlist, built once on first use, so a page render does not rebuild it
// per asset link. Each server keeps its own copy from staticFiles; this one is only read.
//
//nolint:gochecknoglobals // a read-only table built once and never written after; a plain function would rebuild it per lookup
var servedAssets = sync.OnceValue(staticFiles)

// embeddedFor maps a served asset URL to the embedded file that answers it, and reports false for a name the server does
// not serve.
func embeddedFor(urlPath string) (string, bool) {
	if rest, ok := strings.CutPrefix(urlPath, "/assets/vendor/"); ok {
		return "assets/vendor/" + rest, true
	}
	embedded, ok := servedAssets()[path.Base(urlPath)]
	return embedded, ok
}

// assetQuery returns the version query that fingerprints one served asset, so a change to the file is a new URL. It fails loudly for a
// name the server does not embed, because the layout must never link an asset that answers nothing.
func assetQuery(urlPath string) (string, error) {
	embedded, ok := embeddedFor(urlPath)
	if !ok {
		return "", fmt.Errorf("%w %q", errUnknownAsset, urlPath)
	}
	version := assetVersion(embedded)
	if version == "" {
		return "", fmt.Errorf("%w %q", errUnembeddedAsset, urlPath)
	}
	return "?v=" + version, nil
}

// assetPolicy writes the cache policy of one embedded file. A request for its current version is immutable for a year;
// any other request for the file revalidates like a page. It reports whether a 304 answered the request.
func (s *Server) assetPolicy(writer http.ResponseWriter, request *http.Request, embedded string) bool {
	version := assetVersion(embedded)
	if version != "" && request.URL.Query().Get("v") == version {
		s.setPolicy(writer, cacheImmutable)
		return false
	}
	return s.revalidate(writer, request)
}

// redirect issues a redirect preserving the request query string. A permanent (308) answer may be cached for an hour; any
// other status is not stored.
func (s *Server) redirect(writer http.ResponseWriter, request *http.Request, destination string, status int) {
	if raw := request.URL.RawQuery; raw != "" {
		destination += "?" + raw
	}
	class := cacheNoStore
	if status == http.StatusPermanentRedirect {
		class = cacheRedirect
	}
	s.setPolicy(writer, class)
	http.Redirect(writer, request, destination, status) //nolint:gosec // destination is a path from the redirect table; only the request's own query is appended
}
