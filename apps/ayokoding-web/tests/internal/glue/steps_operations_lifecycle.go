package glue

import (
	"bufio"
	"bytes"
	"context"
	"fmt"
	"io"
	"net" //nolint:depguard // the integration and e2e adapters open loopback sockets; the unit adapter opens none
	"net/http"
	"net/http/httptest"
	"strconv"
	"sync"
	"syscall"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"
)

// stepDeadline bounds one wait a lifecycle step makes on the app, so a stuck scenario fails instead of hanging.
const stepDeadline = 10 * time.Second

// missingPageRoute is a page the app does not serve, so its answer is a 404.
const missingPageRoute = "/en/not-a-real-page"

// largeAssetRoute is a vendored script the app serves in full: its body is several megabytes.
const largeAssetRoute = "/assets/vendor/mermaid/mermaid.min.js"

// smallReceiveBuffer is the receive buffer, in bytes, a process test client keeps.
const smallReceiveBuffer = 4096

// permanentRedirectRoute is a page the app answers with a permanent redirect.
const permanentRedirectRoute = "/en/learn/information-security/by-example"

// memAddress names the in-memory listener.
type memAddress struct{}

func (memAddress) Network() string { return "in-memory" }
func (memAddress) String() string  { return "in-memory" }

// memListener hands the server one in-memory connection per scenario request, so the unit adapter drives an
// in-progress request and a shutdown without a socket.
type memListener struct {
	conns     chan net.Conn
	closed    chan struct{}
	closeOnce sync.Once
}

// Accept returns the next in-memory connection, or net.ErrClosed once the listener is closed.
func (l *memListener) Accept() (net.Conn, error) {
	select {
	case conn := <-l.conns:
		return conn, nil
	case <-l.closed:
		return nil, net.ErrClosed
	}
}

// Close ends Accept. Shutdown closes the listener first, so the closed channel marks that a shutdown has begun.
func (l *memListener) Close() error {
	l.closeOnce.Do(func() { close(l.closed) })
	return nil
}

// Addr implements net.Listener.
func (*memListener) Addr() net.Addr { return memAddress{} }

// memServer serves the scenario handler over the in-memory listener.
type memServer struct {
	listener   *memListener
	httpServer *http.Server
}

// headerReply is one response of a header scenario, kept for its Then step.
type headerReply struct {
	target string
	status int
	header http.Header
}

// ensureMemServer starts the scenario server over the in-memory listener the first time it is needed.
func (w *World) ensureMemServer() {
	if w.mem != nil {
		return
	}
	listener := &memListener{conns: make(chan net.Conn, 4), closed: make(chan struct{})}
	httpServer := &http.Server{Handler: w.handler, ReadHeaderTimeout: stepDeadline}
	go func() {
		_ = httpServer.Serve(listener) //nolint:errcheck // Serve returns http.ErrServerClosed after a shutdown, which the scenario asserts through its result
	}()
	w.mem = &memServer{listener: listener, httpServer: httpServer}
	w.stops = append(w.stops, func() { _ = httpServer.Close() }) //nolint:errcheck // the scenario is over; a close error has nowhere to go
}

// ensureProcess starts the app binary on a free loopback port the first time a process scenario needs it.
func (w *World) ensureProcess() error {
	if w.process != nil {
		return nil
	}
	port, err := realFreePort()
	if err != nil {
		return err
	}
	proc, err := StartBinary(SuiteBinary, []string{"--port", strconv.Itoa(port), "--fixture", "parity"}, nil)
	if err != nil {
		return err
	}
	w.stops = append(w.stops, proc.Stop)
	base := fmt.Sprintf("http://127.0.0.1:%d", port)
	if err := WaitReady(base+"/en", proc, readyPause); err != nil {
		return err
	}
	w.process = proc
	w.processPort = port
	w.baseURL = base
	return nil
}

// processAddress is the loopback address of the scenario's app process.
func (w *World) processAddress() string {
	return fmt.Sprintf("127.0.0.1:%d", w.processPort)
}

// dialProcess opens a TCP connection to the app process. The receive buffer is kept small, so a large answer cannot be
// written in full until the client reads it: the server then stays busy with the answer while the scenario goes on.
func (w *World) dialProcess() (net.Conn, error) {
	if err := w.ensureProcess(); err != nil {
		return nil, err
	}
	dialer := net.Dialer{Timeout: stepDeadline, Control: func(_, _ string, raw syscall.RawConn) error {
		var sockErr error
		if err := raw.Control(func(fd uintptr) {
			sockErr = syscall.SetsockoptInt(int(fd), syscall.SOL_SOCKET, syscall.SO_RCVBUF, smallReceiveBuffer)
		}); err != nil {
			return err
		}
		return sockErr
	}}
	return dialer.Dial("tcp", w.processAddress())
}

