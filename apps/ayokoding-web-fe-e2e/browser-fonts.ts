import path from "node:path";

// The environment every Playwright browser is launched with. On Linux it carries FONTCONFIG_FILE, which points the browser
// at fonts/browser-fonts.conf so that the generic sans family resolves to the same font on every host (see that file for
// why). Other platforms resolve fonts through their own system service, which that file does not govern, so they keep the
// plain process environment.
export function browserEnv(base: Readonly<Record<string, string | undefined>>): Record<string, string | undefined> {
  return {
    ...base,
    ...(globalThis.process.platform === "linux"
      ? { FONTCONFIG_FILE: path.join(__dirname, "fonts", "browser-fonts.conf") }
      : {}),
  };
}
