// Generate this machine's agent adapters when a Pi session starts. The script reports its own failure as one warning
// and exits 0, and a session start never fails because of it.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../scripts/generate-local-adapters.sh", import.meta.url));

export default function (pi) {
  pi.on("session_start", async (_event, ctx) => {
    const warning = await new Promise((resolve) => {
      execFile("bash", [script], { timeout: 120000 }, (_error, _out, stderr) => resolve(stderr.trim()));
    });
    if (warning && ctx.hasUI) ctx.ui.notify(warning, "warning");
  });
}
