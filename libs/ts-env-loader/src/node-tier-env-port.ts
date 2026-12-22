import { existsSync, readFileSync } from "node:fs";
import dotenv from "dotenv";
import type { ProcessPort, TierEnvPort } from "./index";

/**
 * Reads one file as UTF-8 text. A failure throws; the tier port decides how to tolerate it.
 * @param {string} filePath - Absolute path of the file to read.
 * @returns {string} The file text.
 */
export function readFileUtf8(filePath: string): string {
  return readFileSync(filePath, "utf8");
}

/** The file-system calls the tier port makes. Unit tests drive {@link createTierEnvPort} with a double. */
export interface FileSystemDriver {
  readonly existsSync: (filePath: string) => boolean;
  readonly readFileText: (filePath: string) => string;
}

/** The one dotenv call the tier port makes: parsing a file's text into key and value pairs. */
export interface DotenvDriver {
  readonly parse: (source: string) => Readonly<Record<string, string>>;
}

/**
 * Builds a tier port over a file-system driver and a dotenv driver. The production binding below
 * passes the real Node and dotenv functions; unit tests pass doubles, so the mapping is proven
 * without touching the disk.
 * @param {FileSystemDriver} fileSystem - File-system boundary.
 * @param {DotenvDriver} dotenvDriver - Dotenv boundary.
 * @returns {TierEnvPort} A tier port using the supplied drivers.
 */
export function createTierEnvPort(
  fileSystem: Readonly<FileSystemDriver>,
  dotenvDriver: Readonly<DotenvDriver>,
): TierEnvPort {
  return {
    exists: (filePath) => fileSystem.existsSync(filePath),
    load(filePath, existing) {
      if (!fileSystem.existsSync(filePath)) {
        return {};
      }
      let source: string;
      try {
        source = fileSystem.readFileText(filePath);
      } catch {
        // Dotenv reports an unreadable file through its return value rather than throwing, so the
        // loader keeps that tolerance: an unreadable tier file never stops the application.
        return {};
      }
      const contributed: Record<string, string> = {};
      const parsed = dotenvDriver.parse(source);
      for (const key of Object.keys(parsed)) {
        const value = parsed[key];
        if (value !== undefined && !Object.hasOwn(existing, key)) {
          contributed[key] = value;
        }
      }
      return contributed;
    },
  };
}

/** Production adapter for the Node filesystem and dotenv parser. */
export const nodeTierEnvPort: TierEnvPort = createTierEnvPort(
  { existsSync, readFileText: readFileUtf8 },
  { parse: dotenv.parse },
);

/** Production adapter for the process working directory and environment. */
export const nodeProcessPort: ProcessPort = { cwd: () => process.cwd(), env: process.env };
