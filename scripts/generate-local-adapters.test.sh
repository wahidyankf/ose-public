#!/usr/bin/env bash
# Behaviour of the adapter generation hooks: the script never fails its caller, holds one HIPPO boundary, and every
# declared Git, install, and session-start binding reaches it. Each case runs in a fixture it creates and removes, with
# stub `hippo` and `rhino` programs, so nothing is fetched or generated and the checkout is never written.
set -euo pipefail

# Git hooks export selectors; drop them before any fixture Git operation.
while IFS= read -r name; do
	unset "$name"
done < <(git rev-parse --local-env-vars)

repo=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
work=$(mktemp -d "${TMPDIR:-/tmp}/generate-adapters.XXXXXX")
work=$(CDPATH='' cd -- "$work" && pwd -P)
trap 'rm -rf -- "$work"' EXIT HUP INT TERM
unset CI HIPPO_SESSION
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1
failures=0
fail() {
	printf 'FAIL: %s\n' "$1" >&2
	failures=$((failures + 1))
}

root="$work/checkout"
mkdir -p "$root/scripts" "$work/elsewhere"
git init -q "$root"
cp "$repo/scripts/generate-local-adapters.sh" "$root/scripts/"
cat >"$root/hippo" <<'STUB'
#!/usr/bin/env bash
printf 'hippo %s\n' "$*" >>"$STUB_LOG"
printf 'cwd %s\ngitdir %s\n' "$(pwd -P)" "${GIT_DIR:-unset}" >>"$STUB_LOG"
echo "stub noise on stdout"
echo "stub noise on stderr" >&2
exit "${STUB_STATUS:-0}"
STUB
# Outside a boundary the stub hippo records the call and runs nothing; inside one, the script calls the stub directly.
cat >"$root/rhino" <<'STUB'
#!/usr/bin/env bash
printf 'rhino %s\n' "$*" >>"$STUB_LOG"
exit "${STUB_STATUS:-0}"
STUB
chmod +x "$root/hippo" "$root/rhino"
export STUB_LOG="$work/log"

command_line='./rhino harness adapters generate --local'
boundary="hippo run --class transactional --resource-tier standard --disk-path . -- $command_line"
status=0
# run_script [env-assignment...]: run the script from outside the checkout and keep its status and streams.
run_script() {
	: >"$STUB_LOG"
	status=0
	(cd "$work/elsewhere" && env "$@" bash "$root/scripts/generate-local-adapters.sh") \
		>"$work/stdout" 2>"$work/stderr" || status=$?
}
silent_success() {
	[[ $status == 0 ]] || fail "$1: exit $status, want 0"
	[[ ! -s "$work/stdout" ]] || fail "$1: wrote to stdout"
	[[ ! -s "$work/stderr" ]] || fail "$1: wrote to stderr"
}
one_warning() {
	[[ $status == 0 ]] || fail "$1: exit $status, want 0"
	[[ ! -s "$work/stdout" ]] || fail "$1: wrote to stdout"
	[[ $(wc -l <"$work/stderr" | tr -d ' ') == 1 ]] || fail "$1: want exactly one stderr line"
	grep -q '^warning: ' "$work/stderr" || fail "$1: stderr is not a warning"
	grep -Fq -- "run: ./hippo run --class transactional --resource-tier standard --disk-path . -- $command_line" \
		"$work/stderr" || fail "$1: the warning does not give the manual command"
}

run_script
silent_success 'success'
grep -Fxq -- "$boundary" "$STUB_LOG" || fail 'success: generation did not run under one HIPPO boundary'
grep -Fxq -- "cwd $root" "$STUB_LOG" || fail 'success: generation did not run at the checkout root'

run_script STUB_STATUS=124
one_warning 'deferred or failed generation'

run_script GIT_DIR="$work/elsewhere" GIT_INDEX_FILE="$work/elsewhere/index"
silent_success 'inside a Git hook'
grep -Fxq 'gitdir unset' "$STUB_LOG" || fail 'inside a Git hook: Git selectors reached generation'

run_script HIPPO_SESSION=outer
silent_success 'inside a boundary'
grep -Fxq -- "rhino harness adapters generate --local" "$STUB_LOG" || fail 'inside a boundary: generation did not run'
! grep -q '^hippo ' "$STUB_LOG" || fail 'inside a boundary: a second HIPPO boundary was opened'

