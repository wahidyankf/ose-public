// Focused fragment-adjacent proof: the full-page query-parameter fallbacks behind the htmx regions keep working with and
// without script-driven swaps. Request-level: the spec reads each reply over HTTP and runs in the fixture project, with
// no browser. Fragment endpoints themselves are sibling-lane work; this spec locks the fallback contracts those fragments
// must preserve.
import { expect, test } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, fetchText, headerOf, statusOf } from "./support/http";
import { snapshotOf, writeFragmentEvidence } from "./support/fragment-evidence";

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

test("search falls back to full-page results without scripts", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/search?q=hello");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("/en/learn/courses/go-basics/learning/hello-world");
  expect(bodyOf(request)).not.toContain("/id/");
});

test("empty search input clears results without an error", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/search?q=%20%20");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  // AYB-122: a blank query prompts for one; data-search-empty stays reserved for no-match.
  expect(bodyOf(request)).toContain("data-search-prompt");
  expect(bodyOf(request)).not.toContain("data-search-empty");
  expect(bodyOf(request)).not.toContain("data-result=");
});

test("benchmark filters fall back to full-page rendering", async ({ request }: RequestFixtures) => {
  await fetchText(
    request,
    "/en/tools/ai-benchmark?harness=cursor&tier=planning&sub=gpt-5.6-terra&sub-harness=command-code",
  );
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain('value="cursor"');
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("benchmark recovers unknown filter values with defaults", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/tools/ai-benchmark?harness=nope&tier=nope");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain('data-count="123"');
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("calculator inputs fall back to full-page rendering", async ({ request }: RequestFixtures) => {
  await fetchText(
    request,
    "/en/tools/cost-of-living-calculator?city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore",
  );
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("SGD 4,718");
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("calculator rejects invalid arithmetic with an inline state", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/tools/cost-of-living-calculator?city=jakarta&role=mid&mode=standard&workers=1");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("data-invalid-filters");
  expect(bodyOf(request)).not.toContain("data-tool-estimate");
});

test("pages expose the htmx hooks the fragments will use", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/learn/courses/go-basics/learning/hello-world");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("/assets/js/htmx.min.js");
  expect(bodyOf(request)).toContain("data-search-dialog");
});

// Request-level fragment cases. Each sends the htmx request headers and asserts the fragment contract over HTTP only.
const htmxHeaders = { "HX-Request": "true", Accept: "text/html" };
const canonicalBenchmarkUrl = "/en/tools/ai-benchmark";
const canonicalCalculatorUrl = "/en/tools/cost-of-living-calculator";

function expectHtmlFragment(request: object): void {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(headerOf(request, "content-type")).toContain("text/html");
  expect(headerOf(request, "cache-control")).toBe("no-store");
}

function resultLinks(body: string): string[] {
  return [...body.matchAll(/data-result="(?<result>[^"]*)"/gu)].map((match: readonly string[]) => match[1] ?? "");
}

function expectNoInternalDetail(body: string): void {
  expect(body).not.toMatch(/goroutine \d+|panic:|runtime error|stack trace|apps\/ayokoding|\.go:\d+/u);
}

test("search accepts valid query", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/search?q=hello&limit=20";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  const results = resultLinks(fragment.body);
  expect(results).toContain("/en/learn/courses/go-basics/learning/hello-world");
  for (const url of results) {
    expect(url.startsWith("/en/")).toBe(true);
  }
  expectNoInternalDetail(fragment.body);

  await fetchText(request, "/en/search?q=hello");
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(resultLinks(bodyOf(request))).toEqual(results);
  expectNoInternalDetail(bodyOf(request));

  await fetchText(request, "/htmx/search?q=%20%20", { headers: htmxHeaders });
  expectHtmlFragment(request);
  expect(bodyOf(request)).toContain("data-search-empty");
  expect(bodyOf(request)).not.toContain("data-result=");

  await writeFragmentEvidence("search accepts valid query", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    "ordered current-locale result links, all under /en/",
    "full page route /en/search?q=hello lists the same result links in the same order",
    "whitespace-only query renders data-search-empty with no data-result",
    "no source path, stack, goroutine, or panic text",
  ]);
});

test("search rejects malformed query", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/search?q=%12&limit=999";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  expect(fragment.body).toContain('data-code="invalid_search"');
  expect(fragment.body).not.toContain("data-result=");
  expectNoInternalDetail(fragment.body);

  await writeFragmentEvidence("search rejects malformed query", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    'inline data-code="invalid_search"',
    "no result links",
    "no source path, stack, goroutine, or panic text",
  ]);
});

test("benchmark recovers scalar values", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/benchmark?harness=unknown-harness&tier=unknown-tier";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  expect(fragment.body).toContain('data-count="123"');
  expect(headerOf(request, "hx-push-url")).toBe(canonicalBenchmarkUrl);
  expectNoInternalDetail(fragment.body);

  await writeFragmentEvidence("benchmark recovers scalar values", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    'defaults roster renders data-count="123"',
    "HX-Push-Url is the canonical /en/tools/ai-benchmark",
    "no source path, stack, goroutine, or panic text",
  ]);
});

test("benchmark rejects nested values", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/benchmark?harness[x]=1";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  expect(fragment.body).toContain("invalid_filters");
  expect(fragment.body).toContain("data-invalid-filters");
  expect(fragment.body).not.toContain("[x]");
  expectNoInternalDetail(fragment.body);

  await writeFragmentEvidence("benchmark rejects nested values", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    "inline invalid_filters state",
    "no echo of the nested payload, no source detail, stack, goroutine, or panic text",
  ]);
});

test("calculator applies valid values", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/calculator?tab=cost&adults=1&preschool=0&schoolkids=0&area=center";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  expect(fragment.body).toContain("SGD 4,718");
  expect(headerOf(request, "hx-push-url")).toBe(canonicalCalculatorUrl);
  expectNoInternalDetail(fragment.body);

  await writeFragmentEvidence("calculator applies valid values", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    "rendered cost result matches the shared essentials vector (SGD 4,718)",
    "HX-Push-Url is the canonical /en/tools/cost-of-living-calculator",
    "no source path, stack, goroutine, or panic text",
  ]);
});

test("calculator rejects nested values", async ({ request }: RequestFixtures) => {
  const requestUri = "/htmx/calculator?adults[x]=1";
  await fetchText(request, requestUri, { headers: htmxHeaders });
  expectHtmlFragment(request);
  const fragment = snapshotOf(request);
  expect(fragment.body).toContain("invalid_filters");
  expect(fragment.body).toContain("data-invalid-filters");
  expect(fragment.body).not.toContain("data-tool-estimate");
  expect(fragment.body).not.toContain("[x]");
  expectNoInternalDetail(fragment.body);

  await writeFragmentEvidence("calculator rejects nested values", requestUri, fragment, [
    "status 200, text/html, cache-control no-store",
    "inline invalid_filters state",
    "no data-tool-estimate, so no finite estimate is shown",
    "no echo of the nested payload, no source detail, stack, goroutine, or panic text",
  ]);
});
