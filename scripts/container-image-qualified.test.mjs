// Podman with no unqualified-search registries configured rejects a bare Docker Hub name such as `nats:latest`
// ("short-name did not resolve"), and a fresh CI runner has no cached copy to fall back on. Every image that a
// supported compose file or Dockerfile pulls must therefore name its registry. A `FROM` that names an earlier build
// stage pulls nothing and is exempt, and `scratch` is the empty base.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const SCANNED_ROOTS = ["apps", "infra", "libs", "scripts"];
const SKIPPED_DIRS = new Set([
  ".git",
  ".next",
  "bin",
  "content",
  "coverage",
  "dist",
  "generated-reports",
  "local-tmp",
  "node_modules",
  "obj",
  "worktrees",
]);
const COMPOSE_NAME = /^(?:docker-)?compose(?:\.[\w-]+)*\.ya?ml$/u;
const DOCKERFILE_NAME = /^Dockerfile(?:\.[\w-]+)*$/u;
const CONTAINER_PATHS = SCANNED_ROOTS.flatMap((root) =>
  ["Dockerfile*", "compose*.yml", "compose*.yaml", "docker-compose*.yml", "docker-compose*.yaml"].map(
    (name) => `:(glob)${root}/**/${name}`,
  ),
);

/**
 * @param {string} file - Repository-relative file path.
 * @returns {boolean}
 */
const isComposeFile = (file) => COMPOSE_NAME.test(path.basename(file));
/**
 * @param {string} file - Repository-relative file path.
 * @returns {boolean}
 */
const isDockerfile = (file) => DOCKERFILE_NAME.test(path.basename(file));

/**
 * @param {string} root - Repository root.
 * @returns {string[]}
 */
function discoverContainerFiles(root) {
  const checkout = realpathSync(root);
  const gitRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: checkout, encoding: "utf8" }).trim();
  if (realpathSync(gitRoot) !== checkout) {
    throw new Error("Container inventory requires its own repository root");
  }
  const inventory = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...CONTAINER_PATHS],
    { cwd: checkout, encoding: "utf8" },
  );
  return (
    [...new Set(inventory.split("\0").filter(Boolean))]
      // Keep the established project and teaching-content boundaries.
      .filter(
        (file) =>
          !file
            .split("/")
            .slice(0, -1)
            .some((directory) => SKIPPED_DIRS.has(directory)),
      )
      .filter((file) => isComposeFile(file) || isDockerfile(file))
      .filter((file) => {
        const candidate = path.resolve(checkout, file);
        const metadata = lstatSync(candidate, { throwIfNoEntry: false });
        if (metadata === undefined) {
          return false;
        }
        if (!metadata.isFile() || realpathSync(candidate) !== candidate) {
          throw new Error(`Container file is not a regular checkout file: ${file}`);
        }
        return true;
      })
      .toSorted()
  );
}

const containerFiles = discoverContainerFiles(ROOT);

/**
 * @param {string} text - Compose file contents.
 * @returns {string[]}
 */
function composeImages(text) {
  return [...text.matchAll(/^\s*image:[ \t]*["']?(?<image>[^\s"'#]+)/gmu)].map((match) => {
    const image = match.groups?.image;
    if (image === undefined) {
      throw new Error("Expected a captured image reference");
    }
    return image;
  });
}

/**
 * Returns the base images a Dockerfile pulls: every FROM whose image is neither scratch nor an earlier stage.
 * @param {string} text - Dockerfile contents.
 * @returns {string[]}
 */
function pulledBaseImages(text) {
  const stages = new Set(["scratch"]);
  /** @type {string[]} */
  const pulled = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!/^FROM\s/iu.test(trimmed)) {
      continue;
    }
    const [image, keyword, stage] = trimmed
      .split(/\s+/u)
      .slice(1)
      .filter((token) => !token.startsWith("--"));
    if (image === undefined) {
      throw new Error("A FROM directive must name a base image");
    }
    if (!stages.has(image.toLowerCase())) {
      pulled.push(image);
    }
    if (keyword?.toUpperCase() === "AS" && stage) {
      stages.add(stage.toLowerCase());
    }
  }
  return pulled;
}

