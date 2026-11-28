// URL compatibility steps over HTTP for the HTTP boundary adapter. Every hop is one recorded GET with redirects
// turned off, so the suite sees each Location the server sends. The temporary-to-permanent step is shared with
// routes-and-navigation-http.steps.ts.
import { createBdd } from "playwright-bdd";
import type { APIRequestContext } from "@playwright/test";
import { expect } from "@playwright/test";
import { fetchText, locationOf, statusOf } from "../support/http";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The HTTP home runs the whole url-compatibility feature on the real corpus.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/url-compatibility.feature: *

// oldAddressChain is an address of the previous site whose page sits three permanent redirects away.
const oldAddressChain = "/en/c/learn/human";

// maxHops is the contract's limit: a compatible chain takes at most five permanent redirects before its page.
const maxHops = 5;

// chainOutcome is what one walk of a redirect chain recorded.
type ChainOutcome = { start: string; hops: number; status: number; final: string };

const chains = new WeakMap<APIRequestContext, ChainOutcome>();

// chainOf returns the chain outcome of the scenario, which a When step must have recorded.
function chainOf(request: APIRequestContext): ChainOutcome {
  const outcome = chains.get(request);
  expect(outcome, "no redirect chain was followed").toBeDefined();
  return outcome as ChainOutcome;
}

Given("an old address of the previous site leads through a chain of redirects", async ({ request }) => {
  chains.set(request, { start: oldAddressChain, hops: 0, status: 0, final: "" });
});

When("a reader follows that chain from the old address", async ({ request }) => {
  const outcome = chainOf(request);
  let current = outcome.start;
  let hops = 0;
  // One request per address; the walk stops at the first non-redirect answer or after the sixth redirect.
  while (true) {
    await fetchText(request, current, { maxRedirects: 0 });
    const status = statusOf(request);
    if (status !== 308 || hops === maxHops) {
      outcome.status = status;
      outcome.final = current;
      outcome.hops = hops;
      return;
    }
    current = locationOf(request);
    hops += 1;
  }
});

Then("the reader reaches a page that answers 200", async ({ request }) => {
  const outcome = chainOf(request);
  expect(outcome.status, `the chain ended at ${outcome.final} after ${outcome.hops} hops`).toBe(200);
});

Then("the chain takes no more than five hops", async ({ request }) => {
  expect(chainOf(request).hops).toBeLessThanOrEqual(maxHops);
});
