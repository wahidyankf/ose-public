/** Real-process adapter for the runtime listener port-resolution behaviour. */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { afterAll, beforeAll, expect } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../../..");
const wrapper = path.join(repoRoot, "scripts/next-with-port.mjs");
const feature = await loadFeature(
  path.join(repoRoot, "specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature"),
);

let fixtureDirectory: string;
let fixtureServer: string;

beforeAll(() => {
  fixtureDirectory = mkdtempSync(path.join(tmpdir(), "next-with-port-e2e-"));
  fixtureServer = path.join(fixtureDirectory, "server.js");
  writeFileSync(fixtureServer, 'console.log("PORT=" + process.env.PORT);\n');
});

afterAll(() => {
  rmSync(fixtureDirectory, { recursive: true, force: true });
});

interface RunResult {
  readonly code: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

interface RunInput {
  readonly envVariable: string;
  readonly fallback: number;
  readonly environment: Readonly<Record<string, string>>;
}

interface ResultView {
  readonly result?: RunResult;
}

type Step = (name: string, callback: () => void | Promise<void>) => void;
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

const DEFAULT_TEST_PORT = 3100;
const INVALID_FALLBACK_PORT = 70_000;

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

interface ProcessContext {
  envVariable: string;
  fallback: number;
  environment: Record<string, string>;
  result?: RunResult;
}

function context(): ProcessContext {
  return { envVariable: "", fallback: 0, environment: {} };
}

async function runWrapper(state: RunInput, flag?: string): Promise<RunResult> {
  const args = ["--env", state.envVariable, "--default", String(state.fallback)];
  if (flag !== undefined && flag !== "") {
    args.push("--port", flag);
  }
  args.push("--server", fixtureServer);

  const environment = { ...process.env };
  delete environment.OSE_WWW_PORT;
  delete environment.PORT;
  Object.assign(environment, state.environment);

  return new Promise((resolve) => {
    const child = spawn("node", [wrapper, ...args], { cwd: repoRoot, env: environment });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

function expectSuccessfulPort(state: ResultView, expected: number): void {
  expect(state.result?.code).toBe(0);
  expect(state.result?.stdout).toContain(`PORT=${expected}`);
}

function expectRangeFailure(state: ResultView, source: string): void {
  expect(state.result?.code).not.toBe(0);
  expect(state.result?.stderr).toContain(source);
  expect(state.result?.stderr).toContain("65535");
}

describeFeature(feature, ({ Scenario, ScenarioOutline }: FeatureFunctions) => {
  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A port resolves from the highest source that supplies one
  ScenarioOutline(
    "A port resolves from the highest source that supplies one",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const state = context();
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);
      const expected = Number(examples.expected);

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        state.envVariable = "OSE_WWW_PORT";
        state.fallback = DEFAULT_TEST_PORT;
      });
      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        state.environment = { OSE_WWW_PORT: envValue };
      });
      When('the port resolves with a "--port" flag of {string}', async () => {
        state.result = await runWrapper(state, flagValue);
      });
      Then("the resolved port is {any}", () => {
        expectSuccessfulPort(state, expected);
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A bare PORT variable never moves the listener
  Scenario("A bare PORT variable never moves the listener", ({ Given, And, When, Then }: StepFunctions) => {
    const state = context();

    Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
      state.envVariable = "OSE_WWW_PORT";
      state.fallback = DEFAULT_TEST_PORT;
    });
    And('the environment sets "PORT" to "4000"', () => {
      state.environment = { PORT: "4000" };
    });
    And('the environment does not set "OSE_WWW_PORT"', () => {
      expect(state.environment.OSE_WWW_PORT).toBeUndefined();
    });
    When('the port resolves with no "--port" flag', async () => {
      state.result = await runWrapper(state);
    });
    Then("the resolved port is 3100", () => {
      expectSuccessfulPort(state, DEFAULT_TEST_PORT);
    });
  });

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A blank value at a tier falls through to the next tier
  ScenarioOutline(
    "A blank value at a tier falls through to the next tier",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const state = context();
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);
      const expected = Number(examples.expected);

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        state.envVariable = "OSE_WWW_PORT";
        state.fallback = DEFAULT_TEST_PORT;
      });
      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        state.environment = { OSE_WWW_PORT: envValue };
      });
      When('the port resolves with a "--port" flag of {string}', async () => {
        state.result = await runWrapper(state, flagValue);
      });
      Then("the resolved port is {any}", () => {
        expectSuccessfulPort(state, expected);
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A malformed port is rejected with an error naming its source and the valid range
  ScenarioOutline(
    "A malformed port is rejected with an error naming its source and the valid range",
    ({ Given, And, When, Then }: StepFunctions, examples: Readonly<Record<string, unknown>>) => {
      const state = context();
      const source = exampleText(examples.source);
      const flagValue = exampleText(examples.flagValue);
      const envValue = exampleText(examples.envValue);

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        state.envVariable = "OSE_WWW_PORT";
        state.fallback = DEFAULT_TEST_PORT;
      });
      And('the environment sets "OSE_WWW_PORT" to {string}', () => {
        state.environment = { OSE_WWW_PORT: envValue };
      });
      When('the port resolves with a "--port" flag of {string}', async () => {
        state.result = await runWrapper(state, flagValue);
      });
      Then("resolution throws, naming {string} and the valid range", () => {
        expectRangeFailure(state, source);
      });
    },
  );

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: An out-of-range compiled-in fallback is caught at startup
  Scenario("An out-of-range compiled-in fallback is caught at startup", ({ Given, And, When, Then }: StepFunctions) => {
    const state = context();

    Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 70000', () => {
      state.envVariable = "OSE_WWW_PORT";
      state.fallback = INVALID_FALLBACK_PORT;
    });
    And('the environment does not set "OSE_WWW_PORT"', () => {
      state.environment = {};
    });
    When('the port resolves with no "--port" flag', async () => {
      state.result = await runWrapper(state);
    });
    Then('resolution throws, naming "OSE_WWW_PORT" and the valid range', () => {
      expectRangeFailure(state, "OSE_WWW_PORT");
    });
  });

  // @scenario specs/libs/ts-env-loader/behaviours/port-resolver/port-resolver.feature: A whitespace-only flag or variable is blank and falls through to the next tier
  Scenario(
    "A whitespace-only flag or variable is blank and falls through to the next tier",
    ({ Given, And, When, Then }: StepFunctions) => {
      const state = context();

      Given('the app declares the prefixed variable "OSE_WWW_PORT" with fallback 3100', () => {
        state.envVariable = "OSE_WWW_PORT";
        state.fallback = DEFAULT_TEST_PORT;
      });
      And('the environment sets "OSE_WWW_PORT" to "   "', () => {
        state.environment = { OSE_WWW_PORT: "   " };
      });
      When('the port resolves with a "--port" flag of "   "', async () => {
        state.result = await runWrapper(state, "   ");
      });
      Then("the resolved port is 3100", () => {
        expectSuccessfulPort(state, DEFAULT_TEST_PORT);
      });
    },
  );
});
