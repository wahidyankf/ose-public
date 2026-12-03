// Diagnostic probe: starts the built server, navigates the same URL twice per browser, prints statuses and request headers.
const { spawn } = require("node:child_process");
const root = process.argv[2];
const { firefox, chromium, webkit } = require(root + "/node_modules/@playwright/test");
(async () => {
  try {
    const route = "/en/learn/courses";
    const url = "http://localhost:3191" + route;
    for (const [name, type] of [
      ["firefox", firefox],
      ["chromium", chromium],
      ["webkit", webkit],
    ]) {
      const b = await type.launch();
      const ctx = await b.newContext();
      const page = await ctx.newPage();
      const seen = [];
      page.on("request", (rq) => {
        if (rq.url() === url) seen.push(rq);
      });
      const r1 = await page.goto(url);
      const h1 = await seen[0].allHeaders();
      const r2 = await page.goto(url);
      const h2 = await seen[1].allHeaders();
      console.log(
        name,
        "goto1",
        r1.status(),
        "etag",
        r1.headers()["etag"],
        "cc",
        r1.headers()["cache-control"],
        "lm",
        r1.headers()["last-modified"],
        "inm1",
        h1["if-none-match"],
        "ims1",
        h1["if-modified-since"],
      );
      console.log(name, "goto2", r2.status(), "inm2", h2["if-none-match"], "ims2", h2["if-modified-since"]);
      // fresh context in the same browser
      const ctx2 = await b.newContext();
      const p2 = await ctx2.newPage();
      const r3 = await p2.goto(url);
      console.log(name, "new-context goto", r3.status());
      await b.close();
    }
  } finally {
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
