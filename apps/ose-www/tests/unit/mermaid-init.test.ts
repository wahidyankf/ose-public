import { afterEach, beforeEach, expect, it, vi } from "vitest";

const SELECTOR = "pre code.mermaid, code.mermaid, pre.mermaid";
const ALERT = '[role="alert"]';

beforeEach(() => {
  vi.resetModules();
  globalThis.document.body.replaceChildren();
});

afterEach(() => {
  vi.unstubAllGlobals();
  globalThis.document.body.replaceChildren();
});

// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A diagram rendering failure is reported
it("reports a rejected renderer promise in an alert and does not throw", async () => {
  const initialize = vi.fn<() => void>();
  const run = vi.fn<() => Promise<void>>().mockRejectedValue(new Error("invalid diagram"));
  vi.stubGlobal("mermaid", { initialize, run });

  await expect(import("#ose-www/mermaid-init")).resolves.toBeDefined();

  expect(initialize).toHaveBeenCalledWith({ startOnLoad: false, securityLevel: "strict" });
  expect(run).toHaveBeenCalledWith({ querySelector: SELECTOR });
  expect(globalThis.document.querySelector(ALERT)?.textContent).toBe("Mermaid diagram rendering failed.");
});

// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A missing diagram renderer leaves the page usable
it("leaves existing controls usable when the renderer is missing", async () => {
  expect(Reflect.has(globalThis, "mermaid")).toBe(false);
  const button = globalThis.document.createElement("button");
  const click = vi.fn<() => void>();
  button.addEventListener("click", click);
  globalThis.document.body.append(button);

  await expect(import("#ose-www/mermaid-init")).resolves.toBeDefined();
  button.click();

  expect(click).toHaveBeenCalledOnce();
  expect(globalThis.document.body.firstElementChild).toBe(button);
  expect(globalThis.document.querySelector(ALERT)).toBeNull();
});

// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A page without diagrams remains usable
it("initializes a renderer on a page without diagrams without replacing its controls", async () => {
  const run = vi.fn<() => Promise<void>>().mockResolvedValue();
  const initialize = vi.fn<() => void>();
  vi.stubGlobal("mermaid", { initialize, run });
  const button = globalThis.document.createElement("button");
  const click = vi.fn<() => void>();
  button.addEventListener("click", click);
  globalThis.document.body.append(button);
  expect(globalThis.document.querySelector(SELECTOR)).toBeNull();

  await expect(import("#ose-www/mermaid-init")).resolves.toBeDefined();
  button.click();

  expect(run).toHaveBeenCalledWith({ querySelector: SELECTOR });
  expect(initialize).toHaveBeenCalledOnce();
  expect(click).toHaveBeenCalledOnce();
  expect(globalThis.document.body.firstElementChild).toBe(button);
  expect(globalThis.document.querySelector(ALERT)).toBeNull();
});

it("rejects a truthy renderer that does not implement both required methods", async () => {
  vi.stubGlobal("mermaid", { initialize: vi.fn<() => void>() });
  await expect(import("#ose-www/mermaid-init")).rejects.toThrow("Mermaid must provide initialize and run methods");
});
