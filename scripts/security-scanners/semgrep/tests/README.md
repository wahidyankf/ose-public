# Semgrep Rule Tests

One test file per rule, named after the rule's id, with `ruleid` and `ok` annotations. These files are intentionally
insecure, so the scan skips this directory, as `.semgrepignore` records. Run them with the `semgrep-rules-test` gate.
