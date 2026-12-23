// Per-test scenario state for the Playwright E2E adapter. Playwright gives
// every test a fresh page, so keying state by the page object keeps scenarios
// isolated without fixtures or globals. All steps take `{ page }` and share
// this bag, mirroring the godog World's single per-scenario record.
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
  locale?: string;
  theme?: string;
  sidebarWidth?: number;
  mobileNavOpen?: boolean;
  searchOpen?: boolean;
  focus?: string;
  clipboard?: string;
  clipboardGrant?: boolean;
  lessonRoute?: string;
  lessonWitness?: { route: string; prev: string; next: string; text: string };
  cardVisits?: { title: string; href: string; heading: string }[];
  draftRoutes?: string[];
  draftVisits?: { route: string; status: number }[];
  progressLesson?: { route: string; key: string };
  courseSequence?: { key: string; href: string; title: string }[];
  searchResultTitle?: string;
  searchPickedHref?: string;
  calcResultRequests?: string[];
  otherUrl?: string;
  dialogMessage?: string;
  pathId?: string;
  courseId?: string;
  startTarget?: string;
  journey?: string;
  mode?: string;
  envPort?: string;
  flagPort?: string;
  spawnedUrl?: string;
  spawnedPort?: number;
  diagnostic?: string;
  shortcode?: string;
  linkHref?: string;
  hashes?: Record<string, string>;
  learnPage?: string;
  corpusEnv?: Record<string, string>;
  fragments?: { target: string; status: number; body: string }[];
  exchanges: RecordedExchange[];
  owned: OwnedServer[];
}

const states = new WeakMap<object, ScenarioState>();

// The `stateFor` helper returns the scenario state for a page, creating it on first use.
export function stateFor(page: object): ScenarioState {
  const existing = states.get(page);
  if (existing !== undefined) {
    return existing;
  }
  const created: ScenarioState = { exchanges: [], owned: [] };
  states.set(page, created);
  return created;
}

// The `trackOwned` helper registers a scenario-owned server for After-hook cleanup.
export function trackOwned(page: object, server: OwnedServer): void {
  stateFor(page).owned.push(server);
}
