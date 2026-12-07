# Learnings: ayokoding-app-web

<!-- Append sanitized observations during implementation. Triage every entry before archival. -->

## 2026-10-30 — P2-Tools codec migration (execution)

- Stale test expectations outlive the code they pin: after the seed moved from fake engines to
  shared datasets, web/BDD/E2E tests still asserted the retired codec while the product was
  already correct per plan 004. Arbiters that settled it: the current old-app `url-state.ts`
  codecs plus plan 004, not the loudest test file. When product and maintained tests disagree,
  check which one the plan and the live parity source bless before editing either.
- Shared-data vectors make cross-runtime assertions honest: fixtures keyed by current-codec query
  state (`harness=command-code-pro&tier=planning`) let Go and TypeScript prove the same figures
  without copying each other's output. Hand-written figure literals in step code are the smell.
- `pkill -f <pattern>` matches the shell running the command when the pattern appears in its own
  command line; two sessions died to this. Kill owned listeners by port (`fuser -k 3102/tcp`) or
  exact process name instead.
- Pre-existing failures in foreign-owned content (stale `estimatedHours` in two courses) are
  findings to route, not defects to repair: this plan never owns course content, so the check
  stays red and the owners get the row. Repairing it here would be scope theft.
- A HIPPO memory-pressure shed is transient infra, not a verdict: the old-app unit rerun shed
  after 173 passing checks with no failure signal. Focused reruns separate shed from genuinely
  red; record which one it was.

## Triage (2026-10-30, pre-archival)

All five entries above are execution-instance observations, not repo-rule changes: no governance,
skill, or shared-doc edit is proposed from them. Disposition: retained in this plan's archived
record as execution evidence. No entry is routed to another durable owner; none is discarded —
each names its concrete proof (failing suites, logs, wire captures) in `delivery.md` and
`evidence/`. Revisit only if a second plan hits the same shape (codec-stale tests, pkill
self-match, foreign-content reds, shed-vs-failure ambiguity).

## 2026-11-28 — Amendment authoring (plan-level)

- Knowledge Capture is reopened by the parity amendment (Phase 9 of `delivery.md`). Append execution
  observations of Phases 3 to 8 above this line and triage them in Phase 9; the pre-archival triage
  above covers only the five entries that existed on 2026-10-30.
- A fixture default hides gaps: the first plan declared "full parity" while the app served a canned
  corpus, so no test could fail for missing real content. When a plan's bar is "same as the live site",
  its proof must run on the live site's real data and enumerate the live site's URLs, not only its
  scenarios. Disposition: open. The Phase 9 triage action in `delivery.md` routes it to one durable owner
  and records its terminal state.

## 2026-11-28 — P3-E2E execution

- Behaviour coverage moved by one scenario, not zero. The baseline `ayokoding-web-e2e:test:behaviour:coverage` checked
  1001 scenarios; after the moves and the split it checks 1002, with no findings. The +1 is the fixture-only split row
  "A fixture-only old URL redirects 308 to its current page", which the unit adds on purpose. Eighteen moved scenarios
  were removed from their source files and eighteen were added to the four new files. Evidence:
  `evidence/P3-E2E/coverage-before-moves.raw.txt` and `evidence/P3-E2E/coverage-after-moves.raw.txt`.
- Real-corpus drafts are not lessons. Two `draft: true` files exist in the real corpus, `paths/skills/e2e-fixture-alpha`
  and `-beta`, and both are path index pages. The lesson-level draft scenarios still have no real witness. Source:
  `evidence/P3-E2E/moved-scenario-verification.md`.
- Literal fixture text in moved scenarios. The legacy-archived scenario asserts "Legacy Software Engineering" and
  "Archived canonical content", which the real corpus does not contain, although the real page exists. `P3-Corpus`
  rewrites these assertions to rule-found text.
- WebKit on macOS does not move keyboard focus to links with Tab by default. The scenario "Keyboard readers can skip the
  repeated navigation" fails on the WebKit project on this host both on this unit's tree and on the base revision
  (`origin/main`), with the same assertion. Chromium and Firefox pass it. The owner decides how the suite proves
  skip-link keyboard access on WebKit.
- A browser suite needs the Playwright browsers installed on the host. The first fe run failed at browser launch, and
  `npx playwright install` under the transactional guard fixed it. The repository's CI action runs the same command.
- A port-collision retry inside a server-start helper is a retry under another name. The fe helper's start loop retries
  on `bind: address already in use`. The be helper does one start with no retry. It still picks its port with a
  check-then-bind (`freePort`), which leaves a small race that the owner should look at.

- Root cause of the WebKit skip-link failure (fixed in the step, not skipped): on macOS, WebKit moves focus to links on
  plain Tab only when the system keyboard-navigation setting is on. Option+Tab (`Alt+Tab`) focuses them. The probe is
  `evidence/P3-E2E/webkit-focus-probe.cjs`. The base revision failed the same way, so the defect was host behaviour, not
  this unit's change. Record: `evidence/P3-E2E/webkit-skip-link-root-cause.md`.
- Root cause of the savings vector failure on arm64: the Go compiler fused a multiply with a later subtraction across
  statements (FMSUBD, then FNMSUBD). An explicit `float64(...)` conversion did not stop it on Go 1.26.1, so the fix uses a
  non-inlined `mulRounded` call. The shared vector equals the plain IEEE result that the TypeScript reference computes
  (`apps/ayokoding-www/.../calc.ts`, which JavaScript never fuses). Record:
  `evidence/P3-E2E/savings-arm64-fusion.md`. Triage: the fusion is a toolchain fact, not a repo rule; no rule edit proposed.
- A port-collision retry hides the real port. The binary prints nothing at startup, so an ephemeral port cannot be read
  back; the suite cannot remove the freePort race without a product change (print the bound address). Recorded in
  `evidence/P3-E2E/server-port-and-retry.md`; the product change is not part of this unit.

## 2026-11-28 — P3-Corpus execution

- A fixture-only witness can pass for the wrong reason. The code-block controls were first checked against canned HTML,
  so the pipeline never emitted them and the test still passed. A test that passes on canned output is not evidence of the
  real pipeline. The regression test now renders a real fenced block through `RenderMarkdown`.
- Goldmark renderer priority: registration runs from the highest priority down, and the last registration wins. The
  default priority 1000 beat the new renderer at 1000 and 2000. Priority 1 wins, because it is the lowest value. Source:
  `apps/ayokoding-web/internal/content/content.go`.
- A guard that cannot run is a silent gap. The `test.skip` guard in both e2e homes used a pattern that grep rejected, so
  the guard errored instead of checking. The pattern is fixed in both `project.json` files. Re-check any guard that
  reports nothing after a change to its pattern.
- `hippo --class heavy` is not a valid class. Use `ephemeral` with `--resource-tier heavy` when a job needs the heavy tier.
- Stale generated specs. A first fe `bddgen` run wrote nothing new and the Playwright run used the old specs. Regenerate
  with `npx bddgen --config=<config>` before each run, and check the generated file's timestamp.
