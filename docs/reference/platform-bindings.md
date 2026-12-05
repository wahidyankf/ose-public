---
title: "Platform Bindings Catalog"
description: Catalog of all AI coding agent platform bindings in ose-public, their directories, root instruction files, and mechanical translation artifacts.
category: reference
created: 2026-05-02
---

# Platform Bindings Catalog

This reference catalogs every AI coding agent platform binding in this repository: where it lives,
what root instruction file it reads, its current status, and what mechanical translations exist
between bindings.

A **platform binding** is the platform-specific directory and configuration that wires an AI coding
agent to this repository. Governance prose lives in `repo-governance/` (vendor-neutral). Platform
bindings live in their own directories and are explicitly excluded from the
[Governance Vendor-Independence Convention](../../repo-governance/conventions/structure/governance-vendor-independence.md).

## Current stable v0.20 contract

The checksum-pinned v0.20 Rhino configuration is authoritative. Canonical content is `AGENTS.md`,
`agents/*.md`, and `.agents/skills/*/SKILL.md`. The current profiles generate only the
declared routes: Claude receives `CLAUDE.md`, one route `.claude/agents/{name}.md` per canonical
agent, and one pointer `.claude/skills/{name}/SKILL.md` per canonical skill; Codex receives
`.codex/agents/` and OpenCode receives `.opencode/agents/` for every canonical agent, and OpenCode
reads `.agents/skills/` natively. Command Code receives only the declared native leaf set under
`.commandcode/agents/`; coordinating roles that need nested dispatch remain canonical main-session instructions.
Command Code routes omit model and effort fields at every tier. Muse receives one
`.agents/agents/<id>/AGENT.md` adapter per canonical agent, carrying the `muse` profile's tier-mapped `model` and
`effort`; only Muse reads that tree. Each Claude agent route
carries `tools` from the agent's `capabilities`, `constraints`, and `dispatches`, `model` and `effort`
from its `tier` through the Tier Registry, and its `skills` list; no route carries a color. No other mirror of a canonical skill
exists. Pi receives `.pi/agents/{name}.md` for every canonical agent that needs no web access. Run
`./rhino harness adapters generate` followed by `./rhino harness adapters validate`; do not hand-edit those generated
routes.

### Machine-local agent adapters

Every agent-adapter family above is **machine-local**: each machine generates it, Git ignores it, and a staged or
committed copy is refused. The instruction adapter `CLAUDE.md` and the skill adapters under `.claude/skills/` stay
committed. A person binds their own models in the ignored `repo-config.local.yml`; the tracked
[`repo-config.local.example.yml`](../../repo-config.local.example.yml) shows its shape. See
[Machine-Local Agent Adapters](../../repo-governance/conventions/structure/multi-harness-binding/machine-local-adapters.md)
and [Local Configuration](../../repo-governance/conventions/structure/local-configuration.md).

The first pull past the change that stopped tracking these files **deletes** them from an existing checkout; run
`./rhino harness adapters generate --local` there afterwards.

### Adapter generation at session start

`scripts/generate-local-adapters.sh` also runs after a merge, a branch checkout, and `npm install`, per
[Adapter Generation Hooks](../../repo-governance/conventions/structure/multi-harness-binding/adapter-generation-hooks.md).
Each session-start binding below is declared and tested with stub programs; **none is proven by a live session**.

| Harness      | Session-start binding                                   | What it needs before it runs                        |
| ------------ | ------------------------------------------------------- | --------------------------------------------------- |
| Claude Code  | `SessionStart` in `.claude/settings.json`               | an accepted workspace trust dialog                  |
| Codex        | `SessionStart` in `.codex/hooks.json`                   | a trusted project and a reviewed hook hash          |
| Command Code | `SessionStart` in `.commandcode/settings.json`          | the harness's own hook support                      |
| Muse         | `SessionStart` in `.muse/hooks.json`                    | the harness's own support for that event            |
| OpenCode     | `.opencode/plugins/generate-adapters.ts`                | the project plugin loader                           |
| Pi           | `.pi/extensions/generate-adapters.js` (`session_start`) | a start in the repository root and a trusted folder |

