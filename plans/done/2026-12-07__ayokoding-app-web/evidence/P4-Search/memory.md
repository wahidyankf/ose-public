# P4-Search memory measurement

Source: [006 search index from the tree](../../tech-docs/006-parity-program-design.md#search-index-from-the-tree-g2).
The figures below are measurements. They have no pass or fail threshold, and this plan sets no memory budget.

## RED measurement: canned-index build, real corpus loaded

The build is the `apps/ayokoding-web` binary from the RED commit, where the search index is still the five-entry
canned list and the content store is the real corpus (default start, no fixture).

Command, run from the repository root (`<repo>`):

```sh
AYOKODING_WEB_PORT=3102 apps/ayokoding-web/dist/ayokoding-web &
PID=$!
curl -s -o /dev/null -w '%{http_code}' --retry 60 --retry-delay 0 --retry-connrefused http://127.0.0.1:3102/en
ps -o rss= -p $PID
kill $PID
```

Output (result lines):

- ready-status = 200 (`/en`)
- rss-kb-at-ready = 242640 (resident set size in KiB, `ps -o rss=`, at the first 200)

The measurement took place on a single run, after the first 200, before any search request.

## Post-GREEN measurement (same method, unevaluated)

- Command: start `apps/ayokoding-web/dist/ayokoding-web` with `AYOKODING_WEB_PORT=3102`, poll `GET /en` until 200,
  then read `ps -o rss= -p <pid>`, then stop the process. The build is the one from the GREEN run of this unit.
- Result: ready-status=200; rss-kb-at-ready=306560 (KiB). Recorded unevaluated, with no threshold.
- Against the RED figure (242640 KiB, the canned-index build with the real corpus), the tree-built index adds
  about 63920 KiB (about 26 percent). This is a measurement only; no threshold is set here.