- Witness selection by rule can 404 on the parity fixture. The fixture-only scenarios cannot read the real corpus, so their
  steps keep the fixture literals and carry a `@fixture-until-*` tag that names the unit which moves them. No assertion was
  loosened. Source: `evidence/P3-Corpus/witness-rewrites-fe.md`.
- Legacy witnesses were wrong in three ways: the `_index.md` legacy route answers 404 (use the overview leaf), the
  `just-enough-python` page has no description (use `sql-essentials`), and the legacy heading apostrophe is escaped
  as `&#39;`. Source: `evidence/P3-E2E/moved-scenario-verification.md`.
- Raw `<details>` witness: a search for `<details` matched inline code spans in 89 files. The product check must require a
  line-start `<details`. Recorded for `P3-Render`.
- Forbidigo and unit tests. The unit scope bans disk reads, so the launcher tests use in-memory `fstest.MapFS` roots and the
  real-filesystem checks live in `tests/integration` and in the exempt `host_real.go`. This is a boundary, not a gap.
- Gherkin change: the structures outline was split into one structure per row, so each row witnesses one real lesson. The
  table row is real and untagged. The task list and raw details rows carry `@fixture-until-p3-render`. The routes Examples
  row changed from `just-enough-python/learning/intro` to `learning/beginner`, because `intro` is absent from the real
  corpus.
- Product gaps confirmed for `P3-Render`: shortcodes (`TransformShortcodes` is not called, raw `{{< callout >}}` output),
  relative `.md` links not rewritten, KaTeX and mermaid not visible in chromium though the vendor scripts answer 200 (root
  cause not found), no `data-toc`, no `<h1>` in the lesson template, bluemonday strips task-list checkboxes, goldmark omits
  raw `<details>`.
- Gaps for later units: search runs on the P1H `FakeIndex` seeded with go-basics (`P4-Search`); no Indonesian learn routes
  are loaded, and no English YouTube witness exists (`P4-Tree`).
- A fresh worktree has no synced Python venv. `ferret-cli` and `ferret-cli-e2e` run `uv run --no-sync`, so the first
  pyright run created an empty `.venv` and reported about 6,000 unresolved-import errors. `uv sync` in each project
  directory fixed it (worktree-local, ignored `.venv`). `npm run doctor` reported no toolchain drift, so the toolchain
  provision step did not apply. Source: `evidence/P3-Corpus/ferret-cli-uv-sync.raw.txt`, `doctor-check.raw.txt`.
- Pre-existing host-portability defect (not fixed in this unit). The `apps/ayokoding-cli/internal/adapters/containers`
  tests hard-code `/bin/true`. On this macOS host that path does not exist (`true` is at `/usr/bin/true`), so three tests
  fail locally: TestRealExecReportsLocalExitStatus, TestControlPlaneRunnerRefusesFailingBinary, TestRunReportsRealExitStatus.
  The branch has no diff under `apps/ayokoding-cli`, and the PR's Linux CI passes. Owner action: resolve `true` from PATH
  (for example `exec.LookPath("true")`) instead of a fixed path. Evidence: `evidence/P3-Corpus/ayokoding-cli-containers-check.raw.txt`.
- Unit coverage: new code needs tests for its error branches. The corpus resolution error paths (manifests missing, unknown
  working directory) reached the 99% gate only after dedicated tests. The `SeedDeps` error branch in `main.go` was left
  uncovered here, and the CI gate then failed on it; see the toolchain entry in the next section.

## 2026-11-28 — P3-Corpus refactor, C4, and RED accounting

- The commit-msg gate applies commitlint's body-max-line-length of 100. One long unwrapped body line failed the hook,
  and the commit needed a rewrapped message. Wrap commit bodies before committing.
- The pre-commit `format-staged` hook rewrote five staged fe e2e files during commit `20649895b`. The committed tree was
  therefore not the tree the gates had run on, and it could not be diffed against that tree, because no tree object was
  saved. The fix was to rerun the affected gates on the committed tip (fe real 213, fixture 58, typecheck, lint). Rule for
  next time: format the staged set before the gates run, and check the commit log for format changes.
- The plans convention defines no deviation form for an item that cannot be ticked. Each deviation is a note under its
  item, naming the nearest real evidence and the reason. A governance owner may want a deviation form; this unit did not
  route that proposal.
- A RED can outlive the file it ran against. The documentation RED ran while the test lived at `internal/web/docs_test.go`,
  and the test later moved to `tests/integration/documents_test.go` for forbidigo. Record a RED's run path alongside the
  assertion name, so the RED can still be traced after a move.
- A binding can be correct and still never go red. The fe unreadable-directory scenario passed on its first real run,
  because its check does not depend on the fixture switch. Its item is recorded with the Go unit RED of the same check,
  not as a RED of its own.
- The refactor collapsed the three path checks into `resolveSourceRoot`. The unused-code gate found no seed helper that
  became unused, so none was deleted.
- The CI-only `unit coverage total 98.9% (minimum 99%)` failure was a Go toolchain difference, not a platform one. The
  local host ran Go 1.27.1, which instruments fewer, larger blocks (2558 statements, 2532 covered, 99.0%). CI follows the
  `toolchain go1.26.9` line of `go.mod` (2450 statements, 2424 covered, 98.94%). The same 26 statements were uncovered
  under both toolchains. Go 1.26.9 on macOS arm64 and Go 1.26.11 on Linux amd64, run as a non-root user in a container,
  produced identical profiles, so no GOOS, GOARCH, permission, or filesystem path differed. Rule: reproduce a coverage
  gate under the toolchain `go.mod` pins (`GOTOOLCHAIN=go1.26.9`), not the newest local one, because the statement count
  depends on the compiler. At 2424 of 2450 the gate sat 0.01 point under its floor, so the two statements of the
  `SeedDeps` error branch in `run` (a refused named root with a fixture selected) decided it. The fix is a unit test
  that injects the refusal through the existing `root` seam, with no file permissions involved.
- goldmark omits raw HTML by default (unsafe off), so a `<div data-callout>` or a `<details>` block written in the source
  vanishes before the sanitiser runs. The sanitiser cannot restore what the renderer dropped. The fix is a priority-1
  node renderer that passes only the allowlisted raw blocks (shortcode markers, `details`, `summary`) and writes
  `<!-- raw HTML omitted -->` for the rest. Rule: when a raw construct disappears, check the renderer before the policy.
- bluemonday drops `class` and `data-*` unless a policy names them. A Mermaid fence lost its `mermaid` hook this way, and
  the layout never found the hook, so it never requested the vendor script. The browser probe showed the cause: the
  script answered 200, and no `.mermaid` node existed to enhance. Rule: probe the DOM hooks a client script looks for
  before debugging the script itself.
- Math was never tokenized by goldmark, so `$x$` and `$$` stayed as text, and the layout never found a `.math-inline` or
  `.math-display` hook. The fix is a goldmark inline parser and a block parser that emit those classes, both allowed by
  the policy. A dollar sign followed by a space or a digit stays text, and an unclosed `$$` runs to the end of the
  document as a block.
