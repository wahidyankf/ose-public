// Integration bindings: the same pure checks as the unit suite, run on the checked-in files. ADA-015 is bound
// here too: it reads the DATASETS list in the site's build script to prove the site embeds exactly the published
// dataset files.
import path from "node:path";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import {
  isBenchmarkDataset,
  isBenchmarkVector,
  isCalculatorVector,
  isFxDataset,
  isLivingDataset,
  isUrlStateVector,
} from "@ayokoding-test/dataset-shapes";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { benchmarkFixture, fxFixture, livingFixture } from "@ayokoding-test/dataset-fixtures";
import {
  REQUIRED_INVENTORY,
  checkBenchmarkModels,
  checkBenchmarkVectors,
  checkCalculatorVectors,
  checkCityResolution,
  checkEffectiveRates,
  checkEmbedCopies,
  checkInventory,
  checkProvenanceDates,
  checkRateHome,
  checkRoleMatrix,
  checkSnapshotDates,
  checkSubstituteHarnesses,
  checkTierAnchors,
  checkUrlStateKeys,
} from "@open-sharia-enterprise/ayokoding-data/dataset-checks";

type Step = (name: string, callback: () => void) => void;
interface StepFunctions {
  readonly Given: Step;
  readonly When: Step;
  readonly Then: Step;
  readonly And: Step;
}
interface FeatureFunctions {
  readonly Scenario: (name: string, define: (steps: StepFunctions) => void) => void;
}

const here = import.meta.dirname;
const ROOT = path.resolve(here, "..", "..");
const dataDir = path.join(ROOT, "data");
const vectorsDir = path.join(ROOT, "test-vectors");
const provenancePath = path.join(ROOT, "provenance.md");

function json(name: string): unknown {
  const file = path.join(dataDir, name);
  expect(existsSync(file), `missing data file: ${file}`).toBe(true);
  return JSON.parse(readFileSync(file, "utf8"));
}

function vectors(name: string): unknown {
  const file = path.join(vectorsDir, name);
  expect(existsSync(file), `missing vector file: ${file}`).toBe(true);
  return JSON.parse(readFileSync(file, "utf8"));
}

const siteBuildScriptPath = path.resolve(ROOT, "..", "..", "apps", "ayokoding-www", "scripts", "build-assets.sh");

function siteBuildScript(): string {
  expect(existsSync(siteBuildScriptPath), `missing ${siteBuildScriptPath}`).toBe(true);
  return readFileSync(siteBuildScriptPath, "utf8");
}

function provenance(): string {
  expect(existsSync(provenancePath), `missing ${provenancePath}`).toBe(true);
  return readFileSync(provenancePath, "utf8");
}

function benchmarkData(): ReturnType<typeof benchmarkFixture> {
  const data = json("ai-benchmark.json");
  if (!isBenchmarkDataset(data)) {
    throw new TypeError("Invalid benchmark dataset shape");
  }
  return data;
}

function livingData(): ReturnType<typeof livingFixture> {
  const data = json("cost-of-living.json");
  if (!isLivingDataset(data)) {
    throw new TypeError("Invalid living dataset shape");
  }
  return data;
}

function fxData(): ReturnType<typeof fxFixture> {
  const data = json("fx.json");
  if (!isFxDataset(data)) {
    throw new TypeError("Invalid FX dataset shape");
  }
  return data;
}

function otherDataFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of readdirSync(dataDir).filter((file) => file !== "fx.json")) {
    files[name] = readFileSync(path.join(dataDir, name), "utf8");
  }
  return files;
}

const provenanceFeature = await loadFeature(
  path.resolve(ROOT, "../../specs/libs/ayokoding-data/behaviours/provenance/source-provenance.feature"),
);

describeFeature(
  provenanceFeature,
  ({ Scenario }: FeatureFunctions) => {
    // @scenario specs/libs/ayokoding-data/behaviours/provenance/source-provenance.feature: Snapshot dates in the provenance record match each dataset's own date
    Scenario(
      "Snapshot dates in the provenance record match each dataset's own date",
      ({ Given, When, Then }: StepFunctions) => {
        let record = "";
        let findings: string[] = [];

        Given("the shared provenance record", () => {
          record = provenance();
        });

        When("the provenance record is checked against the stored datasets", () => {
          const dates = [benchmarkData().dataset.lastUpdated, livingData().snapshotDate, fxData().fxSnapshotDate];
          findings = checkProvenanceDates(record, dates);
        });

        Then(
          "the record carries the snapshot date of data/ai-benchmark.json, data/cost-of-living.json, and data/fx.json",
          () => {
            expect(findings).toEqual([]);
          },
        );
      },
    );
  },
  { excludeTags: ["integration-exempt"] },
);

