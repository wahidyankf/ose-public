// Per-test scenario state for the HTTP boundary adapter. Playwright gives every
// test its own request context, so keying state by that object keeps scenarios
// isolated without globals. Steps take `{ request }` and share this bag.
export interface RecordedExchange {
  method: string;
  url: string;
}

export interface OwnedServer {
  readonly port: number;
  readonly close: () => Promise<void>;
}

export interface ScenarioState {
  status?: number;
  body?: string;
  headers?: Record<string, string>;
  lastUrl?: string;
  spawnedUrl?: string;
  learnPage?: string;
  exchanges: RecordedExchange[];
  owned: OwnedServer[];
}

const states = new WeakMap<object, ScenarioState>();

// The `stateFor` helper returns the scenario state for a request context, creating it on first use.
export function stateFor(request: object): ScenarioState {
  const existing = states.get(request);
  if (existing !== undefined) {
    return existing;
  }
  const created: ScenarioState = { exchanges: [], owned: [] };
  states.set(request, created);
  return created;
}

// The `trackOwned` helper registers a scenario-owned server for After-hook cleanup.
export function trackOwned(request: object, server: OwnedServer): void {
  stateFor(request).owned.push(server);
}
