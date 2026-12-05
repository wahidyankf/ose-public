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

// State for the api-level steps; browser steps keep their own page assertions.
export const backendState: Record<string, unknown> = {};
