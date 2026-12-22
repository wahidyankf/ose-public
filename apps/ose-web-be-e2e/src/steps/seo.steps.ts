import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { requireText, state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers

const { When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get">>;
}

When("the sitemap is generated", async ({ request }: RequestFixtures) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  state.sitemapXml = await response.text();
});

Then("the sitemap contains a URL for the landing page", async () => {
  expect(requireText(state.sitemapXml, "sitemap")).toContain("<loc>https://www.oseplatform.com</loc>");
});

Then("the sitemap contains a URL for the about page", async () => {
  expect(requireText(state.sitemapXml, "sitemap")).toContain("<loc>https://www.oseplatform.com/about</loc>");
});

Then("the sitemap contains URLs for all update pages", async () => {
  expect(requireText(state.sitemapXml, "sitemap")).toMatch(/<loc>https:\/\/www\.oseplatform\.com\/updates\/.+<\/loc>/u);
});

Then("every sitemap URL is on the canonical host {string}", async ({}: object, host: string) => {
  const urls = [...requireText(state.sitemapXml, "sitemap").matchAll(/<loc>(?<location>.*?)<\/loc>/gu)].map(
    (match: readonly string[]) => match[1],
  );
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(url).toContain(host);
  }
});

When("the robots.txt is generated", async ({ request }: RequestFixtures) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBeTruthy();
  state.robotsTxt = await response.text();
});

Then("it allows all user agents", async () => {
  expect(requireText(state.robotsTxt, "robots.txt")).toContain("User-agent: *");
  expect(requireText(state.robotsTxt, "robots.txt")).toContain("Allow: /");
});

Then("it references the sitemap URL", async () => {
  expect(requireText(state.robotsTxt, "robots.txt")).toContain("Sitemap: https://www.oseplatform.com/sitemap.xml");
});

Then("the sitemap URL is on the canonical host {string}", async ({}: object, host: string) => {
  expect(requireText(state.robotsTxt, "robots.txt")).toContain(`https://${host}/sitemap.xml`);
});
