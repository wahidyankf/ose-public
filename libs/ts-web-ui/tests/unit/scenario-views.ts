import type { describeFeature } from "@amiceli/vitest-cucumber";

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];

/** The argument of a describeFeature callback: its Scenario and ScenarioOutline functions. */
export type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
  ScenarioOutline: (
    description: string,
    callback: Parameters<FeatureContext["ScenarioOutline"]>[1],
  ) => ReturnType<FeatureContext["ScenarioOutline"]>;
}>;

/** The argument of a scenario callback: its Given, When, Then, And, and But step functions. */
export type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;
