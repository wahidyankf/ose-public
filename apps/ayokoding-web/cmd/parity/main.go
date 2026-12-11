// Command parity builds the previous-site URL inventory and reports the new app's
// gaps against it. It is a thin entry: the behaviour lives in internal/adapters/in/paritycli
// and internal/application/parity, and internal/wiring supplies the process surface.
package main

import (
	"os"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/paritycli"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"
)

// exit and hostFor are the process seams main uses. The real process keeps
// os.Exit and wiring.ParityHost; unit tests replace them with doubles.
//
//nolint:gochecknoglobals // process seams: a test reaches main only through them
var (
	exit    = os.Exit
	hostFor = wiring.ParityHost
)

func main() {
	exit(paritycli.Run(os.Args[1:], hostFor()))
}
