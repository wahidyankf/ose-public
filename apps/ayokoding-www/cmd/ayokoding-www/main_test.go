package main

import (
	"bytes"
	"context"
	"errors"
	"io/fs"
	"net" //nolint:depguard // listener and address types for the fakes; this test opens no socket
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"testing/fstest"
	"time"
)

// noLauncher reports every launcher variable as unset.
func noLauncher(string) (string, bool) { return "", false }

// refusedRoot stands for a source root the operating system refused.
func refusedRoot(string) fs.FS { return refusedFS{} }

type refusedFS struct{}

func (refusedFS) Open(string) (fs.File, error) { return nil, fs.ErrPermission }

// immediateNotify returns a context that is already canceled, as a shutdown
// signal that arrived before the server started.
func immediateNotify(parent context.Context) (context.Context, context.CancelFunc) {
	ctx, cancel := context.WithCancel(parent)
	cancel()
	return ctx, cancel
}

// quietNotify returns a context that stays live until the launcher stops.
func quietNotify(parent context.Context) (context.Context, context.CancelFunc) {
	return context.WithCancel(parent)
}

// blockingListener accepts no connection until it is closed, as an idle
// listener does, and then reports the closure.
type blockingListener struct {
	once   sync.Once
	closed chan struct{}
	addr   net.Addr
}

func newBlockingListener() *blockingListener {
	return &blockingListener{closed: make(chan struct{}), addr: &net.TCPAddr{IP: net.IPv4(127, 0, 0, 1), Port: 3102}}
}

func (l *blockingListener) Accept() (net.Conn, error) {
	<-l.closed
	return nil, net.ErrClosed
}

func (l *blockingListener) Close() error {
	l.once.Do(func() { close(l.closed) })
	return nil
}

func (l *blockingListener) Addr() net.Addr { return l.addr }

// refusingListener fails every accept, as a broken socket does.
type refusingListener struct{ addr net.Addr }

func (refusingListener) Accept() (net.Conn, error) {
	return nil, errors.New("accept refused")
}

func (refusingListener) Close() error { return nil }

func (l refusingListener) Addr() net.Addr { return l.addr }

// unitTestTime is the fixed wall time every test host reports, so deadline
// assertions compare exact values instead of reading the wall clock.
func unitTestTime() time.Time {
	return time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)
}

func testHost(stderr *bytes.Buffer, listen func(string) (net.Listener, error), notify func(context.Context) (context.Context, context.CancelFunc)) host {
	return host{
		environment: noLauncher,
		root:        refusedRoot,
		listen:      listen,
		notify:      notify,
		shutdown:    refuseShutdown,
		now:         unitTestTime,
		stderr:      stderr,
	}
}

// refuseShutdown is the shutdown double for tests that exit through a
// canceled context without asserting shutdown semantics: it closes the
// listener the way a real Shutdown does so Serve returns, and returns what Close
// returns, which is success, so run keeps exiting clean. Only the shutdown tests wire their own probe.
func refuseShutdown(server *http.Server, _ context.Context) error { //nolint:revive // matches the (*http.Server).Shutdown method expression the seam holds
	return server.Close()
}

func TestRunRejectsInvalidFlag(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listened := false
	process := testHost(&stderr, func(string) (net.Listener, error) {
		listened = true
		return nil, errors.New("must not listen")
	}, quietNotify)
	if status := run([]string{"--bogus"}, process); status != 1 {
		t.Fatalf("status = %d, want 1 for an unknown flag", status)
	}
	if listened {
		t.Fatal("an invalid configuration must not open a listener")
	}
	if !strings.Contains(stderr.String(), `unknown flag "--bogus"`) {
		t.Fatalf("stderr = %q, want the unknown-flag diagnostic", stderr.String())
	}
}

func TestRunReportsListenFailure(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	process := testHost(&stderr, func(address string) (net.Listener, error) {
		if address != "127.0.0.1:3102" {
			t.Fatalf("listen address = %q, want the loopback default port", address)
		}
		return nil, errors.New("address in use")
	}, quietNotify)
	if status := run([]string{"--fixture", "parity"}, process); status != 1 {
		t.Fatalf("status = %d, want 1 when the listener cannot bind", status)
	}
	if !strings.Contains(stderr.String(), "listen: address in use") {
		t.Fatalf("stderr = %q, want the listen diagnostic", stderr.String())
	}
}

