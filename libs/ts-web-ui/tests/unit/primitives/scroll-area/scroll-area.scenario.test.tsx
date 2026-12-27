import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { ScrollArea } from "#ui/primitives/scroll-area";

const EXPECTED_SCROLL_OFFSET_PX = 150;

const LONG_SCROLL_CONTENT = "Long content";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/scroll-area/scroll-area.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/scroll-area/scroll-area.feature: A scroll area scrolls overflowing content
  Scenario("A scroll area scrolls overflowing content", ({ Given, When, Then }: StepView) => {
    let viewport: HTMLElement | null;

    Given("a scroll area 100 pixels tall holding 400 pixels of content", () => {
      const container = mountAcrossSteps(
        <ScrollArea className="h-[100px]">
          <div style={{ height: "400px" }}>{LONG_SCROLL_CONTENT}</div>
        </ScrollArea>,
      );
      viewport = container.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
      expect(viewport).not.toBeNull();
      expect(viewport?.style.overflowY).toBe("scroll");
    });

    When("the user scrolls the area down by 150 pixels", () => {
      if (viewport === null) {
        throw new TypeError("the scroll area viewport was not rendered");
      }
      viewport.scrollTop = 150;
    });

    Then("the scroll area is scrolled to 150 pixels", () => {
      expect(viewport?.scrollTop).toBe(EXPECTED_SCROLL_OFFSET_PX);
    });
  });
});
