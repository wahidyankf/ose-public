/// <reference types="@testing-library/jest-dom" />
import { expect, vi } from "vitest";

const { default: _default, ...matchers } = await import("@testing-library/jest-dom/matchers");

expect.extend(matchers);

// IntersectionObserver is not available in jsdom — must use class syntax (arrow fn can't be `new`ed)
class IntersectionObserverMock {
  public observe = vi.fn<(...targets: readonly unknown[]) => void>();
  public unobserve = vi.fn<(...targets: readonly unknown[]) => void>();
  public disconnect = vi.fn<() => void>();
}
vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
