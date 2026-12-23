/**
 * Unit tests for the APP_ENV tier env-file loader of organiclever-www.
 *
 * These cover the behaviour the removed env-loader feature used to describe (see the repository spec review). Each test
 * drives `loadOrganicLeverWwwEnvironment()` with an in-memory file port and an isolated `env`
 * object (a plain record, not the real `process.env`), so this Unit suite never touches the
 * filesystem or ambient process environment.
 */
import { describe, expect, it } from "vitest";
import type { TierEnvPort } from "@open-sharia-enterprise/ts-env-loader";
import { tierEnvFilePath } from "@/env-loader";
import { loadOrganicLeverWwwEnvironment } from "@/environment-bootstrap";

type EnvRecord = Record<string, string | undefined>;

function inMemoryTierEnv(
  files: Readonly<Record<string, string>>,
  initial: Readonly<EnvRecord>,
): { env: EnvRecord; port: TierEnvPort } {
  const env: EnvRecord = { ...initial };
  const port: TierEnvPort = {
    exists: (filePath) => Object.hasOwn(files, filePath),
    load: (filePath, requestedEnv: Readonly<EnvRecord>): Readonly<Record<string, string>> => {
      const contributed: Record<string, string> = {};
      if (requestedEnv !== env) {
        throw new Error("Unexpected environment record");
      }
      const source = files[filePath];
      if (source === undefined) {
        return contributed;
      }
      for (const line of source.split("\n")) {
        const separator = line.indexOf("=");
        if (separator < 1) {
          continue;
        }
        const key = line.slice(0, separator);
        if (env[key] === undefined) {
          contributed[key] = line.slice(separator + 1);
        }
      }
      return contributed;
    },
  };
  return { env, port };
}

const appDir = "/synthetic/organiclever-www";

function envFile(name: string): string {
  return tierEnvFilePath("stag", appDir).replace(/\.env\.stag$/u, name);
}

describe("organiclever-www env-file loader", () => {
  it("refuses a different environment record in its owned fixture", () => {
    const { port } = inMemoryTierEnv({}, {});
    expect(() => {
      port.load("/synthetic/file", {});
    }).toThrow("Unexpected environment record");
  });

  it("organiclever-www bootstrap selects the staging tier file", () => {
    const { env, port } = inMemoryTierEnv(
      {
        [envFile(".env.stag")]: "ORGANICLEVER_WWW_BOOTSTRAP_MARKER=stag-value\n",
      },
      { APP_ENV: "stag" },
    );

    loadOrganicLeverWwwEnvironment({ appDir, env, port });

    expect(env).toEqual({ APP_ENV: "stag", ORGANICLEVER_WWW_BOOTSTRAP_MARKER: "stag-value" });
  });

  it("organiclever-www process env wins over the local tier file", () => {
    const { env, port } = inMemoryTierEnv(
      { [envFile(".env.local")]: "SOME_VAR=file-value\n" },
      { APP_ENV: "local", SOME_VAR: "process-value" },
    );

    loadOrganicLeverWwwEnvironment({ appDir, env, port });

    expect(env.SOME_VAR).toBe("process-value");
  });

  it("organiclever-www tolerates a missing tier file", () => {
    const { env, port } = inMemoryTierEnv({}, { APP_ENV: "stag", EXISTING_VAR: "already-set" });
    expect(port.exists(envFile(".env.stag"))).toBe(false);

    expect(() => {
      loadOrganicLeverWwwEnvironment({ appDir, env, port });
    }).not.toThrow();
    expect(env.EXISTING_VAR).toBe("already-set");
  });

  it.each([".env", ".env.production", ".env.local"])(
    "organiclever-www fails loudly on a stray auto-loaded env file (%s)",
    (file) => {
      const { env, port } = inMemoryTierEnv(
        {
          [envFile(".env.stag")]: "VAR=value\n",
          [envFile(file)]: "VAR=other\n",
        },
        { APP_ENV: "stag" },
      );

      let thrown: unknown;
      try {
        loadOrganicLeverWwwEnvironment({ appDir, env, port });
      } catch (error) {
        thrown = error;
      }

      expect(thrown).toBeInstanceOf(Error);
      if (!(thrown instanceof Error)) {
        throw new TypeError("Expected an error from the environment loader");
      }
      expect(thrown.message).toContain(file);
      expect(thrown.message).toContain(".env.stag");
    },
  );
});
