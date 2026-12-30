// The fixture corpus the e2e build compiles in: apps/ose-www/tests/e2e-fixtures/content (config/e2e.exs, and
// config/gate.exs for the release gate). The steps check the served pages against these names, so a served update that
// the corpus does not hold fails the scenario.
export const fixtureUpdateFiles: readonly string[] = [
  "2026-02-01-phase-alpha.md",
  "2026-02-03-phase-beta.md",
  "2026-02-04-phase-1.md",
  "2026-02-06-phase-2.md",
  "2026-02-08-phase-0.md",
  "2026-02-09-draft.md",
  "_index.md",
];

export const fixtureUpdateSlugs: readonly string[] = fixtureUpdateFiles
  .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
  .map((file) => file.replace(/\.md$/u, ""));
