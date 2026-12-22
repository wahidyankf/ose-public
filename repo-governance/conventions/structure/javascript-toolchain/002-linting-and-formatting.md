---
description: >-
  Ordered continuation of JavaScript Toolchain Convention, covering strict linting and formatting.
when_to_use: >-
  Use after the parent entrypoint routes to this ordered module.
---

# JavaScript Toolchain — Linting and Formatting

[Back to JavaScript Toolchain Convention](../javascript-toolchain.md)

**7.** oxlint runs all seven rule categories at `error`: correctness, suspicious, pedantic, perf, style, restriction,
and nursery. Type-aware checks are on, and the gate passes `--deny-warnings`.

Reason: a warning that never fails a build is a rule nobody enforces. The seven categories are the whole strict profile.

Followed when: the oxlint configuration sets each of the seven categories to `error` and enables type-aware checks, and
the gate passes `--deny-warnings`. A single rule turned off under rule 13 does not break this rule.

Violated when: any of the seven categories is `warn`, `off`, or missing, type-aware checks are off, or the flag is
missing.

**8.** A line-level disable comment names one rule and gives its reason on the same line. A file-wide disable, or a
suppression or baseline file that hides findings in bulk, is forbidden.

Reason: a blanket disable hides every later problem in its scope.

Followed when: every disable directive names exactly one rule and gives a reason on its line.

Violated when: a directive names no rule, names several, or gives no reason; or a file-wide disable or a bulk
suppression or baseline file exists.

**9.** oxfmt is the only formatter for JavaScript, TypeScript, JSON, and Markdown.

Reason: two formatters disagree, so each commit reformats the other's output.

Followed when: those files change only through oxfmt, and no Prettier, Biome, or ESLint formatting applies to them.

Violated when: any other formatter runs on those files, or one is configured for them.

**10.** The pull-request gate replays `format-staged` on the changed files with verify-clean and fails on any file that the replay would change. Pre-commit may format staged
files.

Reason: a check that formats instead of checking never fails.

Followed when: the gate command includes `--check`, and its exit code decides the gate.

Violated when: the gate writes files instead of checking them.

**13.** A rule may be turned off in the oxlint configuration only as an entry in the Exception Catalog, in one of five
classes:

- (a) it contradicts another enabled rule or oxfmt;
- (b) it bans a language feature the project's code legitimately uses;
- (c) it bans the platform the code runs on, and an `overrides` entry scopes it to the paths that run on that platform,
  such as Node standard-library, synchronous, or process rules in Node tooling;
- (d) a layout, declaration-form, ordering, length, or description style rule whose compliant form is a contested style
  choice with no defect-prevention value; a rule with a safe autofix is run and fixed, not exempted;
- (e) it is a typed rule beyond the recommended typed set, on untyped JavaScript, where `tsc checkJs` owns type
  soundness.

Each disabled rule carries a one-line reason in the configuration comment under its class heading. An options
relaxation, such as `capitalized-comments` with `ignoreConsecutiveComments`, is not an exemption: it carries a one-line
reason comment directly above the rule, as a disabled rule does.

Reason: the strict profile stays strict, and each exception names why it is safe.

Followed when: every rule turned off in the configuration appears under one of the five class headings with a one-line
reason, and each class (c) rule sits in an override scoped to platform paths.

Violated when: a rule is off with no class, a heading names a class other than (a) to (e), a reason is missing or runs
past one line, or a class (c) rule is off outside a scoped override, or a rule with a safe autofix is off under class
(d).
