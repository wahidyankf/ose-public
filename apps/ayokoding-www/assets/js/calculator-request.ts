// Sends one results request per calculator edit. The salary field asks for results after a short pause in typing, and its
// blur and Enter ask again; for one edit those can carry the same parameters. This guard drops a calculator request that is
// identical to the one sent just before it, so the pause, the blur, and Enter fetch the results once. A request that failed
// is forgotten, so a repeat after a failure still goes out. The page loads calculator-request-entry.ts, which starts the guard
// once; this module starts nothing on import, so a second guard never runs beside the first.

// The parameters htmx reports on htmx:configRequest: the verb, the path, the form's parameters, and the target element.
interface ConfigDetail {
  verb?: unknown;
  path?: unknown;
  parameters?: unknown;
  target?: unknown;
}

const failureEvents = ["htmx:responseError", "htmx:sendError", "htmx:swapError"];

// The `requestKey` helper names a request by its verb, path, and parameters, or returns null for a request that names no path.
export function requestKey(detail: Readonly<ConfigDetail>): string | null {
  if (typeof detail.path !== "string") {
    return null;
  }
  return JSON.stringify([detail.verb ?? "", detail.path, detail.parameters ?? {}]);
}

// The `isCalculatorFragment` helper reports whether a request's target is the calculator fragment the form replaces.
function isCalculatorFragment(target: unknown): boolean {
  return (target instanceof HTMLElement || target instanceof SVGElement) && target.dataset.fragment === "calculator";
}

// The `initCalculatorRequests` helper wires the guard into the document and returns a function that removes its listeners.
export function initCalculatorRequests(
  doc: Readonly<Pick<Document, "addEventListener" | "removeEventListener">>,
): () => void {
  let last: string | null = null;

  // The `onConfigRequest` helper cancels a calculator request whose key equals the last one sent, and remembers every other one.
  function onConfigRequest(event: unknown): void {
    if (!(event instanceof CustomEvent)) {
      return;
    }
    const detail: unknown = event.detail;
    if (
      typeof detail !== "object" ||
      detail === null ||
      !("target" in detail) ||
      !isCalculatorFragment(detail.target)
    ) {
      return;
    }
    const key = requestKey(detail);
    if (key === null) {
      return;
    }
    if (key === last) {
      event.preventDefault();
      return;
    }
    last = key;
  }

  // The `onFailure` helper forgets the last request, so a repeat of a request that failed is sent.
  function onFailure(): void {
    last = null;
  }

  doc.addEventListener("htmx:configRequest", onConfigRequest);
  for (const name of failureEvents) {
    doc.addEventListener(name, onFailure);
  }
  return () => {
    doc.removeEventListener("htmx:configRequest", onConfigRequest);
    for (const name of failureEvents) {
      doc.removeEventListener(name, onFailure);
    }
  };
}
