// @vitest-environment jsdom
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "#ui/components/theme-toggle";

describe("ThemeToggle hydration", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light-theme");
  });

  afterEach(() => {
    document.body.innerHTML = "";
    localStorage.clear();
    document.documentElement.classList.remove("light-theme");
  });

  it("matches the server markup on the first client render, then applies the saved theme", async () => {
    localStorage.setItem("theme", "light");
    const serverMarkup = renderToString(<ThemeToggle />);
    expect(serverMarkup).toContain('aria-label="Switch to light theme"');

    const container = document.createElement("div");
    container.innerHTML = serverMarkup;
    document.body.append(container);
    const onRecoverableError = vi.fn<(error: unknown) => void>();

    await act(async () => {
      hydrateRoot(container, <ThemeToggle />, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Switch to dark theme");
    expect(document.documentElement.classList.contains("light-theme")).toBe(true);
  });
});