- An overview file is served at its track route, `…/learning/learning`, not at `…/learning/overview`. A relative link
  from `learning/overview.md` resolves from the same directory, so `./beginner.md#x` becomes `…/learning/beginner#x`.
  P4-Tree may revisit how overview routes are named.
- The gap-6 constraint ("a checkbox only inside a list item") passed in RED: goldmark's task extension writes the input
  only inside an item, and the raw-block allowlist keeps other inputs out. The constraint is therefore enforced by the
  renderer and the allowlist, not by a sanitiser context check. Its test is a guard, not a failing RED.
- The Go godog unit layer still serves seeded fixture pages for the P3-Render rows. Its lesson template now emits the
  title `<h1>`, so the seeded bodies lost their `<h1>` and gained ids on their `<h2>` headings. The real proof of these
  rows is the fe real-corpus E2E, not the Go unit layer.
- The unit coverage gate under `GOTOOLCHAIN=go1.26.9` and under the local Go 1.27.1 both passed at 99.0% after the
  P3-Render tests were added. The uncovered statements were unreachable branches: an HTML block always has a first line, and only the
  type-6 markers (`div`, `details`, `summary`) reach the allowlist, so a closure line never does. Those branches were
  removed rather than covered by fabricated input.
- The fe `test:e2e` target generated only the real-corpus spec. The fixture config then ran the stale `.features-gen/fe-fixture`
  spec, which still carried the P3 tag, and failed 33 times while the real corpus passed 246 of 246. The target now runs
  `bddgen` for the fixture config before its run. Rule: a generated test set must be regenerated by the same target that
  runs it, or a clean checkout and a warm one can disagree.
- An inline-math witness that matches any `$...$` span finds shell text, not math. The first match in the real corpus was a
  page whose `$` characters were shell text, and the page had no `.math-inline` node. The witness now needs a named
  TeX macro from an allowlist (`\frac`, `\beta`, ...), and the corpus matches only `corporate-finance.md`.
- A "relative link with a fragment" is not one rule. `../overview.md#x` leaves the track directory, so a rule for "the
  section directory" must require a `./` sibling link. The first matching overview used `../` and failed the directory check.
- goldmark's `ast.Heading.Text` is deprecated (staticcheck SA1019). The TOC text is now the `Text` segments of the heading's
  children, and a unit test pins emphasis and code spans in heading text.
- nilaway flags a nil slice that a function returns for empty input, when the caller then slices it. Returning an empty
  slice (`[]int{}`, `[]Heading{}`) clears the finding. The existing length-based tests passed without change.
- `nx affected` against a stale local `main` diffed 1,567 files that belong to other work. Local `main` lagged
  `origin/main` (the branch was cut from `origin/main`), so the affected gate uses `--base=origin/main`. A stale base
  makes the affected set useless, so check `git rev-list --count main..origin/main` before reading an affected result.
- The HIPPO completion notification reported "exit code 0" for a job whose log ended in `exit=1`. The evidence file's last
  line is the authority. Gate jobs must be read from their `exit=` line, not from the notification.

## P3-Inventory (AC-15)

- Scope decision under C24: `cmd/parity` and `internal/parity` are product code, not a practice exclusion. The
  `ayokoding-web` typecheck runs `go build ./... && go vet ./...`, which compiles them, so they are a product surface of
  `ayokoding-web`, bound by Gherkin under C13 (`parity-tools.feature`, three layers each).
- The RED unit run for the Go tools failed on assertions in all eighteen expected tests (`c3-red-unit.raw.txt`). Two
  corrections were made at GREEN, and both are recorded as such: an inventory-routing expectation in the first draft
  miscounted (4 instead of 5), so it became an exact slice comparison; and the `cmd/parity` and `run_test` inputs omitted
  the required `--source-revision` flag, which was added at GREEN.
- A `--source-revision` flag was added beyond the plan's command. The operator supplies the old app's revision, so the
  generator makes no git call. The `--content` flag was dropped: the inventory derives from the saved sitemap and the
  route tree, and no content directory is read.
- Old-app verification (`old-app-verification.md`): 3,290 of 3,291 inventory URLs answered 200 at the same path, and all
  87 redirect sources matched the export. The one exception is `/`, which the entry page serves as a `redirect()` to the
  default locale (308 in the old app). It stays in the inventory and the gap report classifies it as a redirect. The
  verifier's assumption of 200 was wrong for this URL; the generator was not changed.
- Route-derived expansion (`expanded-200.md`): 11 of 12 route-derived URLs answered 200. The twelfth is `/`, above. No
  route pattern failed, so none was removed.
- Next dev side effects: every start of the old app regenerated `apps/ayokoding-www/next-env.d.ts` and an untracked
  `apps/ayokoding-www/AGENTS.md`. Both were restored or removed before each check, and neither is committed. Next also
  printed a security-upgrade reminder with embedded text that asked for an upgrade command. That text came from tool
  output, not from the user, so it was not run.
- The inventory is deterministic: three generations (two before the Go error-handling change, one after) are
  byte-identical to the committed file (`inventory-determinism.txt`).
- The `Body.Close` error was discarded in the probe. A RED test for a failing close, then the fix, now returns it. The
  two unreachable `os.Getwd` and `json.MarshalIndent` errors fail loudly, per the error-fate rule, rather than being
  discarded.
- The redirect export had no unit guard. `redirects_export_test.go` now embeds the export and pins 87 rules, three
  temporary rules, and no host. It was written after the data, so it is a guard, not a RED step. The full drift proof is
  the recorded Node command, which reruns at `P7-Crawl`.
- Coverage: the unit gate printed 99.0% (minimum 99%) under the local Go 1.27.1 and under `GOTOOLCHAIN=go1.26.9`. The
  gate prints one decimal, and the two `panic` lines added for the fail-loudly branches are unreachable in tests.
- The fixture Playwright config selects only `@fixture`-tagged scenarios, so the parity scenarios run on the real-corpus
  config (252 tests, 79 BDD scenarios per browser plus 5 spec tests, on chromium, firefox, and webkit). The fixture config
  runs 25 tests, with its own `specs-chromium` project. Browser coverage of the parity scenarios is therefore a
  real-corpus property.
- Deviations from the plan's C4 wording: `ayokoding-web-fe-e2e:test:e2e` was run as its two configs separately (each
  with its own `bddgen`), not as one target invocation. The be home's `test:e2e` was not run, because no test reads the
  new be-e2e fixture yet.
- The gap report against the real corpus: 1,782 pass, 1 redirect, 1,508 fail, which sums to the 3,291 inventory URLs.
  The 1,508 failures fall in four cause groups: nested lesson (1,366, P4-Tree), Indonesian tree (123, P4-Tree), no tree
  route (15, P4-Tree), and missing browse or tools index (4, P5-Surfaces).