run_script CI=true
silent_success 'in CI'
[[ ! -s "$STUB_LOG" ]] || fail 'in CI: generation ran'

mv "$root/hippo" "$work/hippo.saved"
run_script
one_warning 'missing wrapper'
mv "$work/hippo.saved" "$root/hippo"

# A hook must not stall its caller. Shorten the bound in the fixture's copy and use programs that never finish.
real_script="$repo/scripts/generate-local-adapters.sh"
if grep -qx 'bound=60' "$real_script" && grep -qx 'grace=15' "$real_script"; then
	sed -e 's/^bound=60$/bound=2/' -e 's/^grace=15$/grace=3/' "$real_script" >"$root/scripts/generate-local-adapters.sh"
else
	fail 'the script does not declare bound=60 and grace=15'
fi
export STUB_PIDS="$work/pids"
cat >"$work/slow" <<'STUB'
#!/usr/bin/env bash
# A queued or compiling run with a child of its own. On TERM it records the release and stops its child.
sleep 40 &
printf '%s\n%s\n' "$$" "$!" >"$STUB_PIDS"
trap 'printf "released\n" >>"$STUB_LOG"; kill "$!" 2>/dev/null; exit 143' TERM
wait
STUB
alive() {
	local pid
	while IFS= read -r pid; do
		! kill -0 "$pid" 2>/dev/null || return 0
	done <"$STUB_PIDS"
	return 1
}
gone() {
	if [[ ! -s "$STUB_PIDS" ]] || alive; then
		fail "$1: a process was left behind"
	fi
}
# timed NAME MAX [env-assignment...]: run the script and require it to return within MAX seconds.
timed() {
	local name=$1 max=$2 start=$SECONDS
	shift 2
	rm -f "$STUB_PIDS"
	run_script "$@"
	((SECONDS - start <= max)) || fail "$name: took $((SECONDS - start)) s, want at most $max"
}
cp "$root/hippo" "$work/hippo.quick"
cp "$root/rhino" "$work/rhino.quick"
cp "$work/slow" "$root/hippo"
cp "$work/slow" "$root/rhino"
chmod +x "$root/hippo" "$root/rhino"

timed 'admission never granted' 10
one_warning 'admission never granted'
grep -qx 'released' "$STUB_LOG" || fail 'admission never granted: the run was not told to release'
gone 'admission never granted'

# Inside a boundary there is no HIPPO to stop the work, so the signal must reach every process of the run.
# The stubs expand their own variables.
# shellcheck disable=SC2016
printf '#!/usr/bin/env bash\nsleep 40 &\nprintf "%%s\\n%%s\\n" "$$" "$!" >"$STUB_PIDS"\nwait\n' >"$root/rhino"
timed 'stuck run inside a boundary' 10 HIPPO_SESSION=outer
one_warning 'stuck run inside a boundary'
sleep 1
gone 'stuck run inside a boundary'

# A run that does not stop is never killed outright, which could strand its lease; the caller is released anyway.
# shellcheck disable=SC2016
printf '#!/usr/bin/env bash\ntrap "" TERM\nsleep 40 &\nprintf "%%s\\n%%s\\n" "$$" "$!" >"$STUB_PIDS"\nwait\n' \
	>"$root/hippo"
timed 'a run ignoring TERM' 15
one_warning 'a run ignoring TERM'
alive || fail 'a run ignoring TERM: it was killed outright'
while IFS= read -r pid; do
	kill -KILL "$pid" 2>/dev/null || true
done <"$STUB_PIDS"

# A caller that is itself stopped, such as a harness hook timeout, takes the run down with it.
cp "$work/slow" "$root/hippo"
rm -f "$STUB_PIDS"
: >"$STUB_LOG"
bash "$root/scripts/generate-local-adapters.sh" >"$work/stdout" 2>"$work/stderr" &
caller=$!
for _ in 1 2 3 4 5 6 7 8 9 10; do
	[[ ! -s "$STUB_PIDS" ]] || break
	sleep 0.1
done
kill -TERM "$caller"
status=0
wait "$caller" || status=$?
one_warning 'stopped caller'
sleep 1
gone 'stopped caller'

cp "$work/hippo.quick" "$root/hippo"
cp "$work/rhino.quick" "$root/rhino"
cp "$real_script" "$root/scripts/generate-local-adapters.sh"

