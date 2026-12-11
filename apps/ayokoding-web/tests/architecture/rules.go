// Package architecture holds the layer rules of ayokoding-web as pure functions, so the source scan in
// tests/integration and the unit tests here share one definition of the dependency rule.
package architecture

import (
	"slices"
	"strings"
)

// Module is the module path every internal import starts with.
const Module = "github.com/wahidyankf/ose-public/apps/ayokoding-web"

// Layer names the hexagonal layer a package belongs to.
type Layer string

// The layers of the app; LayerNone marks a production package that fits no layer.
const (
	LayerNone        Layer = ""
	LayerMain        Layer = "main"
	LayerDomain      Layer = "domain"
	LayerApplication Layer = "application"
	LayerInbound     Layer = "inbound adapter"
	LayerOutbound    Layer = "outbound adapter"
	LayerWiring      Layer = "wiring"
	LayerTestSupport Layer = "test support"
)

// LayerOf maps a package directory, relative to the module root, to its layer.
func LayerOf(rel string) Layer {
	for _, entry := range layerRoots() {
		if under(rel, entry.root) || (entry.includesRoot && rel == entry.root) {
			return entry.layer
		}
	}
	return LayerNone
}

// layerRoot is the directory a layer's packages live under. includesRoot says whether a package at the root
// directory itself belongs to the layer, as cmd, tests, and internal/wiring do.
type layerRoot struct {
	root         string
	layer        Layer
	includesRoot bool
}

// layerRoots lists each layer's root, checked in order.
func layerRoots() []layerRoot {
	return []layerRoot{
		{root: "cmd", layer: LayerMain, includesRoot: true},
		{root: "tests", layer: LayerTestSupport, includesRoot: true},
		{root: "internal/domain", layer: LayerDomain},
		{root: "internal/application", layer: LayerApplication},
		{root: "internal/adapters/in", layer: LayerInbound},
		{root: "internal/adapters/out", layer: LayerOutbound},
		{root: "internal/wiring", layer: LayerWiring, includesRoot: true},
	}
}

// under reports whether rel is a package strictly below the layer root.
func under(rel, root string) bool {
	return strings.HasPrefix(rel, root+"/")
}

// Violations lists every import of the package at rel that breaks the dependency rule. Each entry names the import
// and the rule it breaks.
func Violations(rel string, imports []string) []string {
	layer := LayerOf(rel)
	if layer == LayerTestSupport {
		return nil
	}
	if layer == LayerNone {
		return []string{rel + ": package fits no layer"}
	}
	var found []string
	for _, imported := range imports {
		if reason := breach(layer, rel, imported); reason != "" {
			found = append(found, imported+": "+reason)
		}
	}
	return found
}

// breach returns why the layer may not import imported, or "" when it may.
func breach(layer Layer, rel, imported string) string {
	switch {
	case isStandard(imported):
		return standardBreach(layer, imported)
	case imported == Module || strings.HasPrefix(imported, Module+"/"):
		return internalBreach(layer, rel, strings.TrimPrefix(strings.TrimPrefix(imported, Module), "/"))
	default:
		return thirdPartyBreach(layer)
	}
}

// isStandard reports whether an import path names a standard library package: its first element has no dot.
func isStandard(imported string) bool {
	first, _, _ := strings.Cut(imported, "/")
	return !strings.Contains(first, ".")
}

// standardBreach refuses the effectful standard packages in the domain and application layers. The rest of the
// standard library is pure computation, and net/url only parses values. io/fs is the read-only file-system port: an
// application use case may read through it, the domain may not read at all.
func standardBreach(layer Layer, imported string) string {
	if layer != LayerDomain && layer != LayerApplication {
		return ""
	}
	if effectful(imported) || (layer == LayerDomain && imported == "io/fs") {
		return string(layer) + " code does no I/O, so it may not import this standard package"
	}
	return ""
}

// effectful reports whether a standard package reaches the process, the disk, the network, or the clock source.
func effectful(imported string) bool {
	switch imported {
	case "os", "os/exec", "os/signal", "os/user", "syscall", "net", "net/http", "net/rpc", "net/smtp",
		"database/sql", "embed", "io/ioutil", "log", "log/slog", "log/syslog", "path/filepath", "plugin",
		"unsafe", "runtime", "runtime/debug":
		return true
	}
	return strings.HasPrefix(imported, "net/http/") || strings.HasPrefix(imported, "database/sql/")
}

// thirdPartyBreach allows third-party modules only in adapters and wiring.
func thirdPartyBreach(layer Layer) string {
	switch layer {
	case LayerInbound, LayerOutbound, LayerWiring:
		return ""
	case LayerNone, LayerMain, LayerDomain, LayerApplication, LayerTestSupport:
		return string(layer) + " code may not import a third-party module"
	}
	return ""
}

// internalBreach applies the dependency rule between two packages of this module.
func internalBreach(layer Layer, rel, target string) string {
	targetLayer := LayerOf(target)
	if targetLayer == LayerTestSupport {
		return "production code may not import test support"
	}
	if targetLayer == LayerMain {
		return "no package may import a command"
	}
	allowed := map[Layer][]Layer{
		LayerDomain:      {LayerDomain},
		LayerApplication: {LayerDomain, LayerApplication},
		LayerInbound:     {LayerDomain, LayerApplication},
		LayerOutbound:    {LayerDomain, LayerApplication},
		LayerWiring:      {LayerDomain, LayerApplication, LayerInbound, LayerOutbound, LayerWiring},
		LayerMain:        {LayerInbound, LayerWiring},
		// Unlayered packages and test support import nothing the layer rule admits.
		LayerNone:        nil,
		LayerTestSupport: nil,
	}[layer]
	if slices.Contains(allowed, targetLayer) {
		return ""
	}
	if target == rel {
		return ""
	}
	return string(layer) + " code may not import " + describe(targetLayer)
}

// describe names a target layer in a violation message.
func describe(layer Layer) string {
	if layer == LayerNone {
		return "a package that fits no layer"
	}
	return string(layer) + " code"
}
