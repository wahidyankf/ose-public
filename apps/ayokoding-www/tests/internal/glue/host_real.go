package glue

// host_real.go is the one glue file that touches the process, the network, or
// the file system for real. The unit path never calls these functions; the
// integration driver does. The hermeticity ban excludes this file by path, and
// the integration run covers it, per the test-level contract.

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"maps"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/redirect"
)

// RequestedAdapter reports the BDD adapter and the binary path the environment
// names. An empty adapter means the unit adapter.
func RequestedAdapter() (string, string) {
	return os.Getenv("AYOKODING_BDD_ADAPTER"), os.Getenv("AYOKODING_BIN")
}

// realFreePort returns an available loopback port for override scenarios.
func realFreePort() (int, error) {
	listener, err := (&net.ListenConfig{}).Listen(context.Background(), "tcp", "127.0.0.1:0")
	if err != nil {
		return 0, fmt.Errorf("bdd: free port: %w", err)
	}
	port := listener.Addr().(*net.TCPAddr).Port //nolint:errcheck,forcetypeassert // a TCP listener's address is a *net.TCPAddr
	if err := listener.Close(); err != nil {
		return 0, fmt.Errorf("bdd: free port: %w", err)
	}
	return port, nil
}

// realRootFS opens a configured source root on disk for the real server.
func realRootFS(dir string) fs.FS {
	return os.DirFS(dir)
}

// realStageCorpus writes files under a fresh temporary root and returns the
// root with its cleanup.
func realStageCorpus(files map[string]string) (string, func(), error) {
	root, err := os.MkdirTemp("", "ayokoding-www-corpus-")
	if err != nil {
		return "", nil, err
	}
	cleanup := func() { _ = os.RemoveAll(root) } //nolint:errcheck // best-effort cleanup of the scenario's scratch tree
	for rel, body := range files {
		full := filepath.Join(root, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(full), 0o750); err != nil {
			cleanup()
			return "", nil, err
		}
		if err := os.WriteFile(full, []byte(body), 0o600); err != nil {
			cleanup()
			return "", nil, err
		}
	}
	return root, cleanup, nil
}

// realSharedFiles lists the read-only corpus files the rewrite consumes.
func realSharedFiles() []string {
	appRoot, err := appRootDir()
	if err != nil {
		return nil
	}
	roots := []string{
		filepath.Join(appRoot, "content"),
		filepath.Join(appRoot, "manifests"),
	}
	var files []string
	for _, root := range roots {
		_ = filepath.WalkDir(root, func(path string, entry os.DirEntry, err error) error { //nolint:errcheck // the callback swallows every walk error and never returns one
			if err != nil || entry.IsDir() {
				return nil //nolint:nilerr // an unreadable entry is skipped; the callback never stops the walk
			}
			files = append(files, path)
			return nil
		})
	}
	return files
}

// realSharedHashes fingerprints every shared corpus file that can be read.
func realSharedHashes() map[string]string {
	hashes := map[string]string{}
	for _, file := range realSharedFiles() {
		raw, err := os.ReadFile(file)
		if err != nil {
			continue
		}
		hashes[file] = sha256Hex(raw)
	}
	return hashes
}

// realSharedDrift returns the first shared corpus file whose bytes differ from
// the recorded fingerprint, or "" when none changed.
func realSharedDrift(recorded map[string]string) string {
	for _, file := range realSharedFiles() {
		raw, err := os.ReadFile(file)
		if err != nil {
			continue
		}
		if recorded[file] != sha256Hex(raw) {
			return file
		}
	}
	return ""
}

// realStubListener serves a stub responder on the loopback port for a
// coexistence scenario and returns its stop function.
func realStubListener(port int) (func(), error) {
	listener, err := (&net.ListenConfig{}).Listen(context.Background(), "tcp", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		return nil, fail("external port %d is busy; refusing to reuse another process", port)
	}
	server := &http.Server{ReadHeaderTimeout: 10 * time.Second, Handler: http.HandlerFunc(func(writer http.ResponseWriter, _ *http.Request) {
		writer.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = writer.Write([]byte("<html><body>external</body></html>"))
	})}
	go func() { _ = server.Serve(listener) }() //nolint:errcheck // Serve returns http.ErrServerClosed once the cleanup closes it
	return func() { _ = server.Close() }, nil  //nolint:errcheck // best-effort cleanup at the end of the scenario
}

