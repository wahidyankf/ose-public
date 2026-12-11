package wiring

import (
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/paritycli"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/httpfetch"
)

// probeTimeout bounds one parity request. Requests are never retried.
const probeTimeout = 30 * time.Second

// ParityHost returns the real process surface of the parity command. It is the only operating-system wiring of the
// paritycli Host, and cmd/parity calls it.
func ParityHost() paritycli.Host {
	return parityHost(os.Getwd)
}

// parityHost wires the process surface around the given working-directory reader,
// so the failure path is testable without removing the test's own directory.
func parityHost(getwd func() (string, error)) paritycli.Host {
	// Without a working directory no relative path can resolve, so the process
	// fails loudly here rather than reporting a misleading repository error.
	working, err := getwd()
	if err != nil {
		panic(fmt.Sprintf("parity: cannot read the working directory: %v", err))
	}
	return paritycli.Host{
		Working:   working,
		Sub:       os.DirFS,
		ReadFile:  os.ReadFile,
		WriteFile: os.WriteFile,
		Fetch:     httpfetch.New(&http.Client{CheckRedirect: httpfetch.NoFollow, Timeout: probeTimeout}),
		Stdout:    os.Stdout,
		Stderr:    os.Stderr,
	}
}
