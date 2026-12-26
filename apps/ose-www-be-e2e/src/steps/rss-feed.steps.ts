import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { requireText, state } from "./helpers";

// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the updates page
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed describes its channel as the reference feed does
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item descriptions carry the full update summary
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed dates use the reference GMT format

const { When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get">>;
}

When("the RSS feed is generated", async ({ request }: RequestFixtures) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  state.feedXml = await response.text();
});

Then("the feed has a channel with title {string}", async ({}: object, title: string) => {
  expect(requireText(state.feedXml, "RSS feed")).toContain(`<title>${title}</title>`);
});

Then("the feed has a channel link to the updates page", async () => {
  expect(requireText(state.feedXml, "RSS feed")).toContain("<link>https://www.oseplatform.com/updates/</link>");
});

Then("the feed has a channel description {string}", async ({}: object, description: string) => {
  expect(requireText(state.feedXml, "RSS feed")).toContain(`<description>${description}</description>`);
});

Then("the feed declares the language {string}", async ({}: object, language: string) => {
  expect(requireText(state.feedXml, "RSS feed")).toContain(`<language>${language}</language>`);
});

Then("the feed declares its self link {string}", async ({}: object, href: string) => {
  expect(requireText(state.feedXml, "RSS feed")).toContain(`<atom:link href="${href}" rel="self"`);
});

Then("the feed contains item elements for each update", async () => {
  const items = requireText(state.feedXml, "RSS feed").match(/<item>/gu) ?? [];
  expect(items.length).toBeGreaterThan(1);
});

Then("every feed link is on the canonical host {string}", async ({}: object, host: string) => {
  const links = [...requireText(state.feedXml, "RSS feed").matchAll(/<link>(?<link>.*?)<\/link>/gu)].map(
    (match: readonly string[]) => match[1],
  );
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    expect(link).toContain(host);
  }
});

Then("the feed entry has the title {string}", async ({}: object, title: string) => {
  expect(requireText(state.feedXml, "RSS feed")).toContain(`<title><![CDATA[${title}]]></title>`);
});

Then("the feed entry has a publication date", async () => {
  expect(requireText(state.feedXml, "RSS feed")).toMatch(/<pubDate>.+<\/pubDate>/u);
});

Then("the feed entry has a link to the update page", async () => {
  expect(requireText(state.feedXml, "RSS feed")).toMatch(/<link>https:\/\/www\.oseplatform\.com\/updates\/.+<\/link>/u);
});

Then("the feed entry has a description", async () => {
  expect(requireText(state.feedXml, "RSS feed")).toMatch(/<description>.+<\/description>/u);
});

function entryFor(xml: string, title: string): string {
  const entry = xml.split("<item>").find((item) => item.includes(`<![CDATA[${title}]]>`));
  expect(entry, title).toBeDefined();
  return requireText(entry, "RSS entry");
}

Then(
  "the feed item for {string} has the full description {string}",
  async ({}: object, title: string, description: string) => {
    const item = entryFor(requireText(state.feedXml, "RSS feed"), title);
    expect(item).toContain(`<description><![CDATA[${description}]]></description>`);
  },
);

Then(
  "the feed entry for {string} has the publication date {string}",
  async ({}: object, title: string, date: string) => {
    expect(entryFor(requireText(state.feedXml, "RSS feed"), title)).toContain(`<pubDate>${date}</pubDate>`);
  },
);
