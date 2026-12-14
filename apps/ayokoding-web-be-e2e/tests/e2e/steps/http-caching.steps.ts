// Production caching steps over HTTP for the HTTP boundary adapter.
import { createBdd } from "playwright-bdd";
import { expect, type APIRequestContext } from "@playwright/test";
import { bodyOf, fetchText, headerOf, statusOf } from "../support/http";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The HTTP home runs the whole feature; no scenario is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/discovery/http-caching.feature: *

// The revalidating page, the two pages a validator must tell apart, and the permanent redirect of the real table.
const pageRoute = "/en/tools";
const distinctPageRoutes = ["/en/browse", "/en/tools"];
const permanentRedirectRoute = "/en/learn/information-security/by-example";

// The uncached responses the outline names, by the case the feature gives them.
const uncachedRoutes: Record<string, string> = {
  "search fragment": "/htmx/search?q=go",
  "missing page": "/en/not-a-real-page",
};

// The versioned htmx link the layout emits, as recipe HTTP-05 reads it.
const fingerprintedAssetPattern = /\/assets\/js\/htmx\.min\.js\?v=[^"]+/;

// CachingRecall holds one scenario's validators, responses, and target, keyed by its request context.
type CachingRecall = {
  validator?: string;
  original?: Record<string, string>;
  target?: string;
  etags: string[];
};

const recalls = new WeakMap<APIRequestContext, CachingRecall>();

function recall(request: APIRequestContext): CachingRecall {
  const existing = recalls.get(request);
  if (existing !== undefined) return existing;
  const created: CachingRecall = { etags: [] };
  recalls.set(request, created);
  return created;
}

// fingerprintedAssetRoute requests the page that links the asset and returns the versioned URL it names.
async function fingerprintedAssetRoute(request: APIRequestContext): Promise<string> {
  await fetchText(request, pageRoute);
  expect(statusOf(request)).toBe(200);
  const match = fingerprintedAssetPattern.exec(bodyOf(request));
  expect(match, "page links no fingerprinted htmx asset").not.toBeNull();
  return (match as RegExpExecArray)[0];
}

function expectHeader(request: APIRequestContext, name: string, want: string): void {
  expect(headerOf(request, name)).toBe(want);
}

Given("a reader holds a page response and its validator", async ({ request }) => {
  await fetchText(request, pageRoute);
  expect(statusOf(request)).toBe(200);
  const validator = headerOf(request, "etag");
  expect(validator, "page response carries no ETag").not.toBe("");
  recall(request).validator = validator;
  recall(request).original = {
    "cache-control": headerOf(request, "cache-control"),
    etag: validator,
  };
});

When("the reader requests the same page with that validator", async ({ request }) => {
  await fetchText(request, pageRoute, { headers: { "If-None-Match": recall(request).validator ?? "" } });
});

Then("the response is 304 with no body", async ({ request }) => {
  expect(statusOf(request)).toBe(304);
  expect(bodyOf(request)).toBe("");
});

// weakETag drops a leading "W/" so two validators compare by RFC 9110 weak comparison. The edge weakens a strong ETag
// when it compresses a 200 body; the 304 has no body to compress, so it keeps the strong form. Both name one validator.
function weakETag(validator: string): string {
  return validator.startsWith("W/") ? validator.slice(2) : validator;
}

Then("its cache headers equal the original response's", async ({ request }) => {
  const original = recall(request).original ?? {};
  expect(headerOf(request, "cache-control")).toBe(original["cache-control"]);
  const originalETag = original.etag ?? "";
  expect(originalETag, "original response carries no ETag").not.toBe("");
  expect(weakETag(headerOf(request, "etag"))).toBe(weakETag(originalETag));
});

When(/^a reader requests a (search fragment|missing page)$/, async ({ request }, kind: string) => {
  const route = uncachedRoutes[kind];
  if (route === undefined) throw new Error(`no uncached route is bound to the "${kind}" case`);
  await fetchText(request, route);
});

Then("the response carries Cache-Control no-store", async ({ request }) => {
  expectHeader(request, "cache-control", "no-store");
});

// The catalog outage is the unavailable-catalog config's server, started with its fixture, so no step builds it.
Given("the catalog is unavailable", async () => {});

When("a reader requests a page", async ({ request }) => {
  await fetchText(request, "/en");
});

Given("two different pages with the same locale", async ({ request }) => {
  recall(request).etags = [];
});

When("a reader requests each page", async ({ request }) => {
  for (const route of distinctPageRoutes) {
    await fetchText(request, route);
    expect(statusOf(request)).toBe(200);
    recall(request).etags.push(headerOf(request, "etag"));
  }
});

Then("the two ETag values differ", async ({ request }) => {
  const [first, second] = recall(request).etags;
  expect(first, "first page carries no ETag").not.toBe("");
  expect(second, "second page carries no ETag").not.toBe("");
  expect(first).not.toBe(second);
});

Given("a fingerprinted asset", async ({ request }) => {
  recall(request).target = await fingerprintedAssetRoute(request);
});

Given("the same asset requested without its fingerprint", async ({ request }) => {
  const versioned = await fingerprintedAssetRoute(request);
  recall(request).target = versioned.split("?")[0];
});

Given("a permanent redirect", async ({ request }) => {
  recall(request).target = permanentRedirectRoute;
});

When("a reader requests it", async ({ request }) => {
  // A permanent redirect is judged by its own answer, so the client does not follow it.
  await fetchText(request, recall(request).target ?? "", { maxRedirects: 0 });
});

Then("the response carries Cache-Control public, max-age=31536000, immutable", async ({ request }) => {
  expectHeader(request, "cache-control", "public, max-age=31536000, immutable");
});

Then("the response carries Cache-Control public, max-age=0, must-revalidate and an ETag", async ({ request }) => {
  expectHeader(request, "cache-control", "public, max-age=0, must-revalidate");
  expect(headerOf(request, "etag")).not.toBe("");
});

Then("the response carries Cache-Control public, max-age=3600", async ({ request }) => {
  expectHeader(request, "cache-control", "public, max-age=3600");
});

// DR-48 (Unit A): the one header case the be-e2e home covers, pinned to the
// live capture of row ZF-7.
const securityHeaders: Array<[string, string]> = [
  [
    "content-security-policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com;",
  ],
  ["referrer-policy", "strict-origin-when-cross-origin"],
  ["strict-transport-security", "max-age=63072000"],
  ["x-content-type-options", "nosniff"],
  ["x-frame-options", "SAMEORIGIN"],
  ["x-xss-protection", "1; mode=block"],
];

Then("the response carries the DR-48 security headers", async ({ request }) => {
  for (const [name, want] of securityHeaders) {
    expectHeader(request, name, want);
  }
});

// The missing page a header scenario requests, so its answer is a 404.
const missingPageRoute = "/en/not-a-real-page";

// HeaderReply holds one response of a header scenario: its target and the DR-48 security headers it carried.
type HeaderReply = { target: string; headers: Record<string, string> };
const headerReplies = new WeakMap<APIRequestContext, HeaderReply[]>();

When("a reader requests a fingerprinted asset, a missing page and a permanent redirect", async ({ request }) => {
  const asset = await fingerprintedAssetRoute(request);
  const replies: HeaderReply[] = [];
  for (const target of [asset, missingPageRoute, permanentRedirectRoute]) {
    // Each answer is judged by its own headers, so the client does not follow the redirect.
    await fetchText(request, target, { maxRedirects: 0 });
    const headers: Record<string, string> = {};
    for (const [name] of securityHeaders) {
      headers[name] = headerOf(request, name);
    }
    replies.push({ target, headers });
  }
  headerReplies.set(request, replies);
});

Then("each response carries the DR-48 security headers", async ({ request }) => {
  const replies = headerReplies.get(request) ?? [];
  expect(replies.length, "no response was requested").toBeGreaterThan(0);
  for (const reply of replies) {
    for (const [name, want] of securityHeaders) {
      expect(reply.headers[name], `${reply.target} ${name}`).toBe(want);
    }
  }
});
