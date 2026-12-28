// HTTP helpers for the HTTP boundary adapter. Every call goes through the
// request context with GET only, and every exchange is recorded on the scenario
// state for the Then steps to assert. No helper retries a request.
import type { APIRequestContext } from "@playwright/test";
import { expectDefined } from "./assertions";
import { stateFor } from "./state";

export const HTTP_STATUS_OK = 200;
export const HTTP_STATUS_NOT_MODIFIED = 304;
export const HTTP_STATUS_PERMANENT_REDIRECT = 308;
export const HTTP_STATUS_BAD_REQUEST = 400;
export const HTTP_STATUS_NOT_FOUND = 404;
export const HTTP_STATUS_INTERNAL_SERVER_ERROR = 500;
export const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;

export interface FetchOptions {
  readonly maxRedirects?: number;
  readonly headers?: Readonly<Record<string, string>>;
}

// The `fetchText` helper performs one recorded GET and stores the response on the scenario state.
export async function fetchText(
  request: Readonly<Pick<APIRequestContext, "fetch">>,
  url: string,
  options: FetchOptions = {},
): Promise<void> {
  const state = stateFor(request);
  state.exchanges.push({ method: "GET", url });
  state.lastUrl = url;
  const response = await request.fetch(url, {
    method: "GET",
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

// The `statusOf` helper returns the last recorded response status.
export function statusOf(request: object): number {
  const { status } = stateFor(request);
  expectDefined(status, "no recorded response status");
  return status;
}

// The `bodyOf` helper returns the last recorded response body.
export function bodyOf(request: object): string {
  const { body } = stateFor(request);
  expectDefined(body, "no recorded response body");
  return body;
}

// The `headerOf` helper returns one last recorded response header, case-insensitively.
export function headerOf(request: object, name: string): string {
  return stateFor(request).headers?.[name.toLowerCase()] ?? "";
}

// The `locationOf` helper returns the Location header of the last recorded response.
export function locationOf(request: object): string {
  return headerOf(request, "location");
}