// TestRunListensOnConfiguredHost binds the address the environment names, so a container can accept traffic on its network.
func TestRunListensOnConfiguredHost(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	process := testHost(&stderr, func(address string) (net.Listener, error) {
		if address != "0.0.0.0:3300" {
			t.Fatalf("listen address = %q, want 0.0.0.0:3300", address)
		}
		return nil, errors.New("address in use")
	}, quietNotify)
	process.environment = func(key string) (string, bool) {
		if key == "AYOKODING_WEB_HOST" {
			return "0.0.0.0", true
		}
		return "", false
	}
	if status := run([]string{"--port", "3300", "--fixture", "parity"}, process); status != 1 {
		t.Fatalf("status = %d, want 1 when the listener cannot bind", status)
	}
}

func TestRunServesUntilShutdown(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	// The shutdown context is already canceled, so the serve goroutine closes
	// the server at once and run returns without a timer.
	listener := newBlockingListener()
	process := testHost(&stderr, func(string) (net.Listener, error) { return listener, nil }, immediateNotify)
	if status := run([]string{"--port", "3300", "--fixture", "parity"}, process); status != 0 {
		t.Fatalf("status = %d, want 0 after a clean shutdown; stderr %q", status, stderr.String())
	}
	if stderr.Len() != 0 {
		t.Fatalf("clean shutdown must not write diagnostics, got %q", stderr.String())
	}
}

func TestRunReportsServeFailure(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	process := testHost(&stderr, func(string) (net.Listener, error) {
		return refusingListener{addr: &net.TCPAddr{IP: net.IPv4(127, 0, 0, 1), Port: 3102}}, nil
	}, quietNotify)
	if status := run([]string{"--fixture", "parity"}, process); status != 1 {
		t.Fatalf("status = %d, want 1 when serving fails", status)
	}
	if !strings.Contains(stderr.String(), "serve: accept refused") {
		t.Fatalf("stderr = %q, want the serve diagnostic", stderr.String())
	}
}

//nolint:paralleltest // it swaps the package-level exit, hostFor and os.Args seams, so it runs alone
func TestMainExitsWithTheRunStatus(t *testing.T) {
	var stderr bytes.Buffer
	code := -1
	savedExit, savedHost, savedArgs := exit, hostFor, os.Args
	t.Cleanup(func() { exit, hostFor, os.Args = savedExit, savedHost, savedArgs })
	exit = func(status int) { code = status }
	hostFor = func() host { return testHost(&stderr, nil, quietNotify) }
	os.Args = []string{"ayokoding-www", "--bogus"}
	main()
	if code != 1 {
		t.Fatalf("exit status = %d, want 1 for an unknown flag", code)
	}
}

func TestOSHostWiresEveryProcessSurface(t *testing.T) {
	t.Parallel()
	process := osHost()
	if process.environment == nil || process.root == nil || process.listen == nil || process.notify == nil || process.stderr == nil {
		t.Fatalf("osHost left a process surface unwired: %+v", process)
	}
	// An address that does not parse fails before any socket is opened.
	if _, err := process.listen("not-an-address"); err == nil {
		t.Fatal("listen must reject an unparsable address")
	}
	ctx, stop := process.notify(context.Background())
	stop()
	<-ctx.Done()
	if process.root("unused") == nil {
		t.Fatal("root must return a file system")
	}
}

// TestRunRefusesADefaultStartWithoutAReadableCorpus pins the fail-fast rule:
// with no fixture and no repository above the working directory, startup exits
// non-zero, names the setting, and opens no listener.
func TestRunRefusesADefaultStartWithoutAReadableCorpus(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listened := false
	process := testHost(&stderr, func(string) (net.Listener, error) {
		listened = true
		return nil, errors.New("must not listen")
	}, quietNotify)
	if status := run(nil, process); status != 1 {
		t.Fatalf("status = %d, want 1 when no corpus can be read", status)
	}
	if listened {
		t.Fatal("a refused default start must not open a listener")
	}
	if !strings.Contains(stderr.String(), "AYOKODING_WEB_CONTENT_DIR") {
		t.Fatalf("stderr = %q, want the content-root setting named", stderr.String())
	}
}

