/**
 * @param {unknown} value
 * @returns {value is { initialize: (options: { startOnLoad: boolean, securityLevel: string }) => void, run: (options: { querySelector: string }) => Promise<void> }}
 */
function isMermaid(value) {
  return (
    (typeof value === "object" || typeof value === "function") &&
    value !== null &&
    "initialize" in value &&
    "run" in value &&
    typeof value.initialize === "function" &&
    typeof value.run === "function"
  );
}
/** @type {unknown} */
const mermaid = Reflect.get(globalThis, "mermaid");
if (mermaid) {
  if (!isMermaid(mermaid)) {
    throw new TypeError("Mermaid must provide initialize and run methods");
  }
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
  try {
    await mermaid.run({ querySelector: "pre code.mermaid, code.mermaid, pre.mermaid" });
  } catch {
    const alert = document.createElement("p");
    alert.setAttribute("role", "alert");
    alert.textContent = "Mermaid diagram rendering failed.";
    document.body.append(alert);
  }
}
export { isMermaid };
