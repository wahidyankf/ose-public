# DWT findings ROUND 2: ayokoding-web (new) after batch 1+2

Status: complete. Totals at the end.

## Session

- Charter: Round-2 design-fidelity pass (`swe-web-tester`, `design` charter) over the new
  `apps/ayokoding-web` app after batch 1 (`60b2ebe0e`) + batch 2 (`b68e69a94`) fixed the
  Round-1 design findings. Re-check every Round-1 DWT item (DWT-001..014), then judge what
  REMAINS across both locales, widths 375/768/1280, and both themes.
- Build under test: `<home>/ose-projects/ose-public/worktrees/ayokoding-app-web` (branch
  `ayokoding-web-p8-round2`, at batch-2 commit `b68e69a94`), binary built from the worktree
  with the committed `build:assets` esbuild step, run as `ayokoding-web --port 3813
  --site-url http://<loopback>:3813` from the worktree root (real corpus: content and
  manifests of `apps/ayokoding-www`). Port 3813 only; 3811/3812 belong to sibling testers.
- Sources used for expected results: the Round-1 DWT record
  (`evidence/P8-Testers/findings/dwt-findings.md`, DWT-001..014) as the design ground truth
  (old site's preserved appearance), `specs/apps/ayokoding/web/behaviours/**` (AYB-xxx),
  and the repo's own design-fidelity e2e spec (harness-pinned values, read only).
- State changes: none to tracked files; only ignored build outputs (`internal/web/assets/dist/*`,
  gitignored) and the detached server log in `/tmp`. No production data, no repository file
  touched besides this new findings record. Server stopped by explicit PID at the end.
- Not exercised: Firefox and WebKit (Chromium only); real touch devices; screen readers;
  `prefers-reduced-motion` and Windows high-contrast mode; print styles; 320 and 1440 px
  widths; dark-theme eye inspection of benchmark tier rows below the Ultra section.
- Evidence: element/viewport screenshots and Playwright computed-style/DOM probes in
  `/tmp/dwt-round2/` (scratch, outside the repo; full-page captures were used for layout
  only). 62 full-page captures (12 routes x 3 widths x 2 themes, minus 10 id-tool
  duplicates kept at 1280-light) + ~30 element shots + DOM/SRR probes.

## Findings index

| ID     | Class | Severity | Summary                                                                                       |
| ------ | ----- | -------- | --------------------------------------------------------------------------------------------- |
| R2D-01 | (a)   | Minor    | Single-line fenced bash blocks render with zero token spans; commands/flags stay base colour  |
| R2D-02 | (c)   | Minor    | Deep sidebar labels still clip silently with no ellipsis (corroborates EWT R2-05)             |
| R2D-03 | (c)   | Trivial  | Focus ring still differs from the old site (uniform 2 px ring); suggest accepting as standard |

Classes: (a) real defect, (b) parity-with-old-app accepted difference, (c) suggestion. No (b) rows this round.

## Findings

### R2D-01 (a) Minor: single-line known-language code blocks show no highlighted tokens

- Route/viewport/locale/theme/state: `/en/learn/legacy/information-security/tools/gobuster/beginner`
  (any page with single-line fenced bash, e.g. pres 1, 27, 32); 1280 (also 375/768, same SSR);
  light and dark; en (shared markdown render, so every locale with such a block).
- Steps:
  1. Open the route and view the first bash block (`gobuster dir -u http://testphp.vulnweb.com
     -w /usr/share/wordlists/dirb/common.txt`) or either `curl -I http://example.com...` one-liner.
  2. Read the SSR HTML (`curl` the page): the `<pre data-language="bash">` contains zero
     `<span class="tok-*">` (verified: exactly 3 fenced bash single-line blocks with 0 spans;
     all `lang=(none)` output/mermaid-source blocks are legitimately plain).
  3. Compare a neighbouring multi-line bash block (e.g. the `gobuster dir ... \` continuation):
     36 of 41 multi-line blocks carry token spans (`tok-se` escapes x128, `tok-m` numbers,
     `tok-s2/s1/si` strings, `tok-k` keywords x8), weight 400.
- Actual: the three single-line blocks render single-colour base text (eye-confirmed, light and
  dark). Even in highlighted blocks, command names, flags (`-w`, `-x`, `-t`, `-s`) and paths
  render unspanned base colour; only continuations, strings, numbers and occasional keywords
  take colour. Round 1's old-page ground truth: "command, flags, strings, comments, keywords in
  distinct colours".
- Expected: "A fenced block in a known language shows highlighted tokens ... keywords and
  strings are wrapped in token spans" (AYB-088, `content-rendering.feature`). One-line blocks
  in a bundled language should highlight like their multi-line siblings.
- Evidence: SSR `curl` span counts above; element shots `el-code-bash-light.png` (multi-line,
  partially coloured) vs `el-code-oneliner-light.png` (single colour); dark Rust block
  `el2-code-dark2.png` (rich palette, proving the palette exists for other languages).
- Minor, not Major: body weight is 400 everywhere, most blocks highlight, blocks stay readable;
  affects 3 blocks on this page and any single-line fenced block elsewhere.

### R2D-02 (c) Minor (suggestion): deep sidebar labels clip with no visual indication

- Route: `/en/learn/courses/accounting-foundations` (also lesson pages); 1280 and 768; light
  (shared template).
- Actual (unchanged in kind since Round 1; category styling itself is fixed, see below): long
  category labels ("ARCHITECTURE AND DISTRIB…", "INFRASTRUCTURE AND OPER…",
  "PRODUCT AND LEADERSHIP…") and long course labels ("Chart of Accounts and Da…",
  "Financial Statements and …") are cut mid-word at the drawer edge with `text-overflow:
  clip` and no ellipsis glyph, so a reader who does not hover (touch, keyboard) sees a
  truncated label with no indication it continues. Owner decision D44 keeps
  `overflow-x: clip`; every sidebar link carries `title` (EWT-11 fix verified).
- Suggestion: add `text-overflow: ellipsis` so the truncation is at least visible.
- Evidence: `el-sidebar-light.png` (2x element capture); corroborates EWT Round-2 R2D-05/R2-05,
  filed from the exploratory charter — kept here as the design-practice half, not a new defect.

### R2D-03 (c) Trivial (suggestion): focus ring differs from the old site; suggest accepting it

- Route: header nav, path cards; 1280; light.
- Actual (unchanged from Round 1 DWT-009, re-measured): every control uses
  `outline: 2px solid rgb(37, 99, 235)`, offset 2 px. Old: links use the browser default ring,
  buttons/selects/inputs use the shadcn shadow ring. The new ring is consistent and arguably
  better; not an accessibility fail.
- Suggestion: accept the uniform 2 px ring as the standard rather than restoring the old mix.

## Re-checked in Round 2 and now conforming (no finding)

- DWT-001 (main): multi-line code blocks carry token spans (bash escapes/strings/numbers,
  Rust full palette incl. keywords/types/strings/macros/comments), weight 400 light and dark.
  Remainder is R2D-01 above.
- DWT-002: scrolled-to-bottom viewports at 1280 and 768 show the footer fully clear
  ("Browse all", copyright line unobstructed; sidebar ends at "Rants").
- DWT-003: 14 sidebar groups render uppercase 12 px semibold flex rows with `::before`
  chevron and spaced counts ("TOOLS AND PRACTICES 11").
- DWT-004: breadcrumb links muted (`oklch(0.48 0.018 80)`), no underline, weight 400, light
  and dark; progress-card title is plain text (no link); lesson bottom nav muted with the
  Previous left-arrow icon restored and no underlines anywhere.
- DWT-005: full-width per-tier tinted pills (sage/teal/teal/honey), uppercase tracked 11 px
  bold ("~121 COURSES"), en + id, light + dark.
- DWT-006: all eight items — active tab primary fill/white text 14 px medium, inactive 60%
  foreground; custom-chevron 14 px regular 44 px selects (appearance none, SVG chevron);
  school-type row disabled with no pre-selected option; no stray Reset at default state;
  filled hue badges (honey/sage washes, 11 px bold tracked); frameless results table with
  14 px regular transparent header; inline sort control (no border/bg/shadow); savings
  salary field 14 px regular with 12 px left padding in a 44 px box with 12 px radius;
  mobile city-card head solid primary band with underlined links (316 px sweep: all conform).
- DWT-007: all items — labels left-aligned over selects (offset < 1 px); shared chevron
  selects 14 px/44 px; reset is a disabled `span[aria-disabled="true"]` at 0.5 opacity when
  no filter is set; Ultra bars soft violet `oklch(0.6 0.12 305)` with heading swatch dot;
  4 px tier accent in the bar colour; "Limited access" chips dashed/muted.
- DWT-008: legacy pages render no `section.course-progress` (SSR: none on the gobuster page).
- DWT-009: carried as R2D-03 (c) rather than a defect.
- DWT-010: header nav hover changes colour only (no underline); path cards take the accent
  fill plus the medium shadow on hover.
- DWT-011: entry-card grid uses `align-content: start`; Learn (2-line) and Rants (1-line)
  descriptions share the same baseline.
- DWT-012: course-card titles carry `-0.025em` tracking; all 8 sampled catalog titles render
  on one line; card rows have uniform heights (158/158/186 per row).
- DWT-013: course progress status shows the leading circle icon ("Not started", dark verified).
- DWT-014: Mermaid diagram fits the column (511 px in a 766 px column) with readable labels;
  no 1.7x blowout.
- Locales/themes/widths: tier pills, calculator tabs, and benchmark filters eye-checked in
  `id` (tabs "Biaya hidup", filters "Semua harness / Semua tingkat / Tier konsensus", muted
  "Atur ulang filter"); dark eye-checked for code, tiers, breadcrumbs, progress card, mobile
  card head, and computed-checked for calculator tab, benchmark reset, and Ultra dot.
- Structure sweep: 30 cells (10 routes x 375/768/1280, light) show exactly one `h1` each and
  no document horizontal overflow.

## Deliberate adaptations observed (not findings)

- Mobile city-card badge is a translucent-white pill (15% fill, 40% border, white 11 px bold
  text) rather than the old solid white badge; city link underlined semibold, country link
  12 px plain. Legible in both themes, pinned by the harness badge assertions.
- Landing compare links intentionally carry per-destination hues (`landing-link-learn` brown,
  `landing-link-skills` blue, `landing-link-browse` muted), identical in en and id.
- Tier accent is a 4 px bar-coloured left border; tier colours (dots and bars) match the
  harness-pinned old values.

## Open gaps from the completeness critic (unchanged scope)

- Not enumerated: Firefox/WebKit rendering; real-device touch; KaTeX math (no `.katex` on
  sampled pages); YouTube embeds (no external network); print styles; 320/1440 px widths;
  zoom to 200%; `prefers-reduced-motion`; Windows high-contrast mode; dark-theme eye pass of
  benchmark tier rows below Ultra; hover/focus screenshots (computed values only).

## Totals

3 findings: 0 Blocker, 0 Critical, 0 Major, 2 Minor (R2D-01, R2D-02), 1 Trivial (R2D-03).
By class: (a) real defect 1 (R2D-01); (b) parity-with-old-app accepted difference 0;
(c) suggestion 2 (R2D-02, R2D-03).
Server on port 3813 stopped by explicit PID after the pass.
