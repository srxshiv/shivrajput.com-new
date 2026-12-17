"use client";

import type { ReactNode } from "react";
import { site } from "@/lib/data";
import { track } from "@/lib/track";

/* the name the PDF is saved under: the file's own name */
const FILE_NAME = site.resume.split("/").pop() || "resume.pdf";

/**
 * The résumé, always a real link to the PDF (so it works with the keyboard, a
 * middle click and no JavaScript), logged with where on the page it was
 * pressed. By default it opens in a new tab; with `download` it saves the
 * file instead.
 */
export function ResumeLink({
  from,
  download = false,
  className,
  children,
  ...rest
}: {
  from: string;
  download?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<React.ComponentPropsWithoutRef<"a">, "href" | "target" | "rel" | "onClick" | "download">) {
  return (
    <a
      href={site.resume}
      {...(download ? { download: FILE_NAME } : { target: "_blank", rel: "noopener noreferrer" })}
      className={className}
      onClick={() => track("resume_click", { from, ...(download ? { action: "download" } : {}) })}
      {...rest}
    >
      {children}
    </a>
  );
}
