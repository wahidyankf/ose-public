// Unit bindings for the shared dataset scenarios. Each check runs on in-memory documents only: the valid
// fixture must produce no findings, and a broken copy must report each violation. The checked-in files are
// read by the integration suite, which runs the same checks on the real data.
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { describe, expect, it } from "vitest";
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
import {
  PROVENANCE_RECORD,
  benchmarkFixture,
  benchmarkVectorFixture,
  calculatorVectorFixture,
  fxFixture,
  livingFixture,
  must,
  urlStateFixture,
} from "./dataset-fixtures";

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

const validationFeature = await loadFeature(
  `${import.meta.dirname}/../../../../specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature`,
);
const provenanceFeature = await loadFeature(
  `${import.meta.dirname}/../../../../specs/libs/ayokoding-data/behaviours/provenance/source-provenance.feature`,
);
const vectorsFeature = await loadFeature(
  `${import.meta.dirname}/../../../../specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature`,
);

// A build script that declares the named library data files in its DATASETS array, as scripts/build-assets.sh does.
const buildScript = (names: readonly string[]): string =>
  [
    "#!/usr/bin/env bash",
    'readonly DATA_SOURCE="../../libs/ayokoding-data/data"',
    `readonly DATASETS=(${names.join(" ")})`,
    "",
  ].join("\n");

