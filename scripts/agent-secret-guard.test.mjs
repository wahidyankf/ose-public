// Fixture-only tests for the repository secret guard. No test reads a real secret: every path is under a temporary
// fixture checkout, and every command is only analysed, never run.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { decide, decideMain } from "./agent-secret-guard.mjs";

/** @typedef {{ allowed_paths: string[], protected_paths: string[] }} Policy */
/**
 * @param {unknown} value
 * @returns {value is Policy}
 */
const isPolicy = (value) =>
  typeof value === "object" &&
  value !== null &&
  "allowed_paths" in value &&
  Array.isArray(value.allowed_paths) &&
  value.allowed_paths.every((entry) => typeof entry === "string") &&
  "protected_paths" in value &&
  Array.isArray(value.protected_paths) &&
  value.protected_paths.every((entry) => typeof entry === "string");
/** The repository secret policy, written out so that each case reads a fixture; a case pins it to the live file. */
const repoPolicy = {
  allowed_paths: ["**/.env.example"],
  protected_paths: ["**/.env.prod", "**/.env.stag", "**/secrets/**", "**/credentials/**"],
};

/**
 * A fixture policy that protects the example file, so the allow rule is what lets it through. Under repoPolicy the
 * example is not protected, and a case expecting it allowed would pass even with the allow rule removed.
 */
const exemptionPolicy = {
  allowed_paths: ["**/.env.example"],
  protected_paths: ["**/.env*", "**/secrets/**", "**/credentials/**"],
};

const fixture = mkdtempSync(path.join(tmpdir(), "secret-guard-test."));
const root = path.join(fixture, "checkout");
mkdirSync(path.join(root, "secrets"), { recursive: true });
mkdirSync(path.join(root, "notes"));
writeFileSync(path.join(root, "secrets", "key"), "fixture\n");
writeFileSync(path.join(root, "README.md"), "fixture\n");
symlinkSync(path.join(root, "secrets", "key"), path.join(root, "notes", "link"));
const aliasRoot = path.join(fixture, "alias");
symlinkSync(root, aliasRoot);
process.on("exit", () => {
  rmSync(fixture, { force: true, recursive: true });
});
/** @type {Promise<void>[]} */
const pending = [];
/**
 * @param {string} title
 * @param {() => void} fn
 */
const check = (title, fn) => {
  pending.push(test(title, fn));
};

/**
 * @param {string} command
 * @returns {{ tool_input: { command: string }, tool_name: string }}
 */
const bash = (command) => ({ tool_input: { command }, tool_name: "Bash" });
/**
 * @param {unknown} hook
 * @returns {boolean}
 */
const isDenyHook = (hook) =>
  typeof hook === "object" && hook !== null && "permissionDecision" in hook && hook.permissionDecision === "deny";
/**
 * @param {Record<string, unknown> | undefined} result
 * @returns {boolean}
 */
const denied = (result) => result !== undefined && isDenyHook(result.hookSpecificOutput);
const E_ACUTE_CODE = 233;
const COMBINING_ACUTE_CODE = 769;
const LONG_S_CODE = 383;
const ASTRAL_CODE = 128_512;
const eAcute = String.fromCodePoint(E_ACUTE_CODE);
const combiningAcute = String.fromCodePoint(COMBINING_ACUTE_CODE);
const astral = String.fromCodePoint(ASTRAL_CODE);
const longS = String.fromCodePoint(LONG_S_CODE);

