// Lifecycle hooks for the HTTP boundary adapter. Scenario-owned servers are
// tracked on the scenario state and closed here, so no listener survives its scenario.
import { createBdd } from "playwright-bdd";
import { stateFor } from "#support/state";

const { After } = createBdd();

interface RequestFixtures {
  readonly request: object;
}

After(async ({ request }: RequestFixtures) => {
  const state = stateFor(request);
  await Promise.all(
    state.owned.splice(0).map(async (server) => {
      await server.close();
    }),
  );
});