const validationFeature = await loadFeature(
  path.resolve(ROOT, "../../specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature"),
);

describeFeature(
  validationFeature,
  ({ Scenario }: FeatureFunctions) => {
    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: A consumer finds all datasets and test vectors at their documented paths
    Scenario(
      "A consumer finds all datasets and test vectors at their documented paths",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the dataset inventory is inspected", () => {
          const present = REQUIRED_INVENTORY.filter((rel) => existsSync(path.join(ROOT, rel)));
          findings = checkInventory(present, REQUIRED_INVENTORY);
        });

        Then(
          "data/ai-benchmark.json, data/cost-of-living.json, data/fx.json, provenance.md, and test-vectors/ exist",
          () => {
            expect(findings).toEqual([]);
          },
        );

        And("test-vectors/benchmark.json, test-vectors/calculator.json, and test-vectors/url-state.json exist", () => {
          expect(findings).toEqual([]);
          for (const name of ["benchmark.json", "calculator.json", "url-state.json"]) {
            vectors(name);
          }
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Every benchmark model has a known id, a pinned figure version, and a source
    Scenario(
      "Every benchmark model has a known id, a pinned figure version, and a source",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("each benchmark model is checked against the benchmark specs", () => {
          findings = checkBenchmarkModels(benchmarkData());
        });

        Then("every model id is unique and every figure names a known benchmark", () => {
          expect(findings).toEqual([]);
        });

        And("every figure is pinned to that benchmark's version and carries a source", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Every calculator city resolves through the shared FX table
    Scenario(
      "Every calculator city resolves through the shared FX table",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("each calculator city is checked against the country and FX tables", () => {
          findings = checkCityResolution(livingData(), fxData());
        });

        Then("every city names a listed country", () => {
          expect(findings).toEqual([]);
        });

        And("every city currency has a positive rate in the shared FX table", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The FX table is the only home for rates, USD is 1, and every rate is positive
    Scenario(
      "The FX table is the only home for rates, USD is 1, and every rate is positive",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the rate tables are read", () => {
          findings = checkRateHome(fxData(), { ...livingData() }, otherDataFiles());
        });

        Then("data/fx.json holds every rate and no other dataset file holds a rate table", () => {
          expect(findings).toEqual([]);
        });

        And("the USD rate is 1", () => {
          expect(findings).toEqual([]);
        });

        And("every rate is greater than 0", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Snapshot dates are ISO dates and no source check is later than the dataset date
    Scenario(
      "Snapshot dates are ISO dates and no source check is later than the dataset date",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the snapshot dates are read", () => {
          findings = checkSnapshotDates(benchmarkData(), livingData(), fxData());
        });

        Then("every snapshot date is an ISO date", () => {
          expect(findings).toEqual([]);
        });

        And("no operator or price source was checked after the dataset's last update", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Tier anchors are general-access models with descending floors on every benchmark
    Scenario(
      "Tier anchors are general-access models with descending floors on every benchmark",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the tier anchors are read", () => {
          findings = checkTierAnchors(benchmarkData());
        });

        Then("every anchor model is general-access and has a figure on its benchmark", () => {
          expect(findings).toEqual([]);
        });

        And(
          "on every benchmark the ultra floor is above the planning floor, which is above the execution floor",
          () => {
            expect(findings).toEqual([]);
          },
        );
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Substitute-finder harnesses stay inside the offered catalog harnesses
    Scenario(
      "Substitute-finder harnesses stay inside the offered catalog harnesses",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the substitute-finder settings are read", () => {
          findings = checkSubstituteHarnesses(benchmarkData());
        });

        Then("every substitute harness is an offered catalog harness", () => {
          expect(findings).toEqual([]);
        });

        And("the default substitute harness is one of the substitute harnesses", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The role matrix keeps a 15-rung ladder with ordered percentile salaries
    Scenario(
      "The role matrix keeps a 15-rung ladder with ordered percentile salaries",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the role matrix is read", () => {
          findings = checkRoleMatrix(livingData());
        });

        Then("the ladder has 15 ranked rungs", () => {
          expect(findings).toEqual([]);
        });

        And("every country lists 15 roles whose 25th, 50th, and 75th percentile salaries ascend", () => {
          expect(findings).toEqual([]);
        });
      },
    );

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Country effective-rate bands ascend from low to mid to high
    Scenario("Country effective-rate bands ascend from low to mid to high", ({ Given, When, Then }: StepFunctions) => {
      let findings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(existsSync(ROOT)).toBe(true);
      });

      When("each country's effective-rate band is read", () => {
        findings = checkEffectiveRates(livingData());
      });

      Then("the mid band is at least the low band and the high band is at least the mid band", () => {
        expect(findings).toEqual([]);
      });
    });

    // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The site embeds exactly the dataset files the library publishes
    Scenario(
      "The site embeds exactly the dataset files the library publishes",
      ({ Given, When, Then }: StepFunctions) => {
        let datasetFiles: string[] = [];
        let findings: string[] = [];

        Given("the neutral dataset files the library publishes", () => {
          datasetFiles = readdirSync(dataDir)
            .filter((name) => name.endsWith(".json"))
            .toSorted();
          expect(datasetFiles).not.toHaveLength(0);
        });

        When("the site's build copies its shared datasets", () => {
          findings = checkEmbedCopies(siteBuildScript(), datasetFiles);
        });

        Then(
          "the site embeds data/ai-benchmark.json, data/cost-of-living.json, and data/fx.json and no other dataset file",
          () => {
            expect(findings).toEqual([]);
          },
        );
      },
    );
  },
  { excludeTags: ["integration-exempt"] },
);

