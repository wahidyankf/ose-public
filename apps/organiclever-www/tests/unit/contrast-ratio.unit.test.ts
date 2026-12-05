import { describe, expect, it } from "vitest";

import { contrastRatio } from "@/features/home/core/accessibility-style";

describe("contrastRatio", () => {
  it("returns the maximum ratio for black on white, covering the low-end channel path", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  });

  it("throws for a colour that is not a six-digit hex value", () => {
    expect(() => contrastRatio("not-a-colour", "#ffffff")).toThrow(/six-digit hex/);
  });
});
