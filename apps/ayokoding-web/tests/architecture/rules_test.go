package architecture_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/architecture"
)

const module = architecture.Module

func TestLayerOfMapsEachPackageToItsLayer(t *testing.T) {
	t.Parallel()
	cases := map[string]architecture.Layer{
		"cmd/ayokoding-web":                   architecture.LayerMain,
		"cmd/parity":                          architecture.LayerMain,
		"internal/domain/content":             architecture.LayerDomain,
		"internal/application/calculatorpage": architecture.LayerApplication,
		"internal/adapters/in/web":            architecture.LayerInbound,
		"internal/adapters/out/markdown":      architecture.LayerOutbound,
		"internal/wiring":                     architecture.LayerWiring,
		"tests/internal/glue":                 architecture.LayerTestSupport,
		"internal/web":                        architecture.LayerNone,
		"internal/adapters/sideways/anything": architecture.LayerNone,
	}
	for rel, want := range cases {
		if got := architecture.LayerOf(rel); got != want {
			t.Errorf("LayerOf(%q) = %q, want %q", rel, got, want)
		}
	}
}

func TestViolationsReportSyntheticBreaches(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name    string
		rel     string
		imports []string
		want    string
	}{
		{"domain reads the disk", "internal/domain/content", []string{"os"}, "os"},
		{"domain serves http", "internal/domain/search", []string{"net/http"}, "net/http"},
		{"domain walks file paths", "internal/domain/search", []string{"path/filepath"}, "path/filepath"},
		{"domain reads through the file-system port", "internal/domain/coursepaths", []string{"io/fs"}, "io/fs"},
		{"domain uses a third-party module", "internal/domain/content", []string{"github.com/yuin/goldmark"}, "goldmark"},
		{"domain imports application", "internal/domain/content", []string{module + "/internal/application/parity"}, "application/parity"},
		{"domain imports an adapter", "internal/domain/content", []string{module + "/internal/adapters/out/markdown"}, "adapters/out/markdown"},
		{"application imports an adapter", "internal/application/parity", []string{module + "/internal/adapters/out/httpfetch"}, "adapters/out/httpfetch"},
		{"application starts a process", "internal/application/parity", []string{"os/exec"}, "os/exec"},
		{"application imports wiring", "internal/application/parity", []string{module + "/internal/wiring"}, "wiring"},
		{"in-adapter imports an out-adapter", "internal/adapters/in/web", []string{module + "/internal/adapters/out/contentfs"}, "adapters/out/contentfs"},
		{"in-adapter imports another in-adapter", "internal/adapters/in/web", []string{module + "/internal/adapters/in/paritycli"}, "adapters/in/paritycli"},
		{"in-adapter imports wiring", "internal/adapters/in/web", []string{module + "/internal/wiring"}, "wiring"},
		{"out-adapter imports another out-adapter", "internal/adapters/out/contentfs", []string{module + "/internal/adapters/out/markdown"}, "adapters/out/markdown"},
		{"out-adapter imports an in-adapter", "internal/adapters/out/contentfs", []string{module + "/internal/adapters/in/web"}, "adapters/in/web"},
		{"main imports a domain package", "cmd/ayokoding-web", []string{module + "/internal/domain/content"}, "domain/content"},
		{"main imports an out-adapter", "cmd/ayokoding-web", []string{module + "/internal/adapters/out/contentfs"}, "adapters/out/contentfs"},
		{"main imports a third-party module", "cmd/parity", []string{"gopkg.in/yaml.v3"}, "yaml"},
		{"production imports test support", "internal/wiring", []string{module + "/tests/internal/glue"}, "tests/internal/glue"},
		{"a package fits no layer", "internal/web", []string{"fmt"}, "fits no layer"},
		{"wiring imports main", "internal/wiring", []string{module + "/cmd/parity"}, "cmd/parity"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			got := architecture.Violations(tc.rel, tc.imports)
			if len(got) != 1 || !strings.Contains(got[0], tc.want) {
				t.Errorf("Violations(%q, %v) = %q, want one naming %q", tc.rel, tc.imports, got, tc.want)
			}
		})
	}
}

func TestViolationsAllowTheDependencyRule(t *testing.T) {
	t.Parallel()
	cases := allowedImportCases()
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if got := architecture.Violations(tc.rel, tc.imports); len(got) != 0 {
				t.Errorf("Violations(%q, %v) = %q, want none", tc.rel, tc.imports, got)
			}
		})
	}
}

// importCase is a package directory and the imports it declares.
type importCase struct {
	name    string
	rel     string
	imports []string
}

// allowedImportCases are imports the dependency rule allows, one per layer edge.
func allowedImportCases() []importCase {
	return []importCase{
		{
			"domain uses pure std and another domain package", "internal/domain/search",
			[]string{"strings", "sort", "time", "net/url", "encoding/json", module + "/internal/domain/content"},
		},
		{
			"application uses domain", "internal/application/calculatorpage",
			[]string{"fmt", module + "/internal/domain/calculator"},
		},
		{
			"application reads through the file-system port", "internal/application/parity",
			[]string{"io/fs", module + "/internal/domain/redirect"},
		},
		{
			"application uses another application package", "internal/application/parity",
			[]string{module + "/internal/application/calculatorpage"},
		},
		{
			"in-adapter uses application, domain and a library", "internal/adapters/in/web",
			[]string{
				"net/http", "html/template", module + "/internal/application/calculatorpage",
				module + "/internal/domain/content",
			},
		},
		{
			"out-adapter uses domain, application and libraries", "internal/adapters/out/markdown",
			[]string{
				"os", "github.com/yuin/goldmark", module + "/internal/domain/content",
				module + "/internal/application/parity",
			},
		},
		{
			"wiring assembles adapters", "internal/wiring",
			[]string{
				"os", module + "/internal/adapters/in/web", module + "/internal/adapters/out/contentfs",
				module + "/internal/domain/content", module + "/internal/application/parity",
			},
		},
		{
			"main uses wiring and an in-adapter", "cmd/ayokoding-web",
			[]string{"os", "net/http", module + "/internal/wiring", module + "/internal/adapters/in/web"},
		},
		{
			"test support may import anything", "tests/internal/glue",
			[]string{
				"os/exec", "github.com/cucumber/godog", module + "/internal/wiring",
				module + "/internal/adapters/out/contentfs",
			},
		},
	}
}