A harness may read its agent list before generation ends, so a new adapter first appears in the following session.

The catalog and migration discussion below record the predecessor binding model. They are retained
for provenance, not as instructions for the current adapter layout.

## Platform Binding Directories

The table below catalogs the six supported coding-agent harnesses — exactly the entries declared
in `repo-config.yml` `harness:`, each with generated routes. Columns record every surface each harness exposes so contributors
know which files to create or extend. Harnesses absent from the registry are not supported; adding
one starts with a registry entry, not a row here.

The predecessor rows were verified on 2026-08-26. The Command Code declaration is added on 2026-10-08;
its actual repository leaf discovery and authenticated lifecycle remain unverified. The Muse policy
adapter is added on 2026-10-12; its hook allow path is verified by the adapter test and one live
`muse exec` allow-proof, while broader installed-CLI discovery remains unverified.

| Platform         | Reads root `AGENTS.md` natively?                  | Tool-specific instruction surface                                           | Project MCP config                                        | Custom-agent surface                                                                                    | Skills surface                                    | Status                                                                                            |
| ---------------- | ------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Claude Code      | No — reads `CLAUDE.md` (shim `@AGENTS.md`)        | `CLAUDE.md`, `.claude/`                                                     | `.mcp.json`                                               | `.claude/agents/*.md`                                                                                   | `.agents/skills/*/SKILL.md`                       | Active                                                                                            |
| OpenCode         | Yes                                               | `.opencode/agents/` (auto-synced); reads `.agents/skills/` natively         | `opencode.json`                                           | `.opencode/agents/*.md`                                                                                 | reads `.agents/skills/` **and** `.agents/skills/` | Active                                                                                            |
| OpenAI Codex CLI | Yes (since Apr 2025)                              | `AGENTS.md`, `AGENTS.override.md` (overrides), `.codex/config.toml`[^trust] | `.codex/config.toml` `[mcp_servers]`[^mcp]                | `.codex/agents/<name>.toml` standalone files **and** `[agents.<name>]` tables in `config.toml`[^agents] | `.agents/skills/`[^skills]                        | Partial (custom agents do not spawn by name from `codex exec`, 0.160.0, 2026-10-03)[^codex-spawn] |
| Command Code     | Yes; actual binding discovery still needs a probe | `.commandcode/settings.json`                                                | `.commandcode/settings.json` `mcpServers` when configured | `.commandcode/agents/*.md` native leaves                                                                | Canonical `.agents/skills/` references            | Declared; runtime support remains `probe_required`                                                |
| Muse             | Yes; no shim shipped                              | `.muse/hooks.json` (PreToolUse policy hook only)                            | None shipped                                              | `.agents/agents/*/AGENT.md`                                                                             | `.agents/skills/` (native)                        | Active; policy adapter verified, generated routes validated                                       |
| Pi               | Yes                                               | `.pi/extensions/` (trusted project, repository root only)                   | None shipped                                              | `.pi/agents/*.md`, read by a user-installed extension                                                   | `.agents/skills/` (native)                        | Declared; extensions load in 1.4.0, no live session proof                                         |

[^codex-spawn]:
    The project `.codex/config.toml`, root `AGENTS.md`, and `.agents/skills/` load. On 2026-10-03, with codex-cli
    0.160.0, asking `codex exec` to spawn a custom agent by name returned a success message while the agent never
    ran (`--json` showed only a `wait` call with no receiver), in two attempts; so a coordinating agent such as
    `swe-orchestrator` runs as the main thread there.

[^mcp]:
    The MCP key is `mcp_servers` in **snake_case**. The camelCase `mcpServers` form other harnesses
    use is **silently ignored** by Codex — no warning, no error, the servers simply never load.

[^agents]:
    Both mechanisms are official. An `[agents.<name>]` table carries `description` plus an optional
    `config_file` pointing at a TOML layer (e.g. `.codex/<name>.toml`); a standalone
    `.codex/agents/<name>.toml` file needs no entry in `config.toml`. `.codex/agents/<name>.md` is
    not a convention and `./rhino harness adapters validate` rejects it.
    The `[profiles.<name>]` tables that once served this purpose were **removed as of 0.134.0**, in
    favour of standalone `$CODEX_HOME/<name>.config.toml` files.
    The global `[agents]` table accepts `enabled`, `max_concurrent_threads_per_session`,
    `default_subagent_model`, `default_subagent_reasoning_effort`, and `interrupt_message`. Codex
    ships three built-in agents: `default`, `worker`, and `explorer`.

