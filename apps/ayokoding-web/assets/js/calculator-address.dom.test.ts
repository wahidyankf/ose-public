// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { focusEmptyGrossInput, initCalculatorAddress, syncCalculatorAddress } from "./calculator-address";

// A fake location and history keep the rewrite checks exact: the test reads the address the code would write.
type ReplaceState = (data: unknown, unused: string, url?: string | URL | null) => void;
type ReplaceStateMock = ReturnType<typeof vi.fn<ReplaceState>>;

function address(
  search: string,
  hash = "",
): {
  location: { pathname: string; search: string; hash: string };
  history: { state: { keep: boolean }; replaceState: ReplaceStateMock };
  replaceState: ReplaceStateMock;
} {
  const replaceState = vi.fn<ReplaceState>();
  return {
    location: { pathname: "/en/tools/cost-of-living-calculator", search, hash },
    history: { state: { keep: true }, replaceState },
    replaceState,
  };
}

describe("syncCalculatorAddress", () => {
  it("does nothing on a page that carries no canonical query", () => {
    const page = address("?adults=4");
    expect(syncCalculatorAddress(page.location, page.history, null)).toBe(false);
    expect(page.replaceState).not.toHaveBeenCalled();
  });

  it("leaves an address that already matches the canonical query", () => {
    const page = address("?tab=savings");
    expect(syncCalculatorAddress(page.location, page.history, "tab=savings")).toBe(false);
    expect(page.replaceState).not.toHaveBeenCalled();
  });

  it("drops an invalid parameter to the bare address when the canonical query is empty", () => {
    const page = address("?adults=4", "#results");
    expect(syncCalculatorAddress(page.location, page.history, "")).toBe(true);
    expect(page.replaceState).toHaveBeenCalledWith({ keep: true }, "", "/en/tools/cost-of-living-calculator#results");
  });

  it("writes the canonical query when the state keeps a valid parameter", () => {
    const page = address("?adults=9&tab=savings");
    expect(syncCalculatorAddress(page.location, page.history, "tab=savings")).toBe(true);
    expect(page.replaceState).toHaveBeenCalledWith(
      { keep: true },
      "",
      "/en/tools/cost-of-living-calculator?tab=savings",
    );
  });
});

describe("focusEmptyGrossInput", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("focuses the gross salary input when the empty savings state marks it", () => {
    document.body.innerHTML = `<input id="gross-salary-input" data-focus-when-empty="true" />`;
    expect(focusEmptyGrossInput(document)).toBe(true);
    expect(document.activeElement?.id).toBe("gross-salary-input");
  });

  it("leaves focus alone when the marker carries false", () => {
    document.body.innerHTML = `<input id="gross-salary-input" data-focus-when-empty="false" value="5000" />`;
    expect(focusEmptyGrossInput(document)).toBe(false);
    expect(document.activeElement?.id).not.toBe("gross-salary-input");
  });

  it("leaves focus alone when no input is marked", () => {
    document.body.innerHTML = `<input id="gross-salary-input" value="5000" />`;
    expect(focusEmptyGrossInput(document)).toBe(false);
    expect(document.activeElement?.id).not.toBe("gross-salary-input");
  });
});

describe("initCalculatorAddress", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("applies the canonical address and the focus on load", () => {
    document.body.innerHTML = `<main data-canonical-query=""></main><input id="gross-salary-input" data-focus-when-empty="true" />`;
    const page = address("?country=Indonesia");
    initCalculatorAddress(document, page);
    expect(page.replaceState).toHaveBeenCalledWith({ keep: true }, "", "/en/tools/cost-of-living-calculator");
    expect(document.activeElement?.id).toBe("gross-salary-input");
  });

  it("does nothing to the address on a page with no calculator root", () => {
    document.body.innerHTML = "<p>Other page</p>";
    const page = address("?adults=4");
    initCalculatorAddress(document, page);
    expect(page.replaceState).not.toHaveBeenCalled();
  });
});
