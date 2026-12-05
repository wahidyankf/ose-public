// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The copy wiring registers one document-level click listener when the module loads. Each test renders the markup
// codeBlockRenderer emits for a fenced block, then clicks its copy control.
import "./copy";

const blockMarkup = `<div data-code-block>
<div data-code-language-label>go</div>
<pre data-language="go"><code class="language-go">package main // source

func main() {}
</code></pre>
<button type="button" data-copy="true" data-copy-label="Copy" data-copied-label="Copied" data-failed-label="Copy failed">Copy</button>
</div>`;

function button(): HTMLButtonElement {
  const element = document.querySelector<HTMLButtonElement>("button[data-copy]");
  if (!element) {
    throw new Error("copy control missing");
  }
  return element;
}

describe("copy control for fenced code", () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = blockMarkup;
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("copies the verbatim source text of its own block", async () => {
    button().click();
    await vi.runAllTicks();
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
    await vi.runAllTicks();
    expect(writeText).toHaveBeenCalledWith("package main\n\nfunc main() {}\n");
  });

  it("shows the copied label after a successful copy", async () => {
    button().click();
    await vi.runAllTicks();
    expect(button().textContent).toBe("Copied");
  });

  it("shows the failure label when the clipboard refuses", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    button().click();
    await vi.runAllTicks();
    expect(button().textContent).toBe("Copy failed");
  });

  it("returns to the resting label after two seconds", async () => {
    button().click();
    await vi.runAllTicks();
    vi.advanceTimersByTime(2000);
    expect(button().textContent).toBe("Copy");
  });

  it("ignores events whose target is not an element", async () => {
    document.dispatchEvent(new Event("click"));
    await vi.runAllTicks();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("ignores clicks outside a copy control", async () => {
    document.body.insertAdjacentHTML("beforeend", "<p>text</p>");
    document.querySelector("p")?.click();
    await vi.runAllTicks();
    expect(writeText).not.toHaveBeenCalled();
  });
});