// TestRunRefusesAFixtureStartWithAnUnreadableNamedRoot pins the other half of
// the fail-fast rule: a selected fixture still reads an explicitly named root,
// and a root the operating system refuses stops startup before any listener
// opens, instead of serving the fixture over it. The refusal is injected
// through the root seam, so it holds on every platform and for every user.
func TestRunRefusesAFixtureStartWithAnUnreadableNamedRoot(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listened := false
	process := testHost(&stderr, func(string) (net.Listener, error) {
		listened = true
		return nil, errors.New("must not listen")
	}, quietNotify)
	process.environment = func(name string) (string, bool) {
		if name == "AYOKODING_WEB_CONTENT_DIR" {
			return "refused-content", true
		}
		return "", false
	}
	if status := run([]string{"--fixture", "parity"}, process); status != 1 {
		t.Fatalf("status = %d, want 1 when the named content root is refused", status)
	}
	if listened {
		t.Fatal("a refused named root must not open a listener")
	}
	for _, want := range []string{"AYOKODING_WEB_CONTENT_DIR", `"refused-content"`, "cannot be read"} {
		if !strings.Contains(stderr.String(), want) {
			t.Fatalf("stderr = %q, want it to contain %q", stderr.String(), want)
		}
	}
}

// TestRunServesTheDefaultCorpusFromTheRepository starts the default corpus
// over a temporary repository: the launcher logs the roots it chose, then
// serves until shutdown.
func TestRunServesTheDefaultCorpusFromTheRepository(t *testing.T) {
	t.Parallel()
	// The repository is an in-memory tree: unit scope reads no disk. Only the
	// repository marker and the two default corpus directories exist; every
	// other directory answers as missing.
	repo := filepath.Join(string(filepath.Separator), "fake-repo")
	contentDir := filepath.Join(repo, "apps", "ayokoding-www", "content")
	manifestsDir := filepath.Join(repo, "apps", "ayokoding-www", "manifests")
	root := func(dir string) fs.FS {
		switch dir {
		case repo:
			return fstest.MapFS{"repo-config.yml": {Data: []byte("# marker\n")}}
		case contentDir, manifestsDir:
			return fstest.MapFS{".keep": {Data: nil}}
		}
		return missingFS{}
	}
	var stderr bytes.Buffer
	listener := newBlockingListener()
	process := testHost(&stderr, func(string) (net.Listener, error) { return listener, nil }, immediateNotify)
	process.root = root
	process.working = filepath.Join(repo, "apps", "ayokoding-www")
	if status := run(nil, process); status != 0 {
		t.Fatalf("status = %d, want 0 after a clean shutdown; stderr %q", status, stderr.String())
	}
	if !strings.Contains(stderr.String(), "serving the real corpus: content "+filepath.Join(repo, "apps", "ayokoding-www", "content")) {
		t.Fatalf("stderr = %q, want the chosen content root logged", stderr.String())
	}
}

// missingFS answers every path as absent, so a directory that is not in the
// in-memory repository reads as missing.
type missingFS struct{}

func (missingFS) Open(string) (fs.File, error) { return nil, fs.ErrNotExist }

// shutdownProbe records the graceful shutdown run requests: how many times it
// ran, the deadline it carried, and an optional release gate that holds the
// server open until the test lets it finish. err is the drain result the
// probe reports: nil for a clean drain, a sentinel for a failed one.
type shutdownProbe struct {
	calls         atomic.Int32
	deadline      time.Time
	headerTimeout time.Duration
	called        chan struct{}
	release       chan struct{}
	err           error
	// readyDuringDrain is the status the readiness route answered at the moment Shutdown was called.
	readyDuringDrain int
}

func newShutdownProbe() *shutdownProbe {
	return &shutdownProbe{called: make(chan struct{}), release: make(chan struct{})}
}

// errShutdownDrain is the sentinel a failing drain reports, so the test can
// tell a waited-for shutdown apart from a path that never shut down.
var errShutdownDrain = errors.New("drain failed")

