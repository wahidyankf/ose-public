// The page's entry for the calculator request guard: it starts the guard once on the document. The guard itself lives in
// calculator-request.ts, which starts nothing on import.
import { initCalculatorAddress } from "./calculator-address";
import { initCalculatorRequests } from "./calculator-request";

initCalculatorRequests(document);
initCalculatorAddress(document, globalThis);
