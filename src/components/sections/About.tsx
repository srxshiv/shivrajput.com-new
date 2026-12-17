import type { SectionEntry } from "@/lib/sections";
import { COPY } from "@/lib/copy";
import { Lines } from "@/components/motion/Lines";
import { LineReveal } from "@/components/motion/LineReveal";

/**
 * About: a short letter, set like an editorial page. The marker and the
 * display-serif heading hold the left column (sticky on large screens, so
 * they stay beside the letter as it is read); the letter runs in a narrow
 * column on the right, written by hand (Caveat), and signed.
 *
 * The heading rises out of its masks; each paragraph rises line by line as it
 * scrolls in; the signature is written in from the left. Text is never held
 * back for long, and without JavaScript or motion it is simply there.
 */
export function About({ entry }: { entry: SectionEntry }) {
  const T = COPY.about;
  const titleId = `${entry.id}-title`;
  const [first, ...rest] = T.title.split(" about ");

  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative pb-[clamp(4rem,7vw,6.5rem)] pt-[clamp(4.5rem,9vw,8rem)]">
      <div className="wrap grid gap-y-[clamp(3rem,7vw,5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-[clamp(3rem,6vw,8rem)]">
        <header className="self-start lg:sticky lg:top-[clamp(6.5rem,16svh,9.5rem)]">
          <p className="about-marker" data-reveal="up">
            <span>{entry.number}</span>
            <span className="about-slash" aria-hidden="true">
              /
            </span>
            <span>{T.marker}</span>
          </p>
          <Lines
            as="h2"
            id={titleId}
            className="about-title"
            lines={[
              { key: "a", content: `${first} ` },
              { key: "b", content: <em>about {rest.join(" about ")}</em> },
            ]}
          />
        </header>

        <article className="about-letter">
          <LineReveal className="about-opening" text={T.opening} />
          {T.paragraphs.map((paragraph) => (
            <LineReveal key={paragraph.slice(0, 24)} text={paragraph} />
          ))}
          <footer className="about-signoff">
            <LineReveal className="about-closing" text={T.closing} />
            <p className="about-sign" data-reveal="pencil">
              {T.signature}
            </p>
          </footer>
        </article>
      </div>
    </section>
  );
}
