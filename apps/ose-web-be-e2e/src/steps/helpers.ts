import { expect, type APIRequestContext } from "@playwright/test";

export async function graphql(
  request: APIRequestContext,
  query: string,
  variables?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await request.post("/api/graphql", { data: { query, variables } });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { data?: Record<string, unknown>; errors?: unknown[] };
  expect(body.errors ?? []).toEqual([]);
  return body.data ?? {};
}

// Shared mutable state for cross-step communication
export const state: Record<string, unknown> = {};