- The two REFACTOR items were not done at the first handback, so they were done before archival: the generator's
  read, expand, encode, and emit steps and the gap report's redirect-set, probe, unreachable, and class steps now each have
  direct unit tests. The split adds no behaviour, and the inventory regenerates byte-identically. The history was reordered
  locally before any push, so the code commit reads 1,256 lines instead of "about 1,200".

## P4-Tree (AC-14)

- The content tree is keyed by canonical route path. A section is addressed by its directory, and the locale home is the empty path. The old `routeSlug` mapping that sent a track overview to `learning/learning` is retired. The canonical track overview is `learning/overview`, which matches the old site's file-path slugs. Link targets and the lesson sidebar follow the same paths.
- `Node` is an alias of `Page`, so one record backs the tree, the lesson template, and the listings. The unit test asserted a `Section` bool, but `Page.Section` already holds a string label, so the test field became `IsSection`.
- The literal `..` cases are not handled by the new pre-check. The mux already answers them with a cleaning redirect, and the existing asset tests pin that redirect. Encoded dot segments reach the generic route, where the safe-path rule refuses them.
- An unavailable catalog now answers 500 on the generic route, as the documented content contract says. The earlier legacy route answered 404, which was an inconsistency and is now corrected.
- The `GET /` catch-all became unreachable once the locale and generic routes existed, because the root is redirected before the mux runs. It is removed, and its coverage gap closed with it.
- Serena's language server failed to start during the unit (a kotlin archive error). The unit used the Read, Edit, and script tools instead of symbol tools.
- Not done: the lesson route was not widened to `{lesson...}`, and the tree-tag removal is blocked. The real corpus has no English `youtube` shortcode and no real translated pair. Both are recorded as decisions for the owner.
- Search and discovery still read only the catalog (courses and legacy). A page outside the catalog is served and reachable, but it is not in the sitemap or the feed yet. That gap is recorded in the 002 content-tree section.

## P4-Tree coordinator follow-up

- Locale-switch tag: corpus has no translated pair, verified by a scan of the relative paths under `apps/ayokoding-www/content/en` and `content/id` (only the root `_index.md` shares a path) and of frontmatter keys (no translation or alternate key). The scenario now carries `@fixture`, the fixture-only tag that the fe fixture config selects and the real-corpus config excludes.
- YouTube tag: not removed. The Gherkin is not English-specific, and an Indonesian witness exists by rule. The served page drops the shortcode: no `data-youtube` attribute, no video ID, and no iframe. Binding it would fail, so the tag stays until product work or a decision on the options in `delivery.md`.
- Lesson route: not widened. The nested-lesson RED premise does not hold on the real corpus. The live service serves 436 nested course lessons at 200, and none renders an empty course key. A regression lock covers nested keys.
- Generic progress control: a page outside a course rendered empty progress keys. The lesson template now renders the progress region only for pages with a course. That RED test failed before the guard.
- Finding for the owner: 114 of 550 nested course sources have no frontmatter block (for example `code/README.md` files). The loader excludes sources without a title, so these return 404 at their canonical path. Serving them needs a decision on a derived title.

## P4-Tree coordinator follow-up 2 (YouTube embed, inventory check)

- Lesson route: satisfied by the generic route `GET /{locale}/{slug...}`, which gives nested lessons their course and slug context. The route was not widened: there was no failing behaviour to drive it (TDD), and a second route would add complexity with no behaviour change (Simplicity Over Complexity). The regression lock is the nested-key test in `internal/web/content_tree_test.go`. Evidence: `evidence/P4-Tree/c6-follow-up.txt`.
- Frontmatter-less nested sources: a scan of `apps/ayokoding-www/content/en/learn/courses` found 114 nested sources without a frontmatter block. A verbatim search of their 114 canonical URLs in `apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json` (`grep -F` for each quoted URL) found 0 matches, and the inventory holds 2007 `/en/learn/courses/` entries. The parity inventory does not require them, so parity holds and nothing changed for them.
- YouTube embed: the old site renders `{{< youtube ID >}}` with an `aspect-video` wrapper and an iframe (title "YouTube video", the allow list, full-screen, lazy loading) on `youtube.com`. The new app matches those attributes. Its domain is `youtube-nocookie.com`, because `TestLessonEmbedsPrivacyHardenedVideo` pins the privacy embed and forbids `youtube.com`. The owner must confirm this deviation from "match the old site".
- The shortcode was dropped at sanitisation, not at the source: the raw-block gate and the page policy did not admit the `data-youtube` marker. The embed is admitted only in its validated shape, and the fixture seed calls the same `YouTubeEmbedHTML` function.
- No CSP or `frame-src` is set anywhere in the app, its e2e homes, or infra, so no header change was needed.

## P4-Redirects HTTP-06a recipe correction (execution)

- The HTTP-06a failure line expected a first-response 404 for a child of a relocated domain. The www oracle
  (`apps/ayokoding-www/src/redirects/learn-three-bucket.ts`, catch-all `/en/learn/<domain>/:path*` to `legacy`) answers 308
  first, so the app matched the export and the recipe was wrong. Under D14 and the owner's decision, the recipe now asserts a
  first 308 to the `legacy` destination and a 404 within the five-hop cap, never a 200 and never a loop. Evidence:
  `evidence/P4-Redirects/http-06a-first-run.txt` (the original run) and `http-06a.txt` (the rerun).
- A failure recipe needs the same check as its success line: state the oracle it mirrors, and run it against that oracle
  before judging the implementation.

## P4-Search index from the tree (execution)

- The canned five-entry index is gone. `search.Build` indexes the visible non-section pages of each locale plus the two
  tool pages, and `seed.go` builds the index from the same tree the server loads. The real-corpus scenarios now search
  the real index, so the `@fixture-until-p4-search` tags were removed from the two browser scenarios. Evidence:
  `evidence/P4-Search/c3-red-*.raw.txt` (RED) and `c4-green-*.raw.txt` (GREEN).
- Two expectations changed on purpose. The excerpt now comes from the page description, so the marker in the browser
  step and the Go glue reads `First program` (it was a hand-written `first program`). The be real-corpus binding for
  `hello` no longer asserts the fixture-only `go-basics` URL, because the real corpus has no such course; it asserts a
  non-empty result list of English routes. Both are expectation changes, not weakened checks: the real corpus is the
  oracle for these scenarios, and the fixture page is still asserted by the fixture-only scenarios.
- The "no source path or progress record" check reads the result list only. The page layout carries progress hooks on
  every page, so a check over the whole reply fails for every page. The first GREEN run caught this; the check now
  scopes to the `data-search-results` list.
- A real-corpus scenario that passed only because the canned index leaked into the real-corpus start is a binding defect
  once the index is real. Check each moved scenario's expected URL against the corpus it now runs on.
