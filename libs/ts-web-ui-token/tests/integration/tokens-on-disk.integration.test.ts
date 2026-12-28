import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";

import { colorTokens, radius, spacing, typography } from "@open-sharia-enterprise/ts-web-ui-token";

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
  ScenarioOutline: (
    description: string,
    callback: Parameters<FeatureContext["ScenarioOutline"]>[1],
  ) => ReturnType<FeatureContext["ScenarioOutline"]>;
}>;
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

const PACKAGE_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const HUES = ["terracotta", "honey", "sage", "teal", "sky", "plum"];
const SPACING_STEPS = ["1", "2", "3", "4", "5", "6", "8", "10", "12", "16"];
const SPACING_DIVISOR = 4;
const TYPOGRAPHY_SIZE = 8;
const DARK_VARIANT = '@custom-variant dark (&:is([data-theme="dark"] *), &:is(.dark *));';

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature"),
);

// Read a stylesheet from the package's src directory on disk.
function readStylesheet(name: string): string {
  return readFileSync(path.join(PACKAGE_ROOT, "src", name), "utf8");
}

// Read the package manifest and return its declared main entry.
function packageMain(): string {
  const manifest: unknown = JSON.parse(readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8"));
  if (typeof manifest !== "object" || manifest === null || !("main" in manifest) || typeof manifest.main !== "string") {
    throw new TypeError("Package manifest must declare a main entry");
  }
  return manifest.main;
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

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The package exports every structural token module
  Scenario("The package exports every structural token module", ({ Given, When, Then, And }: StepView) => {
    let main = "";
    let entry: object = {};

    Given("the ts-web-ui-token package", () => {
      main = packageMain();
    });

    When('I import from "@open-sharia-enterprise/ts-web-ui-token"', async () => {
      const imported: unknown = await import(path.join(PACKAGE_ROOT, main));
      if (typeof imported !== "object" || imported === null) {
        throw new TypeError("Package entry must export an object");
      }
      entry = imported;
    });

    Then('"colorTokens" should be exported', () => {
      expect(Reflect.get(entry, "colorTokens")).toBeDefined();
    });

    And('"radius" should be exported', () => {
      expect(Reflect.get(entry, "radius")).toBeDefined();
    });

    And('"spacing" should be exported', () => {
      expect(Reflect.get(entry, "spacing")).toBeDefined();
    });

    And('"typography" should be exported', () => {
      expect(Reflect.get(entry, "typography")).toBeDefined();
    });
  });

  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Importing tokens.css defines the structural radius, neutral, muted, and destructive tokens
  Scenario(
    "Importing tokens.css defines the structural radius, neutral, muted, and destructive tokens",
    ({ Given, When, Then, And }: StepView) => {
      let tokensCss = "";

      Given("the ts-web-ui-token package", () => {
        packageMain();
      });

      When("I import tokens.css", () => {
        tokensCss = readStylesheet("tokens.css");
      });

      Then('tokens.css should define "--radius"', () => {
        expect(declares(tokensCss, "--radius")).toBe(true);
      });

      And('tokens.css should define "--color-background"', () => {
        expect(declares(tokensCss, "--color-background")).toBe(true);
      });

      And('tokens.css should define "--color-muted"', () => {
        expect(declares(tokensCss, "--color-muted")).toBe(true);
      });

      And('tokens.css should define "--color-destructive"', () => {
        expect(declares(tokensCss, "--color-destructive")).toBe(true);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The dark class or data-theme dark switches the neutral palette
  Scenario("The dark class or data-theme dark switches the neutral palette", ({ Given, When, Then, And }: StepView) => {
    let tokensCss = "";

    Given("the ts-web-ui-token package", () => {
      packageMain();
    });

    When("I import tokens.css", () => {
      tokensCss = readStylesheet("tokens.css");
    });

    Then("tokens.css should declare a dark variant for the dark class and data-theme dark", () => {
      expect(tokensCss).toContain(DARK_VARIANT);
    });

    And('the dark palette should redefine "--color-background" with a different value', () => {
      const darkStart = tokensCss.indexOf(".dark {");
      expect(darkStart).toBeGreaterThanOrEqual(0);
      const lightValue = declaredValue(tokensCss, "--color-background");
      const darkValue = declaredValue(tokensCss, "--color-background", darkStart);
      expect(darkValue).toBeDefined();
      expect(darkValue).not.toBe(lightValue);
    });
  });

  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Importing organiclever.css activates the warm palette
  Scenario("Importing organiclever.css activates the warm palette", ({ Given, When, Then, And }: StepView) => {
    let organicleverCss = "";

    Given("the ts-web-ui-token package", () => {
      packageMain();
    });

    When("I import organiclever.css", () => {
      organicleverCss = readStylesheet("organiclever.css");
    });

    Then("organiclever.css should define six hues in three tints", () => {
      for (const hue of HUES) {
        expect(declares(organicleverCss, `--hue-${hue}`)).toBe(true);
        expect(declares(organicleverCss, `--hue-${hue}-ink`)).toBe(true);
        expect(declares(organicleverCss, `--hue-${hue}-wash`)).toBe(true);
      }
    });

    And("organiclever.css should define a warm neutral scale", () => {
      for (const step of ["--warm-0", "--warm-100", "--warm-200"]) {
        expect(declares(organicleverCss, step)).toBe(true);
      }
    });

    And("organiclever.css should set the primary colour to the sage hue", () => {
      expect(declaredValue(organicleverCss, "--color-primary")).toBe("var(--hue-sage)");
    });
  });

  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: Each colorTokens name is a custom property defined by tokens.css
  Scenario("Each colorTokens name is a custom property defined by tokens.css", ({ Given, When, Then }: StepView) => {
    let tokensCss = "";
    let names: string[] = [];

    Given("the ts-web-ui-token package", () => {
      packageMain();
    });

    When("I compare colorTokens with tokens.css", () => {
      tokensCss = readStylesheet("tokens.css");
      names = Object.values(colorTokens);
    });

    Then("every colorTokens name should be defined as a custom property in tokens.css", () => {
      for (const name of names) {
        expect(declares(tokensCss, name)).toBe(true);
      }
    });
  });

  // @scenario specs/libs/ts-web-ui-token/behaviours/tokens/tokens-export.feature: The radius, spacing, and typography values match the documented scales
  Scenario(
    "The radius, spacing, and typography values match the documented scales",
    ({ Given, When, Then }: StepView) => {
      let tokensCss = "";

      Given("the ts-web-ui-token package", () => {
        packageMain();
      });

      When("I compare the radius, spacing, and typography values with the documented scales", () => {
        tokensCss = readStylesheet("tokens.css");
      });

      Then("every value should match its documented scale", () => {
        expect(radius.DEFAULT).toBe("0.5rem");
        expect(declaredValue(tokensCss, "--radius")).toBe("0.5rem");
        for (const step of SPACING_STEPS) {
          expect(Reflect.get(spacing, step)).toBe(`${Number(step) / SPACING_DIVISOR}rem`);
        }
        expect(Object.keys(typography)).toHaveLength(TYPOGRAPHY_SIZE);
      });
    },
  );
});
