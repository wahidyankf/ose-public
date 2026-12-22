---
description: >-
  Ordered continuation of JavaScript Toolchain Convention, covering remaining tools, Docker, and teaching content.
when_to_use: >-
  Use after the parent entrypoint routes to this ordered module.
---

# JavaScript Toolchain — Remaining Tools, Docker, and Teaching

[Back to JavaScript Toolchain Convention](../javascript-toolchain.md)

**11.** A tool outside the four runs only where it checks a property the four do not.

Reason: each property keeps one owner, so no two tools disagree about it.

Remaining tools include `markdownlint-cli2` for Markdown rules and `tsc` for type checks. Each adopter records its
applicable checks in its gate inventory.

Followed when: each remaining tool checks only its own property.

Violated when: a remaining tool formats JavaScript, TypeScript, JSON, or Markdown, or a second linter reruns the oxlint
rules.

**12.** Teaching content whose subject is npm, Volta, ESLint, Prettier, or Biome may show those tools.

Reason: a reader learning a tool must see its real commands.

Followed when: such commands appear only where the document's subject is that tool.

Violated when: such a command is presented as how this repository runs a task.

**14.** A Dockerfile may take Node.js from the official `node` image. This is the only exception to rule 6. The `FROM`
tag names the exact version in `.mise.toml`, and carries a `@sha256:` digest when the repository digest-pins images. A
gate check compares the tag with `.mise.toml`.

Reason: a container image cannot run mise, so the image must carry the version the workstation pins.

Followed when: a `FROM node:` line names the `.mise.toml` version exactly, with a digest where the repository
digest-pins images, and no other step installs Node.js in the image.

Violated when: the tag is a range, `latest`, or another version; the digest is missing where required; or Node.js comes
from apt, a download, or a version manager.

**15.** A project pins TypeScript to one exact version and type-checks its JavaScript with `tsc`.

Reason: a type check that changes compiler on every run tests a different program each time, and JavaScript is checked
only where the configuration turns checking on.

Followed when: `package.json` pins `typescript` to one exact version with no range; `tsconfig.json` sets `allowJs`,
`checkJs`, `strict`, and `noUncheckedIndexedAccess` to `true`; and the pull-request gate runs `tsc -p tsconfig.json` as
the `js-typecheck` check.

Violated when: the `typescript` entry is a range, the configuration omits one of the four options, or no gate runs the
type check.
