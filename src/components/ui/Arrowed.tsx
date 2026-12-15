import { Fragment } from "react";
import { ArrowRight } from "lucide-react";

/**
 * A data string such as "24 → 10 min", with each "→" drawn as an icon. Screen
 * readers get the original string, untouched.
 */
export function Arrowed({ text, className }: { text: string; className?: string }) {
  if (!text.includes("→")) return <span className={className}>{text}</span>;
  const parts = text.split("→").map((part) => part.trim());
  return (
    <span className={className} aria-label={text} role="img">
      <span aria-hidden="true" className="inline-flex items-center gap-[0.18em] whitespace-nowrap">
        {parts.map((part, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <ArrowRight
                className="inline-block h-[0.62em] w-[0.62em] shrink-0"
                strokeWidth={2.25}
              />
            )}
            <span>{part}</span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}
