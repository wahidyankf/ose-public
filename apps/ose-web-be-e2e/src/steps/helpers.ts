import type { APIRequestContext } from "@playwright/test";
import { expect } from "@playwright/test";

export function requireText(value: unknown, subject: string): string {
  if (typeof value !== "string") {
    throw new TypeError(`${subject} must be a string`);
  }
  return value;
}

function isFieldRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function requireFields(value: unknown, subject: string): Readonly<Record<string, unknown>> {
  if (!isFieldRecord(value)) {
    throw new TypeError(`${subject} must be an object`);
  }
  return value;
}

export function requireSequence(value: unknown, subject: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${subject} must be an array`);
  }
  return value;
}

export function requireRows(value: unknown, subject: string): readonly Readonly<Record<string, unknown>>[] {
  return requireSequence(value, subject).map((item: unknown) => requireFields(item, subject));
}

export async function graphql(
  request: Readonly<Pick<APIRequestContext, "post">>,
  query: string,
  variables?: Readonly<Record<string, unknown>>,
): Promise<Readonly<Record<string, unknown>>> {
  const response = await request.post("/api/graphql", { data: { query, variables } });
  expect(response.ok()).toBeTruthy();
  const raw: unknown = await response.json();
  const body = requireFields(raw, "GraphQL response");
  expect(body.errors ?? []).toEqual([]);
  return requireFields(body.data ?? {}, "GraphQL data");
}

// Shared mutable state for cross-step communication
export const state: Record<string, unknown> = {};
