import { Fragment } from "react";

/**
 * Renders `**bold**` as <strong> (weight 640, full ink) and leaves everything
 * else exactly as written. The audited copy in data.ts marks its figures this
 * way; nothing here ever rewrites a word.
 */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}
