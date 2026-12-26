// Sanitized evidence for the request-level htmx fragment cases. Evidence is written only when FRAGMENT_EVIDENCE_DIR
// is set, so a normal CI run creates no files. A record holds the case name, the request URI, the response identity
// (status, content type, cache control, the push URL when present, body length, and body digest), and the visible
// outcomes the case asserted. It never holds a body, a household or salary record, a source path, or other headers.
import { createHash } from "node:crypto";
import { promises } from "node:fs";
import path from "node:path";
import { bodyOf, headerOf, statusOf } from "./http";
import { hostEnv } from "./env";

const JSON_INDENT_SPACES = 2;

// FragmentSnapshot is the response identity and body of one recorded exchange, taken before the next request overwrites
// the scenario state.
export interface FragmentSnapshot {
  readonly status: number;
  readonly contentType: string;
  readonly cacheControl: string;
  readonly hxPushUrl: string;
  readonly body: string;
}

// The `snapshotOf` helper copies the last recorded response of the request context.
export function snapshotOf(request: object): FragmentSnapshot {
  return {
    status: statusOf(request),
    contentType: headerOf(request, "content-type"),
    cacheControl: headerOf(request, "cache-control"),
    hxPushUrl: headerOf(request, "hx-push-url"),
    body: bodyOf(request),
  };
}

// The `kebabCase` helper turns a test title into the evidence file stem.
export function kebabCase(title: string): string {
  return title
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
}

// The `writeFragmentEvidence` helper writes `<kebab-case-title>.json` into FRAGMENT_EVIDENCE_DIR. It does nothing when the variable
// is unset or empty.
export async function writeFragmentEvidence(
  title: string,
  requestUri: string,
  snapshot: FragmentSnapshot,
  assertedOutcomes: readonly string[],
): Promise<void> {
  const directory = hostEnv().FRAGMENT_EVIDENCE_DIR;
  if (directory === undefined || directory === "") {
    return;
  }
  const response: Record<string, string | number> = {
    status: snapshot.status,
    contentType: snapshot.contentType,
    cacheControl: snapshot.cacheControl,
    bodyBytes: globalThis.Buffer.byteLength(snapshot.body, "utf8"),
    bodySha256: createHash("sha256").update(snapshot.body, "utf8").digest("hex"),
  };
  if (snapshot.hxPushUrl !== "") {
    response.hxPushUrl = snapshot.hxPushUrl;
  }
  const record = {
    case: title,
    requestUri,
    response,
    assertedOutcomes: [...assertedOutcomes],
  };
  await promises.mkdir(directory, { recursive: true });
  await promises.writeFile(
    path.join(directory, `${kebabCase(title)}.json`),
    `${JSON.stringify(record, null, JSON_INDENT_SPACES)}\n`,
  );
}
