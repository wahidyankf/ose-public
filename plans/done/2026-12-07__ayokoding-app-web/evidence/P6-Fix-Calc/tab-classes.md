# P6-Fix-Calc: calculator tab classes (RED test support)

The harness captured only the default cost tab of the calculator. This unit adds three classes to the design-parity
page classes, so the savings tab, the minimum-role tab, and the filters have their own cells. Each class uses the same
URL on both sites, because both apps read the shared state codec.

| Class                         | URL (`{locale}` is `en` or `id`)                                     | Cells |
| ----------------------------- | -------------------------------------------------------------------- | ----- |
| `calculator savings tab`      | `/{locale}/tools/cost-of-living-calculator?tab=savings&gross=3000`   | 12    |
| `calculator minimum-role tab` | `/{locale}/tools/cost-of-living-calculator?tab=min-role&target=3000` | 12    |
| `calculator filters`          | `/{locale}/tools/cost-of-living-calculator?region=asean&country=sg`  | 12    |

Each class has 12 cells: 2 locales, 3 widths (375, 768, 1280), and 2 themes (light, dark).

The three classes are in `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts`, after the `calculator` class.
The 12 default-tab cells come from the existing `calculator` class.

The baseline RED run (`DESIGN_PARITY_MODE=baseline`, tolerance 1, no mask) is saved as `red-baseline-run.raw.txt`, with
its summary in `red-baseline-report.md` and the calculator rows in `red-calc-rows.md`.