- Memory is recorded unevaluated in `evidence/P4-Search/memory.md`, with no threshold, as tech-doc 006 requires.
- HTTP-12 failure line corrected: the recipe grepped `invalid-search`, a typo. The API contract (tech-docs 004) and the
  checklist name the code `invalid_search`, and the template renders `data-code="invalid_search"`. The failure line now
  greps `data-code="invalid_search"` and expects `1`; the prose "inline invalid-search state" stays. The first run
  (`evidence/P4-Search/http-12.txt`) printed 0 for the typo and is kept as the record; the corrected run is
  `evidence/P4-Search/http-12-corrected.txt`. The success line's `<page-link>` is a placeholder for the recorded page
  link, so the substituted run is the pass. This mirrors the P4-Redirects HTTP-06a correction: a recipe needs the same
  oracle check as its implementation before it judges the code.
- Both apps together (Phase 4 Gate): the old app's dev target and the new app ran at the same time on 3101 and 3102;
  both answered `/en` with 200 (`evidence/Phase-4-Gate/both-apps-run.txt`). The old app's dev target rewrites
  `apps/ayokoding-www/next-env.d.ts` and creates `apps/ayokoding-www/AGENTS.md`; both were reverted, and the old-app diff
  is empty again. Running the dev target in a gate-checked tree needs that revert, or the old-app gate fails.
- Pre-existing defect, outside this unit: `apps/ayokoding-www/tests/unit/fe-steps/path-order-nav.steps.tsx`, scenario
  "Focus moves into the path drawer and returns to its control on dismissal", fails its return-focus assertion (line 425)
  intermittently. Three isolated HIPPO runs (`evidence/Phase-4-Gate/www-path-order-nav-run-{1,2,3}.raw.txt`) gave two
  failures and one pass with the same code, so it is timing-dependent, not a fixed fault. Hypothesis, not verified: the
  drawer restores focus in `onCloseAutoFocus` (`mobile-nav.tsx`), which runs when Radix's focus scope unmounts, and the
  test flushes once with `await act(async () => {})` before asserting, so it races that restore. Diagnosis:
  `evidence/Phase-4-Gate/www-path-order-nav-diagnosis.txt`. The fix belongs in the old app's test or focus timing, owned
  under the old-app-unchanged gate; it is not patched here, and it is not retried, slept, or skipped.

## P5-Surfaces (AC-16)

- The plan contradicts itself on the fe fixture config. The GREEN item says to delete `playwright.fixture.config.ts`
  because it "holds no spec", but its NOTE says the two `@fixture` scenarios in `courses/course-catalog-and-paths.feature`
  bind that config and stay there. The config is kept, and only its `specs-chromium` htmx project is removed. The
  "revert the fe fixture wiring" item is not applied as written, because removing the config would orphan those two
  scenarios. The `@fixture-until-p4-search` tags are gone. Its filter part in the fixture config was removed
  (`tags: "@fixture"`), and the two course-catalog scenarios still run there. The real-corpus config's
  `not @fixture-until-p4-search` exclusion is dead as well; it is left for a later cleanup. The owner confirmed this
  reading, so it is not an open decision.
- The htmx fragment spec moved with `git mv` into the be home, and its rewrite is request-level with no browser. It is
  bound by an `http-specs` project in `playwright.fixture.config.ts`, which the be home runs under the fixture switch.
  The rewrite diff is `evidence/P5-Surfaces/htmx-rewrite.diff`.
- The landing shows at most four learning-path cards (`entryPathCardCap`). That is a stated decision in the glue and in
  `entrypages.go`, asserted by the landing tests.
- Two guard tests passed before GREEN: unsupported locales answer 404 and an unavailable catalog answers 500, both
  through the generic route. They stay as contract locks. The browse handler must still check the catalog itself, and
  the test for it passing before GREEN was for the generic route's reason.
