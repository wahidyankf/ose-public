---
description: >-
  Reads this machine's agent context through the listing command before a task touches another repository, notes
  location, or machine, and stops rather than guesses when nothing usable is declared.
when_to_use: >-
  Use when a task needs a path outside the checkout, another repository's checkout, a notes folder, or another machine.
---

# Use Local Context

Adopted by explicit copy from the shared catalog (commit `43d7a58`).

## Goal and Termination

**Goal**: take a place or machine that the checkout does not contain from this machine's declared context, under the
entry's limits.

**Termination**: one outcome of `used`, `none`, or `refused`: an entry was used under its limits; nothing declared covers
the need; or the listing refused the file. The run writes nothing to the context file.

## Entry

State what the task needs, and whether it must write there.

## Steps

1. **Read the listing.** Run `./rhino context list`. Never open the context file directly.
2. **Stop on a refusal.** A non-zero exit means the file is invalid. Report the file, entry, and field the message
   names, and neither open nor repair the file unasked. `context: none` means nothing is declared: ask the user, or do
   the task without it.
3. **Choose by purpose.** Take an entry only when its `when_to_use` covers the need. Names and paths alone justify
   nothing. The machine reported as `self` is this one.
4. **Honour access.** Never write to a path whose `access` is `read_only`. A listed place still follows its own
   repository's rules.
5. **Hand dispatch to its rule.** Sending work to a listed machine continues under
   [Remote Dispatch](../../development/practice/resource-aware-development/remote-dispatch.md).
6. **Keep the values private.** Report what was done without copying a listed name, path, host, or note into a commit,
   pull request, issue, log, or other published text.

[Local Agent Context](../../conventions/structure/local-agent-context.md) owns what the file holds.
