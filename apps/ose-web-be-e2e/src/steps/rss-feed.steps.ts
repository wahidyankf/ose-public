import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the site
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields

const { When, Then } = createBdd();

When("the RSS feed is generated", async ({ request }) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  state.feedXml = await response.text();
});

Then("the feed has a channel with title {string}", async ({}, title: string) => {
  expect(state.feedXml as string).toContain(`<title>${title}</title>`);
});

Then("the feed has a channel link to the site URL", async () => {
  expect(state.feedXml as string).toContain("<link>https://www.oseplatform.com</link>");
});

Then("the feed contains item elements for each update", async () => {
  const items = (state.feedXml as string).match(/<item>/g) ?? [];
  expect(items.length).toBeGreaterThan(1);
});

Then("every feed link is on the canonical host {string}", async ({}, host: string) => {
  const links = [...(state.feedXml as string).matchAll(/<link>(.*?)<\/link>/g)].map((match) => match[1]);
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) expect(link).toContain(host);
});

Then("the feed entry has the title {string}", async ({}, title: string) => {
  expect(state.feedXml as string).toContain(`<title>${title}</title>`);
});

Then("the feed entry has a publication date", async () => {
  expect(state.feedXml as string).toMatch(/<pubDate>.+<\/pubDate>/);
});

Then("the feed entry has a link to the update page", async () => {
  expect(state.feedXml as string).toMatch(/<link>https:\/\/www\.oseplatform\.com\/updates\/.+<\/link>/);
});

Then("the feed entry has a description", async () => {
  expect(state.feedXml as string).toMatch(/<description>.+<\/description>/);
});