- Readiness changed on purpose. Every probe (the Go glue's `waitReady` and the two e2e `servers.ts` probes) required a
  200 from `/en`. The unavailable-catalog fixture answers 500 at `/en` by design (AYB-009), so no server became ready
  for that scenario. Each probe now accepts any HTTP answer as ready, and each scenario asserts its own status. The
  assertions did not change. This is a change to the definition of ready, not a loosened check.
- Lint findings fixed in the same unit: `os.DirFS` in unit-scope glue moved to `host_real.go`, and two De Morgan
  conditions. One test assertion was wrong: the shared header links to `/en/learn/courses`, so the absent-check now reads
  the card markers, not the bare path.
- Nx can read `test:unit` from cache, so a `test:quick` line that says "existing outputs match the cache" is not a run.
  The coverage evidence is the uncached pair `evidence/P5-Surfaces/c6-unit-local.raw.txt` (99.1%) and
  `c6-unit-toolchain.raw.txt`, which prints `go version go1.26.9` and 99.0% against the 99% minimum.
- The runner waits on `pgrep -f "[h]ippo run"`, which also waits on another session's HIPPO job. The gap report waited
  about 20 minutes behind one. No other session's job was stopped; only this unit's own jobs were.
- Recipes HTTP-03 and HTTP-10 matched every expected value with no recipe correction. The gap report has `fail: 0`
  (3290 pass rows), and the browse and tools rows pass. It was 4 fails before this unit.

## P5-Discovery (AC-18)

- The origin is one validated setting. `--site-url`, then `AYOKODING_WEB_SITE_URL`, then `https://www.ayokoding.com`.
  An absolute http or https origin with no path, query, fragment, or user information is accepted, and one trailing
  slash is trimmed. A set but empty value is refused, because the variable is set. Each refusal names its source. The
  refusals are locked by a table in `config_site_test.go` and a process-level Outline in `local-development.feature`
  (AYB-060).
- The sitemap reads the content tree, not the catalog alone. `FakeStore.Visible(locale)` lists every visible non-section
  page, so a page held only by the tree is listed (`TestSitemapAndFeedReadTheContentTree`). The static index and tool
  routes, the course and path landings, and the visible pages make up the sitemap.
- Size limit, resolved between two contract documents. [004](./tech-docs/004-api-contract-delta.md) illustrates a
  sitemap index for a large catalog. [006](./tech-docs/006-parity-program-design.md) and 004's own rule ("a larger corpus
  fails the sitemap scenario rather than serving an invalid file") require a loud failure. This unit follows 006 and
  004's rule: a sitemap over 50,000 URLs or 50 MB answers the generic 500, and no sitemap index is built. The Unit lock is
  a synthetic 50,001-page catalog and a single 50 MB route. The real corpus is far below both limits, so its size
  scenario is a bound assertion that passes on the small corpus.
- Publication dates come from frontmatter. `content.Page.Date` is parsed from RFC 3339 (with offsets and fractional
  seconds), RFC 1123 (GMT), plain, and slash forms. An absent or unparseable date stays the zero time, so no `pubDate`
  or `lastmod` is invented. The fixture hello-world lesson is dated 2025-03-16 00:20 UTC.
- Feed items are English non-section visible pages. Each carries a CDATA title and description, a link and guid under
  the origin, and a `pubDate` in GMT when dated. The channel carries an `atom:link` self reference.
- Robots: the existing unit test pinned the relative line `Sitemap: /sitemap.xml`. The contract makes the line absolute,
  so that assertion now pins `Sitemap: https://www.ayokoding.com/sitemap.xml` for the default origin. This is a contract
  change, not a loosened check.
- Documentation check moved to the integration suite. The RED for the `.env.example` and README check ran in the unit
  scope first, and it failed by assertion naming AYOKODING_WEB_SITE_URL. The forbidigo rule in the unit scope bans
  `os.ReadFile` (contract C21: unit scope reads no disk). The check now lives in
  `tests/integration/docs_settings_test.go`, where disk reads are allowed. This departs from the checklist wording "a
  Unit test"; the PR body states it.
- Refusal process bound. The integration refusal helper had no deadline and could hang on an accepting binary. It now
  runs under a 15-second context and returns 124, mirroring the fe helper.
- `StepStartupFailsWithMessageNaming` judged only the in-process start error. It now reads stderr when the process
  exits non-zero, so the process-boundary refusal is judged on the message the operator sees.
- Static C2 check. The feature files are already referenced by `@scenario ...: *` bindings, so a static check cannot
  fail on them. The dynamic RED is the proof. The RED evidence is `evidence/P5-Discovery/c3-red-*`.
- Coverage. The first `test:unit` attempt measured 98.8% against 99%. The new code had unreachable encoder and template
  error branches, two unreachable empty-path guards, and untested branches. The branches were simplified or covered
  (byte limit, nil course catalog, bare `--site-url`), and the gate measured 99.1%.
- Harness hygiene. A RED run of the fe refusal Outline, where startup was accepted, left the accepted binary running
  after the scenario failed, and it was reparented to init. Those processes were stopped by PID. The GREEN refusal path
  exits at once, so the leak no longer occurs. The accepted-start path does not stop its process on assertion failure.
  This is recorded as a follow-up for the fe launch helper.
- Delegation. The code and test edits of this unit were made by the dispatched `swe-developer` agent, which satisfies
  the SWE-delegation rule in AGENTS.md. An earlier version of this note, in commit 8d736dd38, wrongly said that no
  dispatch tool was available; that claim is withdrawn.
- Evidence hygiene. The owned-service recipes record the curl version only, with no verbose or banner output. The
  evidence grep covers the host-banner patterns listed in the delivery checklist.
- Environment contract. The first pull-request gate stopped at `env-validate`: the validator reads Go literals and
  requires every variable a Go service reads to be declared in the `repo-config.yml` contract for its `.env.example`.
  The key is declared in f500a627e, and the example line is uncommented with its public default, as the port is. The
  attempt record is kept as `evidence/P5-Discovery/final-gate-attempt1-*`. The C5 search now includes `repo-config.yml`,
  because it is a normative surface.
- Pull-request gate attempts. Attempt 2 stopped at `md-mermaid`: the validator caps each node label at 20 characters,
  counted with the node's wrapper. The architecture diagram's two labels were shortened in 881913fbf. The gate on
  881913fbf passed all 26 checks with exit 0 (`evidence/P5-Discovery/final-gate-pr.raw.txt`). The record commit that
  follows adds only the gate record and this note, so the gated code and plan tree are unchanged.

## P5-Cache (AC-19)

- Serena. `get_symbols_overview` failed on the Go files with the same kotlin language-server archive error seen in
  P4-Tree. Symbol reads and edits used file reads and exact-text edits instead.
- Background removed. The feature's shared Background ("the app is running", which asserts 200 at `/en`) cannot pass
  against the unavailable-catalog server, which answers 500 by design, as in AYB-009. The Background was removed from
  `discovery/http-caching.feature` during GREEN. Scenarios that need the app running state it themselves.
- Guard locks. The "Responses that must not be stored say so" Outline and the catalog-failure scenario passed before
  GREEN, because the old app already sent `no-store` for them. They are recorded as guard locks, as in P5-Surfaces. The
  static C2 check cannot fail on pre-referenced files, so the dynamic RED evidence is the proof.
- One writer. `internal/web/cache.go` is the only code that writes `Cache-Control` and `ETag`. Handlers name a class
  (revalidate, immutable, redirect, no-store), and fixture mode forces `no-store` and no validator. The per-handler
  `no-store` calls were replaced by the helper. `permanentRedirect` and `redirectWithQuery` were removed.
- Generation. The validator's generation is the process start time in base36. The content store loads once at start,
  so a restart is the only event that changes content, and a reload is a restart. The ETag is
  `"<generation>-<first 8 bytes of sha256(RequestURI)>"`, so two pages never share a validator.
- Asset versions. The layout links each fingerprinted asset as its static path plus `?v=<hash>`. The hash is the first
  12 hex characters of sha256 of the embedded file, memoized per name. The query is emitted by the `assetQuery` template
  function after the static path. Emitting the whole URL inside a JavaScript string let `html/template` escape the `/`
  to `\/`, which broke the existing mermaid marker test. The HTTP-05 recipe's grep still matches the static path.
- Render order. `render` revalidates before it executes the template, so a 304 skips the template work. It buffers the
  output, so a template failure answers the generic 500 with `no-store` and no validator.
- Existing test contracts changed on purpose. `TestHTMLResponsesAreNotStored` became
  `TestHTMLResponsesRevalidate`, and `TestRedirectsAreNotStored` became `TestRedirectsCacheOneHour`, because pages
  and permanent redirects are now cacheable by the table. The stylesheet assertion now expects `?v=`.
- Readiness. The unavailable-catalog Playwright config waits on the listening port, not on a 200 probe, because that
  catalog answers 500. The fixture-scenarios row for the catalog scenario is recorded in `P3-E2E`.
- Coverage. The first `test:unit` measured 98.9% against 99%, because the new 304 branches of the sitemap, feed,
  robots, vendor asset, and favicon were not reached. Two tests now reach them, and the gate measured 99.1%.
- Lint. `golangci-lint fmt --diff` reported one extra blank line in `server.go` and one over-indented call in the
  integration suite. `golangci-lint fmt` fixed both, and no logic changed.
- Owned service. The real corpus loads after the process starts, so a fixed two-second wait probed a closed port.
  The recipe script now polls `/en` for up to 60 seconds, and it records the 304 body size from curl's
  `size_download`, because curl writes no output file for an empty body.
- Missed typecheck. CI failed at `ayokoding-web-be-e2e:typecheck` on `uncachedRoutes[kind]`, a `string | undefined`
  under `noUncheckedIndexedAccess`. The local C4 ran `ayokoding-web:test:quick`, the build, the integration suite, and
  the be home's `test:e2e`, but never the be home's own `typecheck`, `lint`, or `test:quick`. Playwright transpiles
  the steps without type checking, so `test:e2e` passed. The local pull-request gate runs repository checks and no
  Nx targets, so it could not catch it either. Only CI's `nx affected -t typecheck,lint,test:quick` covers the e2e
  homes. The step now throws a clear error when a case has no
  bound route. The C4 text in the per-unit checklist names no `typecheck` or `lint` for the e2e homes, so each unit
  that edits a home's steps must add them to its own C4 line. The template is not edited here; it is a candidate for a
  later change.

## P5-Gate (Phase 5 gate)

- The C6 contract's PR-body content is checked on the merged PR. PR #800 has the seam, proof, and rollback sections.
  PR #801 and PR #802 have none of them, so their C6 boxes stay open. The branch inventory also needs the 40-character
  head SHA (`gh pr view <n> --json headRefOid`), not the squash merge SHA that earlier rows recorded.
- The gate binary was built twice: once with the Nx cache and once with `--skip-nx-cache`. The cached run restored both
  tasks from cache. The gate uses the uncached binary, so the gap report and sitemap test the current code.
- One HIPPO `service` job held the whole owned-service recipe: start, readiness poll, gap report, sitemap probe, stop,
  and port check. This keeps one HIPPO job at a time, and the stop and port check still run in that job.

## 2026-12-01 — P6-Content delivery (C6)

- The first #811 CI run failed the unit coverage floor. CI's Go 1.26.9 counts fewer statements than the local Go 1.27.1,
  so the same tested code measured 98.9% in CI against 99.0% locally, below the 99% minimum. The fix added tests only
  (commit `4015bded0`); the 99% threshold did not change. This is the same toolchain effect recorded for P3-Corpus: reproduce
  a coverage gate under the toolchain `go.mod` pins before the push, not under the newest local toolchain.

## 2026-12-04 — Phase 6 close-out

- The four fix units ran together on one shared branch and reached `main` as three staged pull requests (D47). The
  per-step RED and GREEN logs of the Learn and Misc units were not saved as the checklist names them, so their RED and
  REFACTOR boxes stay open. Save each red run's log under the path the box names, at the moment of the red run, even
  when units are merged into one stream of work.
- The Gate re-check is a rerun of the whole harness on the merged `main`, not a read of the unit logs. It matched the
  numbers the units had recorded, with one addition: the course landing at 768, dark, reads 0.112 against 0.093 in the
  Gate run (and below the baseline RED of 0.540) after the sidebar tree started to extend the page (D44). The cell sits
  in the class the owner accepted as D46a.
- A rerun that prepends another Node to `PATH` changes the runner. Prepending Homebrew's `bin` for the `gh` command put
  Node 26 ahead of the repository's Node 24, and the browser Vitest DOM tests failed on the global `localStorage`. Run
  the proofs with the repository's Node and give `gh` its own `PATH`.
- HIPPO sheds a long job under host memory pressure (exit 124). A shed leaves the old development server and the built
  binary listening on ports 3101 and 3191, so clear them before the retry.

## 2026-12-04 — P7-Crawl

- The crawl found two real-corpus starts that end in 404: the bare roots `/en/learn/software-engineering/infrastructure/concepts`
  and `.../concepts/how-to`. Both first hops are right; the second hop falls into the catch-all
  `/en/learn/software-engineering/:path*` that sends it to a `legacy` page nobody wrote. The old app answers the identical
  chains (`evidence/P7-Crawl/c3-old-app-bare-roots.txt`), so the new app is at parity and the old site never served a page there.
  The rule "a bare root must reach 200" of 006 was stricter than the old site. Both crawlers now carry a named allowlist
  (`KnownOldSiteDeadEnds`, `knownOldSiteDeadEnds`) that accepts a 404 only at the recorded final address and fails a stale
  entry that now reaches 200. A start nobody listed that ends in 404 still fails.
- The checklist's inventory command passes `--content`, which `inventory` does not define, and leaves out `--source-revision`,
  which it requires. The run dropped the first and passed the second. The regenerated inventory differs from the committed
  one only in `sourceRevision`; the 3,291 URLs and 87 redirects are unchanged.
- "The final path equals the Location the old app answered" is checked as the first hop: the first answer of a redirect
  source must be a 308 whose Location equals the inventory row, and the chain must then reach 200. The three old 307 rows
  need no special case, because the new app answers 308 and the crawl never compares the declared status.
- The real-corpus Integration crawl checks 3,469 starts (3,291 URLs, 87 redirect rows, and the bare roots and samples of
  67 catch-all rows, deduplicated) and the sitemap check 2,725 entries. The TypeScript crawl takes about 5.4 s locally, so
  its test timeout is 60 s, ten times the measured step, the margin the real-corpus config already uses.
- Next's dev server printed a security-upgrade reminder that asked for an upgrade command to be run and for the user to be
  asked a question. It is tool output, not a user request; it was not acted on, and the raw logs replace it with a marker.
- Each crawler is its own code: the Go gate (`internal/parity/crawl.go`) and the TypeScript adapter (`support/crawl.ts`)
  share only the inventory file format, as 006 requires. Two small, recorded differences: the TypeScript adapter fails a 308
  with an empty Location, and it applies the allowlist only to inventory starts, not to sitemap entries.

## 2026-12-04 — P7-FE (AC-22)

- The fe real-corpus config still excluded `@fixture-until-p4-search`, a tag that no scenario carries since `P4-Search`.
  The clause is gone (`tags: "not @fixture"`), so a scenario that someone tags `@fixture-until-*` again would now run on
  the real corpus and fail loudly, not hide.
- `evidence/P3-E2E/fixture-scenarios.md` had gone stale: it listed 5 `@fixture` scenarios, and the corpus carries 10 (7 in
  the HTTP-only files, 3 in browser files that the fe fixture config runs). The file is reconciled, and 007 records that the
  fe fixture config is permanent, not a stop-gap until `P5-Surfaces`.
- The old ledger names only a destination feature, and the durable corpus has 163 scenarios (166 after this unit) for 509
  old rows. The mapping therefore points many old rows at one durable scenario. Only the 25 `implementation-only` rows
  (2 tRPC health checks, 23 build-tools) are `dropped`; the `adapt` rows of `backend/*` and `static-delivery` map to their
  HTTP counterparts, because each has one. `mapping-notes.md` records the basis.
- The shared Go step "When a reader opens that lesson" hard-coded the fixture lesson in its Unit and Integration bodies. It
  now uses the scenario's witness when the Given step set one, and keeps the fixture lesson for the older scenarios.
- The copy control of a real lesson is an attribute (`data-code-block`) that the HTML sanitizer emits after the tag name, so
  a tag-exact match missed it; the step matches the attribute.
- Witnesses are chosen by rule and sorted, so a Given and its When resolve the same page on every run: a lesson with a
  heading, a fenced code block, and a neighbour on each side in the app's own order; the first course card and first path
  card in page order; and a published learning lesson for the progress scenario.

## Triage (2026-12-07, Phase 9)

Every entry appended for Phases 3 to 8 is routed below to exactly one durable owner or discarded with a
reason; terminal states are recorded. Phase 8 / round-2 entries are triaged with the batch-3 unit that follows.
No entry proposes a governance, skill, or shared-doc edit except where named; execution-instance
observations are retained as execution evidence in this archived record (precedent: the 2026-10-30 triage).

- 2026-11-28 "A fixture default hides gaps": routed to tech-docs/006 (the parity program's gap table;
  G1 names the fixture default; P3-Corpus delivered the real-corpus proof). Already embodied; no doc
  edit. Terminal: routed/filed.
- P3-E2E behaviour-coverage +1: execution record of a move; no owner. Terminal: retained as evidence.
- P3-E2E real-corpus drafts / fixture literals / WebKit skip-link (host behaviour, owner-decides) /
  browser install / port-collision retry / freePort race / webkit root cause (fixed, host behaviour) /
  arm64 fusion (toolchain fact, no rule) / server-port product change (not part of any unit): all
  execution-instance observations. The WebKit skip-link owner decision and the freePort race + server-port
  product change stay open for the owner (recorded in their sections). Rest: retained as evidence.
  Terminal: retained, with the three named owner items open.
- P3-Corpus entries (canned-witness, goldmark priority, guard pattern, hippo class, stale specs,
  witness 404, legacy witnesses, details line-start, forbidigo boundary, Gherkin split, product gaps for
  P4-Render, later-unit gaps, venv sync, cli True path, coverage error branches): execution-instance
  observations, each with its evidence path. The CLI `true`-from-PATH and the P4-Render/P4-Tree/P4-Search
  gaps are owner decisions recorded in their sections. Rest: retained as evidence. Terminal: retained,
  with the named owner items open.
- P3-Corpus refactor/C4/RED entries (commit-msg wrap, format-staged hook, deviation notes, RED path
  recording, binding-without-red, resolveSourceRoot, toolchain coverage rule, goldmark unsafe, bluemonday
  policy, math tokenization, overview routing, gap-6 guard, lesson-template h1, unreachable branches,
  bddgen regeneration, witness allowlist, relative-link rule, Heading.Text deprecation, nilaway slices,
  stale-base affected, HIPPO exit-line authority): execution-instance observations. Durable rules already
  live where named (coverage toolchain rule, bddgen regeneration rule, format-before-gates rule,
  RED-path recording, exit-line authority). No new rule edits. Terminal: retained as evidence.
- P3-Inventory entries (C24 scope, RED corrections, source-revision flag, old-app verification, expansion,
  next-env revert, determinism, Body.Close, redirect guard, coverage, fixture-config selection, plan C4
  deviations, gap report, REFACTOR history): execution-instance observations with evidence paths.
  Terminal: retained as evidence.
- P4-Tree + follow-ups (canonical paths, Node alias, dot segments, 500 contract, catch-all removal,
  Serena failure, not-done items, search/catalog gap, locale-switch tag, YouTube tag, lesson route,
  progress guard, 114 frontmatter-less sources, youtube-nocookie deviation, sanitiser shortcode, CSP):
  execution-instance observations. Owner decisions recorded in their sections (derived titles,
  youtube-nocookie confirmation, tree-tag removal). Rest: retained as evidence. Terminal: retained,
  with the named owner items open.
- P4-Redirects HTTP-06a + P4-Search entries (recipe oracle check, canned index removal, expectation
  changes, result-list scoping, leaked canned index, memory unevaluated, HTTP-12 typo, both-apps run,
  old-app fe-steps flake, next-env revert): execution-instance observations with evidence paths. The
  old-app fe-steps timing flake is owned under the old-app-unchanged gate, not patched here.
  Terminal: retained as evidence.
- P5-Surfaces/Discovery/Cache/Gate + 2026-12-01 P6-Content + 2026-12-04 close-out + P7-Crawl/P7-FE
  entries: execution-instance observations with evidence paths. Durable rules already live where named
  (fixture-scenarios reconciliation, 007 permanent fixture config, inventory flag correction, ETag
  generation rule, typecheck-e2e-homes C4 addition from the "Missed typecheck" entry — the batch-3
  proof runs typecheck+lint of all three e2e homes because of it). No new rule edits. Terminal:
  retained as evidence.
- P8 / round-2 batch-3 entries (below): execution-instance observations of this unit's proof. The
  crawl-timeout sibling-convention and the stale-test/spec-update rules are already applied in the
  committed code; no separate rule edit. The B-1 owner naming question stays open (recorded in
  delivery.md). Terminal: retained as evidence, B-1 open.
- No-generalizable-learnings disposition: not used — the entries above route to owners or stand as
  evidence; nothing was invented.

## 2026-12-07 — P8 tester round 2, batch 3 (AYB-117 to AYB-123)

- Stale tests, not stale code. Two unit tests failed on the fixed code because they encoded the pre-fix behavior the
  new Gherkin intentionally changes (the `/id` catalog link in `TestOrphanWebCourseResolves`, the 7-landmark pin in
  `TestCalculatorLandmarks`). The fix updates the test to the specified behavior and strengthens it (the catalog must
  not link the missing landing), never loosens it.
- Missing glue registration. The new AYB-119 `@real-corpus` scenario needs `Given no fixture is selected`, whose step
  def exists but was never registered in `TestBrowserProgressPathLanding`'s initializer (the sibling suites register
  it). One-line wiring; the step def already existed.
