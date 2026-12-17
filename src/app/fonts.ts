import { Archivo, Newsreader, Geist_Mono, Borel, Caveat } from "next/font/google";

/**
 * Four faces, each with one job:
 *   Archivo      everything printed: display (heavy, narrow) and text
 *   Newsreader   Shiv's own voice (italic) and long personal reading (roman)
 *   Geist Mono   small measurements and indices; also what /admin is set in
 *   Borel        decorative handwriting: signatures and the 404
 *   Caveat       casual, readable handwriting: the letter in About
 */

/* variable weight plus the width axis, so display type can be set narrow */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

/* variable, with the optical-size axis: at display sizes the browser picks the
   finer, higher-contrast cut (the hero headline, the About heading); text
   sizes keep the sturdier one */
export const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader",
});

export const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
  preload: false,
});

export const borel = Borel({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-borel",
  preload: false,
});

/* a readable everyday hand, for the letter in About */
export const caveat = Caveat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-caveat",
  preload: false,
});

export const fontVariables = `${archivo.variable} ${newsreader.variable} ${geistMono.variable} ${borel.variable} ${caveat.variable}`;
