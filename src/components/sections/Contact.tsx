import { ArrowUp, ArrowUpRight } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { site, socials } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { ButtonFaces, ButtonLink } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { LocalClock } from "@/components/ui/LocalClock";
import { Note } from "@/components/ui/Note";
import { ResumeLink } from "@/components/ui/ResumeLink";
import { Stone } from "@/components/ui/Stone";
import { ThemeToggle } from "@/components/theme";
import { Float } from "@/components/motion/Float";
import { Magnet } from "@/components/motion/Magnet";
import { ScrollShift } from "@/components/motion/ScrollShift";
import { LiveCount } from "@/components/site/LiveCount";

/**
 * The close, in cobalt. A question in the largest type on the page, the
 * email address as the answer, and every other way to reach him in one line.
 * The page's footer lives at the bottom of the same field, so the site ends
 * on colour, not on a strip of small print.
 */
export function Contact({ entry, sections }: { entry: SectionEntry; sections: SectionEntry[] }) {
  const T = COPY.contact;
  const [first, second, third] = T.statement;
  const titleId = `${entry.id}-title`;
  const F = COPY.chrome.footer;

  return (
    <section id={entry.id} aria-labelledby={titleId} className="tone-cobalt relative pt-(--gap-s)">

      {/* the last stones */}
      {/* clipped to the section, so they can hang off its edge */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <Float y={-80} className="absolute -right-[24vw] top-[60%] w-[60vw] max-w-[620px] lg:-right-[15vw] lg:top-[16%] lg:w-[40vw]">
          <Stone paint="yellow" shape="c" className="aspect-[5/4] w-full" />
        </Float>
        <Float y={50} rotate={8} className="absolute left-[58vw] top-[57%] hidden w-[8vw] lg:block">
          <Stone paint="coral" shape="pebble" className="aspect-[5/4] w-full" />
        </Float>
      </div>

      <div className="wrap relative">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="yellow" />

        <h3 className="mt-(--sp-6) text-[clamp(3rem,11.4vw,13.5rem)] font-[780] leading-[0.86] tracking-[-0.05em] [font-variation-settings:'wdth'_80]">
          <ScrollShift from="-5vw" to="0vw" offset={["start end", "start 0.75"]}>
            {first}
          </ScrollShift>
          <span className="block">{second}</span>
          <ScrollShift from="5vw" to="0vw" offset={["start end", "start 0.75"]}>
            <span className="t-turn text-accent">{third}</span>
          </ScrollShift>
        </h3>

        <div className="mt-(--gap-s) grid-12 items-end gap-y-(--sp-7)">
          <div className="col-span-full lg:col-span-8">
            <p className="t-statement max-w-[22em] text-muted">{T.body}</p>
            <a
              href={`mailto:${site.email}`}
              className="mt-(--sp-5) block w-fit text-[min(9.3vw,3.4rem)] lg:text-[clamp(3rem,6.2vw,7rem)] font-[720] leading-[1] tracking-[-0.04em] transition-colors duration-(--d-state) [font-variation-settings:'wdth'_86] [overflow-wrap:anywhere] hover:text-accent focus-visible:text-accent"
              data-reveal="up"
            >
              {site.email}
            </a>
            <div className="mt-(--sp-6) flex flex-wrap items-center gap-(--sp-3)">
              <Magnet>
                <ButtonLink variant="accent" href={`mailto:${site.email}`} className="dark:text-ink!">
                  {T.email}
                </ButtonLink>
              </Magnet>
              <CopyButton
                value={site.email}
                from="contact"
                label={T.copy}
                copiedLabel={T.copied}
                ariaLabel={T.copyLabel}
                appearance="button"
              />
              <ResumeLink from="contact" className="btn t-label" data-variant="outline" aria-label={COPY.hero.resumeLabel}>
                <ButtonFaces>
                  {T.resume}
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </ButtonFaces>
              </ResumeLink>
              <Note rotate={-4} className="ml-(--sp-3)">
                {T.note}
              </Note>
            </div>
          </div>

          <div className="col-span-full lg:col-start-10 lg:col-end-13">
            <p className="t-label text-faint">{T.elsewhere}</p>
            <ul className="mt-(--sp-4) flex flex-col gap-(--sp-2)">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="u-link t-h2 inline-flex items-baseline gap-(--sp-2)"
                  >
                    {social.label}
                    <ArrowUpRight className="h-[0.5em] w-[0.5em]" strokeWidth={2.5} data-dir="up-right" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── the footer, in the same field ── */}
      <footer className="wrap relative mt-(--gap-l) pb-(--sp-7)">
        <div className="grid-12 items-end gap-y-(--sp-6)">
          <p className="t-voice col-span-full text-muted lg:col-span-4">{F.line}</p>
          <nav aria-label={F.sectionsLabel} className="col-span-full lg:col-start-5 lg:col-end-11">
            <ul className="flex flex-wrap gap-x-(--sp-5) gap-y-2">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="u-link t-label">
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a href="#top" className="u-link t-label col-span-full inline-flex w-fit items-center gap-2 lg:col-start-11 lg:col-end-13 lg:justify-self-end">
            {F.top}
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} data-dir="up" aria-hidden="true" />
          </a>
        </div>
        <div className="mt-(--sp-7) flex flex-wrap items-center gap-x-(--sp-5) gap-y-(--sp-3)">
          <p className="t-mono text-faint">
            © {new Date().getFullYear()} {site.name} · {site.location} · <LocalClock />
          </p>
          <LiveCount />
          {/* on desktop the theme and palette buttons float in the corner; here they are for phones */}
          <div className="tone-paper ml-auto flex items-center gap-(--sp-3) bg-transparent! lg:hidden">
            <ThemeToggle />
          </div>
        </div>
      </footer>
    </section>
  );
}
