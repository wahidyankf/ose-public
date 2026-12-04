// Sanitized evidence for the request-level htmx fragment cases. Evidence is written only when FRAGMENT_EVIDENCE_DIR
// is set, so a normal CI run creates no files. A record holds the case name, the request URI, the response identity
// (status, content type, cache control, the push URL when present, body length, and body digest), and the visible
// outcomes the case asserted. It never holds a body, a household or salary record, a source path, or other headers.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { APIRequestContext } from "@playwright/test";
import { bodyOf, headerOf, statusOf } from "./http";

// FragmentSnapshot is the response identity and body of one recorded exchange, taken before the next request overwrites
// the scenario state.
export type FragmentSnapshot = {
  status: number;
  contentType: string;
  cacheControl: string;
  hxPushUrl: string;
  body: string;
};

// snapshotOf copies the last recorded response of the request context.
export function snapshotOf(request: APIRequestContext): FragmentSnapshot {
  return {
    status: statusOf(request),
    contentType: headerOf(request, "content-type"),
    cacheControl: headerOf(request, "cache-control"),
    hxPushUrl: headerOf(request, "hx-push-url"),
    body: bodyOf(request),
  };
}

// kebabCase turns a test title into the evidence file stem.
export function kebabCase(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// writeFragmentEvidence writes `<kebab-case-title>.json` into FRAGMENT_EVIDENCE_DIR. It does nothing when the variable
// is unset or empty.
export function writeFragmentEvidence(
  title: string,
  requestUri: string,
  snapshot: FragmentSnapshot,
  assertedOutcomes: readonly string[],
): void {
  const directory = process.env.FRAGMENT_EVIDENCE_DIR;
  if (directory === undefined || directory === "") return;
  const response: Record<string, string | number> = {
    status: snapshot.status,
    contentType: snapshot.contentType,
    cacheControl: snapshot.cacheControl,
    bodyBytes: Buffer.byteLength(snapshot.body, "utf8"),
    bodySha256: createHash("sha256").update(snapshot.body, "utf8").digest("hex"),
  };
  if (snapshot.hxPushUrl !== "") response.hxPushUrl = snapshot.hxPushUrl;
  const record = {
    case: title,
    requestUri,
    response,
    assertedOutcomes: [...assertedOutcomes],
  };
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, `${kebabCase(title)}.json`), `${JSON.stringify(record, null, 2)}\n`);
}
