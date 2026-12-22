// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "#ui/components/theme-toggle";

describe("ThemeToggle with blocked storage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove("light-theme");
  });

  it("starts in the dark theme when the browser blocks storage reads", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    render(<ThemeToggle />);
    expect(document.documentElement.classList.contains("light-theme")).toBe(false);
  });
});
