import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVariables } from "./fonts";
import { ThemeProvider } from "@/components/theme";
import { Pulse } from "@/components/Pulse";
import { RevealProvider } from "@/components/motion/RevealProvider";

export const metadata: Metadata = {
  title: "Shiv Rajput — Full-stack Engineer",
  description:
    "Full-stack engineer building production systems end to end — APIs, cloud infrastructure, and interfaces that feel considered.",
  openGraph: {
    title: "Shiv Rajput — Full-stack Engineer",
    description: "Full-stack engineer building production systems end to end.",
    type: "website",
  },
};

export const viewport: Viewport = {
  // the page is studio grey unless the visitor picks the light theme themselves
  themeColor: "#2a2a2d",
};

/**
 * Runs before first paint. Scroll reveals only hide content once this has
 * marked the document as scripted, so the page is fully readable without
 * JavaScript. If the app bundle then fails to arrive, the mark is withdrawn
 * after four seconds and everything shows.
 */
const REVEAL_GUARD = `(function(){var d=document.documentElement;d.setAttribute("data-js","");setTimeout(function(){if(!window.__reveal)d.removeAttribute("data-js")},4000)})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${fontVariables} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: REVEAL_GUARD }} />
      </head>
      <body className="min-h-full">
        {/* the lit grey backdrop, fixed behind every page */}
        <div className="studio-light" aria-hidden="true" />
        <ThemeProvider>{children}</ThemeProvider>
        <RevealProvider />
        <Pulse />
      </body>
    </html>
  );
}
