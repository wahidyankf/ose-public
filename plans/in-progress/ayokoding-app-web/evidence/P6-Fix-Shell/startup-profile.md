# P6-Fix-Shell e2e timeout: real-corpus startup profile

## Question

The fe scenario "A prefixed port override changes only the rewrite listener" failed once with "Go server on 50090 never
became ready". Was the server's startup slow, the host slow, or the test wrong?

## Measurements

All numbers come from the built `ayokoding-web` binary on the real corpus, on the same host, at load average 6 to 10.

| Measure                                  | Before                  | After                   |
| ---------------------------------------- | ----------------------- | ----------------------- |
| Launch to listener accepting connections | 8.3 s, 8.5 s (two runs) | 5.6 s, 5.9 s (two runs) |
| Launch to first HTTP 200                 | 8.4 s, 9.2 s            | 5.7 s, 5.97 s           |
| Seed step (`SeedDeps`), Go test timing   | 8.48 s                  | 5.68 s, 5.71 s          |
| Corpus resolve (`ResolveCorpus`)         | 0.2 ms                  | 0.3 ms                  |
| Server construction (`NewServer`)        | 1.5 ms                  | 1.4 ms                  |

The first stderr line ("serving the real corpus") appears at about 0.2 s, so the cost is all between that line and the
listener, inside `SeedDeps`.

## Where the time went (CPU profile of `SeedDeps`, before the change)

- `content.LoadFS`: 4.38 s. Loads each locale in turn. Most of it is `loadPage` (3.41 s), which calls `RenderPage` and
  `TransformShortcodes` (regular expressions over every page body) and reads each file.
- `search.Build`: 2.71 s. `pageEntry` runs `plainText` (two regular expressions) over every page body, one page at a time.
- File opens: about 2.1 s of the profile is in `os.open`, inside the two steps above.

The work is in this code, not in the host: the profile is CPU samples across the whole seed, and the run is not waiting.

## Change made

`search.Build` now computes each page's entry in one worker per CPU. Each worker writes only its own slots, so the
entries keep the tree's order and the index is unchanged. A characterization test (`build_parallel_test.go`, 400 pages,
each found under its own URL) passes before and after the change, and passes under `-race`.

## Not changed: the content load

`content.LoadFS` still loads the two locales in sequence into one shared `FakeStore`, which keeps a `consumed` map and a
diagnostics list. Running the locales in parallel needs a merge that keeps those in the same order, which changes the
loader's contract. That is a separate decision and is not in this unit.

## Environment finding (not a code defect, not a retry)

Port 3101 is held by a node process (PID 95033, the old-app dev server left by an earlier killed run). It accepts a
TCP connection and never answers an HTTP request, so the request waits forever.

- `portAnswers` in `tests/e2e/support/servers.ts` used a `fetch` with no timeout, so the scenario hung until its 15 s
  test timeout. It is now bounded to 5 s, so a hung listener reads as "does not answer".
- With the bound in place, the scenario ran to completion once (19.7 s) because `ensureOldOrigin` starts the suite's own
  stub on 127.0.0.1:3101 while the hung process holds the wildcard port. That is the designed fallback, but the pass is
  against the stub, not the old app.
- The owner needs to stop PID 95033. The design-parity harness depends on the real old app on 3101 and cannot run until
  it is stopped.
