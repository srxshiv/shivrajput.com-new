import type { ShowcaseItem } from "@/lib/showcase";
import { COPY } from "@/lib/copy";
import { Arrowed } from "@/components/ui/Arrowed";
import { RemoteImage } from "@/components/ui/RemoteImage";

/**
 * What a project looks like in a preview frame. It fills whatever box it is
 * put in (the box sets the aspect ratio, so nothing shifts while it loads).
 *
 * Normally that is the project's screenshot, cropped to the frame. A project
 * with no screenshot but with figures (MedikZo: it is healthcare software)
 * gets those figures set in type instead. No browser chrome, no device frame.
 */
export function Preview({
  item,
  sizes,
  eager = false,
}: {
  item: ShowcaseItem;
  sizes: string;
  eager?: boolean;
}) {
  if (item.image) {
    return (
      <div
        className={`absolute inset-0 ${item.plate.mat === "dark" ? "bg-mat-dark" : "bg-mat-light"}`}
        style={item.plate.zoom ? { transform: `scale(${item.plate.zoom})`, transformOrigin: "50% 0%" } : undefined}
      >
        <RemoteImage
          src={item.image}
          alt={COPY.work.imageAlt(item.title, item.summary)}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          style={{ objectFit: "cover", objectPosition: item.plate.objectPosition }}
        />
      </div>
    );
  }

  /* type instead of a picture; sized from the frame itself, so it holds at any width */
  return (
    <div className="@container absolute inset-0 bg-ink text-ivory">
      <div className="flex h-full flex-col justify-between p-[6cqw]">
        <p className="t-label flex items-baseline justify-between gap-[4cqw] text-[max(9px,min(1.9cqw,3cqh))] opacity-70">
          <span>{item.title}</span>
          <span className="t-voice text-right text-[max(10px,min(2.4cqw,3.6cqh))] normal-case tracking-normal">{COPY.work.noImage}</span>
        </p>
        {item.figures && (
          <dl className="flex flex-col gap-[min(2.2cqw,3.4cqh)]">
            {item.figures.map((figure) => (
              <div key={figure.label}>
                <dt className="sr-only">{figure.label}</dt>
                <dd>
                  <span className="block text-[min(8.8cqw,13cqh)] font-[760] leading-[0.95] tracking-[-0.04em] [font-variation-settings:'wdth'_80]">
                    <Arrowed text={figure.value} className="nums" />
                  </span>
                  <span className="mt-[0.6cqw] block text-[max(10px,min(2.3cqw,3.6cqh))] leading-[1.3] opacity-70" aria-hidden="true">
                    {figure.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
