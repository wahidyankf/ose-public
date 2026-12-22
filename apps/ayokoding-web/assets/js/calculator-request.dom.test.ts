// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initCalculatorRequests, requestKey } from "./calculator-request";

const noopCallback = (): void => undefined;

// The calculator fragment the form replaces. Its request targets the fragment, so the guard recognises the form's requests.
function mount(): HTMLElement {
  document.body.innerHTML = `<div data-fragment="calculator"><form data-input-form></form></div><div id="other"></div>`;
  const fragment = document.querySelector('[data-fragment="calculator"]');
  if (!(fragment instanceof globalThis.HTMLElement)) {
    throw new TypeError("missing calculator fragment fixture");
  }
  return fragment;
}

// The `configRequest` helper announces one htmx request the way htmx 2 does: cancelable, with its verb, path, parameters, and target.
// The return value is false when a listener cancelled the request.
function configRequest(
  target: Readonly<Pick<Element, "dispatchEvent">> | null,
  gross: string,
  path = "/htmx/calculator?locale=en",
): boolean {
  const event = new CustomEvent("htmx:configRequest", {
    bubbles: true,
    cancelable: true,
    detail: { verb: "get", path, parameters: { tab: ["savings"], gross: [gross] }, target },
  });
  (target ?? document.body).dispatchEvent(event);
  return !event.defaultPrevented;
}

function failed(name: string): void {
  document.body.dispatchEvent(new CustomEvent(name, { bubbles: true }));
}

describe("requestKey", () => {
  it("is the same for the same verb, path, and parameters", () => {
    const parameters = { gross: ["45"] };
    expect(requestKey({ verb: "get", path: "/htmx/calculator", parameters })).toBe(
      requestKey({ verb: "get", path: "/htmx/calculator", parameters: { gross: ["45"] } }),
    );
  });

  it("differs when a parameter differs", () => {
    expect(requestKey({ verb: "get", path: "/p", parameters: { gross: ["4"] } })).not.toBe(
      requestKey({ verb: "get", path: "/p", parameters: { gross: ["45"] } }),
    );
  });

  it("is null when the request carries no path", () => {
    expect(requestKey({ verb: "get", parameters: {} })).toBeNull();
  });
});

describe("one results request per calculator edit", () => {
  let dispose: () => void = noopCallback;
  let fragment: HTMLElement;

  beforeEach(() => {
    fragment = mount();
    dispose = initCalculatorRequests(document);
  });

  afterEach(() => {
    dispose();
    document.body.innerHTML = "";
  });

  it("sends the first request for a set of parameters", () => {
    expect(configRequest(fragment, "45")).toBe(true);
  });

  it("drops a request identical to the one just sent, as the pause, the blur, and Enter do for one edit", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    expect(configRequest(fragment, "45")).toBe(false);
  });

  it("sends a request whose parameters changed", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    expect(configRequest(fragment, "450")).toBe(true);
  });

  it("sends a repeat of earlier parameters once another request came between", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    expect(configRequest(fragment, "450")).toBe(true);
    expect(configRequest(fragment, "45")).toBe(true);
  });

  it("sends an identical request again after the last one failed to respond", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    failed("htmx:responseError");
    expect(configRequest(fragment, "45")).toBe(true);
  });

  it("sends an identical request again after the last one could not be sent", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    failed("htmx:sendError");
    expect(configRequest(fragment, "45")).toBe(true);
  });

  it("sends an identical request again after the last swap failed", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    failed("htmx:swapError");
    expect(configRequest(fragment, "45")).toBe(true);
  });

  it("leaves requests whose target is not the calculator fragment alone", () => {
    const other = document.querySelector("#other");
    expect(configRequest(other, "45")).toBe(true);
    expect(configRequest(other, "45")).toBe(true);
  });

  it("leaves a request with no target element alone", () => {
    expect(configRequest(null, "45")).toBe(true);
    expect(configRequest(null, "45")).toBe(true);
  });

  it("leaves a request whose path is missing alone", () => {
    const event = new CustomEvent("htmx:configRequest", {
      bubbles: true,
      cancelable: true,
      detail: { verb: "get", parameters: {}, target: fragment },
    });
    fragment.dispatchEvent(event);
    fragment.dispatchEvent(
      new CustomEvent("htmx:configRequest", {
        bubbles: true,
        cancelable: true,
        detail: { verb: "get", parameters: {}, target: fragment },
      }),
    );
    expect(event.defaultPrevented).toBe(false);
  });

  it("leaves an event that carries no request details alone", () => {
    const event = new Event("htmx:configRequest", { bubbles: true, cancelable: true });
    fragment.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("ignores malformed request details without forgetting the preceding calculator request", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    for (const detail of [null, "unrelated", {}]) {
      const event = new CustomEvent("htmx:configRequest", { bubbles: true, cancelable: true, detail });
      fragment.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(configRequest(fragment, "45")).toBe(false);
  });

  it("compares the calculator's own requests after the fragment is replaced", () => {
    expect(configRequest(fragment, "45")).toBe(true);
    const replaced = mount();
    expect(configRequest(replaced, "45")).toBe(false);
  });
});

describe("initCalculatorRequests cleanup", () => {
  it("stops dropping requests once disposed", () => {
    const fragment = mount();
    const dispose = initCalculatorRequests(document);
    expect(configRequest(fragment, "45")).toBe(true);
    dispose();
    expect(configRequest(fragment, "45")).toBe(true);
  });
});
