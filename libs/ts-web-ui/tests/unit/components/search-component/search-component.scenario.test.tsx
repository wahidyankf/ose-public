import type { JSX } from "react/jsx-runtime";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { SearchComponent } from "#ui/components/search-component";

function Search({ onUrlUpdate }: Readonly<{ onUrlUpdate: (term: string) => void }>): JSX.Element {
  const [term, setTerm] = useState("");
  return (
    <SearchComponent searchTerm={term} setSearchTerm={setTerm} updateURL={onUrlUpdate} placeholder="Search posts" />
  );
}

describe("SearchComponent scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/search-component/search-component.feature: Typing updates the term and URL; Clear search empties both
  it("updates the term and the URL on typing, and empties both on Clear search", () => {
    const updateURL = vi.fn<NonNullable<Parameters<typeof Search>[0]["onUrlUpdate"]>>();
    render(<Search onUrlUpdate={updateURL} />);
    const input = screen.getByPlaceholderText("Search posts");
    if (!(input instanceof HTMLInputElement)) {
      throw new TypeError("search input fixture has unexpected type");
    }
    expect(input.value).toBe("");

    fireEvent.change(input, { target: { value: "salt" } });

    expect(input.value).toBe("salt");
    expect(updateURL).toHaveBeenLastCalledWith("salt");

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(input.value).toBe("");
    expect(updateURL).toHaveBeenLastCalledWith("");
  });
});
