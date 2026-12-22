// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { browserStorage, initMobileNavWidth, MOBILE_NAV_WIDTH_KEY } from "./mobile-nav-width";

// The phone navigation sheet offers two widths. The reader's choice is stored under one key in the browser's local
// storage, and only the two presets are accepted: any other stored value falls back to the default width.
function memoryStorage(initial: Readonly<Record<string, string>> = {}): Storage {
  const values = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return values.size;
    },
    clear: () => {
      values.clear();
    },
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

function renderSheet(): void {
  document.body.innerHTML = `
    <div id="mobile-nav" data-nav="mobile" data-width="280">
      <div role="group" aria-label="Sheet width">
        <button type="button" data-width-preset="280" aria-pressed="false">Default</button>
        <button type="button" data-width-preset="360" aria-pressed="false">Wide</button>
      </div>
    </div>`;
}

function sheet(): HTMLElement {
  const element = document.querySelector<HTMLElement>("#mobile-nav");
  if (!element) {
    throw new Error("mobile navigation sheet missing");
  }
  return element;
}

function preset(width: string): HTMLButtonElement {
  const button = document.querySelector<HTMLButtonElement>(`[data-width-preset="${width}"]`);
  if (!button) {
    throw new Error(`width preset ${width} missing`);
  }
  return button;
}

describe("phone navigation sheet width choice", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("uses the default width when the reader has not chosen one", () => {
    renderSheet();
    initMobileNavWidth(document, memoryStorage());
    expect(sheet().dataset.width).toBe("280");
    expect(preset("280").getAttribute("aria-pressed")).toBe("true");
  });

  it("applies the wide width the reader stored on an earlier page", () => {
    renderSheet();
    initMobileNavWidth(document, memoryStorage({ [MOBILE_NAV_WIDTH_KEY]: "360" }));
    expect(sheet().dataset.width).toBe("360");
    expect(preset("360").getAttribute("aria-pressed")).toBe("true");
    expect(preset("280").getAttribute("aria-pressed")).toBe("false");
  });

  it("stores and applies the wide width when the reader chooses it", () => {
    renderSheet();
    const storage = memoryStorage();
    initMobileNavWidth(document, storage);
    preset("360").click();
    expect(storage.getItem(MOBILE_NAV_WIDTH_KEY)).toBe("360");
    expect(sheet().dataset.width).toBe("360");
  });

  it("returns to the default width when the reader chooses it again", () => {
    renderSheet();
    const storage = memoryStorage({ [MOBILE_NAV_WIDTH_KEY]: "360" });
    initMobileNavWidth(document, storage);
    preset("280").click();
    expect(storage.getItem(MOBILE_NAV_WIDTH_KEY)).toBe("280");
    expect(sheet().dataset.width).toBe("280");
  });

  it("ignores a stored value that is not one of the two presets", () => {
    renderSheet();
    initMobileNavWidth(document, memoryStorage({ [MOBILE_NAV_WIDTH_KEY]: "999" }));
    expect(sheet().dataset.width).toBe("280");
  });

  it("applies the choice to the page when storage is blocked", () => {
    renderSheet();
    initMobileNavWidth(document, null);
    expect(sheet().dataset.width).toBe("280");
    preset("360").click();
    expect(sheet().dataset.width).toBe("360");
    expect(preset("360").getAttribute("aria-pressed")).toBe("true");
  });

  it("uses the default width when reading storage throws", () => {
    renderSheet();
    const storage = memoryStorage();
    storage.getItem = () => {
      throw new Error("read blocked");
    };
    initMobileNavWidth(document, storage);
    expect(sheet().dataset.width).toBe("280");
  });

  it("still applies the choice when writing storage throws", () => {
    renderSheet();
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error("write blocked");
    };
    initMobileNavWidth(document, storage);
    preset("360").click();
    expect(sheet().dataset.width).toBe("360");
  });

  it("leaves a page without the sheet alone", () => {
    document.body.innerHTML = "<p>No sheet here</p>";
    expect(() => {
      initMobileNavWidth(document, memoryStorage());
    }).not.toThrow();
  });
});

describe("browser storage access", () => {
  afterEach(() => {
    expect(Reflect.deleteProperty(globalThis.window, "localStorage")).toBe(true);
  });

  it("returns the page's local storage when the browser allows it", () => {
    expect(browserStorage()).toBe(globalThis.localStorage);
  });

  it("returns no storage when the browser blocks it", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage blocked");
      },
    });
    expect(browserStorage()).toBeNull();
  });
});
