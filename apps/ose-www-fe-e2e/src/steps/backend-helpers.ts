import type { APIRequestContext } from "@playwright/test";
import { test } from "playwright-bdd";

const { expect } = test;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function graphql(
  request: APIRequestContext,
  query: string,
  variables?: Readonly<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  const response = await request.post("/api/graphql", { data: { query, variables } });
  expect(response.ok()).toBeTruthy();
  const body: unknown = await response.json();
  if (!isRecord(body)) {
    throw new TypeError("Invalid GraphQL response body");
  }
  const { errors } = body;
  if (errors !== undefined && errors !== null && !Array.isArray(errors)) {
    throw new TypeError("Invalid GraphQL errors");
  }
  expect(errors ?? []).toEqual([]);
  const { data } = body;
  if (data === undefined || data === null) {
    return {};
  }
  if (!isRecord(data)) {
    throw new TypeError("Invalid GraphQL data");
  }
  return data;
}

// State for the api-level steps; browser steps keep their own page assertions.
export const backendState: Record<string, unknown> = {};
