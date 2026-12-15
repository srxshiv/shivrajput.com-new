import type { CSSProperties } from "react";
import { experience } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { Draggable } from "@/components/motion/Draggable";

/**
 * The MedikZo receipt: Shiv's own counts, itemised, with a total. The one
 * deliberately boxy thing on the page, because it is an object: it prints
 * once when it scrolls into view, straightens when hovered and can be picked
 * up with a mouse. Every row is verbatim from `experience.receipt`.
 */
export function Receipt({ className }: { className?: string }) {
  const [totalLabel, totalValue] = experience.receiptTotal;
  return (
    <Draggable className={className}>
      <div data-reveal="print">
        <figure
          className="tone-paper u-slip shadow-lift w-full max-w-[290px] px-(--sp-4) pb-(--sp-4) pt-(--sp-5)"
          style={{ "--tilt": "3deg" } as CSSProperties}
          aria-label={COPY.experience.receipt.aria}
        >
          <p className="t-label text-center">{experience.company}</p>
          <p className="t-mono mt-1 text-center text-faint">{experience.period}</p>
          <dl className="mt-(--sp-4)">
            {experience.receipt.map(([label, value]) => (
              <div key={label} className="dashed-row t-mono flex items-baseline justify-between gap-(--sp-3) py-[5px]">
                <dt className="text-muted">{label}</dt>
                <dd className="shrink-0">{value}</dd>
              </div>
            ))}
            <div className="t-mono mt-(--sp-3) flex items-baseline justify-between gap-(--sp-3) pt-(--sp-2) uppercase">
              <dt>{totalLabel}</dt>
              <dd className="shrink-0 font-semibold">{totalValue}</dd>
            </div>
          </dl>
          <div className="barcode mt-(--sp-4) h-7 w-full opacity-80" aria-hidden="true" />
          <figcaption className="mt-(--sp-3) text-center">
            <span className="t-voice block text-[0.95rem] text-muted">{COPY.experience.receipt.paid}</span>
            <span className="t-mono mt-1 block text-faint">{COPY.experience.receipt.keep}</span>
          </figcaption>
        </figure>
      </div>
    </Draggable>
  );
}
