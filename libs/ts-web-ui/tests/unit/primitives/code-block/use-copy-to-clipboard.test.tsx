import { renderHook, act, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";

import { useCopyToClipboard } from "#ui/primitives/code-block/use-copy-to-clipboard";

const EXPECTED_COPY_RESET_MS = 2000;

type ClipboardWrite = (value: string) => Promise<void>;

/**
 * The jsdom environment does not implement `navigator.clipboard`, so every test installs a mock `writeText`.
 * Mirrors resizable-panel.test.tsx's Storage-stub approach (there via `vi.spyOn`, here via
 * `Object.defineProperty` because `navigator.clipboard` is absent entirely).
 * @param {ClipboardWrite} writeText - The asynchronous clipboard implementation to exercise in the test.
 * @returns {ReturnType<typeof vi.fn<ClipboardWrite>>} The installed mock, allowing assertions on its arguments and calls.
 */
function stubClipboard(writeText: ClipboardWrite): ReturnType<typeof vi.fn<ClipboardWrite>> {
  const mockWrite = vi.fn(writeText);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: mockWrite },
    configurable: true,
  });
  return mockWrite;
}

/** Placeholder for a write resolver before a test assigns the real one. */
function ignoreWrite(): void {
  /* The mock write assigns its resolver when copying starts. */
}

describe("useCopyToClipboard", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("writes the exact value to the clipboard on copy", async () => {
    const writeText = stubClipboard(async () => {
      /* The mock completes the write without accessing the host clipboard. */
    });
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy("npm install");
    });

    expect(writeText).toHaveBeenCalledWith("npm install");
  });

  it("flips copied true only after the write resolves", async () => {
    stubClipboard(async () => {
      /* The mock completes the write without accessing the host clipboard. */
    });
    const { result } = renderHook(() => useCopyToClipboard());

    expect(result.current.copied).toBe(false);
    await act(async () => {
      await result.current.copy("value");
    });
    await waitFor(() => {
      expect(result.current.copied).toBe(true);
    });
  });

  it("leaves copied false when the write rejects", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy("value");
    });

    expect(result.current.copied).toBe(false);
  });

  it("no-ops the post-write state update if the component unmounted while the write was in flight", async () => {
    let resolveWrite: () => void = ignoreWrite;
    stubClipboard(
      async () =>
        new Promise<void>((resolve) => {
          resolveWrite = resolve;
        }),
    );
    const { result, unmount } = renderHook(() => useCopyToClipboard());

    let copyPromise: Promise<void> = Promise.resolve();
    act(() => {
      copyPromise = result.current.copy("value");
    });
    unmount();

    await act(async () => {
      resolveWrite();
      await copyPromise;
    });

    expect(result.current.copied).toBe(false);
  });

  it("reverts copied to false after resetMs elapses", async () => {
    vi.useFakeTimers();
    stubClipboard(async () => {
      /* The mock completes the write without accessing the host clipboard. */
    });
    const { result } = renderHook(() => useCopyToClipboard({ resetMs: 2000 }));

    await act(async () => {
      await result.current.copy("value");
    });
    expect(result.current.copied).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(EXPECTED_COPY_RESET_MS);
    });
    expect(result.current.copied).toBe(false);

    vi.useRealTimers();
  });
});
