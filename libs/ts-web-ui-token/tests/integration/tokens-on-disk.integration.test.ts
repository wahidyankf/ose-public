// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The package exports every structural token module
// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Importing tokens.css defines the structural radius, neutral, muted, and destructive tokens
// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The dark class or data-theme dark switches the neutral palette
// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Importing organiclever.css activates the warm palette
// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Each colorTokens name is a custom property defined by tokens.css
// @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The radius, spacing, and typography values match the documented scales
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { colorTokens, radius, spacing, typography } from "@open-sharia-enterprise/ts-web-ui-token";

const PACKAGE_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const HUES = ["terracotta", "honey", "sage", "teal", "sky", "plum"];
const SPACING_STEPS = ["1", "2", "3", "4", "5", "6", "8", "10", "12", "16"];
const SPACING_DIVISOR = 4;
const TYPOGRAPHY_SIZE = 8;
const DARK_VARIANT = '@custom-variant dark (&:is([data-theme="dark"] *), &:is(.dark *));';

// Read a stylesheet from the package's src directory on disk.
function readStylesheet(name: string): string {
  return readFileSync(path.join(PACKAGE_ROOT, "src", name), "utf8");
}

function escapeRegExp(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}

function declares(css: string, name: string): boolean {
  return new RegExp(`^\\s*${escapeRegExp(name)}:`, "mu").test(css);
}

function declaredValue(css: string, name: string, from = 0): string | undefined {
  const match = new RegExp(`^\\s*${escapeRegExp(name)}:\\s*([^;]+);`, "mu").exec(css.slice(from));
  return match?.[1].trim();
}

const tokensCss = readStylesheet("tokens.css");

describe("tokens.css and the package entry, read from disk", () => {
  it("The package exports every structural token module", async () => {
    const manifest: unknown = JSON.parse(readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8"));
    if (
      typeof manifest !== "object" ||
      manifest === null ||
      !("main" in manifest) ||
      typeof manifest.main !== "string"
    ) {
      throw new TypeError("Package manifest must declare a main entry");
    }
    const entry: unknown = await import(path.join(PACKAGE_ROOT, manifest.main));
    if (typeof entry !== "object" || entry === null) {
      throw new TypeError("Package entry must export an object");
    }
    expect(Reflect.get(entry, "colorTokens")).toBeDefined();
    expect(Reflect.get(entry, "radius")).toBeDefined();
    expect(Reflect.get(entry, "spacing")).toBeDefined();
    expect(Reflect.get(entry, "typography")).toBeDefined();
  });

  it("Importing tokens.css defines the structural radius, neutral, muted, and destructive tokens", () => {
    expect(declares(tokensCss, "--radius")).toBe(true);
    expect(declares(tokensCss, "--color-background")).toBe(true);
    expect(declares(tokensCss, "--color-muted")).toBe(true);
    expect(declares(tokensCss, "--color-destructive")).toBe(true);
  });

  it("The dark class or data-theme dark switches the neutral palette", () => {
    expect(tokensCss).toContain(DARK_VARIANT);
    const darkStart = tokensCss.indexOf(".dark {");
    expect(darkStart).toBeGreaterThanOrEqual(0);
    const lightValue = declaredValue(tokensCss, "--color-background");
    const darkValue = declaredValue(tokensCss, "--color-background", darkStart);
    expect(darkValue).toBeDefined();
    expect(darkValue).not.toBe(lightValue);
  });

  it("Importing organiclever.css activates the warm palette", () => {
    const organicleverCss = readStylesheet("organiclever.css");
    for (const hue of HUES) {
      expect(declares(organicleverCss, `--hue-${hue}`)).toBe(true);
      expect(declares(organicleverCss, `--hue-${hue}-ink`)).toBe(true);
      expect(declares(organicleverCss, `--hue-${hue}-wash`)).toBe(true);
    }
    for (const step of ["--warm-0", "--warm-100", "--warm-200"]) {
      expect(declares(organicleverCss, step)).toBe(true);
    }
    expect(declaredValue(organicleverCss, "--color-primary")).toBe("var(--hue-sage)");
  });

  it("Each colorTokens name is a custom property defined by tokens.css", () => {
    for (const name of Object.values(colorTokens)) {
      expect(declares(tokensCss, name)).toBe(true);
    }
  });

  it("The radius, spacing, and typography values match the documented scales", () => {
    expect(radius.DEFAULT).toBe("0.5rem");
    expect(declaredValue(tokensCss, "--radius")).toBe("0.5rem");
    for (const step of SPACING_STEPS) {
      expect(Reflect.get(spacing, step)).toBe(`${Number(step) / SPACING_DIVISOR}rem`);
    }
    expect(Object.keys(typography)).toHaveLength(TYPOGRAPHY_SIZE);
  });
});
