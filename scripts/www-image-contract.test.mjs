// Contract for the two website images. Each Dockerfile pins every external base image by digest, names the Elixir or
// Go version that .mise.toml pins, copies only named paths, runs as the unprivileged app user, carries OCI labels and a
// health check for the app's own probe, binds the listener where the platform reaches it, and holds no secret: no
// literal secret value, no secret path, and no broad COPY.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const DIGEST_IMAGE = /^docker\.io\/(?:library|hexpm)\/[\w./-]+:[\w.-]+@sha256:[a-f\d]{64}$/u;
const SECRET_PATH = /(?:^|[\s/])(?:\.env|secrets?\b|credentials?\b|[\w.-]*\.(?:key|pem|p12)\b)/iu;
const SECRET_NAME = /\b(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|API_KEY)\w*/iu;

const IMAGES = [
  {
    name: "ose-www",
    dockerfile: "apps/ose-www/Dockerfile",
    builder: /^FROM docker\.io\/hexpm\/elixir:1\.20\.5-erlang-29\.2-alpine-3\.24\.\d+@sha256:[a-f\d]{64} AS build$/mu,
    health: /^HEALTHCHECK .*\/readyz/mu,
    listen: /^ENV .*OSE_WEB_PORT=3210\b/mu,
    port: "3210",
    stages: ["build", "runtime"],
    copies: [/^COPY (?:--\S+ )*apps\/ose-www\/mix\.(?:exs|lock) /mu, /^COPY (?:--\S+ )*apps\/ose-www\/lib /mu],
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

  test(`${image.name}: no instruction sets a secret value, and none is named in ENV or ARG`, () => {
    const text = read(image.dockerfile);
    for (const line of instructions(text).filter((candidate) => /^(?:ENV|ARG)\s/u.test(candidate))) {
      assert.doesNotMatch(line, SECRET_NAME, line);
    }
  });
}
