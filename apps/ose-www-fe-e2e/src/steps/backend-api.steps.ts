import type { APIRequestContext } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";
import { fixtureUpdateSlugs } from "./fixture-content";
import { graphql, backendState } from "./backend-helpers";

// Api-level steps for the full-corpus run: the service scenarios execute
// through the same live boundary here, while the be-e2e home owns their
// static `@scenario` bindings.

const { Given: given, When: when, Then: then } = createBdd();
const { expect } = test;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new TypeError("Expected an object response");
  }
  return value;
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError("Expected an array response");
  }
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string") {
    throw new TypeError("Expected a string response");
  }
  return value;
}

function entryFor(xml: string, title: string): string {
  const entry = xml.split("<item>").find((item) => item.includes(`<![CDATA[${title}]]>`));
  expect(entry, title).toBeDefined();
  if (entry === undefined) {
    throw new TypeError(`Missing feed entry: ${title}`);
  }
  return entry;
}

when(
  "the content service retrieves the page by slug {string}",
  async ({ request }: { readonly request: APIRequestContext }, slug: string) => {
    const data = await graphql(
      request,
      `
        query ($slug: String!) {
          page(slug: $slug) {
            slug
            title
            html
            headings
            date
            summary
            tags
          }
        }
      `,
      { slug },
    );
    backendState.pageResult = data.page;
  },
);

when("the content service lists all updates", async ({ request }: { readonly request: APIRequestContext }) => {
  const data = await graphql(
    request,
    `
      {
        updates {
          slug
          title
          date
          summary
          tags
        }
      }
    `,
  );
  backendState.updatesResult = data.updates;
});

then("the response contains the page title", () => {
  expect(record(backendState.pageResult).title).toBeTruthy();
});

then("the response contains rendered HTML content", () => {
  expect(text(record(backendState.pageResult).html)).toContain("<");
});

then("the response contains extracted headings", () => {
  expect(array(record(backendState.pageResult).headings).length).toBeGreaterThan(0);
});

then("the updates are returned sorted by date descending", () => {
  const updates = array(backendState.updatesResult);
  const dates = updates.map((update: unknown) => text(record(update).date));
  expect(dates.slice(1).every((date, index) => date <= (dates[index] ?? ""))).toBe(true);
});

then("each update contains title, date, summary, and tags", () => {
  for (const update of array(backendState.updatesResult).map((value: unknown) => record(value))) {
    expect(update.title).toBeTruthy();
    expect(update.date).toBeTruthy();
    expect(update.summary).toBeTruthy();
    expect(update.tags).toBeTruthy();
  }
});

then("the draft page is not included in the results", () => {
  const updates = array(backendState.updatesResult).map((value: unknown) => record(value));
  expect(updates.every((update: Readonly<Record<string, unknown>>) => update.slug !== "2026-02-09-draft")).toBe(true);
});

then("the response is null", () => {
  expect(backendState.pageResult).toBeNull();
});

then("every listed update is one of the files in that directory", () => {
  const updates = array(backendState.updatesResult).map((value: unknown) => record(value));
  expect(updates.length).toBeGreaterThan(0);
  for (const update of updates) {
    expect(fixtureUpdateSlugs).toContain(String(update.slug));
  }
});

when(
  "a search query {string} is executed",
  async ({ request }: { readonly request: APIRequestContext }, query: string) => {
    const data = await graphql(
      request,
      `
        query ($q: String!) {
          search(query: $q) {
            title
            slug
            excerpt
          }
        }
      `,
      {
        q: query,
      },
    );
    backendState.searchResults = data.search;
  },
);

when(
  "a search query {string} is executed with limit {int}",
  async ({ request }: { readonly request: APIRequestContext }, query: string, limit: number) => {
    const data = await graphql(
      request,
      `
        query ($q: String!, $limit: Int) {
          search(query: $q, limit: $limit) {
            title
            slug
            excerpt
          }
        }
      `,
      { q: query, limit },
    );
    backendState.searchResults = data.search;
  },
);

then(
  "the results contain pages matching {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, term: string) => {
    const results = array(backendState.searchResults).map((value: unknown) => record(value));
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      expect(`${text(result.title)} ${text(result.slug)} ${text(result.excerpt)}`.toLowerCase()).toContain(
        term.toLowerCase(),
      );
    }
  },
);

then("each result contains a title, slug, and excerpt", () => {
  const [first] = array(backendState.searchResults);
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
});

then("the results are empty", () => {
  expect(array(backendState.searchResults)).toEqual([]);
});

then(
  "at most {int} results are returned",
  ({ request: _request }: { readonly request: APIRequestContext }, limit: number) => {
    expect(array(backendState.searchResults).length).toBeLessThanOrEqual(limit);
  },
);

when("the health endpoint is called", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  backendState.healthResult = await response.json();
});

then(
  "the response contains status {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, expectedStatus: string) => {
    expect(backendState.healthResult).toMatchObject({ status: expectedStatus });
  },
);

when("the RSS feed is generated", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  backendState.feedXml = await response.text();
});

