import type { JSX } from "react/jsx-runtime";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { useState } from "react";
import { expect, vi } from "vitest";
import { SearchComponent } from "#ui/components/search-component";

function Search({ onUrlUpdate }: Readonly<{ onUrlUpdate: (term: string) => void }>): JSX.Element {
  const [term, setTerm] = useState("");
  return (
    <SearchComponent searchTerm={term} setSearchTerm={setTerm} updateURL={onUrlUpdate} placeholder="Search posts" />
  );
}

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/search-component/search-component.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/search-component/search-component.feature: Typing updates the term and URL; Clear search empties both
  Scenario("Typing updates the term and URL; Clear search empties both", ({ Given, When, Then }: StepView) => {
    const updateURL = vi.fn<NonNullable<Parameters<typeof Search>[0]["onUrlUpdate"]>>();
    let input: HTMLInputElement;

    Given("the search box is empty", () => {
      mountAcrossSteps(<Search onUrlUpdate={updateURL} />);
      const field = screen.getByPlaceholderText("Search posts");
      if (!(field instanceof HTMLInputElement)) {
        throw new TypeError("search input fixture has unexpected type");
      }
      input = field;
      expect(input.value).toBe("");
    });

    When('the user types "salt" into the search box', () => {
      fireEvent.change(input, { target: { value: "salt" } });
    });

    Then('the search term is "salt" and the page URL has the query "q" set to "salt"', () => {
      expect(input.value).toBe("salt");
      expect(updateURL).toHaveBeenLastCalledWith("salt");
    });

    When("the user clicks Clear search", () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    });

    Then('the search term is empty and the page URL has no query "q"', () => {
      expect(input.value).toBe("");
      expect(updateURL).toHaveBeenLastCalledWith("");
    });
  });
});
