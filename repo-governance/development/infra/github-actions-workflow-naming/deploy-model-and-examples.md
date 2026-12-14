---
description: How "deploy" maps to branch force-pushes for web and backend tiers and to a deploy request for the VM-served sites, and worked PASS/FAIL examples of the filename/name derivation rule.
when_to_use: Use when tracing what a workflow's "deploy" step actually does, or when checking a candidate filename/name pair against PASS/FAIL examples.
---

# Deploy Model and Examples

## Deploy Model

"Deploy" in a workflow name is a **branch force-push**, never a direct cluster or Vercel API call,
except in `test-deploy-prod`, where it names a deploy request (see the VM-served bullet below):

```mermaid
flowchart TD
    accTitle: Deploy Model
    accDescr: app-test-local- deploy-stag tests pass leads to stag-*-app-web branch via force-push; app-test-local- deploy-stag tests pass leads to stag-*-be branch via force-push; stag-*-app-web branch leads to Vercel staging URL via Vercel builds; and 3 more links.
    A[app-test-local-<br/>deploy-stag<br/>tests pass] -->|force-push| W[stag-*-app-web<br/>branch]
    A -->|force-push| B[stag-*-be branch]
    W -->|Vercel builds| VS[Vercel staging URL]
    B -->|triggers| BD[be-build-deploy-stag<br/>workflow]
    BD -->|GHCR image| CP[rollout outside<br/>this repository]
    A2[app-test-stag<br/>e2e vs staging] -->|on pass: STOP| X[prod CD = separate<br/>plan]

    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    classDef brown fill:#CA9161,stroke:#000000,color:#000000
    classDef gray fill:#808080,stroke:#000000,color:#000000
    class A,A2 orange
    class W,B blue
    class VS teal
    class CP brown
    class X gray
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

- **Web (Vercel)**: The branch push is the entire deploy — Vercel listens to `stag-*`/`prod-*`
  branches and builds from them. Workflows push the branch; Vercel does the rest.
- **VM-served sites (`*-test-deploy-prod`)**: no branch is pushed and Vercel is not involved. The workflow runs
  `quick`, `integration` and `e2e` in order, and its last job, `deploy-request`, dispatches the matching deploy workflow
  of the private repository with the tested commit and run id. That workflow verifies the request and does the deploy.
  Here "deploy" names the request, and no deploy credential lives in this repository. The shape rules are in
  [Scheduled Test-and-Request Workflows](../ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows).
- **Backend (non-Vercel)**: The app-tier deploy force-pushes the `stag-*-be` branch. A separate
  `{product}-be-build-deploy-stag.yml` (triggered on push to that branch) builds and pushes the
  GHCR image. Rolling that image out is outside this repository's scope.
- **Prod CD**: Production deployment for app-tier workflows is deferred to a separate follow-on
  plan. Because no prod deploy happens yet, the app-tier staging gate ends at the `test-stag` verb —
  it is named `{group}-app-test-stag.yml` (it runs e2e against the deployed staging URL and stops on
  pass), with **no** `deploy-prod` segment. The standalone `deploy-prod` qualifier (not the
  `test-deploy-prod` token) is used today only by
  www-tier callers (`*-www-test-local-deploy-prod`, direct to prod) and is reserved for the app tier
  for when its prod CD lands (at which point the terminal step would extend to
  `*-app-test-stag-deploy-prod`).

## Examples

### PASS: Correctly aligned name and filename (new grammar)

```yaml
# File: .github/workflows/pr-quality-gate.yml
name: PR - Quality Gate
```

Derivation: `PR - Quality Gate` → lowercase → `pr - quality gate` → spaces to hyphens →
`pr---quality-gate` → collapse hyphens → `pr-quality-gate` → append `.yml` →
`pr-quality-gate.yml`. Matches filename.

---

```yaml
# File: .github/workflows/organiclever-www-test-local-deploy-prod.yml
name: organiclever-www-test-local-deploy-prod
```

Derivation: already lowercase and hyphenated → append `.yml` →
`organiclever-www-test-local-deploy-prod.yml`. Matches filename.

### FAIL: Wrong prefix order (action before domain)

```yaml
# File: .github/workflows/test-and-deploy-organiclever-www.yml  ← action first
name: Test and Deploy - OrganicLever WWW
```

The domain (`organiclever-www`) must come first. Correct filename:
`organiclever-www-test-local-deploy-prod.yml`.

### FAIL: Using `_reusable-` on a caller workflow

```yaml
# File: .github/workflows/_reusable-organiclever-www-test-local-deploy-prod.yml  ← wrong
```

The `_reusable-` prefix is reserved for `workflow_call` reusables only. Caller workflows must
not carry this prefix.
