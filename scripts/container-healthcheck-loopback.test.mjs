// Podman resolves `localhost` to ::1 first, but the Next.js servers listen on IPv4 only and BusyBox wget does not
// fall back to 127.0.0.1, so an in-container healthcheck that names `localhost` stays unhealthy under Podman.
// Every probe must name the IPv4 loopback address.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const CONTAINER_FILES = ["infra/dev/organiclever-www/docker-compose.yml", "apps/organiclever-www/Dockerfile"];
const URL_PATTERN = /https?:\/\/[^\s"']+/gu;

/** @param {string} relativePath
 * @returns {string[]}
 */
function probeUrlsIn(relativePath) {
  return readFileSync(path.resolve(ROOT, relativePath), "utf8")
    .split("\n")
    .filter((line) => line.includes("wget"))
    .flatMap((line) => line.match(URL_PATTERN) ?? []);
}

test("no healthcheck probe in a container file names localhost", () => {
  const offenders = CONTAINER_FILES.flatMap((file) =>
    probeUrlsIn(file)
      .filter((url) => url.includes("localhost"))
      .map((url) => `${file}: ${url}`),
  );
  assert.deepEqual(offenders, []);
});

test("each container file probes the IPv4 loopback 127.0.0.1", () => {
  const offenders = CONTAINER_FILES.flatMap((file) => {
    const probes = probeUrlsIn(file);
    if (probes.length === 0) {
      return [`${file}: no healthcheck probe found`];
    }
    return probes.filter((url) => !url.startsWith("http://127.0.0.1:")).map((url) => `${file}: ${url}`);
  });
  assert.deepEqual(offenders, []);
});