// callRemote performs one request, carrying the given headers, against a live test server.
func (w *World) callRemote(base, method, target string, headers http.Header) error {
	url := base + target
	if strings.HasPrefix(target, "http") {
		url = target
	}
	request, err := http.NewRequestWithContext(context.Background(), method, url, nil)
	if err != nil {
		return fmt.Errorf("bdd: build request: %w", err)
	}
	maps.Copy(request.Header, headers)
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return fmt.Errorf("bdd: do request: %w", err)
	}
	raw, err := io.ReadAll(response.Body)
	if err != nil {
		_ = response.Body.Close() //nolint:errcheck // the read error is the one to report
		return fmt.Errorf("bdd: read body: %w", err)
	}
	if err := response.Body.Close(); err != nil {
		return fmt.Errorf("bdd: close body: %w", err)
	}
	w.status = response.StatusCode
	w.header = response.Header
	w.body = string(raw)
	return nil
}

// refusalDeadline bounds a failure scenario's launch. A launch that does not exit within it was accepted, so it is
// reported as exit 124 (the same code the e2e helper reports), and the scenario fails on its assertion, not a hang.
const refusalDeadline = 15 * time.Second

// realLaunchExpectExit runs the binary to completion for failure scenarios.
func realLaunchExpectExit(args []string, env map[string]string) (int, string, error) {
	var stderr bytes.Buffer
	ctx, cancel := context.WithTimeout(context.Background(), refusalDeadline)
	defer cancel()
	cmd := exec.CommandContext(ctx, SuiteBinary, args...)
	cmd.Env = os.Environ()
	for key, value := range env {
		cmd.Env = append(cmd.Env, key+"="+value)
	}
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		if ctx.Err() != nil {
			return 124, stderr.String(), nil
		}
		if exit, ok := errors.AsType[*exec.ExitError](err); ok {
			return exit.ExitCode(), stderr.String(), nil
		}
		return 0, stderr.String(), fmt.Errorf("bdd: run binary: %w", err)
	}
	return 0, stderr.String(), nil
}

// stderrTail keeps the last bytes a child wrote to stderr, so a server that dies reports why it died. It is safe for
// the copy goroutine exec starts and the reader that reports the exit.
type stderrTail struct {
	mu   sync.Mutex
	tail []byte
}

// stderrTailLimit bounds the diagnostic a dead server reports.
const stderrTailLimit = 4096

func (t *stderrTail) Write(data []byte) (int, error) {
	t.mu.Lock()
	defer t.mu.Unlock()
	t.tail = append(t.tail, data...)
	if extra := len(t.tail) - stderrTailLimit; extra > 0 {
		t.tail = t.tail[extra:]
	}
	return len(data), nil
}

func (t *stderrTail) String() string {
	t.mu.Lock()
	defer t.mu.Unlock()
	return strings.TrimSpace(string(t.tail))
}

// Process is a started server binary. It records when the process exits and what it wrote to stderr, so a wait for
// readiness can tell a slow server from a dead one.
type Process struct {
	cmd     *exec.Cmd
	done    chan struct{}
	stderr  *stderrTail
	exitErr error
}

// StartBinary launches the server binary with the given arguments and environment.
func StartBinary(binary string, args []string, env map[string]string) (*Process, error) {
	cmd := exec.CommandContext(context.Background(), binary, args...)
	cmd.Env = os.Environ()
	for key, value := range env {
		cmd.Env = append(cmd.Env, key+"="+value)
	}
	proc := &Process{cmd: cmd, done: make(chan struct{}), stderr: &stderrTail{}}
	cmd.Stdout = io.Discard
	cmd.Stderr = proc.stderr
	if err := cmd.Start(); err != nil {
		return nil, fmt.Errorf("bdd: start binary: %w", err)
	}
	go func() {
		proc.exitErr = cmd.Wait()
		close(proc.done)
	}()
	return proc, nil
}

// Stop kills the process and waits for it to be reaped. It is safe to call after the process exited.
func (p *Process) Stop() {
	_ = p.cmd.Process.Kill() //nolint:errcheck // Stop is safe after exit, when Kill reports the process already finished
	<-p.done
}

// exitReport says how the process ended and what it wrote to stderr. It reads the exit state, so call it only after
// done is closed.
func (p *Process) exitReport() string {
	how := "exit status 0"
	if p.exitErr != nil {
		how = p.exitErr.Error()
	}
	if tail := p.stderr.String(); tail != "" {
		return how + "; stderr: " + tail
	}
	return how + "; stderr empty"
}

