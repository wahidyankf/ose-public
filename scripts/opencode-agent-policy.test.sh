#!/usr/bin/env bash
# Verify the OpenCode policy plugin against the host contract: setup registers one execute.before hook; a call that the
# repository policy endpoint denies throws before the tool runs; an allowed call runs; a call the endpoint cannot answer
# for is refused; and a copy outside the checkout judges the session directory the host reports, refusing every call
# when that directory is unknown. The fixture is a disposable checkout holding copies of the repository's policy files;
# the checkout under test is never written.
set -euo pipefail

while IFS= read -r name; do
	unset "$name"
done < <(git rev-parse --local-env-vars)
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1

repo=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
work=$(mktemp -d "${TMPDIR:-/tmp}/opencode-policy.XXXXXX")
work=$(CDPATH='' cd -- "$work" && pwd -P)
trap 'rm -rf -- "$work"' EXIT HUP INT TERM

git init -q "$work"
mkdir -p "$work/scripts" "$work/.agents" "$work/.opencode/plugins" "$work/a/b"
cp "$repo"/scripts/agent-policy-client.ts "$repo"/scripts/agent-policy-hook.sh "$repo"/scripts/agent-policy-router.sh \
	"$repo"/scripts/agent-policy-router.mjs "$repo"/scripts/agent-policy-endpoint.mjs "$repo"/scripts/agent-secret-guard.mjs \
	"$repo"/scripts/agent-hippo-guard.sh "$work/scripts/"
cp "$repo/.agents/agent-policy.json" "$work/.agents/"
printf '{"type":"module"}\n' >"$work/package.json"
plugin="$repo/.opencode/plugins/agent-policy.ts"
[[ -f $plugin ]] || {
	printf 'FAIL: the OpenCode policy plugin is missing\n' >&2
	exit 1
}
# The checkout copy runs under .opencode/plugins. The same file under a directory outside it runs as the external copy;
# its relative imports still reach $work/scripts because the copy sits two directories below $work.
cp "$plugin" "$work/.opencode/plugins/"
cp "$plugin" "$work/a/b/"

node --input-type=module - "$work" <<'JS'
import { rmSync } from "node:fs";
import { join } from "node:path";
const root = process.argv[2];
let failures = 0;
const fail = (message) => {
  console.error(`FAIL: ${message}`);
  failures += 1;
};

// The host passes a context whose tool hook runs before each tool call and returns a registration to dispose. The
// location field is the session directory the host reports; a test may omit it.
function fakeHost(location) {
  const hooks = [];
  const disposed = [];
  const context = {
    ...(location === undefined ? {} : { location }),
    tool: {
      hook: async (name, callback) => {
        hooks.push({ name, callback });
        return { dispose: async () => void disposed.push(name) };
      },
    },
  };
  return { context, hooks, disposed };
}

// setupHook runs the plugin's setup against a host context and returns the hook, or undefined after a failure.
async function setupHook(label, pluginPath, location) {
  const { default: plugin } = await import(pluginPath);
  const host = fakeHost(location);
  let cleanup;
  try {
    cleanup = await plugin.setup(host.context);
  } catch (error) {
    fail(`${label}: setup rejected: ${error?.message ?? error}`);
    return undefined;
  }
  if (host.hooks.length !== 1 || host.hooks[0].name !== "execute.before") {
    fail(`${label}: setup must register one execute.before hook, registered ${host.hooks.length}`);
    return undefined;
  }
  return { run: host.hooks[0].callback, cleanup, disposed: host.disposed };
}

// outcome runs the hook and reports allow, or block with the message the host would report for a refused call.
async function outcome(run, tool, input) {
  try {
    await run({ tool, input, sessionID: "ses_contract", callID: "call_contract" });
    return "allow";
  } catch (error) {
    return `block: ${error?.message ?? error}`;
  }
}

const protectedCalls = [
  ["shell", { command: "cat secrets/policy-probe.txt" }],
  ["read", { filePath: join(root, "secrets/policy-probe.txt") }],
];
const plainCall = ["shell", { command: "ls" }];

// The checkout copy judges the checkout, whatever location the host reports.
const local = await setupHook("checkout copy", join(root, ".opencode/plugins/agent-policy.ts"), { directory: root });
if (local) {
  for (const [tool, input] of protectedCalls) {
    if ((await outcome(local.run, tool, input)) === "allow") fail(`checkout copy: ${tool} ran; the endpoint denies it`);
  }
  const plain = await outcome(local.run, ...plainCall);
  if (plain !== "allow") fail(`checkout copy: a plain shell command was refused: ${plain}`);
}

// The external copy passes the session directory the host reports to the endpoint. A checkout with its own OpenCode
// binding decides its protected paths there, so the external copy does not repeat that judgement in this fixture.
const externalPath = join(root, "a/b/agent-policy.ts");
const external = await setupHook("external copy", externalPath, { directory: root });
if (external) {
  const plain = await outcome(external.run, ...plainCall);
  if (plain !== "allow") fail(`external copy: a plain shell command was refused: ${plain}`);
}

// Without a usable session directory, the external copy must still register and must refuse every call.
for (const [label, location] of [
  ["no location", undefined],
  ["location without directory", {}],
  ["empty directory", { directory: "" }],
]) {
  const unknown = await setupHook(`external copy, ${label}`, externalPath, location);
  if (!unknown) continue;
  const got = await outcome(unknown.run, ...plainCall);
  if (!got.includes("session directory")) {
    fail(`external copy, ${label}: want a refusal naming the session directory, got ${got}`);
  }
}

// With the endpoint missing, the checkout copy refuses every call.
if (local) {
  rmSync(join(root, "scripts/agent-policy-router.sh"));
  const unanswered = await outcome(local.run, ...plainCall);
  if (unanswered === "allow") fail("checkout copy: a call ran while the endpoint could not answer");
  await local.cleanup();
  if (local.disposed.length !== 1) fail(`checkout copy: cleanup must dispose the hook once, disposed ${local.disposed.length}`);
}

if (failures > 0) process.exit(1);
console.log("ok: the OpenCode policy plugin registers its tool hook, refuses denied and unanswered calls, and refuses when the session directory is unknown");
JS
