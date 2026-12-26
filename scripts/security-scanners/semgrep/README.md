# Semgrep Rules

Local rules for the static scan. The scan runs offline: it loads no registry rules, sends no metrics, and skips the
version check, and it fails on any finding.

Each rule is one YAML file in [`rules/`](rules/README.md), named after its id. Its test is one file in
[`tests/`](tests/README.md) with the same name, where `ruleid` marks each line that must match and `ok` marks each line
that must not. `semgrep --test` runs them in the `semgrep-rules-test` gate.

| Rule                                  | Catches                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `js-eval-nonliteral`                  | `eval` of a value that is not a string literal                                                |
| `js-new-function-nonliteral`          | `new Function` with a body that is not a string literal                                       |
| `js-vm-nonliteral`                    | the `vm` run functions with code that is not a string literal                                 |
| `js-child-process-nonliteral-command` | `exec` and `execSync` with a command that is not a string literal                             |
| `js-shell-true`                       | spawn options with `shell: true`                                                              |
| `js-unsafe-deserialization`           | `node-serialize` unserialize, and YAML loaded with a full or unsafe schema                    |
| `js-world-writable-mode`              | an octal (`0o` or legacy `0NNN`) chmod, mkdir, or options mode whose other-write bit is set   |
| `js-umask-zero`                       | `process.umask` with zero, which masks no permission bits                                     |
| `js-hardcoded-secret-assignment`      | a credential-named variable assigned a literal of eight characters or more, outside test code |
| `js-hardcoded-secret-token`           | the shape of an AWS key, a GitHub token, or a private key block                               |

Python has no Semgrep rules: the Ruff S rules cover its eval and exec, pickle, unsafe YAML, shell-true, hard-coded
password, and file-permission cases, and they run in the `python-lint` gate.

The scan skips only the rule test inputs, as `.semgrepignore` at the repository root records.

## Narrowed rule scope

Two rules read less than the rule-source patterns in `ose-rules`. Each exclusion is precise, and the test file of the
rule keeps a case for it.

- `js-hardcoded-secret-assignment` drops test code by path (`paths.exclude`). The rule-source scope has no path
  exclusion, and restoring it flags 28 synthetic credential literals in 23 test files (doubles, step files, fixtures).
  Editing those files to read secrets from the environment would change test doubles, not production code, so the path
  exclusion stays.
- `js-hardcoded-secret-assignment` reads a value only when it is not one of these: a path (a leading `/`, `./`, or
  `../`, or a trailing `/` for a key prefix), prose (letters in words separated by single spaces), an UPPER_CASE
  environment variable name, or the literal `password`. A base64 value with `/` inside it is still reported. The
  production scan under the rule-source patterns found six lines, all of these kinds, so the scan is clean. A base64
  value that starts with `/` is not reported; that is the cost of the leading-slash exclusion.
- `js-world-writable-mode` reads only octal forms: a leading `0` (the legacy `0NNN` form) or the `0o` prefix. A bare
  decimal is not octal in JavaScript, so `mode: 256` (which is `0o400`) is not read.
