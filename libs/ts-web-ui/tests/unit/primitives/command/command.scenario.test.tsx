import type { JSX } from "react/jsx-runtime";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "#ui/primitives/command";

const EMPTY_COMMAND_MESSAGE = "No matching commands";

const noopChoose = (): void => {
  /* Filtering scenarios need no command action. */
};

function Palette({
  onChoose = noopChoose,
}: Readonly<{
  onChoose?: (item: string) => void;
}>): JSX.Element {
  return (
    <Command>
      <CommandInput placeholder="Type a command..." />
      <CommandList>
        <CommandEmpty>{EMPTY_COMMAND_MESSAGE}</CommandEmpty>
        {["Home", "Settings", "Sign out"].map((item) => (
          <CommandItem
            key={item}
            value={item}
            onSelect={() => {
              onChoose(item);
            }}
          >
            {item}
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/command/command.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/command/command.feature: A command palette filters items as the user types and runs the chosen item
  Scenario(
    "A command palette filters items as the user types and runs the chosen item",
    ({ Given, When, Then }: StepView) => {
      const chosen: string[] = [];

      Given('a command palette lists the items "Home", "Settings", and "Sign out"', () => {
        mountAcrossSteps(
          <Palette
            onChoose={(item) => {
              chosen.push(item);
            }}
          />,
        );
      });

      When('the user types "set" into the command palette', () => {
        fireEvent.change(screen.getByPlaceholderText("Type a command..."), { target: { value: "set" } });
      });

      Then('only the item "Settings" is listed', () => {
        expect(screen.queryByRole("option", { name: "Home" })).toBeNull();
        expect(screen.getByRole("option", { name: "Settings" })).toBeTruthy();
        expect(screen.queryByRole("option", { name: "Sign out" })).toBeNull();
      });

      When('the user chooses the item "Settings"', () => {
        fireEvent.click(screen.getByRole("option", { name: "Settings" }));
      });

      Then('the chosen item is "Settings"', () => {
        expect(chosen).toEqual(["Settings"]);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/command/command.feature: A command palette shows its empty message when nothing matches
  Scenario("A command palette shows its empty message when nothing matches", ({ Given, When, Then }: StepView) => {
    Given('a command palette lists the items "Home", "Settings", and "Sign out"', () => {
      mountAcrossSteps(<Palette />);
    });

    When('the user types "zzz" into the command palette', () => {
      fireEvent.change(screen.getByPlaceholderText("Type a command..."), { target: { value: "zzz" } });
    });

    Then('the empty message "No matching commands" is shown', () => {
      expect(screen.getByText("No matching commands")).toBeTruthy();
    });
  });
});
