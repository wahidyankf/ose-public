import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers

const { When, Then } = createBdd();

When("the sitemap is generated", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  state.sitemapXml = await response.text();
});

Then("the sitemap contains a URL for the landing page", async () => {
  expect(state.sitemapXml as string).toContain("<loc>https://www.oseplatform.com</loc>");
});

Then("the sitemap contains a URL for the about page", async () => {
  expect(state.sitemapXml as string).toContain("<loc>https://www.oseplatform.com/about</loc>");
});

Then("the sitemap contains URLs for all update pages", async () => {
  expect(state.sitemapXml as string).toMatch(/<loc>https:\/\/www\.oseplatform\.com\/updates\/.+<\/loc>/);
});

Then("every sitemap URL is on the canonical host {string}", async ({}, host: string) => {
  const urls = [...(state.sitemapXml as string).matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) expect(url).toContain(host);
});

When("the robots.txt is generated", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBeTruthy();
  state.robotsTxt = await response.text();
});

Then("it allows all user agents", async () => {
  expect(state.robotsTxt as string).toContain("User-agent: *");
  expect(state.robotsTxt as string).toContain("Allow: /");
});

Then("it references the sitemap URL", async () => {
  expect(state.robotsTxt as string).toContain("Sitemap: https://www.oseplatform.com/sitemap.xml");
});

Then("the sitemap URL is on the canonical host {string}", async ({}, host: string) => {
  expect(state.robotsTxt as string).toContain(`https://${host}/sitemap.xml`);
});
