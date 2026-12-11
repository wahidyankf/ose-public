package integration_test

import (
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// helperEnv selects the role the re-executed test binary plays as a stand-in server process.
const helperEnv = "AYOKODING_READINESS_HELPER"

// TestReadinessHelperProcess is not a test. Re-executed by the readiness tests, it plays a server binary that dies at
// start (a listener the OS refused) or one that stays alive and silent.
func TestReadinessHelperProcess(t *testing.T) {
	t.Parallel()
	switch os.Getenv(helperEnv) {
	case "":
		return
	case "dies":
		fmt.Fprintln(os.Stderr, "ayokoding-web: listen: address already in use") //nolint:errcheck // the fake child's last words; it exits next
		os.Exit(3)                                                               //nolint:forbidigo // the fake child process exits as a real server that cannot listen would
	case "idle":
		time.Sleep(time.Hour)
	}
}

func startHelper(t *testing.T, mode string) *glue.Process {
	t.Helper()
	proc, err := glue.StartBinary(os.Args[0], []string{"-test.run=^TestReadinessHelperProcess$"}, map[string]string{helperEnv: mode})
	if err != nil {
		t.Fatalf("start helper: %v", err)
	}
	t.Cleanup(proc.Stop)
	return proc
}

// freeAddress returns a loopback address nothing listens on.
func freeAddress(t *testing.T) string {
	t.Helper()
	listener, err := (&net.ListenConfig{}).Listen(t.Context(), "tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("pick port: %v", err)
	}
	address := listener.Addr().String()
	if err := listener.Close(); err != nil {
		t.Fatalf("release port: %v", err)
	}
	return address
}

func serveAt(t *testing.T, address string) {
	t.Helper()
	listener, err := (&net.ListenConfig{}).Listen(t.Context(), "tcp", address)
	if err != nil {
		t.Fatalf("listen %s: %v", address, err)
	}
	server := &http.Server{ReadHeaderTimeout: 10 * time.Second, Handler: http.HandlerFunc(func(writer http.ResponseWriter, _ *http.Request) {
		writer.WriteHeader(http.StatusInternalServerError)
	})}
	go func() {
		if err := server.Serve(listener); !errors.Is(err, http.ErrServerClosed) {
			t.Errorf("serve: %v", err)
		}
	}()
	t.Cleanup(func() {
		if err := server.Close(); err != nil {
			t.Errorf("close server: %v", err)
		}
	})
}

// TestWaitReadyReportsAServerThatDiedBeforeListening pins the defect behind the CI flake: a server that exits before it
// answers must be reported with its exit status and stderr at once, not as a bare timeout after a fixed deadline.
//
//nolint:paralleltest // it starts a child process and picks a port by releasing it, which a parallel test could take
func TestWaitReadyReportsAServerThatDiedBeforeListening(t *testing.T) {
	proc := startHelper(t, "dies")
	err := glue.WaitReady("http://"+freeAddress(t)+"/en", proc, func() {})
	if err == nil {
		t.Fatal("WaitReady reported a dead server as ready")
	}
	for _, want := range []string{"exit status 3", "address already in use"} {
		if !strings.Contains(err.Error(), want) {
			t.Errorf("error %q misses %q", err, want)
		}
	}
}

// TestWaitReadyFollowsASlowServerToItsFirstAnswer pins the other half: a live server that listens only after many
// refused probes, more than the old fifteen-second deadline allowed at its probe interval, is waited for. The probe
// count is the clock, so the test needs no sleep. Any HTTP status is an answer.
//
//nolint:paralleltest // it starts a child process and picks a port by releasing it, which a parallel test could take
func TestWaitReadyFollowsASlowServerToItsFirstAnswer(t *testing.T) {
	const oldDeadlineProbes = 15 * 5
	proc := startHelper(t, "idle")
	address := freeAddress(t)
	pauses := 0
	err := glue.WaitReady("http://"+address+"/en", proc, func() {
		pauses++
		if pauses == oldDeadlineProbes+1 {
			serveAt(t, address)
		}
	})
	if err != nil {
		t.Fatalf("WaitReady gave up on a live server: %v", err)
	}
	if pauses <= oldDeadlineProbes {
		t.Fatalf("server answered after %d refused probes; the test must outlast the old deadline", pauses)
	}
}

// TestWaitReadyReturnsAtOnceForAnAnsweringServer checks the plain path: a live server that answers is ready without a pause.
//
//nolint:paralleltest // it starts a child process and picks a port by releasing it, which a parallel test could take
func TestWaitReadyReturnsAtOnceForAnAnsweringServer(t *testing.T) {
	proc := startHelper(t, "idle")
	address := freeAddress(t)
	serveAt(t, address)
	err := glue.WaitReady("http://"+address+"/en", proc, func() { t.Error("a ready server needs no pause") })
	if err != nil {
		t.Fatalf("WaitReady: %v", err)
	}
}
