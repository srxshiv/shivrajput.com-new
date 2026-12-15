import type { CSSProperties } from "react";
import { RemoteImage } from "./RemoteImage";
import { Drift } from "@/components/motion/Drift";
import { cx } from "./cx";

/**
 * A screenshot on its mount, in a box whose aspect ratio is fixed before the
 * image loads (so nothing shifts). The image is unmasked from the bottom when
 * it scrolls into view and, with `drift`, moves a few percent inside its frame
 * as the frame crosses the viewport.
 *
 * Shadow, border and rotation belong on a wrapper outside this component: the
 * reveal clips everything inside.
 */
export function Plate({
  src,
  alt,
  ratio,
  sizes,
  objectPosition = "50% 50%",
  fit = "cover",
  mat = "light",
  drift = true,
  reveal = true,
  hover = false,
  eager = false,
  className,
  style,
}: {
  src: string;
  alt: string;
  /** CSS aspect-ratio of the frame, e.g. "16 / 9" */
  ratio: string;
  /** the `sizes` attribute for this layout, e.g. "(min-width: 1024px) 58vw, 100vw" */
  sizes: string;
  objectPosition?: string;
  fit?: "cover" | "contain";
  mat?: "light" | "dark";
  drift?: boolean;
  reveal?: boolean;
  /** scale the image to 1.02 when the plate (or a link around it) is hovered */
  hover?: boolean;
  eager?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const image = (
    <RemoteImage
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      style={{ objectFit: fit, objectPosition }}
    />
  );
  return (
    <div
      className={cx("plate", className)}
      data-mat={mat}
      data-hover={hover ? "" : undefined}
      style={{ aspectRatio: ratio, ...style }}
    >
      <div className="plate-clip" data-reveal={reveal ? "plate" : undefined}>
        <div className="plate-in">{drift && fit === "cover" ? <Drift>{image}</Drift> : image}</div>
      </div>
    </div>
  );
}