// StepContentCatalogLoading runs the step "the content catalog is still loading". The server answers before any
// catalog is seeded: the unit adapter serves it in process, the other adapters on a loopback socket.
func (w *World) StepContentCatalogLoading() error {
	deps := wiring.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = nil
	w.server = web.NewServer(w.cfg, deps)
	w.handler = w.server.Handler()
	if w.adapter == "unit" {
		return nil
	}
	srv := httptest.NewServer(w.handler)
	w.stops = append(w.stops, srv.Close)
	w.baseURL = srv.URL
	return nil
}

// StepVisitorBeganLargeRequest runs the step "a visitor has begun a request for a large asset that is still in progress".
// The request is complete, so the server accepts it and starts answering; the first byte of the answer is read, and the
// rest is left for the Then steps, so the answer is still being written when the scenario sends SIGTERM.
func (w *World) StepVisitorBeganLargeRequest() error {
	var conn net.Conn
	var err error
	if w.adapter == "unit" {
		w.ensureMemServer()
		client, server := net.Pipe()
		w.mem.listener.conns <- server
		conn = client
	} else {
		conn, err = w.dialProcess()
		if err != nil {
			return err
		}
	}
	if err := conn.SetDeadline(time.Now().Add(stepDeadline)); err != nil {
		_ = conn.Close() //nolint:errcheck // the deadline failure is the reported error
		return err
	}
	if _, err := conn.Write([]byte("GET " + largeAssetRoute + " HTTP/1.1\r\nHost: ayokoding.test\r\n\r\n")); err != nil {
		_ = conn.Close() //nolint:errcheck // the write failure is the reported error
		return fail("begin request %s: %v", largeAssetRoute, err)
	}
	head := make([]byte, 1)
	if _, err := io.ReadFull(conn, head); err != nil {
		_ = conn.Close() //nolint:errcheck // the read failure is the reported error
		return fail("the answer to %s did not start: %v", largeAssetRoute, err)
	}
	w.inflight = conn
	w.inflightHead = head
	return nil
}

// StepSigtermArrives runs the step "SIGTERM arrives". The unit adapter runs the shutdown sequence the launcher runs:
// the readiness flag turns down, then the listener closes and the server drains. The other adapters send the signal to
// the app process and wait until its listener has closed, so the drain has begun before the scenario goes on.
func (w *World) StepSigtermArrives() error {
	if w.adapter == "unit" {
		return w.unitShutdown()
	}
	if err := w.ensureProcess(); err != nil {
		return err
	}
	if err := w.process.cmd.Process.Signal(syscall.SIGTERM); err != nil {
		return fail("send SIGTERM: %v", err)
	}
	return waitListenerClosed(w.processAddress())
}

// unitShutdown starts the drain in process: BeginDrain first, then Shutdown, as the launcher orders them.
func (w *World) unitShutdown() error {
	w.ensureMemServer()
	w.server.BeginDrain()
	result := make(chan error, 1)
	w.shutdownErr = result
	httpServer := w.mem.httpServer
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), web.ShutdownBudget)
		defer cancel()
		result <- httpServer.Shutdown(ctx)
	}()
	<-w.mem.listener.closed
	return nil
}

// waitListenerClosed waits until nothing accepts connections at address, which means the drain has started.
func waitListenerClosed(address string) error {
	deadline := time.Now().Add(stepDeadline)
	for time.Now().Before(deadline) {
		if !listening(address) {
			return nil
		}
		time.Sleep(10 * time.Millisecond)
	}
	return fail("the listener at %s is still open after SIGTERM", address)
}

// listening reports whether a connection to address succeeds. The probe connection is closed at once.
func listening(address string) bool {
	dialer := net.Dialer{Timeout: time.Second}
	conn, err := dialer.DialContext(context.Background(), "tcp", address)
	if err != nil {
		return false
	}
	_ = conn.Close() //nolint:errcheck // a probe connection has nothing to report
	return true
}

// StepVisitorFinishesRequest runs the step "the visitor finishes the request": it reads the rest of the answer and
// checks the body is complete.
func (w *World) StepVisitorFinishesRequest() error {
	conn := w.inflight
	if conn == nil {
		return fail("no request is in progress")
	}
	w.inflight = nil
	defer conn.Close() //nolint:errcheck // the answer is read; closing the scenario connection has nothing to report
	if err := conn.SetDeadline(time.Now().Add(stepDeadline)); err != nil {
		return err
	}
	reader := io.MultiReader(bytes.NewReader(w.inflightHead), conn)
	w.inflightHead = nil
	response, err := http.ReadResponse(bufio.NewReader(reader), nil)
	if err != nil {
		return fail("read the answer to the in-progress request: %v", err)
	}
	defer response.Body.Close() //nolint:errcheck // the body is read in full below
	body, err := io.ReadAll(response.Body)
	if err != nil {
		return fail("read the body of the in-progress request: %v", err)
	}
	if response.ContentLength >= 0 && int64(len(body)) != response.ContentLength {
		return fail("body is incomplete: %d of %d bytes", len(body), response.ContentLength)
	}
	w.status = response.StatusCode
	w.header = response.Header
	w.body = string(body)
	return nil
}

