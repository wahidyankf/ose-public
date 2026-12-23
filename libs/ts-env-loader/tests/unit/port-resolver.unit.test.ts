/**
 * Step definitions for ts-env-loader's runtime port resolution feature.
 *
 * Covers: specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature
 *
 * Every scenario drives `resolvePort()` with an isolated `env` record (a plain object, never the
 * real `process.env`) so the suite cannot be perturbed by, or perturb, this process's environment.
 */
import { loadFeatureFromText, describeFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import { resolvePort } from "@open-sharia-enterprise/ts-env-loader";
import portFeatureText from "@specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature?raw";
import numericFeatureText from "@specs/libs/ts-env-loader/behaviours/port-resolver/numeric-flag.feature?raw";

const DEFAULT_TEST_PORT = 3100;
const NUMERIC_FLAG_PORT = 5000;
const INVALID_FALLBACK_PORT = 70_000;

type EnvRecord = NonNullable<Parameters<typeof resolvePort>[0]["env"]>;
type Step = (name: string, callback: () => void) => void;
interface StepFunctions {
  readonly Given: Step;
  readonly And: Step;
  readonly When: Step;
  readonly Then: Step;
}
interface FeatureFunctions {
  readonly Scenario: (name: string, define: (steps: StepFunctions) => void) => void;
  readonly ScenarioOutline: (
    name: string,
    define: (steps: StepFunctions, examples: Readonly<Record<string, unknown>>) => void,
  ) => void;
}

function parseFeatureText(value: unknown): ReturnType<typeof loadFeatureFromText> {
  if (typeof value !== "string") {
    throw new TypeError("Feature text must be a string");
  }
  return loadFeatureFromText(value);
}

function exampleText(value: unknown): string {
  if (value === undefined || value === null) {
    return "";
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }
  throw new TypeError("Expected a primitive Gherkin example value");
}

const feature = parseFeatureText(portFeatureText);
const numericFeature = parseFeatureText(numericFeatureText);

// The numeric flag scenario lives in its own feature because it is exempt at e2e: the e2e binding
// loads only port-resolver.feature, and a scenario with no Scenario() call there would fail the run.
describeFeature(numericFeature, ({ Scenario }: FeatureFunctions) => {
  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/numeric-flag.feature: A numeric flag value such as 5000 is accepted like the string "5000"
  Scenario(
    'A numeric flag value such as 5000 is accepted like the string "5000"',
    ({ Given, And, When, Then }: StepFunctions) => {
      let env: EnvRecord = {};
      let envVar = "";
      let fallback = 0;
      let resolved = 0;

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        envVar = "OSE_WWW_PORT";
        fallback = DEFAULT_TEST_PORT;
      });

      And('the environment does not set "OSE_WWW_PORT"', () => {
        env = {};
      });

      When('the port resolves with a numeric "--port" flag of 5000', () => {
        resolved = resolvePort({ flag: NUMERIC_FLAG_PORT, envVar, fallback, env });
      });

      Then("the resolved port is 5000", () => {
        expect(resolved).toBe(NUMERIC_FLAG_PORT);
      });
    },
  );
});

