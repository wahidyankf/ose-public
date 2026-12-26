import { afterEach, expect, it, vi } from "vitest";

const THEME = "theme";
const ATTRIBUTE = "data-theme";

afterEach(() => {
  vi.restoreAllMocks();
  globalThis.localStorage.clear();
  globalThis.document.body.replaceChildren();
  globalThis.document.documentElement.removeAttribute(ATTRIBUTE);
});

it("applies the theme before interaction and cycles it even if storage fails", async () => {
  const root = globalThis.document.documentElement;
  const button = globalThis.document.createElement("button");
  const outside = globalThis.document.createElement("button");
  button.dataset.themeToggle = "";
  globalThis.document.body.append(button, outside);
  globalThis.localStorage.clear();
  vi.spyOn(globalThis.Storage.prototype, "getItem").mockImplementationOnce(() => {
    throw new Error("storage denied");
  });

  await vi.importActual<unknown>("#ose-www/theme");
  expect(root.classList.contains("js")).toBe(true);
  expect(root.hasAttribute(ATTRIBUTE)).toBe(false);

  outside.click();
  expect(root.hasAttribute(ATTRIBUTE)).toBe(false);
  globalThis.localStorage.setItem(THEME, "light");
  button.click();
  expect(root.getAttribute(ATTRIBUTE)).toBe("dark");
  expect(globalThis.localStorage.getItem(THEME)).toBe("dark");

  button.click();
  expect(root.hasAttribute(ATTRIBUTE)).toBe(false);
  expect(globalThis.localStorage.getItem(THEME)).toBe("system");
  button.click();
  expect(root.getAttribute(ATTRIBUTE)).toBe("light");
  expect(globalThis.localStorage.getItem(THEME)).toBe("light");

  vi.spyOn(globalThis.Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new Error("storage denied");
  });
  button.click();
  expect(root.getAttribute(ATTRIBUTE)).toBe("dark");
  expect(globalThis.localStorage.getItem(THEME)).toBe("light");
});