// readyPause is the pause between two readiness probes of a server that has not answered yet.
func readyPause() { time.Sleep(200 * time.Millisecond) }

// WaitReady polls until the server answers an HTTP request, or reports why it never will. Readiness means the
// listener serves HTTP; the status is the scenario's assertion, not the probe's. The unavailable-catalog fixture
// answers 500 at /en by design (AYB-009), so a 200 requirement here would never pass for that fixture.
//
// The wait follows the server's real signals and keeps no wall-clock deadline. The real-corpus server loads about ten
// CPU-seconds of content before it listens, so the time it needs is the runner's, not the test's; a fixed deadline
// failed whenever a loaded runner was slower than the guess. A server that exits first is the one failure the wait
// can know about, and it is reported with its exit status and stderr. A server that neither answers nor exits is
// stopped by the test binary's own timeout. pause separates two failed probes.
func WaitReady(url string, proc *Process, pause func()) error {
	host := strings.TrimPrefix(url, "http://")
	host = strings.TrimPrefix(host, "https://")
	if index := strings.IndexByte(host, '/'); index >= 0 {
		host = host[:index]
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	go func() {
		select {
		case <-proc.done:
			cancel()
		case <-ctx.Done():
		}
	}()
	for {
		answered := probe(ctx, host, url)
		select {
		case <-proc.done:
			return fmt.Errorf("bdd: server at %s exited before it answered: %s", url, proc.exitReport())
		default:
		}
		if answered {
			return nil
		}
		pause()
	}
}

// probe reports whether the server at host answered one HTTP request to url.
func probe(ctx context.Context, host, url string) bool {
	var dialer net.Dialer
	conn, err := dialer.DialContext(ctx, "tcp", host)
	if err != nil {
		return false
	}
	_ = conn.Close() //nolint:errcheck // the dial only proves the port is open
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return false
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return false
	}
	_, _ = io.Copy(io.Discard, response.Body) //nolint:errcheck // a readiness probe needs only the status
	_ = response.Body.Close()                 //nolint:errcheck // a readiness probe needs only the status
	return true
}

// BuildBinary compiles the app server for drivers that bind real listeners.
func BuildBinary(t *testing.T) (string, error) {
	t.Helper()
	appRoot, err := appRootDir()
	if err != nil {
		return "", err
	}
	binary := filepath.Join(t.TempDir(), "ayokoding-www-test")
	cmd := exec.CommandContext(context.Background(), "go", "build", "-trimpath", "-o", binary, "./cmd/ayokoding-www")
	cmd.Dir = appRoot
	if output, err := cmd.CombinedOutput(); err != nil {
		return "", fmt.Errorf("bdd: build binary: %w: %s", err, output)
	}
	return binary, nil
}

// IntegrationCorpus lists the feature files the Go integration driver binds.
// browser-progress runs only through the Playwright home, which binds it by
// name (contract C13), so the Go driver leaves that one feature out.
func IntegrationCorpus() ([]string, error) {
	var paths []string
	err := filepath.WalkDir(Corpus()[0], func(path string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() || filepath.Ext(path) != ".feature" {
			return nil
		}
		if filepath.Base(path) == "browser-progress.feature" {
			return nil
		}
		paths = append(paths, path)
		return nil
	})
	return paths, err
}

// realWorkingDir returns the test process directory, the launcher working directory for real adapters.
func realWorkingDir() string {
	dir, err := os.Getwd()
	if err != nil {
		return ""
	}
	return dir
}

// errNotRoot reports the precondition the unreadable-directory scenario needs.
var errNotRoot = errors.New("the process can read a directory with no permissions; the scenario needs a non-root user")

// realUnreadableDir creates a directory with no permissions and returns its
// path with a cleanup that restores permissions and removes it.
func realUnreadableDir() (string, func(), error) {
	dir, err := os.MkdirTemp("", "ayokoding-unreadable-")
	if err != nil {
		return "", nil, err
	}
	cleanup := func() {
		_ = os.Chmod(dir, 0o755) //nolint:errcheck // best-effort cleanup of the scenario's scratch tree
		_ = os.RemoveAll(dir)    //nolint:errcheck // best-effort cleanup of the scenario's scratch tree
	}
	if err := os.Chmod(dir, 0); err != nil {
		cleanup()
		return "", nil, err
	}
	if _, err := os.ReadDir(dir); err == nil {
		cleanup()
		return "", nil, errNotRoot
	}
	return dir, cleanup, nil
}

