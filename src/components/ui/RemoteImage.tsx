"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";

const UPLOAD = "/image/upload/";

/* Cloudinary resizes and re-encodes at its edge, so images skip /_next/image.
   (A loader is a function, which is why this file is a client component.) */
function cloudinaryLoader({ src, width, quality }: ImageLoaderProps) {
  const [base, rest] = src.split(UPLOAD);
  return `${base}${UPLOAD}f_auto,c_limit,w_${width},q_${quality || "auto"}/${rest}`;
}

export function isCloudinary(src: string) {
  return src.startsWith("https://res.cloudinary.com/") && src.includes(UPLOAD);
}

/**
 * next/image for a remote URL from the database. Cloudinary URLs get a
 * responsive srcset; any other host is served as it is (/admin accepts any
 * URL, and an unlisted host would otherwise fail). Use `fill` inside a box
 * with a fixed aspect ratio and always pass `sizes`.
 */
export function RemoteImage({
  src,
  alt,
  ...rest
}: Omit<ImageProps, "src" | "loader" | "alt"> & { src: string; alt: string }) {
  return isCloudinary(src) ? (
    <Image src={src} alt={alt} loader={cloudinaryLoader} {...rest} />
  ) : (
    <Image src={src} alt={alt} unoptimized {...rest} />
  );
}
