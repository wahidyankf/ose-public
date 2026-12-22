import { describe, expect, it } from "vitest";
import { optionalFixtureChoice, requireFixtureChoice } from "#ui/utils/fixture-choice";

const choices = ["teal", "sage"] as const;
const inputName = "fixture hue";

describe("required fixture choices", () => {
  it.each(choices)("preserves the exact supported value %s", (value) => {
    expect(requireFixtureChoice(choices, value, inputName)).toBe(value);
  });

  it.each([undefined, null, "", "unsupported", "TEAL"])("rejects an unsupported value %s", (value) => {
    expect(() => requireFixtureChoice(choices, value, inputName)).toThrow(
      new TypeError(`Unsupported ${inputName}: ${String(value)}`),
    );
  });
});

describe("optional fixture choices", () => {
  it("preserves an absent query parameter", () => {
    expect(optionalFixtureChoice(choices, null, inputName)).toBeNull();
  });

  it.each(choices)("validates and preserves the supplied choice %s", (value) => {
    expect(optionalFixtureChoice(choices, value, inputName)).toBe(value);
  });

  it("rejects an unknown supplied choice", () => {
    expect(() => optionalFixtureChoice(choices, "unsupported", inputName)).toThrow(
      new TypeError(`Unsupported ${inputName}: unsupported`),
    );
  });
});
