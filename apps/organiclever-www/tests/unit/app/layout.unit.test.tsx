import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import rootLayout, { metadata } from "@/app/layout";
import { siteMetadata } from "@/app/metadata";

// Next fonts download and hash at build time; the unit double returns the CSS variable name only.
vi.mock("next/font/google", () => ({
  Nunito: () => ({ variable: "--font-nunito" }),
  JetBrains_Mono: () => ({ variable: "--font-jetbrains-mono" }),
}));

describe("RootLayout", () => {
  it("renders the document with the English language, the font variables, and the page as body content", () => {
    const tree = rootLayout({ children: "page content" });
    const props: unknown = tree.props;
    if (typeof props !== "object" || props === null) {
      throw new TypeError("Root layout must return element properties");
    }
    expect(Reflect.get(props, "suppressHydrationWarning")).toBe(true);
    const markup = renderToStaticMarkup(tree);
    const document = new DOMParser().parseFromString(markup, "text/html");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.className).toBe("--font-nunito --font-jetbrains-mono");
    expect(document.body.textContent).toBe("page content");
  });

  it("exports the site metadata for the document head", () => {
    expect(metadata).toBe(siteMetadata);
  });
});
