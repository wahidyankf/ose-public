import { expect } from "@playwright/test";

// Assert that scenario state was recorded while preserving Playwright's assertion message.
export function expectDefined<T>(value: T, message: string): asserts value is Exclude<T, undefined> {
  expect(value, message).toBeDefined();
}
