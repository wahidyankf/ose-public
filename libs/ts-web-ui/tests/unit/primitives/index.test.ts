import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../specs/libs/ts-web-ui/behaviours/primitives/primitives-entry.feature`,
);

/**
 * The primitives sub-barrel (`src/primitives/index.ts`, resolved by consuming apps via the
 * `@open-sharia-enterprise/ts-web-ui/primitives` path in `tsconfig.base.json`) is never imported by a
 * primitive test, since every primitive test imports its subject file directly. Mirrors
 * `tests/unit/index.test.ts` for the top-level barrel.
 */
describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/primitives/primitives-entry.feature: Consumers import the base Badge, Button, Card, Dialog, and Sheet plus CodeBlock, CopyButton, and ResizablePanel from the primitives entry
  Scenario(
    "Consumers import the base Badge, Button, Card, Dialog, and Sheet plus CodeBlock, CopyButton, and ResizablePanel from the primitives entry",
    ({ When, Then }: StepView) => {
      let primitives: Readonly<Record<string, unknown>> = {};

      When("the primitives entry is imported", async () => {
        primitives = await import("#ui/primitives/index");
      });

      Then(
        "the primitives entry exports Badge, Button, Card, Dialog, Sheet, CodeBlock, CopyButton, and ResizablePanel",
        () => {
          expect(primitives.Badge).toBeDefined();
          expect(primitives.Button).toBeDefined();
          expect(primitives.Card).toBeDefined();
          expect(primitives.CodeBlock).toBeDefined();
          expect(primitives.CopyButton).toBeDefined();
          expect(primitives.Command).toBeDefined();
          expect(primitives.Dialog).toBeDefined();
          expect(primitives.DropdownMenu).toBeDefined();
          expect(primitives.ResizablePanel).toBeDefined();
          expect(primitives.parsePersistedWidth).toBeDefined();
          expect(primitives.ScrollArea).toBeDefined();
          expect(primitives.Separator).toBeDefined();
          expect(primitives.Sheet).toBeDefined();
          expect(primitives.Tabs).toBeDefined();
          expect(primitives.Table).toBeDefined();
          expect(primitives.Tooltip).toBeDefined();
        },
      );
    },
  );
});
