import process from "node:process";

// ruleid: js-umask-zero
process.umask(0);

// ruleid: js-umask-zero
process.umask(0o000);

// ok: js-umask-zero
process.umask(0o022);
