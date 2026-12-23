import "./globals.css";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { Nunito as nunitoFont, JetBrains_Mono as jetbrainsMonoFont } from "next/font/google";
import { siteMetadata } from "./metadata";

const nunito = nunitoFont({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = jetbrainsMonoFont({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = siteMetadata;

export default function RootLayout({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <html lang="en" className={`${nunito.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
