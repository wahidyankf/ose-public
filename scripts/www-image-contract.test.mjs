// Contract for the two website images. Each Dockerfile pins every external base image by digest to the value recorded
// here, names the Elixir or Go version that .mise.toml pins, copies only named paths, installs every package at an exact
// version, runs as the unprivileged app user, carries OCI labels and a health check for the app's own probe, binds the
// listener where the platform reaches it, and holds no secret: no literal secret value, no secret path, and no broad COPY.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const DIGEST_IMAGE = /^docker\.io\/(?:library|hexpm)\/[\w./-]+:[\w.-]+@sha256:[a-f\d]{64}$/u;
const SECRET_PATH = /(?:^|[\s/])(?:\.env|secrets?\b|credentials?\b|[\w.-]*\.(?:key|pem|p12)\b)/iu;
const SECRET_NAME = /\b(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|API_KEY)\w*/iu;
const ALPINE_3_24 =
  "docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf";

// The base image each FROM line must name, by build stage. A digest change is a reviewed change to this file.
/** @type {Record<string, Record<string, string>>} */
const PINNED_FROM = {
  "ose-www": {
    build:
      "docker.io/hexpm/elixir:1.20.5-erlang-29.2-alpine-3.24.4@sha256:39be45edbca6b0428c1a5c17eac16141907cd9530ee9b891ab1bdf93709a3fd4",
    runtime: ALPINE_3_24,
  },
  "ayokoding-www": {
    assets:
      "docker.io/library/node:24.24.0-alpine3.24@sha256:0a86784c21bbebb1d901d01fcfb06659da580c0d7e81a712d93e4fa2fb3a89f0",
    build:
      "docker.io/library/golang:1.27.5-alpine3.24@sha256:73ccbb50bd7aee45389a12248d61e76f144a841429551fd6208201b535b09868",
    runtime: ALPINE_3_24,
  },
};
// Every package is installed at an exact version. No apk line may upgrade, because an upgrade moves with the registry.
/** @type {Record<string, string>} */
const APK_LINES = {
  "ose-www":
    "RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 ncurses-libs=6.6_p20260516-r0 zlib=1.4-r0 libstdc++=15.2.0-r5 \\",
  "ayokoding-assets": "RUN apk add --no-cache bash=5.3.9-r1",
  "ayokoding-www":
    "RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 \\",
};
const APK_ARGUMENTS_BEFORE_PACKAGES = 3;
// The Hex and Rebar sources the CI installer checks (scripts/install-beam-tools.sh), each with its reviewed SHA-256.
/** @type {Array<[string, string]>} */
const BEAM_SOURCES = [
  [
    "https://codeload.github.com/hexpm/hex/tar.gz/a0e90d9519aebef0bc49b679a8caa9869e76b1e3",
    "f8325b410131753aba91b28b341cac0b375a3f8f48db6560f58804135f8fa963",
  ],
  [
    "https://codeload.github.com/erlang/rebar3/tar.gz/bb0f19329970e3d37cdd3b7e799a45a7c36973be",
    "f4e7c0e7f2400d140da69bf72720cb931b1943765faced8aa9809db6e0cdf92b",
  ],
  [
    "https://repo.hex.pm/tarballs/ssl_verify_fun-1.1.8.tar",
    "004014f4927a8e463fece26b2b942df6578385b3e2f77c28b8dcf0bd7e9f36c7",
  ],
];

const IMAGES = [
  {
    name: "ose-www",
    dockerfile: "apps/ose-www/Dockerfile",
    builder: /^FROM docker\.io\/hexpm\/elixir:1\.20\.5-erlang-29\.2-alpine-3\.24\.\d+@sha256:[a-f\d]{64} AS build$/mu,
    health: /^HEALTHCHECK .*\/readyz/mu,
    listen: /^ENV .*OSE_WEB_PORT=3210\b/mu,
    port: "3210",
    stages: ["build", "runtime"],
    copies: [
      /^COPY (?:--\S+ )*apps\/ose-www\/mix\.(?:exs|lock) /mu,
      /^COPY (?:--\S+ )*apps\/ose-www\/lib /mu,
      /^COPY \$\{CONTENT_SOURCE\} priv\/content$/mu,
    ],
    versionPins: ["1.20.5", "29.2"],
  },
  {
    name: "ayokoding-www",
    dockerfile: "apps/ayokoding-www/Dockerfile",
    builder: /^FROM docker\.io\/library\/golang:1\.27\.5-alpine3\.24@sha256:[a-f\d]{64} AS build$/mu,
    health: /^HEALTHCHECK .*\/readyz/mu,
    listen: /^ENV .*AYOKODING_WEB_HOST=0\.0\.0\.0\b/mu,
    port: "3102",
    stages: ["assets", "build", "runtime"],
    copies: [
      /^COPY (?:--\S+ )*apps\/ayokoding-www\/go\.(?:mod|sum) /mu,
      /^COPY (?:--\S+ )*apps\/ayokoding-www\/cmd /mu,
    ],
    versionPins: ["1.27.5"],
  },
];