func (probe *shutdownProbe) shutdown(server *http.Server, ctx context.Context) error { //nolint:revive // matches the (*http.Server).Shutdown method expression the seam holds
	probe.calls.Add(1)
	readiness := httptest.NewRecorder()
	server.Handler.ServeHTTP(readiness, httptest.NewRequestWithContext(ctx, http.MethodGet, "/readyz", nil))
	probe.readyDuringDrain = readiness.Code
	probe.headerTimeout = server.ReadHeaderTimeout
	if deadline, ok := ctx.Deadline(); ok {
		probe.deadline = deadline
	}
	close(probe.called)
	<-probe.release
	if err := server.Close(); err != nil {
		return err
	}
	return probe.err
}

func TestRunShutsDownGracefully(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listener := newBlockingListener()
	process := testHost(&stderr, func(string) (net.Listener, error) { return listener, nil }, immediateNotify)
	probe := newShutdownProbe()
	close(probe.release)
	process.shutdown = probe.shutdown
	if status := run([]string{"--port", "3300", "--fixture", "parity"}, process); status != 0 {
		t.Fatalf("status = %d, want 0 after a graceful shutdown; stderr %q", status, stderr.String())
	}
	if probe.readyDuringDrain != http.StatusServiceUnavailable {
		t.Fatalf("readyz when Shutdown was called = %d, want 503 so the deploy slots stop routing", probe.readyDuringDrain)
	}
	if calls := probe.calls.Load(); calls != 1 {
		t.Fatalf("shutdown calls = %d, want exactly 1 graceful shutdown", calls)
	}
	if want := unitTestTime().Add(shutdownTimeout); !probe.deadline.Equal(want) {
		t.Fatalf("shutdown deadline = %v, want exactly %v", probe.deadline, want)
	}
}

// TestRunBoundsTheRequestHeaderRead pins the slow-sender guard: the server run
// starts must bound how long a client may take to send its request headers.
func TestRunBoundsTheRequestHeaderRead(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listener := newBlockingListener()
	process := testHost(&stderr, func(string) (net.Listener, error) { return listener, nil }, immediateNotify)
	probe := newShutdownProbe()
	close(probe.release)
	process.shutdown = probe.shutdown
	if status := run([]string{"--port", "3302", "--fixture", "parity"}, process); status != 0 {
		t.Fatalf("status = %d, want 0 after a graceful shutdown; stderr %q", status, stderr.String())
	}
	if probe.headerTimeout != readHeaderTimeout {
		t.Fatalf("ReadHeaderTimeout = %v, want %v", probe.headerTimeout, readHeaderTimeout)
	}
}

func TestRunWaitsForShutdownRelease(t *testing.T) {
	t.Parallel()
	var stderr bytes.Buffer
	listener := newBlockingListener()
	var cancel context.CancelFunc
	started := make(chan struct{})
	notify := func(parent context.Context) (context.Context, context.CancelFunc) {
		var ctx context.Context
		ctx, cancel = context.WithCancel(parent)
		close(started)
		return ctx, cancel
	}
	process := testHost(&stderr, func(string) (net.Listener, error) { return listener, nil }, notify)
	probe := newShutdownProbe()
	probe.err = errShutdownDrain
	process.shutdown = probe.shutdown
	done := make(chan int, 1)
	go func() { done <- run([]string{"--port", "3301", "--fixture", "parity"}, process) }()
	<-started
	cancel()
	// Either the shutdown ran, or run returned without shutting down. Serve
	// cannot return first: the listener only closes inside the probe, after
	// called, so done is never ready before called on a graceful path.
	select {
	case <-probe.called:
	case status := <-done:
		t.Fatalf("run returned %d without shutting down; the drain was not awaited", status)
	}
	close(probe.release)
	if status := <-done; status != 1 {
		t.Fatalf("status = %d, want 1 for the failed drain; stderr %q", status, stderr.String())
	}
	if !strings.Contains(stderr.String(), errShutdownDrain.Error()) {
		t.Fatalf("stderr = %q, want the drain failure", stderr.String())
	}
}
