// siteOrigin is the origin the HTTP home's real-corpus server answers under. The real-corpus Playwright webServer
// starts the server with it as AYOKODING_WEB_SITE_URL. A BASE_URL run names the origin of the server it targets
// through the same variable. It is a local placeholder, never a production host.
export const siteOrigin: string = process.env.AYOKODING_WEB_SITE_URL ?? "http://localhost:3191";
