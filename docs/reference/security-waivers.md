---
title: "Security Waivers and Functional Holds"
description: Persistent register of Path C (security-override) dependency waivers and FUNCTIONAL-HOLD (Rule 5b functi...
category: reference
tags:
  - reference
  - security
  - dependency
  - waiver
  - cve
  - functional-hold
created: 2026-05-16
---

# Security Waivers and Functional Holds

Persistent register of two clearance exceptions granted under the [Dependency Bump Stability & Safety Policy](../../r...

- **Path C waivers** — applies when no CVE-clean version exists outside the policy's 60-day soak window; the team wai...
- **FUNCTIONAL-HOLD entries** — applies when the newest eligible version is skipped due to a known fatal functional d...

> **Append, do not redefine.** Future plans must append entries to this register rather than
> re-declaring them in their own `tech-docs.md`. Each entry records the plan that introduced (or
> last revalidated) it, the package, the pinned version, the reason, the citation, and the
> sign-off.
>
> **KEV-listed entries** (marked `Y` in the KEV column) were actively exploited per the
> [CISA KEV catalog](https://www.cisa.gov/known-exploited-vulnerabilities) at the time the waiver
> was granted. These are highest-urgency for resolution tracking — expedite retirement when a
> normally-eligible patched version becomes available. Existing entries pre-dating 2026-06-04
> are marked `—` (KEV check not yet performed; verify on next bump cycle).

## Active Waivers

| Package | Pinned Version | Release Date...
| ------------------------------------------------------------------ | ------------------------------- | ------------...
| `next` | **16.2.6** | 2026-05-08 ...
| `react` | **19.2.6** | ~2026-05-06 ...
| `react-dom` | **19.2.6** | ~2026-05-06 ...
| `effect` | **3.21.2** | ~2026-04 ...
| `golang.org/x/image` (indirect via `narqo/go-badge`) | **v0.39.0** | 2026-04-09 ...
| `postcss` (transitive) | **8.5.10+** | 2026-04-15 ...
| `eclipse-temurin:25.0.3+9-jdk` (Ubuntu base; replaces alpine base) | image swap | 2026-04-22 ...
| `mermaid` | **11.15.0** | 2026-05-11 ...
| `zod` | **4.3.6** | 2026-01-22 ...
| `tofu` (OpenTofu) | **1.12.3** | 2026-06-18 ...
| `hpax` (transitive, via bandit) | **1.1.1** | 2026-12-11 ...
| `earmark` (direct, `ose-web`) | **1.4.50** (no patched release) | 2026-11-24 ...
| `@playwright/test`, `playwright`, `playwright-core` | **1.66.1** | 2026-12-17 ...
| `parse5` (transitive via `jsdom`) | **8.1.1** | 2026-11-07 | CVE-2026-133245 | High | N | 0.645% (2026-12-21) | [GH...

## Process — Path C Waivers

1. **Trigger** — A dependency bump's CVE clearance step finds no pre-cutoff CVE-clean version.
2. **Justify** — The introducing plan's `tech-docs.md` documents the waiver with the CVE list, severity, and citation.
3. **Sign-off** — `plan-author` records the waiver here; `plan-quality-gate` reviews during the quality-gate workflow...
4. **Append** — When the waiver is introduced (or revalidated by a later plan), add or update the entry in the Active...
5. **Retire** — When a normally-eligible (Path A or Path B) version supersedes the waivered pin, move the entry to th...

## Active FUNCTIONAL-HOLD Entries

_None yet._
FUNCTIONAL-HOLD entries track cases where the most recent eligible version was skipped because it had a known fatal f...

| Package | Skipped Version | Reason | Pinned Version | Source | Introduced By | Sign-off |
| ------- | --------------- | ------ | -------------- | ------ | ------------- | -------- |

## Process — FUNCTIONAL-HOLD Entries

1. **Trigger** — Rule 5b check finds the newest eligible version is yanked/deprecated, carries an open release-blocke...
2. **Justify** — The introducing plan's `tech-docs.md` documents the skipped version, the defect evidence (registry d...
3. **Sign-off** — `plan-author` records the entry here.
4. **Append** — Add the entry to the Active FUNCTIONAL-HOLD Entries table with the introducing plan's link.
5. **Retire** — When the defect is resolved and a passing version supersedes the pinned version, move the entry to "R...

## Retired Waivers

_None yet._

## Retired FUNCTIONAL-HOLD Entries

_None yet._

## Image Scan Waiver File

The OrganicLever image scan (`organiclever-image-amd64`) honours only the dated entries in
[organiclever-image.trivyignore.yaml](../../scripts/organiclever-image.trivyignore.yaml). The scan reports every
severity, from UNKNOWN to CRITICAL, including findings with no upstream fix. A finding passes only when an entry lists
it and the entry's `expired_at` date has not passed. Each entry added to that file is also recorded in
[Active Waivers](#active-waivers) above. The file holds no entries, so no image finding is waived.

## See Also

- [Dependency Bump Stability & Safety Policy](../../repo-governance/development/workflow/dependency-bump-policy.md) —...
- `stack-update` plan (2026-05-15) — first plan to populate this register; introduced all 8 active Path C waivers above.