# Every binding runs the script. Replace it with a recorder in a second fixture checkout.
bound="$work/bound"
mkdir -p "$bound/scripts" "$bound/.husky" "$bound/.claude" "$bound/.codex" "$bound/.commandcode" "$bound/.muse" \
	"$bound/.pi/extensions" "$bound/.opencode/plugins"
git init -q "$bound"
# The recorder expands STUB_LOG when it runs, not here.
# shellcheck disable=SC2016
printf '#!/usr/bin/env bash\nprintf "ran\\n" >>"$STUB_LOG"\n' >"$bound/scripts/generate-local-adapters.sh"
ran() {
	grep -c '^ran$' "$STUB_LOG" || true
}
# hook NAME ARG...: run a Husky hook the way its wrapper does.
hook() {
	local name=$1
	shift
	: >"$STUB_LOG"
	cp "$repo/.husky/$name" "$bound/.husky/$name"
	(cd "$bound" && sh -e ".husky/$name" "$@") >/dev/null 2>&1 || fail "$name $*: the hook failed"
}
if [[ -f "$repo/.husky/post-merge" && -f "$repo/.husky/post-checkout" ]]; then
	hook post-merge 0
	[[ $(ran) == 1 ]] || fail 'post-merge does not generate'
	hook post-checkout old new 1
	[[ $(ran) == 1 ]] || fail 'a branch checkout does not generate'
	hook post-checkout old new 0
	[[ $(ran) == 0 ]] || fail 'a file checkout generates'
else
	fail 'post-merge and post-checkout hooks are missing'
fi

# The development container images install without bash, so a missing shell must not fail the install.
grep -Fq '"prepare": "husky && (bash scripts/generate-local-adapters.sh || true)"' "$repo/package.json" ||
	fail 'dependency install does not generate'

# session_commands FILE: print each command the file registers for SessionStart.
session_commands() {
	node -e '
const settings = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"));
for (const entry of settings.hooks?.SessionStart ?? []) for (const hook of entry.hooks) console.log(hook.command);
' "$1"
}
for settings in .claude/settings.json .codex/hooks.json .commandcode/settings.json .muse/hooks.json; do
	registered=$(session_commands "$repo/$settings")
	if [[ -z $registered ]]; then
		fail "$settings registers no SessionStart command"
		continue
	fi
	: >"$STUB_LOG"
	(cd "$bound" && CLAUDE_PROJECT_DIR="$bound" bash -c "$registered") </dev/null >/dev/null 2>&1 ||
		fail "$settings: the SessionStart command failed"
	[[ $(ran) == 1 ]] || fail "$settings: the SessionStart command does not generate"
done

