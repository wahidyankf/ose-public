// oldSitePort returns the port the design-parity harness gives the old app. It reads DESIGN_PARITY_OLD_PORT: unset or
// empty keeps the committed default, 3101, so nothing changes for a run without the override. The value must be a
// whole port number from 1 to 65535. The helper has no Playwright import, so `node --test` can run it.
export const DEFAULT_OLD_SITE_PORT = 3101;

export function oldSitePort(value: string | undefined): number {
  if (value === undefined || value === "") {
    return DEFAULT_OLD_SITE_PORT;
  }
  const port = Number(value);
  if (!/^\d+$/.test(value) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`DESIGN_PARITY_OLD_PORT must be a port number from 1 to 65535, got "${value}"`);
  }
  return port;
}
