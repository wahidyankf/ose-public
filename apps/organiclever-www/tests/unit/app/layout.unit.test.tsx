import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import localFont from "next/font/local";
import rootLayout, { metadata } from "@/app/layout";
import { siteMetadata } from "@/app/metadata";

// Next's local font loader reads the committed woff2 files at build time; the unit double returns the CSS variable
// name only and keeps the options so the test can check how each font is configured.
vi.mock("next/font/local", () => ({
  default: vi.fn((options: { readonly variable: string }) => ({ variable: options.variable })),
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

  it("loads Nunito and JetBrains Mono from the committed latin files with a swap display", () => {
    expect(localFont).toHaveBeenCalledWith({
      src: "./fonts/nunito-latin-wght-normal.woff2",
      variable: "--font-nunito",
      display: "swap",
      weight: "400 800",
    });
    expect(localFont).toHaveBeenCalledWith({
      src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
      variable: "--font-jetbrains-mono",
      display: "swap",
      weight: "400 600",
    });
  });

  it("exports the site metadata for the document head", () => {
    expect(metadata).toBe(siteMetadata);
  });
});
