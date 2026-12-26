import { spawn } from "node:child_process";

// ruleid: js-shell-true
spawn("make", ["build"], { shell: true });

// ok: js-shell-true
spawn("make", ["build"], { shell: false });
