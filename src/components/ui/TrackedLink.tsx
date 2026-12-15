"use client";

import type { ComponentPropsWithoutRef } from "react";
import { track } from "@/lib/track";

/**
 * A link that records a named event when pressed (for example
 * `project_live_click {slug}`), so a Server Component can have tracked links
 * without becoming a client component. `external` opens a new tab safely.
 */
export function TrackedLink({
  event,
  data,
  external = false,
  children,
  ...rest
}: {
  event: string;
  data?: Record<string, unknown>;
  external?: boolean;
} & Omit<ComponentPropsWithoutRef<"a">, "onClick">) {
  return (
    <a
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
      onClick={() => track(event, data)}
    >
      {children}
    </a>
  );
}
