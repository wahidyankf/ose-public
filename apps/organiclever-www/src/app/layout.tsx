import "./globals.css";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import localFont from "next/font/local";
import { siteMetadata } from "./metadata";

// The committed latin variable fonts in ./fonts (OFL-1.1, see ./fonts/README.md) are bundled at build time, so the
// build needs no network access and browsers fetch the fonts from this site only.
const nunito = localFont({
  src: "./fonts/nunito-latin-wght-normal.woff2",
  variable: "--font-nunito",
  display: "swap",
  weight: "400 800",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: "400 600",
});

export const metadata: Metadata = siteMetadata;

export default function RootLayout({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <html lang="en" className={`${nunito.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
