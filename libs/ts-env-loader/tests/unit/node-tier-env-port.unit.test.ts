/**
 * Unit tests for the production tier port's mapping onto Node and dotenv. The filesystem and dotenv
 * parser are replaced by recording doubles, so the disk is never touched; the real binding is
 * exercised by the integration suite.
 */
import { describe, expect, it, vi } from "vitest";
import { createTierEnvPort, readFileUtf8 } from "@open-sharia-enterprise/ts-env-loader/node-tier-env-port";

const { readFileSyncMock } = vi.hoisted(() => ({
  readFileSyncMock: vi.fn((_filePath: string, _encoding: string) => "MOCKED=value\n"),
}));

vi.mock("node:fs", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  readFileSync: readFileSyncMock,
}));

type FileSystemDriver = Parameters<typeof createTierEnvPort>[0];
type DotenvDriver = Parameters<typeof createTierEnvPort>[1];

const SECOND_CALL = 2;

function recordingFileSystem(files: Readonly<Record<string, string>>): FileSystemDriver & {
  readonly existsSync: ReturnType<typeof vi.fn<FileSystemDriver["existsSync"]>>;
  readonly readFileText: ReturnType<typeof vi.fn<FileSystemDriver["readFileText"]>>;
} {
  return {
    existsSync: vi.fn((filePath: string) => Object.hasOwn(files, filePath)),
    readFileText: vi.fn((filePath: string) => files[filePath] ?? ""),
  };
}

function recordingDotenv(
  parsed: Readonly<Record<string, string>> = {},
): DotenvDriver & { readonly parse: ReturnType<typeof vi.fn<DotenvDriver["parse"]>> } {
  return { parse: vi.fn<DotenvDriver["parse"]>(() => parsed) };
}

describe("createTierEnvPort", () => {
  it("answers exists from the file-system driver for the exact path", () => {
    const fileSystem = recordingFileSystem({ "/virtual/app/.env.stag": "" });
    const port = createTierEnvPort(fileSystem, recordingDotenv());

    expect(port.exists("/virtual/app/.env.stag")).toBe(true);
    expect(port.exists("/virtual/app/.env.prod")).toBe(false);
    expect(fileSystem.existsSync).toHaveBeenNthCalledWith(1, "/virtual/app/.env.stag");
    expect(fileSystem.existsSync).toHaveBeenNthCalledWith(SECOND_CALL, "/virtual/app/.env.prod");
  });

  it("parses the file text and contributes only keys the existing record does not hold", () => {
    const fileSystem = recordingFileSystem({ "/virtual/app/.env.stag": "KEEP=file\nADDED=file\n" });
    const dotenv = recordingDotenv({ KEEP: "file", ADDED: "file" });
    const port = createTierEnvPort(fileSystem, dotenv);

    const contributed = port.load("/virtual/app/.env.stag", { KEEP: "process-value" });

    expect(fileSystem.readFileText).toHaveBeenCalledWith("/virtual/app/.env.stag");
    expect(dotenv.parse).toHaveBeenCalledWith("KEEP=file\nADDED=file\n");
    expect(contributed).toEqual({ ADDED: "file" });
  });

  it("keeps an existing key whose value is undefined, as dotenv's hasOwnProperty check does", () => {
    const port = createTierEnvPort(
      recordingFileSystem({ "/virtual/app/.env.local": "PRESENT=file\n" }),
      recordingDotenv({ PRESENT: "file" }),
    );

    expect(port.load("/virtual/app/.env.local", { PRESENT: undefined })).toEqual({});
  });

  it("contributes nothing and never reads a missing file", () => {
    const fileSystem = recordingFileSystem({});
    const dotenv = recordingDotenv({ ADDED: "file" });
    const port = createTierEnvPort(fileSystem, dotenv);

    expect(port.load("/virtual/app/.env.prod", {})).toEqual({});
    expect(fileSystem.readFileText).not.toHaveBeenCalled();
    expect(dotenv.parse).not.toHaveBeenCalled();
  });

  it("tolerates an unreadable file the way dotenv does, contributing nothing", () => {
    const fileSystem = recordingFileSystem({ "/virtual/app/.env.stag": "" });
    fileSystem.readFileText.mockImplementation(() => {
      throw new Error("EACCES");
    });
    const port = createTierEnvPort(fileSystem, recordingDotenv({ ADDED: "file" }));

    expect(port.load("/virtual/app/.env.stag", {})).toEqual({});
  });
});

describe("readFileUtf8", () => {
  it("reads one file as UTF-8 text through the Node filesystem", () => {
    expect(readFileUtf8("/virtual/app/.env.stag")).toBe("MOCKED=value\n");
    expect(readFileSyncMock).toHaveBeenCalledWith("/virtual/app/.env.stag", "utf8");
  });
});