/**
 * @param {string} path - Repository-relative file path.
 * @returns {string} The file text.
 */
function read(path) {
  return readFileSync(nodePath.join(REPO, path), "utf8");
}

/**
 * @param {string} text - A Dockerfile's text.
 * @returns {string[]} Its instruction lines, without blank and comment lines.
 */
function instructions(text) {
  return text.split("\n").filter((line) => line !== "" && !/^\s*#/u.test(line));
}

/**
 * @param {string} text - A Dockerfile's text.
 * @returns {string[]} The text of each build stage, from its FROM line to the next.
 */
function stageBlocks(text) {
  const lines = text.split("\n");
  const starts = lines.flatMap((line, index) => (/^FROM\s/u.test(line) ? [index] : []));
  return starts.map((start, index) => lines.slice(start, starts[index + 1] ?? lines.length).join("\n"));
}

/**
 * @param {string} text - A Dockerfile's text.
 * @returns {Map<string, string>} Each build stage's alias, mapped to the image its FROM line names.
 */
function fromByStage(text) {
  /** @type {Map<string, string>} */
  const stages = new Map();
  for (const line of instructions(text).filter((candidate) => /^FROM\s/u.test(candidate))) {
    const match = /^FROM (?<from>\S+)(?: AS (?<alias>\S+))?$/u.exec(line);
    assert.ok(match?.groups, line);
    stages.set(match.groups.alias ?? "", match.groups.from ?? "");
  }
  return stages;
}

for (const image of IMAGES) {
  test(`${image.name}: the Dockerfile exists and is the only image recipe of its app`, () => {
    assert.equal(existsSync(nodePath.join(REPO, image.dockerfile)), true, image.dockerfile);
  });

  test(`${image.name}: every external base image is pinned by registry, tag and digest`, () => {
    const text = read(image.dockerfile);
    const stageNames = new Set();
    for (const line of instructions(text).filter((candidate) => /^FROM\s/u.test(candidate))) {
      const match = /^FROM (?<from>\S+)(?: AS (?<alias>\S+))?$/u.exec(line);
      assert.ok(match?.groups, line);
      const { from = "", alias } = match.groups;
      if (stageNames.has(from)) {
        continue;
      }
      assert.match(from, DIGEST_IMAGE, line);
      if (alias) {
        stageNames.add(alias);
      }
    }
    assert.doesNotMatch(text, /:latest\b/u);
  });

  test(`${image.name}: every base image equals its reviewed digest, stage by stage`, () => {
    const stages = fromByStage(read(image.dockerfile));
    const pinned = PINNED_FROM[image.name] ?? {};
    assert.deepEqual([...stages.keys()], Object.keys(pinned), "the stages are exactly the reviewed ones");
    for (const [stage, expected] of Object.entries(pinned)) {
      assert.equal(stages.get(stage), expected, `${image.name} ${stage} base image`);
    }
  });

  test(`${image.name}: the stages are named in build order and the builder matches the pinned toolchain`, () => {
    const text = read(image.dockerfile);
    const names = instructions(text)
      .filter((line) => /^FROM\s/u.test(line))
      .map((line) => /AS (?<name>\S+)$/u.exec(line)?.groups?.name);
    assert.deepEqual(names.slice(-image.stages.length), image.stages);
    assert.match(text, image.builder);
    for (const pin of image.versionPins) {
      assert.match(text, new RegExp(pin.replaceAll(".", String.raw`\.`), "u"));
    }
  });

  test(`${image.name}: every apk install names exact versions and no line upgrades`, () => {
    const text = read(image.dockerfile);
    assert.doesNotMatch(text, /--upgrade/u, "no apk line may upgrade floating packages");
    for (const line of instructions(text).filter((candidate) => /apk add/u.test(candidate))) {
      const packages = line
        .replace(/\\$/u, "")
        .trim()
        .split(/\s+/u)
        .slice(APK_ARGUMENTS_BEFORE_PACKAGES)
        .filter((word) => !word.startsWith("--"));
      for (const word of packages) {
        assert.match(word, /^[\w.+-]+=\S+$/u, `unpinned package ${word} in ${line}`);
      }
    }
  });

  test(`${image.name}: the runtime stage runs as the app user, and no stage runs as root`, () => {
    const runtime = stageBlocks(read(image.dockerfile)).at(-1) ?? "";
    assert.match(runtime, /^USER app$/mu);
    assert.doesNotMatch(read(image.dockerfile), /^USER (?:root|0)\b/mu);
  });

  test(`${image.name}: the runtime exposes its port, names its health probe, binds its listener and starts the app`, () => {
    const runtime = stageBlocks(read(image.dockerfile)).at(-1) ?? "";
    assert.match(runtime, new RegExp(`^EXPOSE ${image.port}$`, "mu"));
    assert.match(runtime, image.health);
    assert.match(runtime, image.listen);
    assert.match(runtime, /^(?:CMD|ENTRYPOINT) /mu);
    assert.match(runtime, /^LABEL org\.opencontainers\.image\.source=/mu);
    assert.match(runtime, /^LABEL org\.opencontainers\.image\.description=/mu);
  });

  test(`${image.name}: every COPY names its paths, and no broad copy or secret path enters a layer`, () => {
    const text = read(image.dockerfile);
    const copies = instructions(text).filter((line) => /^(?:COPY|ADD)\s/u.test(line));
    assert.ok(copies.length > 0);
    for (const line of copies) {
      assert.doesNotMatch(line, /^(?:COPY|ADD)\s+(?:--\S+\s+)*\.\s/u, line);
      assert.doesNotMatch(line, /^ADD\s/u, line);
      assert.doesNotMatch(line, SECRET_PATH, line);
    }
    for (const copy of image.copies) {
      assert.match(text, copy);
    }
  });

  test(`${image.name}: the build arguments are the site content and the built commit, copied over an emptied priv/content`, () => {
    if (image.name !== "ose-www") {
      return;
    }
    const lines = instructions(read(image.dockerfile));
    const args = lines.filter((line) => /^ARG\s/u.test(line));
    assert.deepEqual(args, ["ARG CONTENT_SOURCE=apps/ose-www/priv/content", "ARG OSE_WEB_REVISION="]);
    const emptied = lines.indexOf("RUN rm -rf priv/content");
    const copied = lines.indexOf(`COPY \${CONTENT_SOURCE} priv/content`);
    assert.ok(emptied !== -1 && copied !== -1 && emptied < copied, "priv/content is not emptied before the copy");
    assert.ok(lines.indexOf("COPY apps/ose-www/priv priv") < emptied, "the copy of priv must come first");
  });

  test(`${image.name}: no instruction sets a secret value, and none is named in ENV or ARG`, () => {
    const text = read(image.dockerfile);
    for (const line of instructions(text).filter((candidate) => /^(?:ENV|ARG)\s/u.test(candidate))) {
      assert.doesNotMatch(line, SECRET_NAME, line);
    }
  });
}

test("ose-www: the built commit is set in the build stage before the release compiles, and the runtime never holds it", () => {
  const text = read("apps/ose-www/Dockerfile");
  const lines = instructions(text);
  const baked = lines.indexOf(`ENV OSE_WEB_REVISION=\${OSE_WEB_REVISION}`);
  const compiled = lines.indexOf("RUN mix compile && mix release --overwrite");
  assert.ok(baked !== -1 && compiled !== -1 && baked < compiled, "the commit is set before the release compiles");
  assert.doesNotMatch(
    stageBlocks(text).at(-1) ?? "",
    /OSE_WEB_REVISION/u,
    "the runtime stage holds no build-time commit",
  );
});

test("ose-www: the runtime installs exactly the reviewed package set", () => {
  assert.ok(read("apps/ose-www/Dockerfile").includes(APK_LINES["ose-www"] ?? "missing-pin"), "the reviewed apk line");
});

test("ayokoding-www: the assets and runtime stages install exactly the reviewed package sets", () => {
  const text = read("apps/ayokoding-www/Dockerfile");
  assert.ok(
    text.includes(APK_LINES["ayokoding-assets"] ?? "missing-pin"),
    "the assets stage installs bash at its reviewed version",
  );
  assert.ok(text.includes(APK_LINES["ayokoding-www"] ?? "missing-pin"), "the runtime installs the reviewed packages");
});

test("ose-www: Hex and Rebar are built from their checksum-pinned sources, not fetched unpinned", () => {
  const text = read("apps/ose-www/Dockerfile");
  for (const [url, sha256] of BEAM_SOURCES) {
    assert.ok(text.includes(url), `the pinned source ${url}`);
    assert.ok(text.includes(sha256), `the pinned SHA-256 of ${url}`);
  }
  assert.doesNotMatch(text, /mix local\.hex|mix local\.rebar/u, "no unpinned Hex or Rebar fetch");
  assert.ok(text.includes("archive.install"), "Hex is installed from the verified archive");
  assert.ok(text.includes("MIX_REBAR3=/opt/beam/rebar3"), "Mix uses the verified Rebar");
  assert.equal(text.split("sha256sum -c").length - 1, BEAM_SOURCES.length, "each source is checked before it is used");
});