/**
 * A registry reference has a path and a host (a dot, a port, or localhost) in its first segment.
 * @param {string} reference - Pulled image reference.
 * @returns {boolean}
 */
function namesRegistry(reference) {
  const [host = "", ...imagePath] = reference.split("/");
  return imagePath.length > 0 && (host === "localhost" || /[.:]/u.test(host));
}

/**
 * @param {string} file - Repository-relative file path.
 * @returns {string}
 */
const readRepo = (file) => readFileSync(path.resolve(ROOT, file), "utf8");

/**
 * @param {string} root - Repository root.
 * @param {string[]} files - Discovered candidate container files.
 * @returns {string[]}
 */
function findDockerfileOffenders(root, files) {
  return files
    .filter((file) => isDockerfile(file))
    .flatMap((file) =>
      pulledBaseImages(readFileSync(path.resolve(root, file), "utf8"))
        .filter((image) => !namesRegistry(image))
        .map((image) => `${file}: FROM ${image}`),
    );
}

test("the scan reaches the known supported compose files and Dockerfiles", () => {
  for (const expected of ["infra/dev/organiclever-www/docker-compose.yml", "apps/organiclever-www/Dockerfile"]) {
    assert.ok(containerFiles.includes(expected), `${expected} is not scanned`);
  }
});

test("every image a supported compose file declares names its registry", () => {
  const offenders = containerFiles
    .filter((file) => isComposeFile(file))
    .flatMap((file) =>
      composeImages(readRepo(file))
        .filter((image) => !namesRegistry(image))
        .map((image) => `${file}: image: ${image}`),
    );
  assert.deepEqual(offenders, []);
});

test("every base image a supported Dockerfile pulls names its registry", () => {
  const offenders = findDockerfileOffenders(ROOT, containerFiles);
  assert.deepEqual(offenders, []);
});

test("container inventory excludes ignored generated templates but still checks an operational candidate", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ose-container-inventory-"));
  try {
    const env = {
      PATH: "/usr/bin:/bin",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CEILING_DIRECTORIES: tmpdir(),
    };
    execFileSync("git", ["init", "-q", "--template=", root], { cwd: root, env });
    for (const directory of SCANNED_ROOTS) {
      mkdirSync(path.join(root, directory));
    }
    const ignoredDirectory = path.join(root, "apps/service/deps/phoenix/priv/templates");
    mkdirSync(ignoredDirectory, { recursive: true });
    writeFileSync(path.join(root, ".gitignore"), "/apps/service/deps/\n");
    const placeholder = `FROM \${BUILDER_IMAGE}\n`;
    writeFileSync(path.join(ignoredDirectory, "Dockerfile.eex"), placeholder);
    writeFileSync(path.join(root, "apps/service/Dockerfile.candidate"), placeholder);
    writeFileSync(path.join(root, "infra/compose.yml"), "services: {}\n");

    const files = discoverContainerFiles(root);
    assert.deepEqual(files, ["apps/service/Dockerfile.candidate", "infra/compose.yml"]);
    assert.deepEqual(findDockerfileOffenders(root, files), [
      `apps/service/Dockerfile.candidate: FROM \${BUILDER_IMAGE}`,
    ]);
    symlinkSync(path.join(ignoredDirectory, "Dockerfile.eex"), path.join(root, "apps/service/Dockerfile.link"));
    assert.throws(() => discoverContainerFiles(root), /Container file is not a regular checkout file/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a FROM naming an earlier stage is exempt, a later stage is not, and a bare Docker Hub name is flagged", () => {
  const staged = "FROM docker.io/library/node:24-alpine AS deps\nFROM deps AS builder\nFROM scratch\n";
  assert.deepEqual(pulledBaseImages(staged), ["docker.io/library/node:24-alpine"]);
  assert.deepEqual(pulledBaseImages("FROM builder\nFROM node:24-alpine AS builder\n"), ["builder", "node:24-alpine"]);
  assert.equal(namesRegistry("node:24-alpine"), false);
  assert.equal(namesRegistry("library/node:24-alpine"), false);
  assert.equal(namesRegistry("localhost:5000/node:24"), true);
});
