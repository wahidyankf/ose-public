import path from "node:path";

// The environment every Playwright browser is launched with. On Linux it carries FONTCONFIG_FILE, which points the browser
// at fonts/browser-fonts.conf so that the generic sans family resolves to the same font on every host (see that file for
// why). Other platforms resolve fonts through their own system service, which that file does not govern, so they keep the
// plain process environment.
const FONT_CONFIG = path.join("fonts", "browser-fonts.conf");

// The fontconfig file the browsers load, under an app directory. Every reader of the path goes through this function.
export function browserFontConfigPath(appDir: string): string {
  return path.join(appDir, FONT_CONFIG);
}

// The appDir argument is the app directory that holds fonts/browser-fonts.conf.
// The Playwright configs pass their __dirname.
export function browserEnv(
  base: Readonly<Record<string, string | undefined>>,
  appDir: string,
): Record<string, string | undefined> {
  return {
    ...base,
    ...(globalThis.process.platform === "linux" ? { FONTCONFIG_FILE: browserFontConfigPath(appDir) } : {}),
  };
}