describeFeature(feature, ({ Scenario, ScenarioOutline }: FeatureFunctions) => {
  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A port resolves from the highest source that supplies one
  ScenarioOutline(
    "A port resolves from the highest source that supplies one",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);
      const expected = Number(examples.expected);

      let env: EnvRecord = {};
      let envVar = "";
      let fallback = 0;
      let resolved = 0;

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        envVar = "OSE_WWW_PORT";
        fallback = DEFAULT_TEST_PORT;
      });

      // Vitest-Cucumber matches against the outline's un-substituted step text, so the expressions
      // must match the raw placeholders as well as their substituted values.
      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        env = { OSE_WWW_PORT: envValue };
      });

      When('the port resolves with a "--port" flag of {string}', () => {
        resolved = resolvePort({ flag: flagValue, envVar, fallback, env });
      });

      Then("the resolved port is {any}", () => {
        expect(resolved).toBe(expected);
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A bare PORT variable never moves the listener
  Scenario("A bare PORT variable never moves the listener", ({ Given, And, When, Then }: StepFunctions) => {
    let env: EnvRecord = {};
    let envVar = "";
    let fallback = 0;
    let resolved = 0;

    Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
      envVar = "OSE_WWW_PORT";
      fallback = DEFAULT_TEST_PORT;
    });

    And('the environment sets "PORT" to "4000"', () => {
      env = { PORT: "4000" };
    });

    And('the environment does not set "OSE_WWW_PORT"', () => {
      expect(env.OSE_WWW_PORT).toBeUndefined();
    });

    When('the port resolves with no "--port" flag', () => {
      resolved = resolvePort({ envVar, fallback, env });
    });

    // A bare PORT is Next.js's own knob; this repo deliberately does NOT honour it as a port
    // source, so that one exported PORT cannot silently retarget every app at once.
    Then("the resolved port is 3100", () => {
      expect(resolved).toBe(DEFAULT_TEST_PORT);
    });
  });

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A blank value at a tier falls through to the next tier
  ScenarioOutline(
    "A blank value at a tier falls through to the next tier",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);
      const expected = Number(examples.expected);

      let env: EnvRecord = {};
      let envVar = "";
      let fallback = 0;
      let resolved = 0;

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        envVar = "OSE_WWW_PORT";
        fallback = DEFAULT_TEST_PORT;
      });

      // Vitest-Cucumber matches against the outline's un-substituted step text, so the expressions
      // must match the raw placeholders as well as their substituted values.
      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        env = { OSE_WWW_PORT: envValue };
      });

      When('the port resolves with a "--port" flag of {string}', () => {
        resolved = resolvePort({ flag: flagValue, envVar, fallback, env });
      });

      Then("the resolved port is {any}", () => {
        expect(resolved).toBe(expected);
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A malformed port is rejected with an error naming its source and the valid range
  ScenarioOutline(
    "A malformed port is rejected with an error naming its source and the valid range",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const source = exampleText(examples.source);
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);

      let env: EnvRecord = {};
      let envVar = "";
      let fallback = 0;
      let thrown: unknown;

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        envVar = "OSE_WWW_PORT";
        fallback = DEFAULT_TEST_PORT;
      });

      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        env = { OSE_WWW_PORT: envValue };
      });

      When('the port resolves with a "--port" flag of {string}', () => {
        thrown = undefined;
        try {
          resolvePort({ flag: flagValue, envVar, fallback, env });
        } catch (error) {
          thrown = error;
        }
      });

      Then("resolution throws, naming {string} and the valid range", () => {
        expect(thrown).toBeInstanceOf(Error);
        if (!(thrown instanceof Error)) {
          throw new TypeError("Expected port resolution to throw an Error");
        }
        expect(thrown.message).toContain(source);
        expect(thrown.message).toContain("65535");
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: An out-of-range compiled-in fallback is caught at startup
  Scenario("An out-of-range compiled-in fallback is caught at startup", ({ Given, And, When, Then }: StepFunctions) => {
    let env: EnvRecord = {};
    let envVar = "";
    let fallback = 0;
    let thrown: unknown;

    Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 70000', () => {
      envVar = "OSE_WWW_PORT";
      fallback = INVALID_FALLBACK_PORT;
    });

    And('the environment does not set "OSE_WWW_PORT"', () => {
      env = {};
    });

    When('the port resolves with no "--port" flag', () => {
      thrown = undefined;
      try {
        resolvePort({ envVar, fallback, env });
      } catch (error) {
        thrown = error;
      }
    });

    Then('resolution throws, naming "OSE_WWW_PORT" and the valid range', () => {
      expect(thrown).toBeInstanceOf(Error);
      if (!(thrown instanceof Error)) {
        throw new TypeError("Expected port resolution to throw an Error");
      }
      expect(thrown.message).toContain("OSE_WWW_PORT");
      expect(thrown.message).toContain("65535");
    });
  });

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A whitespace-only flag or variable is blank and falls through to the next tier
  Scenario(
    "A whitespace-only flag or variable is blank and falls through to the next tier",
    ({ Given, And, When, Then }: StepFunctions) => {
      let env: EnvRecord = {};
      let envVar = "";
      let fallback = 0;
      let resolved = 0;

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        envVar = "OSE_WWW_PORT";
        fallback = DEFAULT_TEST_PORT;
      });

      And('the environment sets "OSE_WWW_PORT" to "   "', () => {
        env = { OSE_WWW_PORT: "   " };
      });

      When('the port resolves with a "--port" flag of "   "', () => {
        resolved = resolvePort({ flag: "   ", envVar, fallback, env });
      });

      Then("the resolved port is 3100", () => {
        expect(resolved).toBe(DEFAULT_TEST_PORT);
      });
    },
  );
});