// realContentDir is the real content root: the repository's default corpus, found from the test directory.
func realContentDir() string {
	dir := realWorkingDir()
	for start := dir; ; {
		if _, err := os.Stat(filepath.Join(dir, "repo-config.yml")); err == nil {
			return filepath.Join(dir, filepath.FromSlash(treeContentRel))
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return filepath.Join(start, filepath.FromSlash(treeContentRel))
		}
		dir = parent
	}
}

// realContentFS is the real content tree the content-tree scenarios read.
func realContentFS() fs.FS {
	return os.DirFS(realContentDir())
}

// realRepoFS is the real repository root the entry-page scenarios read the manifests and the content tree from.
func realRepoFS() fs.FS {
	return os.DirFS(filepath.Join(realContentDir(), "..", "..", ".."))
}

// realPreviousSiteInventory reads the committed inventory of the previous site, the file the crawl scenarios walk.
// The path is resolved from this file the way realSharedFiles resolves the corpus.
func realPreviousSiteInventory() ([]byte, error) {
	appRoot, err := appRootDir()
	if err != nil {
		return nil, err
	}
	return os.ReadFile(filepath.Join(appRoot, "..", "ayokoding-www-be-e2e", "fixtures", "www-url-inventory.json"))
}

// realCrawlFetch answers one GET per address against the running server. It follows no redirect and keeps no state,
// so the crawl's concurrent workers share nothing but the client.
func realCrawlFetch(base string) redirect.ChainFetch {
	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}
	return func(path string) (int, string, error) {
		request, err := http.NewRequestWithContext(context.Background(), http.MethodGet, base+path, nil)
		if err != nil {
			return 0, "", fmt.Errorf("bdd: build request %s: %w", path, err)
		}
		response, err := client.Do(request)
		if err != nil {
			return 0, "", fmt.Errorf("bdd: GET %s: %w", path, err)
		}
		if err := response.Body.Close(); err != nil {
			return 0, "", fmt.Errorf("bdd: GET %s: %w", path, err)
		}
		return response.StatusCode, response.Header.Get("Location"), nil
	}
}

// appRootDir is the app's root directory, found from this source file's location.
func appRootDir() (string, error) {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		return "", fail("runtime.Caller cannot locate the glue sources")
	}
	return filepath.Join(filepath.Dir(file), "..", "..", ".."), nil
}

// cliTimeout bounds one build or run of a command-line binary, so a hung process fails its test instead of the run.
const cliTimeout = 30 * time.Second

// BuildCLI compiles the package pkg, a path under moduleRoot, into a fresh temporary directory of t and returns the path
// of the built file. The test runs that file, so it exercises the binary a release ships.
func BuildCLI(t *testing.T, moduleRoot, pkg string) string {
	t.Helper()
	binary := filepath.Join(t.TempDir(), filepath.Base(pkg))
	ctx, cancel := context.WithTimeout(context.Background(), cliTimeout)
	defer cancel()
	build := exec.CommandContext(ctx, "go", "build", "-trimpath", "-o", binary, pkg)
	build.Dir = moduleRoot
	if out, err := build.CombinedOutput(); err != nil {
		t.Fatalf("go build %s: %v\n%s", pkg, err, out)
	}
	return binary
}

// StageDir writes files, keyed by their slash-separated names under a fresh temporary directory of t, and returns the
// directory.
func StageDir(t *testing.T, files map[string][]byte) string {
	t.Helper()
	root := t.TempDir()
	for name, content := range files {
		path := filepath.Join(root, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(path), 0o750); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, content, 0o600); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

// RunCLI runs the built binary in dir with args and returns its stdout, its stderr, and its exit status. A run that
// cannot start at all fails the test.
func RunCLI(t *testing.T, binary, dir string, args ...string) (string, string, int) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), cliTimeout)
	defer cancel()
	var stdout, stderr bytes.Buffer
	command := exec.CommandContext(ctx, binary, args...)
	command.Dir = dir
	command.Stdout = &stdout
	command.Stderr = &stderr
	err := command.Run()
	if err == nil {
		return stdout.String(), stderr.String(), 0
	}
	var exitErr *exec.ExitError
	if !errors.As(err, &exitErr) {
		t.Fatalf("run %s: %v", binary, err)
	}
	return stdout.String(), stderr.String(), exitErr.ExitCode()
}
