// Tests the items one after another and returns the first whose check passes, or undefined when none passes.
export async function firstInSequence<T>(
  items: readonly T[],
  check: (item: T) => Promise<boolean>,
): Promise<T | undefined> {
  const pending = items[Symbol.iterator]();
  const advance = async (): Promise<T | undefined> => {
    const next = pending.next();
    if (next.done === true) {
      return undefined;
    }
    if (await check(next.value)) {
      return next.value;
    }
    return advance();
  };
  return advance();
}

// Runs one async step per item, strictly one after another, so a step that shares request or page state with the next
// one never overlaps it. The helper keeps each await out of a loop.
export async function inSequence<T>(items: readonly T[], step: (item: T) => Promise<void>): Promise<void> {
  await firstInSequence(items, async (item) => {
    await step(item);
    return false;
  });
}

// The indexes 0 up to, but not including, count.
export function indexesBelow(count: number): number[] {
  return Array.from({ length: count }, (_value, index) => index);
}