// StepVisitorDoesNotGetStatus200 runs the step "a visitor requesting "<target>" does not receive status 200". Once a
// shutdown has closed the listener no new request reaches the app, so the process adapter counts an answer of no status
// as no answer. The unit adapter asks the in-process handler, which answers 503 once the readiness flag is down.
func (w *World) StepVisitorDoesNotGetStatus200(target string) error {
	if w.adapter == "unit" {
		if err := w.get(target); err != nil {
			return err
		}
		return w.mustStatus(http.StatusServiceUnavailable)
	}
	if status := w.processAnswer(target); status == http.StatusOK {
		return fail("%s answered 200 after SIGTERM", target)
	}
	return nil
}

// processAnswer returns the status the app process answers for target, or 0 when it answers nothing: nothing accepts the
// connection once a shutdown has closed the listener, and a connection the server closes before its status line answers
// nothing either.
func (w *World) processAnswer(target string) int {
	dialer := net.Dialer{Timeout: time.Second}
	conn, err := dialer.DialContext(context.Background(), "tcp", w.processAddress())
	if err != nil {
		return 0
	}
	defer conn.Close() //nolint:errcheck // the probe connection has nothing to report
	if setErr := conn.SetDeadline(time.Now().Add(stepDeadline)); setErr != nil {
		return 0
	}
	if _, writeErr := conn.Write([]byte("GET " + target + " HTTP/1.1\r\nHost: ayokoding.test\r\nConnection: close\r\n\r\n")); writeErr != nil {
		return 0
	}
	response, readErr := http.ReadResponse(bufio.NewReader(conn), nil)
	if readErr != nil {
		return 0
	}
	defer response.Body.Close() //nolint:errcheck // only the status is read
	return response.StatusCode
}

// StepAppExitsWithin runs the step "the app exits with status 0 within <seconds> seconds". The unit adapter checks that
// the shutdown budget is that many seconds and that the shutdown finished with no error inside it. The other adapters
// wait for the process to exit with status 0 inside it.
func (w *World) StepAppExitsWithin(seconds int) error {
	budget := time.Duration(seconds) * time.Second
	if w.adapter == "unit" {
		return w.unitShutdownWithin(budget)
	}
	return w.processExitsWithin(budget)
}

// unitShutdownWithin checks the in-process shutdown: the budget is the expected one, and the drain ended with no error.
func (w *World) unitShutdownWithin(budget time.Duration) error {
	if web.ShutdownBudget != budget {
		return fail("shutdown budget = %s, want %s", web.ShutdownBudget, budget)
	}
	if w.shutdownErr == nil {
		return fail("no shutdown ran")
	}
	select {
	case err := <-w.shutdownErr:
		if err != nil {
			return fail("shutdown failed: %v", err)
		}
		return nil
	case <-time.After(budget):
		return fail("shutdown did not finish within %s", budget)
	}
}

// processExitsWithin waits for the app process to exit with status 0 inside the budget.
func (w *World) processExitsWithin(budget time.Duration) error {
	if w.process == nil {
		return fail("no app process ran")
	}
	select {
	case <-w.process.done:
		if w.process.exitErr != nil {
			return fail("app did not exit with status 0: %s", w.process.exitReport())
		}
		return nil
	case <-time.After(budget):
		return fail("app did not exit within %s", budget)
	}
}

// StepResponseStatus503 asserts the last response answered 503.
func (w *World) StepResponseStatus503() error {
	return w.mustStatus(http.StatusServiceUnavailable)
}

// StepResponseNamesNoServerSoftware asserts the last response names no server software.
func (w *World) StepResponseNamesNoServerSoftware() error {
	for _, name := range []string{"Server", "X-Powered-By"} {
		if value := w.header.Get(name); value != "" {
			return fail("response names server software: %s = %q", name, value)
		}
	}
	return nil
}

// StepReaderRequestsAssetMissingPageRedirect runs the step "a reader requests a fingerprinted asset, a missing page and a
// permanent redirect": it requests the three kinds of response and keeps each one for its Then step.
func (w *World) StepReaderRequestsAssetMissingPageRedirect() error {
	asset, err := w.fingerprintedAsset()
	if err != nil {
		return err
	}
	w.replies = nil
	for _, target := range []string{asset, missingPageRoute, permanentRedirectRoute} {
		if err := w.get(target); err != nil {
			return err
		}
		w.replies = append(w.replies, headerReply{target: target, status: w.status, header: w.header})
	}
	return nil
}

// StepEachResponseCarriesSecurityHeaders asserts every kept response carries the DR-48 security headers.
func (w *World) StepEachResponseCarriesSecurityHeaders() error {
	if len(w.replies) == 0 {
		return fail("no response was requested")
	}
	for _, reply := range w.replies {
		for _, header := range securityHeaders() {
			if got := reply.header.Get(header.name); got != header.want {
				return fail("%s (status %d) %s = %q, want %q", reply.target, reply.status, header.name, got, header.want)
			}
		}
	}
	return nil
}
