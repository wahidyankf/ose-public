// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The copy wiring registers one document-level click listener when the module loads. Each test renders the markup
// codeBlockRenderer emits for a fenced block, then clicks its copy control.
const { currentCopy } = await import("./copy");

const EXPECTED_RESET_DELAY_MS = 2000;
type ClipboardWrite = Clipboard["writeText"];

const blockMarkup = `<div data-code-block>
<div data-code-language-label>go</div>
<pre data-language="go"><code class="language-go">package main // source

func main() {}
</code></pre>
<button type="button" data-copy="true" data-copy-label="Copy" data-copied-label="Copied" data-failed-label="Copy failed">Copy</button>
</div>`;

function button(): HTMLButtonElement {
  const element = document.querySelector("button[data-copy]");
  if (!(element instanceof HTMLButtonElement)) {
    throw new TypeError("copy control missing");
  }
  return element;
}

function codeBlock(): HTMLPreElement {
  const element = document.querySelector("pre");
  if (!(element instanceof HTMLPreElement)) {
    throw new TypeError("fixture code block missing");
  }
  return element;
}

describe("copy control for fenced code", () => {
  let writeText: ReturnType<typeof vi.fn<ClipboardWrite>>;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = blockMarkup;
    writeText = vi.fn<ClipboardWrite>().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("copies the verbatim source text of its own block", async () => {
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("package main // source\n\nfunc main() {}\n");
  });

  // AYB-088: a highlighted block holds token spans; the copy payload is the plain source text, never the span markup.
  it("copies the plain source text of a highlighted block, not its token spans", async () => {
    document.body.innerHTML = `<div data-code-block>
<div data-code-language-label>go</div>
<pre data-language="go"><code class="language-go"><span class="tok-kn">package</span><span class="tok-w"> </span><span class="tok-nx">main</span>
<span class="tok-w">
</span><span class="tok-kd">func</span><span class="tok-w"> </span><span class="tok-nf">main</span><span class="tok-p">()</span><span class="tok-w"> </span><span class="tok-p">{}</span>
</code></pre>
<button type="button" data-copy="true" data-copy-label="Copy" data-copied-label="Copied" data-failed-label="Copy failed">Copy</button>
</div>`;
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("package main\n\nfunc main() {}\n");
  });

  it("shows the copied label after a successful copy", async () => {
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    expect(button().textContent).toBe("Copied");
  });

  it("shows the failure label when the clipboard refuses", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    expect(button().textContent).toBe("Copy failed");
  });

  it("returns to the resting label after two seconds", async () => {
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    vi.advanceTimersByTime(EXPECTED_RESET_DELAY_MS);
    expect(button().textContent).toBe("Copy");
  });

  it("ignores events whose target is not an element", async () => {
    document.dispatchEvent(new Event("click"));
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("settles the latest copy when it is awaited", async () => {
    button().click();
    await currentCopy();
    expect(button().textContent).toBe("Copied");
  });

  it("ignores clicks outside a copy control", async () => {
    document.body.insertAdjacentHTML("beforeend", "<p>text</p>");
    document.querySelector("p")?.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("ignores a copy control without an owning code block", async () => {
    const control = button();
    document.body.replaceChildren(control);
    control.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).not.toHaveBeenCalled();
    expect(control.textContent).toBe("Copy");
  });

  it("ignores a code block without its source element", async () => {
    codeBlock().remove();
    const control = button();
    control.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).not.toHaveBeenCalled();
    expect(control.textContent).toBe("Copy");
  });

  it("copies an intentionally empty source", async () => {
    codeBlock().textContent = "";
    button().click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("");
    expect(button().textContent).toBe("Copied");
  });

  it("uses the default copy feedback when localized labels are absent", async () => {
    const control = button();
    delete control.dataset.copyLabel;
    delete control.dataset.copiedLabel;
    delete control.dataset.failedLabel;
    control.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("package main // source\n\nfunc main() {}\n");
    expect(control.textContent).toBe("Copied");
    vi.advanceTimersByTime(EXPECTED_RESET_DELAY_MS);
    expect(control.textContent).toBe("Copy");

    writeText.mockRejectedValueOnce(new Error("denied"));
    control.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(control.textContent).toBe("Copy failed");
    vi.advanceTimersByTime(EXPECTED_RESET_DELAY_MS);
    expect(control.textContent).toBe("Copy");
  });

  it("preserves explicitly empty localized labels", async () => {
    const control = button();
    control.dataset.copyLabel = "";
    control.dataset.copiedLabel = "";
    control.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalled();
    expect(control.textContent).toBe("");
    vi.advanceTimersByTime(EXPECTED_RESET_DELAY_MS);
    expect(control.textContent).toBe("");
  });

  it("reads the outcome label when the pending clipboard write resolves", async () => {
    const pending = Promise.withResolvers<Awaited<ReturnType<ClipboardWrite>>>();
    writeText.mockReturnValueOnce(pending.promise);
    const control = button();
    control.click();
    control.dataset.copiedLabel = "Done";
    control.dataset.copyLabel = "Copy again";
    pending.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(control.textContent).toBe("Done");
    vi.advanceTimersByTime(EXPECTED_RESET_DELAY_MS);
    expect(control.textContent).toBe("Copy");
  });
});