describeFeature(validationFeature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: A consumer finds all datasets and test vectors at their documented paths
  Scenario(
    "A consumer finds all datasets and test vectors at their documented paths",
    ({ Given, When, Then, And }: StepView) => {
      let findings: string[] = [];
      let withoutVectors: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkInventory([...REQUIRED_INVENTORY], REQUIRED_INVENTORY)).toEqual([]);
      });

      When("the dataset inventory is inspected", () => {
        findings = checkInventory([...REQUIRED_INVENTORY], REQUIRED_INVENTORY);
        const withoutVectorsPaths = REQUIRED_INVENTORY.filter((rel) => rel !== "test-vectors/url-state.json");
        withoutVectors = checkInventory(withoutVectorsPaths, REQUIRED_INVENTORY);
      });

      Then(
        "data/ai-benchmark.json, data/cost-of-living.json, data/fx.json, provenance.md, and test-vectors/ exist",
        () => {
          expect(findings).toEqual([]);
        },
      );

      And("test-vectors/benchmark.json, test-vectors/calculator.json, and test-vectors/url-state.json exist", () => {
        expect(withoutVectors).toEqual(["missing test-vectors/url-state.json"]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Every benchmark model has a known id, a pinned figure version, and a source
  Scenario(
    "Every benchmark model has a known id, a pinned figure version, and a source",
    ({ Given, When, Then, And }: StepView) => {
      let findings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkBenchmarkModels(benchmarkFixture())).toEqual([]);
      });

      When("each benchmark model is checked against the benchmark specs", () => {
        const broken = benchmarkFixture();
        const first = must(broken.dataset.models[0], "model a");
        const second = must(broken.dataset.models[1], "model b");
        const third = must(broken.dataset.models[2], "model c");
        second.id = "model-a";
        third.id = "";
        first.figures.push({ benchmark: "bench-9", version: "v1", value: 1, source: "src" });
        must(second.figures[0], "figure").version = "v0";
        must(second.figures[1], "figure").source = "";
        findings = checkBenchmarkModels(broken);
      });

      Then("every model id is unique and every figure names a known benchmark", () => {
        expect(findings).toContain("model ids must be unique");
        expect(findings).toContain("model-a: unknown benchmark bench-9");
      });

      And("every figure is pinned to that benchmark's version and carries a source", () => {
        expect(findings).toEqual([
          "model ids must be unique",
          "model-a: unknown benchmark bench-9",
          "model-a/bench-1: unpinned figure",
          "model-a/bench-2: figure needs a source",
          "model needs an id",
        ]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Every calculator city resolves through the shared FX table
  Scenario("Every calculator city resolves through the shared FX table", ({ Given, When, Then, And }: StepView) => {
    let findings: string[] = [];
    let emptyFindings: string[] = [];

    Given("the ayokoding-data library source tree", () => {
      expect(checkCityResolution(livingFixture(), fxFixture())).toEqual([]);
    });

    When("each calculator city is checked against the country and FX tables", () => {
      const broken = livingFixture();
      broken.cities.push({ id: "city-2", countryId: "country-9", currency: "XXX" });
      findings = checkCityResolution(broken, fxFixture());

      const empty = livingFixture();
      empty.cities = [];
      emptyFindings = checkCityResolution(empty, fxFixture());
    });

    Then("every city names a listed country", () => {
      expect(findings).toContain("city-2 must name a listed country");
    });

    And("every city currency has a positive rate in the shared FX table", () => {
      expect(findings).toEqual([
        "city-2 must name a listed country",
        "city-2 currency XXX has no positive rate in the shared FX table",
      ]);
      expect(emptyFindings).toEqual(["no calculator cities are listed"]);
    });
  });

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The FX table is the only home for rates, USD is 1, and every rate is positive
  Scenario(
    "The FX table is the only home for rates, USD is 1, and every rate is positive",
    ({ Given, When, Then, And }: StepView) => {
      let mixed: string[] = [];
      let none: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        const otherFiles = { "ai-benchmark.json": "{}", "cost-of-living.json": "{}" };
        expect(checkRateHome(fxFixture(), { ...livingFixture() }, otherFiles)).toEqual([]);
      });

      When("the rate tables are read", () => {
        const living: Record<string, unknown> = { ...livingFixture(), fx: {}, ratesUsdPerUnit: {} };
        const fx = { fxSnapshotDate: "2026-02-20", ratesUsdPerUnit: { USD: 2, EUR: 0 } };
        mixed = checkRateHome(fx, living, { "ai-benchmark.json": '{"ratesUsdPerUnit":{}}' });
        none = checkRateHome({ fxSnapshotDate: "2026-02-20", ratesUsdPerUnit: {} }, {}, {});
      });

      Then("data/fx.json holds every rate and no other dataset file holds a rate table", () => {
        expect(mixed).toEqual([
          "cost-of-living.json must not hold rates (fx)",
          "cost-of-living.json must not hold rates (ratesUsdPerUnit)",
          "ai-benchmark.json must not hold a rate table",
          "the USD rate must be 1",
          "EUR rate must be greater than 0",
        ]);
      });

      And("the USD rate is 1", () => {
        expect(none).toEqual(["data/fx.json holds no rates", "the USD rate must be 1"]);
      });

      And("every rate is greater than 0", () => {
        expect(mixed).toContain("EUR rate must be greater than 0");
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Snapshot dates are ISO dates and no source check is later than the dataset date
  Scenario(
    "Snapshot dates are ISO dates and no source check is later than the dataset date",
    ({ Given, When, Then, And }: StepView) => {
      let notIsoFindings: string[] = [];
      let lateFindings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkSnapshotDates(benchmarkFixture(), livingFixture(), fxFixture())).toEqual([]);
      });

      When("the snapshot dates are read", () => {
        const notIso = benchmarkFixture();
        notIso.dataset.lastUpdated = "March 1";
        notIso.priceSources.push({ checkedOn: "2026-13" });
        notIsoFindings = checkSnapshotDates(notIso, livingFixture(), { ...fxFixture(), fxSnapshotDate: "2026/02/20" });

        const late = benchmarkFixture();
        late.operators.push({ checkedOn: "2026-06-01" });
        lateFindings = checkSnapshotDates(late, livingFixture(), fxFixture());
      });

      Then("every snapshot date is an ISO date", () => {
        expect(notIsoFindings).toEqual([
          "2026/02/20 must be an ISO date",
          "March 1 must be an ISO date",
          "source check date 2026-13 must be an ISO date",
        ]);
      });

      And("no operator or price source was checked after the dataset's last update", () => {
        expect(lateFindings).toEqual(["2026-06-01 is after the dataset date"]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Tier anchors are general-access models with descending floors on every benchmark
  Scenario(
    "Tier anchors are general-access models with descending floors on every benchmark",
    ({ Given, When, Then, And }: StepView) => {
      let missingFindings: string[] = [];
      let invertedFindings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkTierAnchors(benchmarkFixture())).toEqual([]);
      });

      When("the tier anchors are read", () => {
        const missingScore = benchmarkFixture();
        must(missingScore.dataset.models[1], "model b").figures = must(
          missingScore.dataset.models[1],
          "model b",
        ).figures.filter(({ benchmark }: { readonly benchmark: string }) => benchmark !== "bench-1");
        missingScore.benchmarks.benchmarkTierAnchors = {
          "bench-1": { ultra: "model-a", planning: "model-b", execution: "model-missing" },
        };
        missingFindings = checkTierAnchors(missingScore);

        const inverted = benchmarkFixture();
        must(inverted.dataset.models[2], "model c").access = "restricted";
        must(must(inverted.dataset.models[0], "model a").figures[0], "figure").value = 60;
        invertedFindings = checkTierAnchors(inverted);
      });

      Then("every anchor model is general-access and has a figure on its benchmark", () => {
        expect(missingFindings).toEqual([
          "bench-1/planning: anchor needs a scored figure",
          "bench-1/execution: missing anchor model-missing",
          "bench-1: ultra floor must be above planning",
          "bench-1: planning floor must be above execution",
        ]);
      });

      And("on every benchmark the ultra floor is above the planning floor, which is above the execution floor", () => {
        expect(invertedFindings).toEqual([
          "bench-1/execution: anchor must be general-access",
          "bench-1: ultra floor must be above planning",
          "bench-2/execution: anchor must be general-access",
        ]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Substitute-finder harnesses stay inside the offered catalog harnesses
  Scenario(
    "Substitute-finder harnesses stay inside the offered catalog harnesses",
    ({ Given, When, Then, And }: StepView) => {
      let unlistedFindings: string[] = [];
      let emptyFindings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkSubstituteHarnesses(benchmarkFixture())).toEqual([]);
      });

      When("the substitute-finder settings are read", () => {
        const broken = benchmarkFixture();
        broken.benchmarks.substituteHarnesses = ["unlisted-harness"];
        unlistedFindings = checkSubstituteHarnesses(broken);

        broken.benchmarks.substituteHarnesses = [];
        emptyFindings = checkSubstituteHarnesses(broken);
      });

      Then("every substitute harness is an offered catalog harness", () => {
        expect(unlistedFindings).toEqual([
          "substitute harness unlisted-harness is not an offered catalog harness",
          "default substitute harness claude-code is not a substitute harness",
        ]);
      });

      And("the default substitute harness is one of the substitute harnesses", () => {
        expect(emptyFindings).toEqual([
          "no substitute harnesses are listed",
          "default substitute harness claude-code is not a substitute harness",
        ]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The role matrix keeps a 15-rung ladder with ordered percentile salaries
  Scenario(
    "The role matrix keeps a 15-rung ladder with ordered percentile salaries",
    ({ Given, When, Then, And }: StepView) => {
      let findings: string[] = [];

      Given("the ayokoding-data library source tree", () => {
        expect(checkRoleMatrix(livingFixture())).toEqual([]);
      });

      When("the role matrix is read", () => {
        const broken = livingFixture();
        broken.roleMatrix.ladder = [{ rank: 2 }, { rank: 1 }];
        const country = must(broken.roleMatrix.salaries["country-1"], "country-1");
        delete country["role-1"];
        must(country["role-2"], "role-2").p25.monthlyGrossLocal = 0;
        must(country["role-3"], "role-3").median.monthlyGrossLocal = 1;
        must(country["role-4"], "role-4").p75.monthlyGrossLocal = 1;
        findings = checkRoleMatrix(broken);
      });

      Then("the ladder has 15 ranked rungs", () => {
        expect(findings).toContain("the ladder must have 15 rungs, found 2");
        expect(findings).toContain("the ladder ranks must run 1 to 15 in order");
      });

      And("every country lists 15 roles whose 25th, 50th, and 75th percentile salaries ascend", () => {
        expect(findings).toEqual([
          "the ladder must have 15 rungs, found 2",
          "the ladder ranks must run 1 to 15 in order",
          "country-1 must list 15 roles",
          "country-1/role-2: the 25th percentile must be positive",
          "country-1/role-3: the median must not be below the 25th percentile",
          "country-1/role-4: the 75th percentile must not be below the median",
        ]);
      });
    },
  );

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: Country effective-rate bands ascend from low to mid to high
  Scenario("Country effective-rate bands ascend from low to mid to high", ({ Given, When, Then }: StepView) => {
    let findings: string[] = [];

    Given("the ayokoding-data library source tree", () => {
      expect(checkEffectiveRates(livingFixture())).toEqual([]);
    });

    When("each country's effective-rate band is read", () => {
      const broken = livingFixture();
      const country = must(broken.countries[0], "country-1");
      country.effectiveRate.mid.amount = 5;
      country.effectiveRate.high.amount = 1;
      findings = checkEffectiveRates(broken);
    });

    Then("the mid band is at least the low band and the high band is at least the mid band", () => {
      expect(findings).toEqual(["country-1: mid band is below low", "country-1: high band is below mid"]);
    });
  });

  // @scenario specs/libs/ayokoding-data/behaviours/validation/dataset-validation.feature: The site embeds exactly the dataset files the library publishes
  Scenario("The site embeds exactly the dataset files the library publishes", ({ Given, When, Then }: StepView) => {
    const files = ["ai-benchmark.json", "cost-of-living.json", "fx.json"];
    let missingFx: string[] = [];
    let extra: string[] = [];

    Given("the neutral dataset files the library publishes", () => {
      expect(checkEmbedCopies(buildScript(files), files)).toEqual([]);
    });

    When("the site's build copies its shared datasets", () => {
      const publishedBeforeFx = 2;
      missingFx = checkEmbedCopies(buildScript(files.slice(0, publishedBeforeFx)), files);
      extra = checkEmbedCopies(buildScript([...files, "extra.json"]), files);
    });

    Then(
      "the site embeds data/ai-benchmark.json, data/cost-of-living.json, and data/fx.json and no other dataset file",
      () => {
        expect(missingFx).toEqual(["the site does not embed fx.json"]);
        expect(extra).toEqual(["the site embeds extra.json, which the library does not publish"]);
      },
    );
  });
});

describeFeature(provenanceFeature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ayokoding-data/behaviours/provenance/source-provenance.feature: Snapshot dates in the provenance record match each dataset's own date
  Scenario(
    "Snapshot dates in the provenance record match each dataset's own date",
    ({ Given, When, Then }: StepView) => {
      const dates = ["2026-03-01", "2026-02-20"];
      let negative: string[] = [];

      Given("the shared provenance record", () => {
        expect(checkProvenanceDates(PROVENANCE_RECORD, dates)).toEqual([]);
      });

      When("the provenance record is checked against the stored datasets", () => {
        negative = checkProvenanceDates("no dates here", dates);
      });

      Then(
        "the record carries the snapshot date of data/ai-benchmark.json, data/cost-of-living.json, and data/fx.json",
        () => {
          expect(negative).toEqual(["provenance must carry 2026-03-01", "provenance must carry 2026-02-20"]);
        },
      );
    },
  );
});

describeFeature(vectorsFeature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: Benchmark vectors name stored models
  Scenario("Benchmark vectors name stored models", ({ Given, When, Then, And }: StepView) => {
    let findings: string[] = [];
    let emptyFindings: string[] = [];

    Given("the ayokoding-data library source tree", () => {
      expect(checkBenchmarkVectors(benchmarkVectorFixture(), benchmarkFixture())).toEqual([]);
    });

    When("the benchmark vectors are compared to the stored models", () => {
      const broken = benchmarkVectorFixture();
      broken.compositeIndex = { "model-x": 1 };
      broken.substitutes = { target: "model-y", options: [{ id: "model-z" }] };
      findings = checkBenchmarkVectors(broken, benchmarkFixture());
      emptyFindings = checkBenchmarkVectors({ ...benchmarkVectorFixture(), compositeIndex: {} }, benchmarkFixture());
    });

    Then("every composite-index entry names a stored model", () => {
      expect(findings).toContain("vector model model-x must be stored");
    });

    And("every substitute-finder target and option names a stored model", () => {
      expect(findings).toEqual([
        "vector model model-x must be stored",
        "substitute target must be stored",
        "substitute option model-z must be stored",
      ]);
      expect(emptyFindings).toEqual(["the composite index has no entries"]);
    });
  });

  // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: Calculator vectors name stored cities
  Scenario("Calculator vectors name stored cities", ({ Given, When, Then }: StepView) => {
    let findings: string[] = [];

    Given("the ayokoding-data library source tree", () => {
      expect(checkCalculatorVectors(calculatorVectorFixture(), livingFixture())).toEqual([]);
    });

    When("the calculator vectors are compared to the stored cities", () => {
      findings = checkCalculatorVectors({ essentialsLocal: [], savingsRow: [{ city: "city-9" }] }, livingFixture());
    });

    Then("every essentials row and every savings row names a stored city", () => {
      expect(findings).toEqual(["the essentials rows are empty", "vector city city-9 must be stored"]);
    });
  });

  // @scenario specs/libs/ayokoding-data/behaviours/vectors/test-vectors.feature: URL-state vectors keep their benchmark and calculator keys
  Scenario("URL-state vectors keep their benchmark and calculator keys", ({ Given, When, Then, And }: StepView) => {
    let unknownFindings: string[] = [];
    let missingCalculator: string[] = [];

    Given("the ayokoding-data library source tree", () => {
      expect(checkUrlStateKeys(urlStateFixture())).toEqual([]);
    });

    When("the url-state vectors are read", () => {
      unknownFindings = checkUrlStateKeys({ calculator: [{ state: { tab: "x", unknownKey: 1 } }] });
      missingCalculator = checkUrlStateKeys({ benchmark: {} });
    });

    Then('the url-state vectors keep the "benchmark" and "calculator" keys', () => {
      expect(missingCalculator).toEqual(["url-state must keep calculator"]);
      expect(unknownFindings).toContain("url-state must keep benchmark");
    });

    And("every calculator state key is a known calculator query key", () => {
      expect(unknownFindings).toEqual(["url-state must keep benchmark", "unknown calculator state key unknownKey"]);
    });
  });
});

describe("site embedding script parsing", () => {
  it("reads a DATASETS array written over several lines, ignoring comments", () => {
    const files = ["ai-benchmark.json", "cost-of-living.json", "fx.json"];
    const script = [
      "readonly DATASETS=(",
      "  ai-benchmark.json # benchmark",
      "  cost-of-living.json",
      "  fx.json",
      ")",
    ].join("\n");
    expect(checkEmbedCopies(script, files)).toEqual([]);
  });

  it("reports a script with no DATASETS array as a finding instead of crashing", () => {
    const files = ["ai-benchmark.json"];
    expect(checkEmbedCopies('#!/usr/bin/env bash\necho "no datasets here"\n', files)).toEqual([
      "the build script declares no DATASETS array, so the site's copy list cannot be read",
    ]);
  });
});
