import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "./cx";

type Variant = "filled" | "outline" | "accent";

/* the label is rendered twice: once as the face, once in the layer that wipes
   across on hover with the colours inverted (clip-path only, nothing repaints) */
function Faces({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="btn-face">{children}</span>
      <span className="btn-wipe" aria-hidden="true">
        {children}
      </span>
    </>
  );
}

/** A round, filled button. "filled" is ink, "accent" is the section's accent colour, "outline" a ring. */
export function Button({
  variant = "outline",
  className,
  children,
  type = "button",
  ...rest
}: { variant?: Variant } & ComponentPropsWithoutRef<"button">) {
  return (
    <button type={type} className={cx("btn t-label", className)} data-variant={variant} {...rest}>
      <Faces>{children}</Faces>
    </button>
  );
}

/** The same button as a link. For anchors on this page and plain external links. */
export function ButtonLink({
  variant = "outline",
  className,
  children,
  ...rest
}: { variant?: Variant } & ComponentPropsWithoutRef<"a">) {
  return (
    <a className={cx("btn t-label", className)} data-variant={variant} {...rest}>
      <Faces>{children}</Faces>
    </a>
  );
}

/** For client components that need the button look on their own element. */
export function ButtonFaces({ children }: { children: ReactNode }) {
  return <Faces>{children}</Faces>;
}
