import { expect } from "@playwright/test";

// Assert that scenario state was recorded while preserving Playwright's assertion message.
export function expectDefined<T>(value: T, message: string): asserts value is Exclude<T, undefined> {
  expect(value, message).toBeDefined();
}

// Assert the native non-null matcher while retaining undefined as an accepted value.
export function expectNotNull<T>(value: T, message: string): asserts value is Exclude<T, null> {
  expect(value, message).not.toBeNull();
}
