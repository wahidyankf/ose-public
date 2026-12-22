// HTTP helpers for the Playwright E2E adapter. Every call goes through the
// page's own request context so cookies and origin match what the browser
// sends, and every exchange is recorded for the network-privacy assertions.
import type { Page } from "@playwright/test";
import { expectDefined } from "./assertions";
import { stateFor } from "./state";

export { inSequence } from "#support/sequence";

export const HTTP_STATUS_NOT_FOUND = 404;

export const HTTP_STATUS_OK = 200;

type RequestPage = Readonly<{
  request: Readonly<Pick<Page["request"], "fetch">>;
}>;

type NavigationPage = Readonly<Pick<Page, "content" | "goto">>;

export interface FetchOptions {
  readonly method?: string;
  readonly maxRedirects?: number;
  readonly headers?: Readonly<Record<string, string>>;
}

// The `fetchText` helper performs one recorded request and stores the response on the
// scenario state for the Then steps to assert.
export async function fetchText(page: RequestPage, url: string, options: FetchOptions = {}): Promise<void> {
  const state = stateFor(page);
  const method = options.method ?? "GET";
  state.exchanges.push({ method, url });
  state.lastUrl = url;
  const response = await page.request.fetch(url, {
    method,
    maxRedirects: options.maxRedirects,
    headers: options.headers,
  });
  state.status = response.status();
  state.body = await response.text();
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(response.headers())) {
    headers[name.toLowerCase()] = value;
  }
  state.headers = headers;
}

// The `gotoPage` helper navigates the real browser to a URL and stores the response on
// the scenario state, recording the exchange like any other request.
export async function gotoPage(page: NavigationPage, url: string): Promise<void> {
  const state = stateFor(page);
  state.exchanges.push({ method: "GET", url });
  state.lastUrl = url;
  const response = await page.goto(url);
  state.status = response?.status();
  state.body = await page.content();
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(response?.headers() ?? {})) {
    headers[name.toLowerCase()] = value;
  }
  state.headers = headers;
}

// The `statusOf` helper returns the last recorded response status.
export function statusOf(page: object): number {
  const { status } = stateFor(page);
  expectDefined(status, "no recorded response status");
  return status;
}

// The `bodyOf` helper returns the last recorded response body.
export function bodyOf(page: object): string {
  const { body } = stateFor(page);
  expectDefined(body, "no recorded response body");
  return body;
}

// The `headerOf` helper returns one last recorded response header, case-insensitively.
export function headerOf(page: object, name: string): string {
  return stateFor(page).headers?.[name.toLowerCase()] ?? "";
}

// The `locationOf` helper returns the Location header of the last recorded response.
export function locationOf(page: object): string {
  return headerOf(page, "location");
}
