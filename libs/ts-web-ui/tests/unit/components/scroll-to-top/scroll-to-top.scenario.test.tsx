import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent, act } from "@testing-library/react";
import { expect, vi } from "vitest";
import { ScrollToTop } from "#ui/components/scroll-to-top";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const BELOW_THRESHOLD_SCROLL_Y_PX = 100;
const ABOVE_THRESHOLD_SCROLL_Y_PX = 400;

function setPageScrollY(y: number): void {
  Object.defineProperty(globalThis, "pageYOffset", { configurable: true, value: y });
  act(() => {
    globalThis.dispatchEvent(new Event("scroll"));
  });
}

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/scroll-to-top/scroll-to-top.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/scroll-to-top/scroll-to-top.feature: The button appears past the threshold and scrolls the page to the top
  Scenario(
    "The button appears past the threshold and scrolls the page to the top",
    ({ Given, When, Then }: StepView) => {
      let button: HTMLElement;

      Given("the page is scrolled to 100 pixels with a threshold of 300 pixels", () => {
        vi.spyOn(globalThis, "scrollTo").mockImplementation(() => {
          /* JSDOM does not implement scrolling; the spy records the request. */
        });
        setPageScrollY(BELOW_THRESHOLD_SCROLL_Y_PX);
        mountAcrossSteps(<ScrollToTop threshold={300} />);
      });

      Then("the scroll to top button is hidden", () => {
        expect(screen.queryByRole("button", { name: "Scroll to top" })).toBeNull();
      });

      When("the user scrolls the page to 400 pixels", () => {
        setPageScrollY(ABOVE_THRESHOLD_SCROLL_Y_PX);
      });

      Then("the scroll to top button is shown", () => {
        button = screen.getByRole("button", { name: "Scroll to top" });
      });

      When("the user clicks the scroll to top button", () => {
        fireEvent.click(button);
      });

      Then("the page is scrolled to 0 pixels", () => {
        expect(globalThis.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
        vi.restoreAllMocks();
      });
    },
  );
});