then(
  "the feed has a channel with title {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, title: string) => {
    expect(text(backendState.feedXml)).toContain(`<title>${title}</title>`);
  },
);

then("the feed has a channel link to the updates page", () => {
  expect(text(backendState.feedXml)).toContain("<link>https://www.oseplatform.com/updates/</link>");
});

then(
  "the feed has a channel description {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, description: string) => {
    expect(text(backendState.feedXml)).toContain(`<description>${description}</description>`);
  },
);

then(
  "the feed declares the language {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, language: string) => {
    expect(text(backendState.feedXml)).toContain(`<language>${language}</language>`);
  },
);

then(
  "the feed declares its self link {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, href: string) => {
    expect(text(backendState.feedXml)).toContain(`<atom:link href="${href}" rel="self"`);
  },
);

then("the feed contains item elements for each update", () => {
  expect((text(backendState.feedXml).match(/<item>/gu) ?? []).length).toBeGreaterThan(1);
});

then(
  "every feed link is on the canonical host {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, host: string) => {
    const links = [...text(backendState.feedXml).matchAll(/<link>(?<value>.*?)<\/link>/gu)].map(
      ({ groups }: { readonly groups?: Readonly<Record<string, string>> | undefined }) => groups?.value,
    );
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toContain(host);
    }
  },
);

then(
  "the feed entry has the title {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, title: string) => {
    expect(text(backendState.feedXml)).toContain(`<title><![CDATA[${title}]]></title>`);
  },
);

then(
  "the feed item for {string} has the full description {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, title: string, description: string) => {
    expect(entryFor(text(backendState.feedXml), title)).toContain(
      `<description><![CDATA[${description}]]></description>`,
    );
  },
);

then(
  "the feed entry for {string} has the publication date {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, title: string, date: string) => {
    expect(entryFor(text(backendState.feedXml), title)).toContain(`<pubDate>${date}</pubDate>`);
  },
);

then("the feed entry has a publication date", () => {
  expect(text(backendState.feedXml)).toMatch(/<pubDate>.+<\/pubDate>/u);
});

then("the feed entry has a link to the update page", () => {
  expect(text(backendState.feedXml)).toMatch(/<link>https:\/\/www\.oseplatform\.com\/updates\/.+<\/link>/u);
});

then("the feed entry has a description", () => {
  expect(text(backendState.feedXml)).toMatch(/<description>.+<\/description>/u);
});

when("the sitemap is generated", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  backendState.sitemapXml = await response.text();
});

then("the sitemap contains a URL for the landing page", () => {
  expect(text(backendState.sitemapXml)).toContain("<loc>https://www.oseplatform.com</loc>");
});

then("the sitemap contains a URL for the about page", () => {
  expect(text(backendState.sitemapXml)).toContain("<loc>https://www.oseplatform.com/about</loc>");
});

then("the sitemap contains URLs for all update pages", () => {
  expect(text(backendState.sitemapXml)).toMatch(/<loc>https:\/\/www\.oseplatform\.com\/updates\/.+<\/loc>/u);
});

then(
  "every sitemap URL is on the canonical host {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, host: string) => {
    const urls = [...text(backendState.sitemapXml).matchAll(/<loc>(?<value>.*?)<\/loc>/gu)].map(
      ({ groups }: { readonly groups?: Readonly<Record<string, string>> | undefined }) => groups?.value,
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url).toContain(host);
    }
  },
);

when("the robots.txt is generated", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBeTruthy();
  backendState.robotsTxt = await response.text();
});

then("it allows all user agents", () => {
  expect(text(backendState.robotsTxt)).toContain("User-agent: *");
  expect(text(backendState.robotsTxt)).toContain("Allow: /");
});

then("it references the sitemap URL", () => {
  expect(text(backendState.robotsTxt)).toContain("Sitemap: https://www.oseplatform.com/sitemap.xml");
});

then(
  "the sitemap URL is on the canonical host {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, host: string) => {
    expect(text(backendState.robotsTxt)).toContain(`https://${host}/sitemap.xml`);
  },
);

async function expectIndexed(request: APIRequestContext, term: string): Promise<void> {
  const response = await request.get("/api/search", { params: { q: term } });
  expect(response.ok()).toBeTruthy();
  expect(array(await response.json()).length).toBeGreaterThan(0);
}

given(
  "the search endpoint index contains pages about {string} and {string}",
  async ({ request }: { readonly request: APIRequestContext }, first: string, second: string) => {
    await Promise.all([first, second].map(async (term) => expectIndexed(request, term)));
  },
);

when(
  "the search endpoint is queried for {string}",
  async ({ request }: { readonly request: APIRequestContext }, query: string) => {
    const response = await request.get("/api/search", { params: { q: query } });
    expect(response.ok()).toBeTruthy();
    backendState.searchResults = await response.json();
  },
);

then("each result contains a title, slug, excerpt, and href", () => {
  const [first] = array(backendState.searchResults);
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
  expect(first).toHaveProperty("href");
});