extension="$repo/.pi/extensions/generate-adapters.js"
if [[ -f $extension ]]; then
	cp "$extension" "$bound/.pi/extensions/"
	printf '{"type":"module"}\n' >"$bound/.pi/package.json"
	: >"$STUB_LOG"
	(cd "$work/elsewhere" && node --input-type=module -e '
const { default: register } = await import(process.argv[1]);
const handlers = new Map();
register({ on: (event, handler) => handlers.set(event, handler) });
await handlers.get("session_start")({ type: "session_start" }, { cwd: process.argv[2] });
' "$bound/.pi/extensions/generate-adapters.js" "$bound") >/dev/null 2>&1 || fail 'Pi session start failed'
	[[ $(ran) == 1 ]] || fail 'Pi session start does not generate'
else
	fail 'Pi session-start extension is missing'
fi

# OpenCode runs the plugin as TypeScript itself. Node loads it unaided only from 22.18 on.
plugin="$repo/.opencode/plugins/generate-adapters.ts"
if [[ ! -f $plugin ]]; then
	fail 'OpenCode session-start plugin is missing'
elif ! node -e 'process.exit(process.features.typescript ? 0 : 1)'; then
	printf 'SKIP: node %s cannot load TypeScript (22.18 or later can); the OpenCode plugin case did not run\n' \
		"$(node --version)"
else
	cp "$plugin" "$bound/.opencode/plugins/"
	printf '{"type":"module"}\n' >"$bound/.opencode/package.json"
	: >"$STUB_LOG"
	# Loading generates once, since OpenCode may create the first session before it loads the plugin; each later
	# session-created event generates again. The stream below delivers one event after the load's run has ended.
	# The program is JavaScript; its template placeholders are not shell expansions.
	# shellcheck disable=SC2016
	(cd "$work/elsewhere" && node --input-type=module -e '
const { default: plugin } = await import(process.argv[1]);
const { readFileSync } = await import("node:fs");
const runs = () => readFileSync(process.env.STUB_LOG, "utf8").split("\n").filter((line) => line === "ran").length;
const until = async (count) => {
  for (let i = 0; i < 100 && runs() < count; i += 1) await new Promise((done) => setTimeout(done, 50));
  if (runs() !== count) throw new Error(`want ${count} run(s), saw ${runs()}`);
  await new Promise((done) => setTimeout(done, 300));
};
let filter;
let created;
const session = new Promise((done) => (created = done));
const event = {
  async *subscribe(options) {
    filter = options;
    await session;
    yield { type: "session.created" };
  },
};
if (plugin.id !== "generate-adapters") throw new Error("unexpected plugin id");
await plugin.setup({ event });
await until(1);
created();
await until(2);
if (JSON.stringify(filter) !== JSON.stringify({ types: ["session.created"] })) throw new Error("wrong event filter");
' "$bound/.opencode/plugins/generate-adapters.ts") >"$work/opencode.log" 2>&1 ||
		fail "OpenCode load and session creation do not generate: $(grep -m1 Error "$work/opencode.log")"
fi

# core.hooksPath is relative, so a checkout with active hooks runs its own post-checkout hook inside a new worktree.
# These cases use a real `git worktree add` with the repository's own hooks and generator, over stub tools.
primary="$work/primary"
mkdir -p "$primary/.husky/_" "$primary/scripts"
git init -q "$primary"
git -C "$primary" config core.hooksPath .husky/_
for name in post-checkout post-merge; do
	# Husky's wrapper runs the hook file beside its own directory. The stand-in expands its own variables.
	# shellcheck disable=SC2016
	printf '#!/usr/bin/env sh\nexec sh -e "$(dirname "$(dirname "$0")")/%s" "$@"\n' "$name" >"$primary/.husky/_/$name"
	chmod +x "$primary/.husky/_/$name"
	cp "$repo/.husky/$name" "$primary/.husky/$name"
done
commit_fixture() {
	git -C "$primary" -c user.name=fixture -c user.email=fixture@example.invalid -c core.hooksPath=/dev/null \
		commit -q -m "$1"
}
# The first commit stands for a revision made before this repository had the generator.
printf 'synthetic\n' >"$primary/note"
git -C "$primary" add note
commit_fixture older
older=$(git -C "$primary" rev-parse HEAD)
cp "$real_script" "$primary/scripts/"
cp "$root/rhino" "$root/hippo" "$primary/"
git -C "$primary" add scripts rhino hippo .husky/post-checkout .husky/post-merge
commit_fixture current
current=$(git -C "$primary" rev-parse HEAD)

: >"$STUB_LOG"
git -C "$primary" worktree add -q --detach "$work/plain" "$current" >/dev/null 2>&1 || fail 'worktree add failed'
grep -Fxq -- "cwd $work/plain" "$STUB_LOG" || fail 'a new worktree does not generate: the fixture runs no hook'
grep -Fxq -- "$boundary" "$STUB_LOG" || fail 'a new worktree generates outside a HIPPO boundary'

# A revision without the generator must still check out, silently.
: >"$STUB_LOG"
status=0
git -C "$primary" worktree add -q --detach "$work/older" "$older" >"$work/older.log" 2>&1 || status=$?
[[ $status == 0 ]] || fail "worktree add of an older revision: exit $status, want 0"
[[ ! -s "$work/older.log" ]] || fail 'worktree add of an older revision: the hook is not silent'
status=0
(cd "$work/older" && sh -e "$primary/.husky/_/post-merge" 0) >"$work/older.log" 2>&1 || status=$?
[[ $status == 0 ]] || fail "post-merge without the generator: exit $status, want 0"
[[ ! -s "$work/older.log" ]] || fail 'post-merge without the generator: the hook is not silent'

if ((failures > 0)); then
	printf 'generate-local-adapters: %s failure(s)\n' "$failures" >&2
	exit 1
fi
printf 'generate-local-adapters: all cases pass\n'