const vectorsFeature = await loadFeature(
  path.resolve(ROOT, "../../specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature"),
);

describeFeature(
  vectorsFeature,
  ({ Scenario }: FeatureFunctions) => {
    // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: Benchmark vectors name stored models
    Scenario("Benchmark vectors name stored models", ({ Given, When, Then, And }: StepFunctions) => {
      let findings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(existsSync(ROOT)).toBe(true);
      });

      When("the benchmark vectors are compared to the stored models", () => {
        const data = vectors("benchmark.json");
        if (!isBenchmarkVector(data)) {
          throw new TypeError("Invalid benchmark vector shape");
        }
        findings = checkBenchmarkVectors(data, benchmarkData());
      });

      Then("every composite-index entry names a stored model", () => {
        expect(findings).toEqual([]);
      });

      And("every substitute-finder target and option names a stored model", () => {
        expect(findings).toEqual([]);
      });
    });

    // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: Calculator vectors name stored cities
    Scenario("Calculator vectors name stored cities", ({ Given, When, Then }: StepFunctions) => {
      let findings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(existsSync(ROOT)).toBe(true);
      });

      When("the calculator vectors are compared to the stored cities", () => {
        const data = vectors("calculator.json");
        if (!isCalculatorVector(data)) {
          throw new TypeError("Invalid calculator vector shape");
        }
        findings = checkCalculatorVectors(data, livingData());
      });

      Then("every essentials row and every savings row names a stored city", () => {
        expect(findings).toEqual([]);
      });
    });

    // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: URL-state vectors keep their benchmark and calculator keys
    Scenario(
      "URL-state vectors keep their benchmark and calculator keys",
      ({ Given, When, Then, And }: StepFunctions) => {
        let findings: string[] = [];

        Given("the ayokoding-data library source tree", () => {
          expect(existsSync(ROOT)).toBe(true);
        });

        When("the url-state vectors are read", () => {
          const data = vectors("url-state.json");
          if (!isUrlStateVector(data)) {
            throw new TypeError("Invalid URL state vector shape");
          }
          findings = checkUrlStateKeys(data);
        });

        Then('the url-state vectors keep the "benchmark" and "calculator" keys', () => {
          expect(findings).toEqual([]);
        });

        And("every calculator state key is a known calculator query key", () => {
          expect(findings).toEqual([]);
        });
      },
    );
  },
  { excludeTags: ["integration-exempt"] },
);