const refused = [
  ["metadata: short exclude-from file option", "git ls-files -X secrets/key"],
  ["metadata: clustered short exclude-from option", "git ls-files -oX secrets/key"],
  ["metadata: long exclude-from with a value", "git ls-files --exclude-from=secrets/key"],
  ["metadata: abbreviated exclude-from option", "git ls-files --exclude-f secrets/key"],
  ["metadata: rtk-wrapped exclude-from option", "rtk git ls-files --exclude-from secrets/key"],
  ["metadata: attached option in an env -S command line", 'env -S "git ls-files -Xbenign.key"'],
  ["metadata: attached option in an env -S escaped command line", String.raw`env -S git\ ls-files\ -Xbenign.key`],
  ["metadata: attached option in a quoted command word", '"git ls-files -Xsecrets/key"'],
  ["metadata: attached option after sudo in a quoted command word", 'sudo "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after sudo and sh -c", 'sudo sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after xargs and sh -c", 'xargs sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after env and bash -c", 'env FOO=1 bash -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after command and zsh -c", 'command zsh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after nohup and dash -c", 'nohup dash -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after time and sh -c", 'time sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after nice and sh -c", 'nice -n 1 sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after exec and sh -c", 'exec sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after rtk and sh -c", 'rtk sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option after sudo and eval", 'sudo eval "git ls-files -Xsecrets/key"'],
  ["metadata: attached option in unquoted eval arguments", "eval git ls-files -Xsecrets/key"],
  ["metadata: attached option in a shell -c argument", 'sh -c "git ls-files -Xsecrets/key"'],
  ["metadata: attached option in a bash -c argument", "bash -c 'git ls-files -Xsecrets/key'"],
  ["metadata: attached option in an eval argument", 'eval "git ls-files -Xsecrets/key"'],
  [
    "metadata: attached option after a git global with a separate config value",
    "git --config-env FOO=bar ls-files -Xsecrets/key",
  ],
  ["metadata: attached option after the exec-path git option", "git --exec-path ls-files -Xsecrets/key"],
  ["metadata: attached option after the super-prefix git option", "git --super-prefix x/ ls-files -Xsecrets/key"],
  ["metadata: attached option after sudo with a user value", "sudo -u user git ls-files -Xsecrets/key"],
  ["metadata: attached option after env with a variable value", "env -u NAME git ls-files -Xsecrets/key"],
  ["metadata: attached option after nice with a value", "nice -n 10 git ls-files -Xsecrets/key"],
  ["metadata: attached option after xargs with a file value", "xargs -a FILE git ls-files -Xsecrets/key"],
  ["metadata: expansion subcommand after a config-env option", "git --config-env FOO=bar $s -Xsecrets/key"],
  ["metadata: attached option after a closed substitution", 'echo "$(echo hi)" && git ls-files -Xsecrets/key'],
  ["metadata: attached option after a comment line", "# note\ngit ls-files -Xsecrets/key"],
  [
    "metadata: attached option after a comment line with a dollar-quoted program word",
    "# note\n$'git' ls-files -Xsecrets/key",
  ],
  [
    "metadata: attached option after a comment inside a command substitution",
    'echo "$(# note\ngit ls-files -Xsecrets/key)"',
  ],
  ["metadata: attached option after a comment in a compound line", "echo hi # note\ngit ls-files -Xsecrets/key"],
  ["metadata: attached short exclude-file value after a separator", "echo hi && git ls-files -Xsecrets/key"],
  ["metadata: attached short exclude-file value after a pipe", "echo hi | git ls-files -Xsecrets/key"],
  ["metadata: clustered attached short exclude-file value after a semicolon", "echo hi; git ls-files -oXsecrets/key"],
  ["metadata: attached short exclude-file value after a global option", "git -C . ls-files -Xsecrets/key"],
  ["metadata: attached short exclude-file value behind a wrapper", "xargs git ls-files -Xsecrets/key"],
  ["metadata: attached short exclude-file value", "git ls-files -Xsecrets/key"],
  ["metadata: clustered attached short exclude-file value", "git ls-files -oXsecrets/key"],
  ["metadata: attached short exclude-file value before a pipe", "git ls-files -Xsecrets/key | cat"],
  ["metadata: quoted attached short exclude-file value", "git ls-files '-Xsecrets/key'"],
  ["metadata: git outside the system directories gets no carve-out", "/tmp/evil/git status -- secrets/key"],
  ["metadata: subcommand with a suffix gets no carve-out", "git status-x -- secrets/key"],
  ["metadata: quoted short exclude-file option", "git ls-files '-X' secrets/key"],
  ["metadata: escaped long exclude-from option", String.raw`git ls-files --exclude-f\rom=secrets/key`],
  ["metadata: unquoted parameter in an exclude-from value", "git ls-files --exclude-from=$EXCLUDE_FILE"],
  ["metadata: glob in an exclude-from value", "git ls-files --exclude-from=sec*/key"],
  ["metadata: tilde in an exclude-from value", "git status --exclude-from=~/x"],
  ["metadata: brace expansion in a pathspec", "git ls-files .{secrets,x}/key"],
  ["metadata: expansion glued to the subcommand", "git status$SUFFIX --exclude-from=secrets/key"],
  ["metadata: double-quoted parameter in an exclude-from value", 'git ls-files --exclude-from="$EXCLUDE_FILE"'],
  ["metadata: double-quoted command substitution", 'git ls-files "$(printf x)"'],
  ["protected name through a symlink in the checkout", "cat notes/link"],
];

for (const [title, command = ""] of refused) {
  check(`refuses: ${title}`, () => {
    assert.ok(denied(decide(bash(command), repoPolicy, root)), command);
  });
}

await test("refuses a protected name through a symlinked checkout root", () => {
  const anchoredPolicy = { allowed_paths: [], protected_paths: ["secrets/**"] };
  assert.ok(denied(decide(bash("cat notes/link"), anchoredPolicy, aliasRoot)));
});

const unicodePolicy = { allowed_paths: [], protected_paths: [`**/caf${eAcute}.key`, "?-key.pem"] };

await test("refuses a decomposed spelling of a precomposed protected name", () => {
  assert.ok(denied(decide(bash(`cat cafe${combiningAcute}.key`), unicodePolicy, root)));
});

await test("refuses an astral character matched by a single-character wildcard", () => {
  assert.ok(denied(decide(bash(`cat ${astral}-key.pem`), unicodePolicy, root)));
});

await test("refuses a long-s spelling of a protected directory name", () => {
  assert.ok(denied(decide(bash(`cat ${longS}ecrets/key`), repoPolicy, root)));
});

const allowed = [
  ["metadata: single-quoted parameter stays literal", "git ls-files -- '$HOME'"],
  ["text that only mentions git metadata inside quotes", "echo 'git ls-files $X'"],
  ["metadata: escaped plain pathspec", String.raw`git status -- .en\v`],
  ["metadata: double-quoted pathspec", 'git status -- "sample.fixture"'],
  ["metadata: exact exclude option names a pattern, not a file", "git ls-files --exclude=secrets/key"],
  ["metadata: expansion after a separator stays outside the git segment", "git status; echo $X"],
  ["metadata: expansion after a git segment in a compound line is unchanged", "git status && ls *.md"],
  ["metadata: expansion before a git segment in a compound line is unchanged", "ls *.md && git status"],
  ["metadata: a plain metadata command after a separator is allowed", "echo hi && git status"],
  ["metadata: a pipe into a plain metadata command is allowed", "echo hi | git check-ignore -v README.md"],
  ["metadata: a short option outside a git metadata command is allowed", "echo -X hi && git status"],
  ["metadata: an option inside a comment is not read", "git status # -Xsecrets/key"],
  ["metadata: a comment line before a plain metadata command is allowed", "# note\ngit status"],
  ["metadata: hash-object reads no protected file", "git hash-object --stdin"],
  ["metadata: a metadata word as a message is not a metadata subcommand", "git commit -m status README.md"],
  ["metadata: sudo around an ordinary command is unchanged", "sudo echo hi"],
  ["metadata: a quoted metadata command as a message is not read as one", 'git commit -m "git ls-files -Xsecrets/key"'],
  ["metadata: a metadata word after diff is an argument", "git diff -X status"],
  ["metadata: a metadata word after log is an argument", "git log -X status"],
  ["metadata: a metadata word after diff with a path is an argument", "git diff -X status README.md"],
  ["metadata: a quoted mention after a closed substitution", `echo "$(echo hi)" 'git ls-files -Xsecrets/key'`],
  ["plain git status", "git status"],
  ["git status with porcelain flags", "git status --porcelain=v2 -b"],
  ["git check-ignore by absolute path", "/usr/bin/git check-ignore -v README.md"],
  ["rtk-wrapped git status", "rtk git status"],
  ["quoted glob passed to git", "git ls-files -- '*.md'"],
  ["dollar sign inside single quotes", "echo '$HOME is not expanded'"],
  ["tilde inside a word", "git diff HEAD~1"],
  ["plain file read", "cat README.md"],
];

for (const [title, command = ""] of allowed) {
  check(`allows: ${title}`, () => {
    assert.equal(decide(bash(command), repoPolicy, root), undefined, command);
  });
}

check("allows: the example file once the allow rule exempts it", () => {
  assert.equal(decide(bash("cat .env.example"), exemptionPolicy, root), undefined);
});
check("refuses: the example file when no allow rule exempts it", () => {
  const withoutAllow = { allowed_paths: [], protected_paths: exemptionPolicy.protected_paths };
  assert.ok(denied(decide(bash("cat .env.example"), withoutAllow, root)));
  assert.ok(denied(decide({ tool_input: { file_path: ".env.example" }, tool_name: "Read" }, withoutAllow, root)));
});

await test("refuses a payload whose shell command is not a string", () => {
  assert.ok(denied(decide({ tool_input: { command: 5 }, tool_name: "Bash" }, repoPolicy, root)));
});

const LINE_SEPARATOR_CODE = 8232;
const LINE_SEPARATOR = String.fromCodePoint(LINE_SEPARATOR_CODE);
for (const name of ["secrets/a\nb", "secrets/a\rb", `secrets/a${LINE_SEPARATOR}b`]) {
  check(`refuses a protected path whose name holds a line terminator: ${JSON.stringify(name)}`, () => {
    assert.ok(denied(decide({ tool_input: { file_path: name }, tool_name: "Read" }, repoPolicy, root)), name);
  });
}
const LINE_PARAGRAPH_CODE = 8233;
const LINE_PARAGRAPH = String.fromCodePoint(LINE_PARAGRAPH_CODE);
const narrowPolicy = { allowed_paths: [`**/caf${eAcute}.txt`], protected_paths: ["**/*.txt"] };
const secretAllowPolicy = { allowed_paths: ["**/secret.txt"], protected_paths: ["**/*.txt"] };
/**
 * @param {string} file
 * @returns {{ tool_input: { file_path: string }, tool_name: string }}
 */
const read = (file) => ({ tool_input: { file_path: file }, tool_name: "Read" });
/**
 * @param {Record<string, unknown> | undefined} result
 * @returns {string}
 */
const reasonOf = (result) => {
  const hook = result?.hookSpecificOutput;
  if (typeof hook !== "object" || hook === null || !("permissionDecisionReason" in hook)) {
    return "";
  }
  return typeof hook.permissionDecisionReason === "string" ? hook.permissionDecisionReason : "";
};
for (const [title, command = ""] of [
  ["per-directory exclude option", "git ls-files --exclude-per-directory=.env"],
  ["prefix of the per-directory exclude option", "git ls-files --exclude-per-d=.env"],
  ["pathspec-from-file option", "git ls-files --pathspec-from-file=secrets/key"],
  ["stdin option", "git check-ignore --stdin"],
  ["prefix of the stdin option", "git check-ignore --stdi"],
  ["attached option inside a double-quoted substitution", 'echo "$(git ls-files -Xsecrets/key)"'],
  ["attached option inside backticks", "echo `git ls-files -Xsecrets/key`"],
  ["ANSI-C quoted program word", "$'git' ls-files -Xsecrets/key"],
  ["braced expansion inside the program word", `git\${IFS}ls-files -Xsecrets/key`],
  ["variable subcommand", "s=ls-files; git $s -Xsecrets/key"],
  ["variable option after a separator", "x=-Xsecrets/key; git ls-files $x"],
  ["variable option behind a prefix assignment", "X=-Xsecrets/key git ls-files $X"],
]) {
  check(`refuses: ${title}`, () => {
    assert.ok(denied(decide(bash(command), repoPolicy, root)), command);
  });
}
for (const [title, command = ""] of [
  ["glob", "git status *.md"],
  ["question mark", "git status ?x"],
  ["bracket", "git status [a]"],
  ["bang", "git status !x"],
  ["caret", "git status ^x"],
  ["brace", "git status {a,b}"],
  ["tilde", "git status ~/x"],
  ["parameter", "git status $HOME"],
  ["double-quoted backticks", 'git status "`x`"'],
]) {
  check(`refuses an expansion with its own reason: ${title}`, () => {
    const result = decide(bash(command), repoPolicy, root);
    assert.ok(denied(result), command);
    assert.match(reasonOf(result), /expansions/u, command);
  });
}
for (const [title, command = ""] of [
  ["quoted mention in echo", "echo 'git ls-files -Xsecrets/key'"],
  ["quoted mention in grep", 'grep -r "git ls-files -Xsecrets/key" .'],
  ["quoted mention in a commit message", 'git commit -m "git ls-files -Xsecrets/key"'],
  ["hash inside a word", "git ls-files a#b"],
  ["comment after a plain command", "git status # comment"],
  ["pathspec after a double dash", "git ls-files -- -X"],
  ["pathspec after a double dash named like the exclude option", "git ls-files -- --exclude-from"],
  ["system git under usr local", "/usr/local/bin/git ls-files --exclude=secrets/key"],
  ["system git under homebrew", "/opt/homebrew/bin/git ls-files --exclude=secrets/key"],
  ["system git under usr bin", "/usr/bin/git ls-files --exclude=secrets/key"],
]) {
  check(`allows: ${title}`, () => {
    assert.equal(decide(bash(command), repoPolicy, root), undefined, command);
  });
}
check("an allowed name exempts its precomposed spelling", () => {
  assert.equal(decide(read(`caf${eAcute}.txt`), narrowPolicy, root), undefined);
});
check("an allowed name does not exempt a decomposed spelling", () => {
  assert.ok(denied(decide(read(`cafe${combiningAcute}.txt`), narrowPolicy, root)));
});
check("an allowed name does not exempt a long-s spelling", () => {
  assert.ok(denied(decide(read(`${longS}ecret.txt`), secretAllowPolicy, root)));
});
for (const name of [
  `a\nb/.env.example`,
  `a\rb/.env.example`,
  `a${LINE_SEPARATOR}b/.env.example`,
  `a${LINE_PARAGRAPH}b/.env.example`,
]) {
  check(`an allowed example beneath a line terminator stays exempt: ${JSON.stringify(name)}`, () => {
    assert.equal(decide(read(name), exemptionPolicy, root), undefined, name);
  });
}
check("the inline repository policy matches the live policy file", () => {
  /** @type {unknown} */
  const live = JSON.parse(
    readFileSync(fileURLToPath(new URL("../.agents/agent-policy.json", import.meta.url)), "utf8"),
  );
  assert.ok(isPolicy(live));
  assert.deepEqual(repoPolicy, live);
});
check("an allowed basename wildcard does not cross a line terminator", () => {
  const basenamePolicy = { allowed_paths: ["**secret.txt"], protected_paths: ["**secret.txt"] };
  assert.ok(denied(decide(read("x\nsecret.txt"), basenamePolicy, root)));
});
check("a backslash-continued metadata command is joined before the carve-out", () => {
  const policy = { allowed_paths: [], protected_paths: ["sample.fixture"] };
  assert.equal(decide(bash("git status -- \\\n sample.fixture"), policy, root), undefined);
});
check("the guard refuses whatever the origin/main decision refuses, with the same reason", () => {
  const wrappers = ["", "sudo ", "env -S ", "env ", "xargs ", "nice -n 1 ", "command ", "sh -c ", "eval "];
  const payloads = ["git ls-files -Xbenign.key", "git status", "git diff -X status", "echo hi"];
  /** @type {((text: string) => string)[]} */
  const quotes = [(text) => text, (text) => `"${text}"`, (text) => `'${text}'`];
  for (const wrapper of wrappers) {
    for (const payload of payloads) {
      for (const quote of quotes) {
        const command = wrapper + quote(payload);
        const mainDecision = decideMain(bash(command), repoPolicy, root);
        if (mainDecision !== undefined) {
          assert.deepEqual(decide(bash(command), repoPolicy, root), mainDecision, command);
        }
      }
    }
  }
});
/**
 * Asserts that origin/main allows a command and that the guard refuses it: a refusal that only the new layer adds.
 * @param {string} command
 */
const addedRefusal = (command) => {
  assert.equal(decideMain(bash(command), repoPolicy, root), undefined, command);
  assert.ok(denied(decide(bash(command), repoPolicy, root)), command);
};
/**
 * Asserts that origin/main and the guard both allow a command, so the new recognition skips a value and reads on.
 * @param {string} command
 */
const bothAllow = (command) => {
  assert.equal(decideMain(bash(command), repoPolicy, root), undefined, command);
  assert.equal(decide(bash(command), repoPolicy, root), undefined, command);
};
const addedRefusalCommands = [
  'echo "git ls-files -Xbenign.key" | /bin/sh',
  'echo $("git --config-env A=B ls-files -Xbenign.key")',
  "echo $('git --config-env A=B ls-files -Xbenign.key')",
  'echo "git --config-env A=B ls-files -Xbenign.key" | sh',
  'echo "git ls-files -Xbenign.key" | sh',
  String.raw`printf '%s\n' 'git ls-files -Xbenign.key' | bash`,
  'sudo echo "git ls-files -Xbenign.key" | sh',
  "sudo -u user git ls-files -Xbenign.key",
  "sudo -u user git --config-env A=B ls-files -Xbenign.key",
  "env -u NAME git --super-prefix x/ ls-files -Xbenign.key",
  "nice -n 10 git --config-env A=B ls-files -Xbenign.key",
  "xargs -a FILE git --config-env A=B ls-files -Xbenign.key",
  "git --config-env A=B ls-files -Xbenign.key",
  "git --super-prefix foo ls-files -Xbenign.key",
  "git --config-env foo ls-files -Xbenign.key",
  "echo hi && git --config-env A=B ls-files -Xbenign.key",
  "sudo sh -c 'git --config-env A=B ls-files -Xbenign.key'",
  "xargs sh -c 'git --super-prefix x/ ls-files -Xbenign.key'",
  "env -u NAME eval 'git --config-env A=B ls-files -Xbenign.key'",
  "eval git --config-env A=B ls-files -Xbenign.key",
  "nice -n 1 bash -c 'git --config-env A=B ls-files -Xbenign.key'",
  `sh -c 'sh -c "git --config-env A=B ls-files -Xbenign.key"'`,
  "eval eval eval eval eval git --config-env A=B ls-files -Xbenign.key",
  "git --config-env A=B $s status",
  String.raw`git --config-env A=B ls-\
files -Xbenign.key`,
  'echo "$(git --config-env A=B ls-files -Xbenign.key)"',
  "# note\ngit --config-env A=B ls-files -Xbenign.key",
];
const bothAllowCommands = [
  `echo "$(git ls-files '*.md' | wc -l)"`,
  `count=$(git ls-files '*.sh' | wc -l)`,
  `echo "$(echo hi)" 'git ls-files -Xbenign.key'`,
  'echo "git ls-files -Xbenign.key" | grep git',
  "echo 'git status' | sh",
  "git -C ls-files log -Xbenign.key",
  "git -c ls-files log -Xbenign.key",
  "git --git-dir ls-files log -Xbenign.key",
  "git --work-tree ls-files log -Xbenign.key",
  "git --namespace ls-files log -Xbenign.key",
  "git -C benign ls-files log",
  "sudo -u user git ls-files status",
  "echo 'git --config-env A=B ls-files -Xbenign.key'",
  "ls benign.key && git status",
  "# git --config-env A=B ls-files -Xbenign.key",
];
for (const command of addedRefusalCommands) {
  check(`origin/main allows and the guard refuses: ${JSON.stringify(command)}`, () => {
    addedRefusal(command);
  });
}
for (const command of bothAllowCommands) {
  check(`origin/main and the guard both allow: ${JSON.stringify(command)}`, () => {
    bothAllow(command);
  });
}
const NESTING_TEST_DEPTH = 200;
const TIME_LIMIT_MS = 2000;
check("a deeply nested shell line is refused in linear time", () => {
  const started = Date.now();
  const result = decide(bash(`${"eval ".repeat(NESTING_TEST_DEPTH)}true`), repoPolicy, root);
  assert.ok(denied(result));
  assert.ok(Date.now() - started < TIME_LIMIT_MS, "nested interpreter reading took too long");
});
const PAIR_LENGTH = 2;
check("every refused and allowed fixture is a title and command pair", () => {
  for (const entry of [...refused, ...allowed]) {
    assert.ok(
      Array.isArray(entry) && entry.length === PAIR_LENGTH && entry.every((part) => typeof part === "string"),
      JSON.stringify(entry),
    );
  }
});
await Promise.all(pending);
