import { expect } from "vitest";

// The stub observer does nothing: JSDOM has no layout geometry, and the stub keeps no observations or resources.
const noopObserverMethod = (): void => {
  /* JSDOM has no layout geometry to observe. */
};

// ResizeObserver polyfill required by cmdk and other components that use it in jsdom
if (typeof ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    public observe = noopObserverMethod;
    public unobserve = noopObserverMethod;
    public disconnect = noopObserverMethod;
  };
}

// The scrollIntoView polyfill is required by cmdk in JSDOM.
if (typeof globalThis.Element.prototype.scrollIntoView !== "function") {
  globalThis.Element.prototype.scrollIntoView = () => {
    /* JSDOM does not provide layout scrolling. */
  };
}

// Manually register vitest-axe's toHaveNoViolations matcher
// because vitest-axe@0.1.0 targets Vi.Assertion (deprecated in vitest 3.x)
expect.extend({
  toHaveNoViolations(
    received: Readonly<{
      violations: readonly Readonly<{ id: string; description: string; nodes: readonly unknown[] }>[];
    }>,
  ) {
    const { violations } = received;
    const pass = violations.length === 0;
    return {
      pass,
      message: () =>
        pass
          ? "Expected accessibility violations but found none"
          : `Expected no accessibility violations but found ${violations.length}:\n${violations.map((v) => `  - ${v.id}: ${v.description} (${v.nodes.length} node(s))`).join("\n")}`,
      actual: violations,
    };
  },
});
