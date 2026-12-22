export type { Assertion } from "vitest";

declare module "vitest" {
  interface Assertion<T = unknown> {
    toHaveNoViolations: () => void;
  }
  interface AsymmetricMatchersContaining {
    toHaveNoViolations: () => void;
  }
}
