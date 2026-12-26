import type { Meta, StoryObj } from "@storybook/react-vite";
import { Calculator, Calendar, CreditCard, Settings, Smile, User } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "./command";

const CALENDAR_LABEL = "Calendar";
const SEARCH_EMOJI_LABEL = "Search Emoji";
const CALCULATOR_LABEL = "Calculator";
const PROFILE_LABEL = "Profile";
const PROFILE_SHORTCUT_KEY = "P";
const BILLING_LABEL = "Billing";
const BILLING_SHORTCUT_KEY = "B";
const SETTINGS_LABEL = "Settings";
const SETTINGS_SHORTCUT_KEY = "S";
const EMPTY_RESULTS_MESSAGE = "No results found.";

const meta: Meta<typeof Command> = {
  title: "Primitives/Command",
  component: Command,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Command>;

export const Default: Story = {
  render: () => {
    const calendarItem = (
      <CommandItem>
        <Calendar className="mr-2 h-4 w-4" />
        <span>{CALENDAR_LABEL}</span>
      </CommandItem>
    );
    const emojiItem = (
      <CommandItem>
        <Smile className="mr-2 h-4 w-4" />
        <span>{SEARCH_EMOJI_LABEL}</span>
      </CommandItem>
    );
    const calculatorItem = (
      <CommandItem>
        <Calculator className="mr-2 h-4 w-4" />
        <span>{CALCULATOR_LABEL}</span>
      </CommandItem>
    );
    const profileItem = (
      <CommandItem>
        <User className="mr-2 h-4 w-4" />
        <span>{PROFILE_LABEL}</span>
        <CommandShortcut>{PROFILE_SHORTCUT_KEY}</CommandShortcut>
      </CommandItem>
    );
    const billingItem = (
      <CommandItem>
        <CreditCard className="mr-2 h-4 w-4" />
        <span>{BILLING_LABEL}</span>
        <CommandShortcut>{BILLING_SHORTCUT_KEY}</CommandShortcut>
      </CommandItem>
    );
    const settingsItem = (
      <CommandItem>
        <Settings className="mr-2 h-4 w-4" />
        <span>{SETTINGS_LABEL}</span>
        <CommandShortcut>{SETTINGS_SHORTCUT_KEY}</CommandShortcut>
      </CommandItem>
    );
    const suggestionsGroup = (
      <CommandGroup heading="Suggestions">
        {calendarItem}
        {emojiItem}
        {calculatorItem}
      </CommandGroup>
    );
    const settingsGroup = (
      <CommandGroup heading="Settings">
        {profileItem}
        {billingItem}
        {settingsItem}
      </CommandGroup>
    );
    const commandList = (
      <CommandList>
        <CommandEmpty>{EMPTY_RESULTS_MESSAGE}</CommandEmpty>
        {suggestionsGroup}
        <CommandSeparator />
        {settingsGroup}
      </CommandList>
    );
    return (
      <Command className="rounded-lg border shadow-md">
        <CommandInput placeholder="Type a command or search..." />
        {commandList}
      </Command>
    );
  },
};

export const Empty: Story = {
  render: () => (
    <Command className="rounded-lg border shadow-md">
      <CommandInput placeholder="Search..." defaultValue="xyz" />
      <CommandList>
        <CommandEmpty>{EMPTY_RESULTS_MESSAGE}</CommandEmpty>
      </CommandList>
    </Command>
  ),
};
