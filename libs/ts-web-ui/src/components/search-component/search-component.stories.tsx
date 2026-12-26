import type { JSX } from "react/jsx-runtime";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { SearchComponent } from "./search-component";
import { SearchPrefilledTerm } from "./search-prefilled-term";

const SEARCH_QUERY_PREFIX = "Searching for: ";

const meta: Meta<typeof SearchComponent> = {
  title: "Composites/SearchComponent",
  component: SearchComponent,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof SearchComponent>;

function SearchWrapper({ placeholder = "Search..." }: Readonly<{ placeholder?: string }>): JSX.Element {
  const [searchTerm, setSearchTerm] = useState("");
  return (
    <div className="w-80">
      <SearchComponent
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        updateURL={() => {
          // The story keeps local search state and has no URL state to update.
        }}
        placeholder={placeholder}
      />
      {searchTerm && (
        <p className="mt-2 text-sm text-muted-foreground">
          {SEARCH_QUERY_PREFIX}
          <strong>{searchTerm}</strong>
        </p>
      )}
    </div>
  );
}

export const Default: Story = {
  render: () => <SearchWrapper placeholder="Search..." />,
};

export const WithPrefilledTerm: Story = {
  name: "With Pre-filled Term",
  render: () => <SearchPrefilledTerm />,
};

export const CustomPlaceholder: Story = {
  name: "Custom Placeholder",
  render: () => <SearchWrapper placeholder="Search articles, topics, tags..." />,
};