[^trust]:
    Project-level `.codex/` layers are read only for a **trusted** project, and trust is granted
    **per developer on their own machine** — it cannot be shipped in the repository. Codex records
    it in the user's global `~/.codex/config.toml` as
    `[projects."<absolute path>"] trust_level = "trusted"`, keyed by absolute path. A second,
    finer mechanism covers hooks: `[hooks.state."<absolute path>:<event>:<i>:<j>"] trusted_hash =
"sha256:…"`, keyed by path **and** content, so editing `.codex/hooks.json` re-prompts. Until a
    teammate trusts this repository on their own machine, everything under `.codex/` does nothing
    for them. Verified 2026-08-19 against codex-cli 0.146.0.

[^skills]:
    Codex reads the vendor-neutral `.agents/skills/` tree. It does **not** read `.claude/skills/`.
    The older `~/.codex/prompts/` custom-prompt mechanism is officially deprecated in favour of
    Skills.

### Ownership classes

Every path in this catalog belongs to exactly one of three ownership classes, and the table below lists the paths in
each class. There is no fourth class. `./rhino harness adapters validate` compares every committed generated adapter
with the generator's output; the other paths carry their class by convention.

| Class       | What it means                                                               | Paths here                                                                                                                         |
| ----------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `source`    | Hand-authored canonical input; never written by the emitter                 | `.claude/`, `agents/`, `CLAUDE.md`, `AGENTS.md`                                                                                    |
| `generated` | Emitted from canonical source; must reproduce byte-for-byte                 | `.opencode/agents/`, `.codex/agents/`, `.agents/skills/` (emitter-owned subdirectories)                                            |
| `vendored`  | Third-party payload with no in-repo source; survives regeneration untouched | `.opencode/opencode.json`, `.codex/config.toml`, `.codex/ci-monitor-subagent.toml`, the eight `.agents/skills/` plugin directories |

`.codex/config.toml` is wholly `vendored`: every table in it is maintained by hand, and none registers a generated agent
file, because those are machine-local and absent from a fresh clone. A `vendored` path needs a stated reason, because an
exemption from regeneration with a blank justification is indistinguishable from an oversight someone silenced.

**See**: [Total Ownership of Binding Files (Rule 8)](../../repo-governance/conventions/structure/multi-harness-binding/ownership-classes.md)

### Root instruction file hierarchy