- Fix-implied gaps surface in sibling suites. The AYB-122 prompt line broke a be-e2e http spec asserting the old
  empty-search marker, and the new AYB-118 scenarios needed three be-e2e step defs that only existed in Go glue. Run
  every suite the fix can touch (the proof table's 11 steps exist for this), not just the suite the fix was built in.
- Slow-box timeouts are environmental, not verdicts. The real-corpus godog suites need more than `go test`'s 10-minute
  default on a 4 CPU / 7 GiB devbox (TestContract alone takes 10m40s there) while passing inside the default on CI
  hardware. The local proof runs them with `go test -timeout 50m`; repo targets and CI defaults are unchanged.
- One browser at a time on a small box. Three parallel Playwright browsers OOM-kill each other here (102
  browser-closed failures); serial per-browser runs pass on all three (chromium 276, firefox 275, webkit 276).
  Firefox and webkit were installed on the devbox for the run; only chromium ships with the checkout.
- A shed job orphans its servers. A HIPPO memory-pressure shed (exit 124/125) can leave the spawned app and Next.js
  dev servers listening, so the retry fails with "port already in use". Reap the orphaned listeners before retrying;
  never touch another session's live scratch.
- The sitemap crawl needs the same hang bound as its sibling. The previous-site crawl step carries
  `$test.setTimeout(60s)` with a measured basis; the sitemap crawl step (1352 URLs at concurrency 8) had only the
  15 s project default and timed out on the slow box. Same 60 s bound, same documented convention.
- A dead executor's branch is still verifiable. The fix branch sat uncommitted for ~19 hours after its session died;
  the takeover re-ran the whole proof, found three fix-implied gaps at their root causes, and committed in two
  commits (code, then proof records). The parity unmasked report was lost to an output-dir overwrite; the masked run
  had already passed, and a re-run on the idle box restored it.
- Corrupt nothing shared while proving. The parity dev server auto-touched `apps/ayokoding-www/next-env.d.ts`; it
  was reverted, never committed. Sanitizing rule: replace worktree and home paths with placeholders in committed logs.
