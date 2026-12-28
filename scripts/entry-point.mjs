// Copyright (c) 2026 wahidyankf
// Tell a script whether node was started with it, so that its command line runs then and not on an import.
import { existsSync, realpathSync } from "node:fs";

/**
 * Whether a module file is the script that node was started with. Real paths are compared, so a start through a symlink
 * still counts. An argument that names no file, as "node --eval" can leave first, does not.
 * @param {string} moduleFile - the import.meta.filename of the asking module
 * @returns {boolean}
 */
export function isEntryPoint(moduleFile) {
  const [, started] = process.argv;
  return started !== undefined && existsSync(started) && realpathSync(started) === realpathSync(moduleFile);
}
