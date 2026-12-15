"use client";

import type { ReactNode } from "react";
import { site } from "@/lib/data";
import { track } from "@/lib/track";

/**
 * The résumé, always a real link to the PDF in a new tab (so it works with
 * the keyboard, a middle click and no JavaScript), logged with where on the
 * page it was pressed.
 */
export function ResumeLink({
  from,
  className,
  children,
  ...rest
}: {
  from: string;
  className?: string;
  children: ReactNode;
} & Omit<React.ComponentPropsWithoutRef<"a">, "href" | "target" | "rel" | "onClick">) {
  return (
    <a
      href={site.resume}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => track("resume_click", { from })}
      {...rest}
    >
      {children}
    </a>
  );
}
