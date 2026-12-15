import { Archivo, Newsreader, Geist_Mono, Borel } from "next/font/google";

/**
 * Four faces, each with one job:
 *   Archivo      everything printed: display (heavy, narrow) and text
 *   Newsreader   Shiv's own voice (italic) and long personal reading (roman)
 *   Geist Mono   small measurements and indices; also what /admin is set in
 *   Borel        handwriting, used twice on the page and on the 404
 */

/* variable weight plus the width axis, so display type can be set narrow */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

/* static 400 in both styles: a fraction of the variable file's size */
export const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "400",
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

export const fontVariables = `${archivo.variable} ${newsreader.variable} ${geistMono.variable} ${borel.variable}`;
