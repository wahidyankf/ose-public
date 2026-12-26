// Copy control for fenced code blocks. A press copies the block's own <pre> text, the source the page renders, then
// shows the copied or failed label for two seconds before it returns to the resting label.
const resetDelayMs = 2000;

// The latest copy is kept so tests and callers can await its outcome.
let lastCopy: Promise<void> = Promise.resolve();

export async function copyBlock(
  source: string,
  labels: Readonly<DOMStringMap>,
  setLabel: (label: string) => void,
): Promise<void> {
  const restingLabel = labels.copyLabel ?? "Copy";
  let label: string;
  try {
    await navigator.clipboard.writeText(source);
    label = labels.copiedLabel ?? "Copied";
  } catch {
    label = labels.failedLabel ?? "Copy failed";
  }
  setLabel(label);
  globalThis.setTimeout(() => {
    setLabel(restingLabel);
  }, resetDelayMs);
}

export async function currentCopy(): Promise<void> {
  await lastCopy;
}

document.addEventListener("click", (event: Readonly<{ target: unknown }>) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("button[data-copy]");
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }
  const source = button.closest("[data-code-block]")?.querySelector("pre")?.textContent;
  if (typeof source !== "string") {
    return;
  }
  lastCopy = copyBlock(source, button.dataset, (label) => {
    button.textContent = label;
  });
});