Platforms that read `AGENTS.md` natively require no additional binding directory — the native read
is sufficient. Platforms that predate the `AGENTS.md` standard (or that require a harness-specific
entry point) receive either a shim that imports `AGENTS.md` (Claude Code's `CLAUDE.md`) or a
generated bridge file.

Some harnesses rank a tool-specific file **above** `AGENTS.md` when both are present. Those files
must never carry content that diverges from `AGENTS.md`. See the
[No-shadowing note](#no-shadowing-note) below.

### Claude Code session settings

`.claude/settings.json` configures the Claude Code sessions opened in this repository:

- A `PostToolUse` hook runs Prettier and then `markdownlint-cli2 --fix` on every Markdown file an
  edit tool writes, alongside the standard formatting and lint pipeline. The hook reads the tool
  payload with `jq`, so `jq` must be installed.
- Reading and editing under `.claude/` and `.opencode/` is pre-authorized, so no approval prompt
  fires. That permission does not override the ownership classes above: edit `source` and
  `vendored` paths only, and regenerate `generated` paths.
- Skills load only from trusted sources. Every skill in this repository is maintained by the
  project team.

### FERRET lifecycle registrations

FERRET (the retired `apps/ferret-cli`) receives harness lifecycle metadata through hand-authored `source` registrations,
one per supported harness. Each forwards the raw hook payload to `ferret capture-hook` and never reads the result. Two
hook files are tracked: `.claude/hooks/ferret-capture.sh`, the wrapper for Claude Code and Codex, and
`.opencode/plugins/ferret.ts`, the OpenCode plugin. The Claude Code, Codex, and Command Code registrations live in
user-level settings, which this repository does not track. The rules live in the [Harness Compatibility
Protocol](../../.agents/skills/harness-compatibility-protocol/SKILL.md). Documentation and installed CLIs were verified
2026-09-21 against Claude Code 2.1.278, Codex 0.155.1, and OpenCode 1.18.7.

| Harness      | Registration source                                           | Documented lifecycle events available to register                                                             | Trust and timing                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code  | User level, to `.claude/hooks/ferret-capture.sh`              | SessionStart, SessionEnd, SubagentStart, SubagentStop, PreToolUse, PostToolUse, PostToolUseFailure            | An interactive session holds hooks until the workspace trust dialog is accepted; `claude -p` runs them and kills async hooks still running at teardown; SessionEnd hooks share a 1.5 s budget      |
| Codex        | User level, to `.claude/hooks/ferret-capture.sh`              | SessionStart, SessionEnd, SubagentStart, SubagentStop, PreToolUse, PostToolUse                                | The project `.codex/` layer must be trusted and each hook's exact hash reviewed in `/hooks`, so editing `hooks.json` re-prompts; SessionEnd defaults to 1 s and takes an explicit larger `timeout` |
| OpenCode     | `.opencode/plugins/ferret.ts` (auto-loaded, plural directory) | session.created, session.deleted, session.idle, tool.execute.before, tool.execute.after, message.part.updated | No trust step is documented for project plugins; hooks run in sequence with no documented timeout, so the plugin never awaits the child on frequent events and swallows every exception            |
| Command Code | User level, global settings (target untracked)                | SessionStart, PreToolUse, PostToolUse                                                                         | Raw stdin forwarding under the shared wrapper deadline; live registration and leaf discovery still require a probe                                                                                 |

Capabilities a harness does not expose stay `unknown` rather than inferred. FERRET registered eight Claude Code
events (the tool start, completion, and failure events and a `Skill`-matched `PreToolUse` for skill invocation, which
names the skill in `tool_input.skill`), six Codex events, and four OpenCode events (session created, tool start, tool
completion, and a `skill` tool start). Codex `PostToolUse` also fires after a Bash command exits non-zero, so a
completed Codex tool is recorded with a derived `success` outcome and an unknown duration, and Codex skill invocation
and tool failure stay unknown. OpenCode session end, tool failure, duration, and parent/child relation stay unknown
because the plugin does not register `message.part.updated` and a session-end payload has not been captured live.
Evidence for every row is `evidence/phase-0/harness-probe.txt` and `evidence/phase-4/smoke.txt` in the archived FERRET
Init 01 plan.

### Command Code capture mapper

The Command Code mapper is available as `ferret capture-hook --harness commandcode --event <event>`. Its native
[hook events](https://commandcode.ai/docs/hooks), verified for this rollout on 2026-10-07, map as follows:

| Native event   | FERRET event      | Recorded result                                        |
| -------------- | ----------------- | ------------------------------------------------------ |
| `SessionStart` | `session.started` | Opaque session and workspace identifiers               |
| `PreToolUse`   | `tool.started`    | Tool name when valid                                   |
| `PostToolUse`  | `tool.completed`  | Tool name; unknown outcome and visibility; no duration |

The projection admits only four scalar fields: `session_id`, `cwd`, `hook_event_name`, and `tool_name`. Session and
workspace identifiers are derived before persistence. Tool input, responses, transcript paths, permission state,
display names, and tool-use identifiers are ignored. A response string proves neither an exit status nor success.
`Stop` ends a turn, so it is not mapped to `session.ended`. Failure, skill, subagent, and session-end capture remain
unavailable through this mapper. `status` reports Command Code platform support as `probe_required` pending a live
probe; the mapper and repository registrations do not establish live enforcement or adapter discovery.

Documented hooks and [mods](https://commandcode.ai/docs/mods) expose no permission-request event. The accepted setup
limitation is therefore no permission-request notification hook. The capture command and authenticated live session
were not exercised in this documentation pass; the feature executor owns those checks.

### Command Code repository configuration

[Settings](../../.commandcode/settings.json) register the three events above and the existing Public policies through
[the native bridge](../../.commandcode/hooks/run-policy-hook.sh). Native payloads retain their fields while file paths,
multi-read paths, shell argv, and requested cwd are supplied to the existing delegates. HIPPO and environment guards
fail closed. The Markdown formatter has one transactional standard admission; other calls do not request it.

The `commandcode` profile declares native tool grants and denials, imports canonical agent bodies, and rejects nested
native dispatch for its leaves. It emits no `model`, `featureModels`, `effort`, or `reasoningEffort` selectors.
The active session chooses the model. Installed Command Code 1.77 pure caller/resolver evidence shows inherited-model
leaves receive supported session reasoning effort; absent or unsupported effort supplies no override. This is scoped
native evidence, not a provider-call or discovery proof, and omission is not a claim about every runtime version.

`.commandcode/settings.local.json` and all `.commandcode/taste/` contents are personal and ignored by Git, Prettier,
and Markdownlint. RHINO excludes directory names, so the declared `taste` scanner exclusion matches that name at any
depth; no governed tracked `taste` directory exists when it is added. This does not disable learning or alter global
Git settings. No optional instruction shim or duplicated skills tree is shipped.

### Muse repository configuration

[Settings](../../.muse/hooks.json) register one `PreToolUse` hook that pipes every tool payload through
[the adapter](../../.muse/hooks/run-policy-hook.sh) to the existing endpoint as `--harness muse`. Muse
honors exit statuses and ignores Claude-style stdout JSON decisions, so an allow stays silent with exit 0
while every denial and every endpoint failure becomes stderr plus exit 2. The endpoint allowlist in
`scripts/agent-policy-endpoint.mjs` names `muse`, and the adapter's six behavior cases run in the
`harness-adapters` gate beside the Command Code transport tests. Muse reads the root `AGENTS.md` and
`.agents/skills/` natively, so no instruction shim, skills surface, MCP config, or install and deploy flow
changes are shipped. Its project subagents are the generated `.agents/agents/<id>/AGENT.md` adapters, which carry
the `muse` profile's tier-mapped model and effort; no other harness reads that tree.

### Provenance of pre-existing partial bindings

One binding-adjacent directory exists in the repository but was **not produced by `Rhino agents
sync`**:

- **`.codex/config.toml`** — Provided by the OpenAI Codex CLI tooling. It configures the
  `nx-mcp` MCP server for Codex and declares the `ci-monitor-subagent` agent entry as an
  `[agents.<name>]` table whose `config_file` points to `.codex/ci-monitor-subagent.toml`.
  These files are Codex/Nx infrastructure — not hand-authored custom agents produced by this
  repo's pipeline.

  **Correction (2026-08-19).** The `.codex/agents/` directory was removed on 2026-06-06 under the
  belief that it was not a Codex CLI convention. That was wrong, and the removal note has been
  retracted. Codex CLI recognises **two** per-agent mechanisms, both official:
  1. standalone `.codex/agents/<name>.toml` files, and
  2. `[agents.<name>]` tables in `.codex/config.toml`.

  What never was a convention is `.codex/agents/<name>.md` — Codex reads instruction prose from
  `AGENTS.md`, not from a per-agent Markdown file. `./rhino harness adapters validate` therefore
  permits the directory and fails only on a file whose extension is not `.toml`, naming the
  offending file.

  Note also that a project-level `.codex/` layer is honoured **only for projects the user has
  marked trusted**. On an untrusted project Codex ignores the layer, so nothing in `.codex/` can be
  assumed to load for a fresh clone until that trust decision is made.

`.github/` holds only the in-repo CI surface — GitHub Actions `workflows/` and composite `actions/`,
hand-authored in this repo. The Nx MCP tooling's editor-assistant artifacts that previously lived
there (the `nx-*` agent skills under `.github/skills/`, plus `.github/agents/ci-monitor-subagent.agent.md`
and `.github/prompts/monitor-ci.prompt.md`) were removed; the repo reads Nx skills via the `nx-mcp`
plugin and monitors CI via the `gh` CLI.

The hand-maintained `.codex` files are safe to leave in place; they serve the Nx CI-monitoring
capability and do not affect the canonical `AGENTS.md` instruction surface.

### Generated bindings

Every generated-tier harness in `repo-config.yml` receives its binding mechanically from
`./rhino harness adapters generate` — never by hand:

- **`.opencode/agents/*.md`** — mirrors of the canonical `agents/*.md`, with tool frontmatter translated into a
  permission map and no model key (see Translation Artifacts below).
- **`.codex/agents/*.toml`** — one flat TOML file per Claude agent, keyed on the agent's `name`
  frontmatter rather than its filename or role subfolder, carrying `name`, `description`, `model`,
  `model_reasoning_effort`, and `developer_instructions`. Codex reads a role's `config_file` as a
  full config layer, so a `model` set there takes precedence over the session model; a grade with no
  Codex counterpart (`inherit`, a pinned vendor ID) omits the key and raises a conversion warning
  rather than guessing.
- **`.agents/agents/*/AGENT.md`** — one generated adapter directory per canonical agent, carrying the
  `muse` profile's tier-mapped `model` and `effort` and routing its body to the canonical agent.
  Only Muse reads this tree as project subagents; no other harness reads it.
- **`.codex/config.toml`** — hand-maintained: the `ci-monitor-subagent` table and the `mcp_servers` and `features`
  settings. It registers no generated agent file; Codex loads each standalone `.codex/agents/*.toml` file on its own,
  and a registration would name a file a fresh clone does not hold. The pinned emitter writes none of it.
- **`.claude/skills/`** — a real-file mirror of the whole `.agents/skills/` tree, never symlinks, because the mirror is
  committed and a symlink would not survive `git archive`, a Windows checkout, or a container `COPY`. Codex discovers
  skills only under `.agents/skills/`, whereas OpenCode reads `.agents/skills/<name>/SKILL.md` natively and needs no
  copy. The `vendored` class covers the directories the emitter must never write, delete, or regenerate; ownership there
  is declared, never inferred from "this directory has no source counterpart".

These files are deterministic and idempotent — never hand-edit them. The companion guard
`./rhino harness adapters validate` enforces byte-for-byte parity of the committed adapters against the generator,
refuses a tracked agent adapter or local file, and runs as the `harness-adapters` gate on the pull-request surface. No gate checks that every present binding directory under `.claude`,
`.opencode`, `.codex`, `.agents`, and `.github` is referenced in this catalog; keeping it complete is a review obligation.

### Accepted capability loss: `.opencode/skills/` and `.opencode/commands/`

Both trees were deleted. This was a deliberate, accepted **capability loss**, decided with the
repository owner — not a cleanup, and not a no-op.

What was removed: seven skill directories under `.opencode/skills/` and the `/monitor-ci` command at
`.opencode/commands/monitor-ci.md` — 17 tracked files, all added wholesale by a single commit
(`4239f3d79`, "Nx-generated AI agent configs") with no `.claude/` source of truth this repository
produces or can regenerate.

What the cost is: **OpenCode does not read Claude Code plugins.** Unlike the earlier `.github/skills/`
removal — where the `nx-mcp` plugin covered the gap for Copilot — there is **no equivalent fallback
for OpenCode**. OpenCode users may genuinely lose Nx skill access and the `/monitor-ci` command.
That consequence was stated before the decision and accepted.

### No-shadowing note

Some harnesses rank a tool-specific file **above** the canonical `AGENTS.md` when both files are
present in the repository. These higher-precedence files silently override `AGENTS.md` for that
tool only, producing divergent behaviour invisible to contributors using any other harness.

The following files trigger this rule:

- `AGENTS.override.md` — an **official** OpenAI Codex CLI convention, honoured both globally in
  `~/.codex/` and per-directory in project scope. Codex concatenates `AGENTS.md` files root-down,
  with nearer files overriding farther ones; an `AGENTS.override.md` outranks the `AGENTS.md`
  beside it. Being official is precisely why it is a shadowing hazard rather than a curiosity.

Shadow files belonging to harnesses this repository does not support are out of scope: the rule
applies to the supported set only. `GEMINI.md` and `.junie/AGENTS.md` were previously listed here
and have been removed along with their harnesses.

**This repository's standing decision is to ship no `AGENTS.override.md`.** If a future operational
need forces one to exist, it must be implemented as a pure pointer or import directive referencing `AGENTS.md` —
never as a file with independent prose. Any exception must be recorded in this catalog with an
explicit justification.

See [Multi-Harness Binding Convention](../../repo-governance/conventions/structure/multi-harness-binding.md)
for the full no-shadowing rule (Rule 3 / AD3) and the two-tier binding model that governs all
harness integrations.

### Optional thin pointers

OpenCode and the OpenAI Codex CLI read the root `AGENTS.md` natively, so neither needs a
tool-specific instruction file to receive the canonical instructions. Claude Code is the one
exception, and its `CLAUDE.md` shim is a pure `@AGENTS.md` import.

**Decision: the repo ships no optional thin pointer files** by default. Rationale: each would be
either redundant (the native `AGENTS.md` read already applies) or a drift/shadowing risk. If a thin
pointer is added later, it must be a pure `AGENTS.md` pointer emitted by
`./rhino harness adapters generate` and covered by `./rhino harness adapters validate`.

**Why the generator flattens `.claude/agents/` mirrors:** Claude Code scans `.claude/agents/`
recursively and derives agent identity from the `name` frontmatter key, not the path
([docs](https://code.claude.com/docs/en/sub-agents)). OpenCode does **not** — its maintainers closed
the subdirectory feature request as _not planned_
([opencode#6635](https://github.com/anomalyco/opencode/issues/6635)). Any future reorganization of
`.claude/agents/` into subfolders is safe only when the declared native adapter owns the resulting
mirror family; a mirror consumer that assumed the source shape would break silently.

**Why the directory is `.opencode/agents/` and not `.opencode/agent/`:** the plural form is correct.
The singular name was an OpenCode CLI bug, since fixed. `.opencode/commands/` — also plural — was
likewise the correct path for commands, but this repository ships none: the command tree was deleted
as accepted capability loss (see above), so `.opencode/agents/` exists here and `.opencode/commands/`
does not.

**OpenCode v1 moved presentation keys out of `opencode.json`:** `theme`, `keybinds`, and `tui` now
live in `tui.json`. This repository's `opencode.json` declares `$schema`, `mcp`, `model`,
`permission`, `provider`, `small_model`, and `tools` — none of the three deprecated keys — so no
migration is outstanding.

## Translation Artifacts

Mechanical translations that declared platform profiles apply when generating output from canonical
sources. All translations are performed by `./rhino harness adapters generate`.

### Color Translation (retired)

No profile translates a color today: canonical agents declare none and no route emits one. Role
colors survive only as documentation categories, per
[Platform Binding Color Translation](../../repo-governance/development/agents/ai-agents/agent-color-categorization.md#platform-binding-color-translation).
The predecessor binding carried named colors in `.claude/agents/<name>.md` frontmatter, and its
generator mapped them to OpenCode theme tokens as the table below records.

| Claude Code color | OpenCode theme token | Role hint            |
| ----------------- | -------------------- | -------------------- |
| `blue`            | `primary`            | Maker agents         |
| `green`           | `success`            | Checker agents       |
| `yellow`          | `warning`            | Fixer agents         |
| `purple`          | `secondary`          | Executor agents      |
| `red`             | `error`              | Critical/alert       |
| `orange`          | `warning`            | (maps to warning)    |
| `pink`            | `accent`             | Reserved future role |
| `cyan`            | `info`               | Informational        |
| unrecognized/hex  | passed through       | Escape hatch         |

### Model ID Translation (Claude Code → OpenCode)

Claude Code agent frontmatter declares a grade alias (`fable`, `opus`, `sonnet`, `haiku`) or
`inherit`. The OpenCode mirror carries **no `model` key at any grade**, so the developer's own
configuration decides: a primary agent falls back to the globally configured model, and a subagent
to the model of the primary that invoked it. OpenCode has no `inherit` sentinel — omitting the key
is the only way to express inheritance.

- **Source**: `agents/<name>.md` metadata `tier:` field
- **Transform**: the declared `opencode` profile omits a model projection, so the native adapter
  drops the field
- **Sink**: `.opencode/agents/<name>.md` — no `model:` key is written
- **Policy**: [Model Selection Convention](../../repo-governance/development/agents/model-selection.md)
  ("Platform Binding Examples" section)

Pinning an ID here would override every developer's own model choice and would need re-verifying
against the vendor roster on each roster change. To reverse the decision, add a `model-map:` to the
`opencode` registry entry and re-run `./rhino harness adapters generate`; no code change is involved.

### Tool Translation (Claude Code → OpenCode)

Claude Code agent frontmatter lists tools as an array of string names. OpenCode uses a
`permission` object mapping each tool to `allow`/`ask`/`deny` (the older boolean flag form
`tools: { read: true, … }` is deprecated/legacy and no longer emitted).

`permission` and `tools` are **separate models in OpenCode, not two spellings of one setting**.
`tools` is a capability switch — whether an action exists for the agent at all. `permission` is a
per-action verdict of `allow`, `ask`, or `deny`, it supports sub-patterns for bash (so
`git push *` can be denied while the rest of bash stays allowed), and **the last matching rule
wins**, which makes declaration order significant. This repository's generated mirrors emit
`permission`; `tools` appears only in the vendored `opencode.json`, never in an emitted agent file.

- **Source**: `agents/<name>.md` metadata `capabilities:` and `constraints:` lists
- **Transform**: the declared Rhino adapter profile
- **Sink**: `.opencode/agents/<name>.md` frontmatter `permission:` map (`read: allow`, `write: allow`, etc.)

## Adding a New Platform Binding

To add a new generated binding:

1. Add a `harness:` entry to `repo-config.yml` (tier, agent-dir, mirrors, instruction surfaces, shadow globs, and
   `skills-dir` / `skills-mirrors` if the harness needs a skills mirror). Add a `tiers:` map giving that harness's model
   for each grade (`ultra`, `plan`, `execution`, `fast`) only if the harness pins a model per agent; omit it — as the
   `opencode` entry does — and the mirror emits no `model` key. Classify each binding path this entry claims under [Rule
   8](../../repo-governance/conventions/structure/multi-harness-binding/ownership-classes.md) as `generated`,
   `vendored`, or `source`.
2. Add the profile's native representation and validate that each required capability is representable.
3. Implement product behavior upstream; consumers only declare profile data and never add a local converter.
4. Add the appropriate consumer proof and upstream product scenarios.
5. Update this document's Translation Artifacts section.
6. Stage the explicit source and generated paths, then run `./rhino harness adapters validate`.
   The generated adapter directories are one recoverable transaction; never hand-edit their
   mirrors.

## Related

- [Governance Vendor-Independence Convention](../../repo-governance/conventions/structure/governance-vendor-independence.md) —
  policy separating vendor-neutral governance from platform bindings
- [Multi-Harness Binding Convention](../../repo-governance/conventions/structure/multi-harness-binding.md) —
  two-tier binding model, no-shadowing rule, mechanical-generation requirement, and parity guard
- [AI Agents Development Guide](../../repo-governance/development/agents/ai-agents.md) — agent authoring
  guide with binding-specific Platform Binding Examples
- [Model Selection Convention](../../repo-governance/development/agents/model-selection.md) — capability
  tiers and how they resolve to per-binding model IDs
- `AGENTS.md` at repo root — canonical root instruction file read by most platforms
- `CLAUDE.md` at repo root — Claude Code shim importing `AGENTS.md`

Regenerated **committed** adapters are part of your change: they belong on your touched-file ledger and MUST land in the
**same commit** as the canonical source that produced them, never a follow-up sync commit. Agent adapters are ignored and
never committed. Verify with `./rhino harness adapters validate`. Every generated file MUST NOT be hand-edited — except a
path classed `vendored` under Rule 8, which is hand-maintained by design. See
[File-Touch Discipline](../../repo-governance/development/practice/file-touch-discipline.md).
