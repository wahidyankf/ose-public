// resolveSiteOrigin names the origin the expected URLs are built from. A local run uses AYOKODING_WEB_SITE_URL, the
// origin the real-corpus Playwright webServer starts the server with: a local placeholder, never a production host. A
// BASE_URL run that sets no site URL expects the origin it targets, so the canonical, sitemap, feed, and robots
// assertions name the host under test.
export function resolveSiteOrigin(env: { AYOKODING_WEB_SITE_URL?: string; BASE_URL?: string }): string {
  const configured = env.AYOKODING_WEB_SITE_URL || env.BASE_URL || "http://localhost:3191";
  return configured.replace(/\/+$/, "");
}

export const siteOrigin: string = resolveSiteOrigin(process.env);
