// Records the old calculator's savings figures by running the old TypeScript functions, not by hand arithmetic.
// Run from the worktree root: node plans/in-progress/ayokoding-app-web/evidence/P6-Fix-Calc/old-savings-vectors.mjs
// The old core modules are transpiled in memory with the repository's TypeScript package; the old sources are not edited.
import { readFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import path from "node:path";

const root = process.cwd();
const requireFromRoot = createRequire(path.join(root, "package.json"));
const ts = requireFromRoot("typescript");

Module._extensions[".ts"] = function compileTs(module, filename) {
  const source = readFileSync(filename, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
  });
  module._compile(out.outputText, filename);
};

const featureDir = path.join(root, "apps/ayokoding-www/src/features/cost-of-living-calculator");
const load = (relative) => createRequire(path.join(featureDir, "core", "index.cjs"))(path.join(featureDir, relative));
const calc = load("core/calc.ts");
const citiesMod = load("core/data/cities.ts");
const rolesMod = load("core/data/roles.ts");
const roleLookup = load("core/role-lookup.ts");
const fxMod = load("core/data/fx.ts");

// pct is private to the old savings tab, so its source is read and evaluated exactly as written there.
const savingsSource = readFileSync(path.join(featureDir, "shell/savings.tsx"), "utf8");
const pctSource = savingsSource.match(/function pct\([\s\S]*?\n\}\n/)?.[0];
if (!pctSource) throw new Error("pct not found in the old savings tab");
const pctJs = ts.transpileModule(pctSource, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const pct = new Function(`${pctJs}\nreturn pct;`)();

const pureCases = [
  { part: 1, whole: 40 },
  { part: -1, whole: 40 },
  { part: -30, whole: 1000 },
  { part: 10, whole: 0 },
  { part: -5, whole: -100 },
  { part: 50, whole: 200 },
  { part: 2, whole: 3 },
];

const pureRows = pureCases.map(({ part, whole }) => ({
  part,
  whole,
  pct: pct(part, whole),
}));

const monthlyCases = [0, 1, 1234.5, 5000, -250];
const annualRows = monthlyCases.map((monthly) => ({
  monthly,
  annual: calc.grossMonthlyToAnnual(monthly),
}));

const { fx } = fxMod;
const { cities, countries } = citiesMod;
const { roleMatrix } = rolesMod;
const grossCases = [500, 3000, 6500.5];
const pickedCityIds = ["", ""];
const savingsRows = [];
for (const gross of grossCases) {
  for (const city of cities.slice(0, 4)) {
    const country = countries.find((candidate) => candidate.id === city.countryId);
    const fxRate = fx.ratesUsdPerUnit[city.currency] ?? 1;
    const net = gross > 0 ? calc.netUsd(gross, city, country, fx) : 0;
    const essUsd =
      calc.essentialsLocal(city, country, { adults: 1, preschoolKids: 0, schoolKids: 0 }, "public", "center") * fxRate;
    const essentialSavings = net - essUsd;
    const annual = calc.grossMonthlyToAnnual(gross);
    const nonSalary = roleLookup.roleNonSalaryCompUsd(fx, roleMatrix, city, "senior_swe");
    savingsRows.push({
      city: city.id,
      gross,
      net: Number(net.toFixed(6)),
      essentialSavingsUsd: Number(essentialSavings.toFixed(6)),
      essentialSavingsPct: pct(essentialSavings, net),
      annualGross: annual,
      nonSalaryUsd: Number(nonSalary.toFixed(6)),
      totalCompUsd: Number((annual + nonSalary).toFixed(6)),
      totalCompViaHelper: Number(calc.totalCompAnnual(annual, nonSalary).toFixed(6)),
    });
    void pickedCityIds;
  }
}

const table = (headers, rows) => {
  const head = `| ${headers.join(" | ")} |`;
  const rule = `| ${headers.map(() => "---").join(" | ")} |`;
  return [head, rule, ...rows.map((row) => `| ${row.join(" | ")} |`)].join("\n");
};

console.log("# Old savings vectors (raw output)");
console.log("");
console.log("## Percent of net (old pct)");
console.log(
  table(
    ["part", "whole", "old pct"],
    pureRows.map((r) => [r.part, r.whole, JSON.stringify(r.pct)]),
  ),
);
console.log("");
console.log("## Annual gross (old grossMonthlyToAnnual)");
console.log(
  table(
    ["monthly", "annual"],
    annualRows.map((r) => [r.monthly, r.annual]),
  ),
);
console.log("");
console.log("## Savings, annual gross, and total comp (old savings tab computations, city at index 0 to 3)");
console.log(
  table(
    [
      "city",
      "gross",
      "net USD",
      "essential savings USD",
      "essential savings pct",
      "annual gross",
      "non-salary USD",
      "total comp USD",
      "totalCompAnnual check",
    ],
    savingsRows.map((r) => [
      r.city,
      r.gross,
      r.net,
      r.essentialSavingsUsd,
      JSON.stringify(r.essentialSavingsPct),
      r.annualGross,
      r.nonSalaryUsd,
      r.totalCompUsd,
      r.totalCompViaHelper,
    ]),
  ),
);

// Display strings for the savings-tab vector (gross 5000, Singapore row), formatted by the old format helpers.
const fmt = load("core/format.ts");
{
  const gross = 5000;
  const city = cities.find((candidate) => candidate.id === "singapore");
  const country = countries.find((candidate) => candidate.id === city.countryId);
  const fxRate = fx.ratesUsdPerUnit[city.currency] ?? 1;
  const net = calc.netUsd(gross, city, country, fx);
  const essentialSavings =
    net -
    calc.essentialsLocal(city, country, { adults: 1, preschoolKids: 0, schoolKids: 0 }, "public", "center") * fxRate;
  const annual = calc.grossMonthlyToAnnual(gross);
  const nonSalary = roleLookup.roleNonSalaryCompUsd(fx, roleMatrix, city, "senior_swe");
  const totalComp = calc.totalCompAnnual(annual, nonSalary);
  console.log("");
  console.log("## Savings-tab vector strings (gross 5000, singapore row, old formatters)");
  console.log(
    table(
      ["key", "old display string"],
      [
        ["annual gross line", `${fmt.fmtNum(annual)} USD`],
        ["total comp cell", fmt.fmtDualCurrency(totalComp / fxRate, city.currency, totalComp)],
        ["essential savings percent", `(${pct(essentialSavings, net)})`],
        ["non-salary cell", fmt.fmtDualCurrency(nonSalary / fxRate, city.currency, nonSalary)],
      ],
    ),
  );
}

// Full-precision inputs for the Go vector table: each value is the old function's own JavaScript number, printed
// with String(), which round-trips to the same float64 in Go.
console.log("");
console.log("## Full-precision values for the Go vector table (String(value), JavaScript shortest round-trip)");
for (const cityId of ["singapore", "bangkok"]) {
  for (const gross of [5000]) {
    const city = cities.find((candidate) => candidate.id === cityId);
    const country = countries.find((candidate) => candidate.id === city.countryId);
    const fxRate = fx.ratesUsdPerUnit[city.currency] ?? 1;
    const net = calc.netUsd(gross, city, country, fx);
    const essentialsUsd =
      calc.essentialsLocal(city, country, { adults: 1, preschoolKids: 0, schoolKids: 0 }, "public", "center") * fxRate;
    const essentialSavings = net - essentialsUsd;
    const annual = calc.grossMonthlyToAnnual(gross);
    const nonSalary = roleLookup.roleNonSalaryCompUsd(fx, roleMatrix, city, "senior_swe");
    console.log(
      `- ${cityId} gross ${gross}: annual ${String(annual)}; nonSalaryUSD ${String(nonSalary)}; totalCompUSD ${String(calc.totalCompAnnual(annual, nonSalary))}; net ${String(net)}; essentialSavingsUSD ${String(essentialSavings)}; essentialSavingsPct ${pct(essentialSavings, net)}`,
    );
  }
}
