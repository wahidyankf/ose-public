import fs from "node:fs";

// ruleid: js-world-writable-mode
fs.chmodSync(path, 0o777);

// ruleid: js-world-writable-mode
fs.mkdirSync(dir, { mode: 0o666 });

// ruleid: js-world-writable-mode
fs.chmodSync(path, 0777);

// ok: js-world-writable-mode
fs.chmodSync(path, 0o600);

// ok: js-world-writable-mode
fs.writeFileSync(file, text, { mode: 0o640 });

// ok: js-world-writable-mode
fs.chmodSync(path, 256);
