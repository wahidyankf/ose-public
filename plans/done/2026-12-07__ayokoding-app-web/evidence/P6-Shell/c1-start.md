# C1 start: P6-Shell

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares). Branch `ayokoding-web-p6-shell`, created
  from `origin/main` at `40d80e7e7` (`docs(plans): record the P6-Harness delivery (#808)`).
- Main commits since the last unit (P6-Harness, merged at `2241da449`): read in full with
  `git show --stat 40d80e7e7`. The only commit changes `delivery.md` and `evidence/P6-Harness/c6-post-merge.txt`.
  `git diff --stat 2241da449 40d80e7e7 -- apps specs libs repo-governance` is empty, so no app, spec, library, or rule
  changed since P6-Harness.
- Reconciled with the ledger: the Delivery Branch Inventory row `ayokoding-web-p6-shell, -p6-content, -p6-learn,
  -p6-pages` is `planned` and already names this branch, so no row was appended. Its status change belongs to C6.
- Old app at start: `git status --short -- apps/ayokoding-www` is empty. The P6-Shell harness runs (baseline and
  probe) make the old dev server rewrite `apps/ayokoding-www/next-env.d.ts` and create `apps/ayokoding-www/AGENTS.md`.
  Both are reverted after each run, and the status is checked again at the end.
- Pre-existing change not made by this unit: `.serena/project.yml` shows as modified in the worktree. It is left
  untouched and never staged.

## Source values copied by name

Every `--ayk-*` token in `apps/ayokoding-web/internal/web/assets/css/site.css` maps to one named old token. The values
were checked against the sources below and match, so no token value changes in this unit.

| New token          | Old token (source)                                                            | Light value              | Dark value (`.dark` / `[data-theme="dark"]`)  |
| ------------------ | ----------------------------------------------------------------------------- | ------------------------ | --------------------------------------------- |
| `--ayk-bg`         | `--color-background` (`libs/web-ui-token/src/ayokoding.css`: `var(--warm-0)`) | `oklch(99% 0.006 85)`    | `hsl(222.2 84% 4.9%)` (`globals.css` `.dark`) |
| `--ayk-fg`         | `--color-foreground` (`var(--warm-900)`)                                      | `oklch(18% 0.016 70)`    | `hsl(210 40% 98%)`                            |
| `--ayk-card`       | `--color-card` (`#ffffff`)                                                    | `#ffffff`                | `hsl(222.2 84% 4.9%)`                         |
| `--ayk-muted`      | `--color-muted` (`var(--warm-100)`)                                           | `oklch(94% 0.012 85)`    | `hsl(217.2 32.6% 17.5%)`                      |
| `--ayk-muted-fg`   | `--color-muted-foreground` (`var(--warm-500)`)                                | `oklch(48% 0.018 80)`    | `hsl(215 20.2% 65.1%)`                        |
| `--ayk-border`     | `--color-border` (`var(--warm-200)`)                                          | `oklch(88% 0.014 85)`    | `hsl(217.2 32.6% 17.5%)`                      |
| `--ayk-primary`    | `--color-primary` (`globals.css` `@theme`)                                    | `hsl(221.2 83.2% 53.3%)` | `hsl(217.2 91.2% 59.8%)`                      |
| `--ayk-primary-fg` | `--color-primary-foreground` (`globals.css` `@theme`)                         | `hsl(210 40% 98%)`       | `hsl(222.2 47.4% 11.2%)`                      |
| `--ayk-ring`       | `--color-ring` (`globals.css`)                                                | `hsl(221.2 83.2% 53.3%)` | `hsl(224.3 76.3% 48%)`                        |
| `--ayk-radius`     | `--radius` (`ayokoding.css`, `@theme`, after `tokens.css`)                    | `0.75rem`                | not themed                                    |

The gaps this unit closes are not in these colour tokens. They are the typography and geometry the old site gets from
Tailwind and the typography plugin, copied by name as well:

- font stack: `--font-sans` in `node_modules/tailwindcss/theme.css`;
- base line height and font smoothing: `html { line-height: 1.5 }` in `tailwindcss/preflight.css`, and the `antialiased`
  class on the old `<body>`;
- header container width: `max-w-screen-2xl` (`--breakpoint-2xl`, 96rem) in `tailwindcss/theme.css`;
- article body: `DEFAULT` and `base` modifiers in `@tailwindcss/typography/src/styles.js`, with the `prose-neutral`
  and project modifiers from `features/content/shell/markdown-renderer.tsx`, and the literal `.prose pre` colours from
  `globals.css`;
- header, footer, and sheet classes: `features/app-shell/shell/header.tsx`, `footer.tsx`, and
  `libs/web-ui/src/primitives/sheet/sheet.tsx`, with the `Button` variants in `libs/web-ui/src/primitives/button/button.tsx`.

## Default theme sources read at C1

- Old app: `apps/ayokoding-www/src/app/[locale]/layout.tsx` sets `<ThemeProvider attribute="class" defaultTheme="light"
  enableSystem>` (next-themes, storage key `theme`).
- New app: `parseTheme` in `apps/ayokoding-web/assets/js/progress.ts` returns `"dark"` only for a stored `dark`, otherwise
  `"light"`.
- The baseline report says the old site renders dark with no stored theme. The code says light. The decision is taken
  from a probe of the old site with no stored value (see `theme-default.md`).
