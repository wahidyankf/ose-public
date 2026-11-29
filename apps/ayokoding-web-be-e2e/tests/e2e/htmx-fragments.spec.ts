// Focused fragment-adjacent proof: the full-page query-parameter fallbacks behind the htmx regions keep working with and
// without script-driven swaps. Request-level: the spec reads each reply over HTTP and runs in the fixture project, with
// no browser. Fragment endpoints themselves are sibling-lane work; this spec locks the fallback contracts those fragments
// must preserve.
import { expect, test } from "@playwright/test";
import { bodyOf, fetchText, statusOf } from "./support/http";

test("search falls back to full-page results without scripts", async ({ request }) => {
  await fetchText(request, "/en/search?q=hello");
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain("/en/learn/courses/go-basics/learning/hello-world");
  expect(bodyOf(request)).not.toContain("/id/");
});

test("empty search input clears results without an error", async ({ request }) => {
  await fetchText(request, "/en/search?q=%20%20");
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain("data-search-empty");
  expect(bodyOf(request)).not.toContain("data-result=");
});

test("benchmark filters fall back to full-page rendering", async ({ request }) => {
  await fetchText(
    request,
    "/en/tools/ai-benchmark?harness=cursor&tier=planning&sub=gpt-5.6-terra&sub-harness=command-code",
  );
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain('value="cursor"');
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("benchmark recovers unknown filter values with defaults", async ({ request }) => {
  await fetchText(request, "/en/tools/ai-benchmark?harness=nope&tier=nope");
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain('data-count="109"');
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("calculator inputs fall back to full-page rendering", async ({ request }) => {
  await fetchText(
    request,
    "/en/tools/cost-of-living-calculator?city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore",
  );
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain("SGD 4,718");
  expect(bodyOf(request)).toContain("data-encoded-state");
});

test("calculator rejects invalid arithmetic with an inline state", async ({ request }) => {
  await fetchText(request, "/en/tools/cost-of-living-calculator?city=jakarta&role=mid&mode=standard&workers=1");
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain("data-invalid-filters");
  expect(bodyOf(request)).not.toContain("data-tool-estimate");
});

test("pages expose the htmx hooks the fragments will use", async ({ request }) => {
  await fetchText(request, "/en/learn/courses/go-basics/learning/hello-world");
  expect(statusOf(request)).toBe(200);
  expect(bodyOf(request)).toContain("/assets/js/htmx.min.js");
  expect(bodyOf(request)).toContain("data-search-dialog");
});
