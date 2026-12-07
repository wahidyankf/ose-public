# C2 Gherkin: P6-Fix-Shell

Scenarios added to `specs/apps/ayokoding/web/behaviours/shell/bilingual-shell.feature`, the next free ids after AYB-067
(AYB-064 to AYB-067 are already used by the Calc and Learn units on the shared branch):

| Id      | Scenario title                                                          | Row    |
| ------- | ----------------------------------------------------------------------- | ------ |
| AYB-068 | The language menu lists both languages and opens the chosen one         | P6S-02 |
| AYB-069 | The phone navigation sheet lists the primary links and the content tree | P6S-03 |
| AYB-070 | The phone navigation sheet remembers the reader's width choice          | P6S-03 |

The step wording follows the BDD delta map (`tech-docs/008`); the titles are exact. `behaviours/shell/README.md`
names the new menu, the content tree, and the width choice.

## RED proof

The scenarios add steps that have no binding yet. The RED of C3 is the proof: each layer fails on the missing menu or
sheet markup, not on a compile error. No new feature file is needed, because `bilingual-shell.feature` is already
referenced by all three layers (Unit godog, Integration, and E2E bddgen).

## Existing bindings whose hook changes

- **AYB-040** (`@fixture`, locale switch): the locale links become a menu. The Unit and Integration bindings render the
  switch links as static anchors; the E2E step clicks the first `[data-locale-switch]`. After GREEN the switch items sit
  in the menu, so the E2E step opens the menu (`[data-locale-trigger]`) before it clicks the Indonesian item. The
  Unit and Integration checks keep reading the `data-locale-switch` hook, which stays on each menu item.
- **AYB-039** (mobile navigation focus) and **AYB-061** (closed panel and overlay): these read `#mobile-nav`, the
  `data-nav-opener`, and `data-nav-overlay` hooks. GREEN keeps every one of them and adds the content tree and the width
  presets inside `#mobile-nav`. No change to their text.

## Dynamic RED for the Scenario Outline

The feature does not add an outline; no examples change.
