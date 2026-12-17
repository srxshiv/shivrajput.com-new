import { Suspense } from "react";
import type { HomeData } from "@/lib/types";
import { resolveSections, resolveVisibility, sectionById } from "@/lib/sections";
import { SkipLink } from "@/components/site/SkipLink";
import { Nav } from "@/components/site/Nav";
import { Utilities } from "@/components/site/Utilities";
import { Dobby } from "@/components/site/Dobby";
import { CursorLayer } from "@/components/site/CursorLayer";
import { CommandPalette } from "@/components/site/CommandPalette";
import { OverlayHost } from "@/components/overlays/OverlayHost";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Work } from "@/components/sections/Work";
import { Experience } from "@/components/sections/Experience";
import { Capabilities } from "@/components/sections/Capabilities";
import { Beyond } from "@/components/sections/Beyond";
import { Writing } from "@/components/sections/Writing";
import { Contact } from "@/components/sections/Contact";

/**
 * The whole site: one continuous page. A Server Component, so everything a
 * visitor reads is in the HTML; the interactive parts are small client islands
 * inside the sections.
 *
 * Which sections appear follows the visibility switches in /admin → Site, and
 * the section numbers are counted over what is actually rendered.
 */
export function Home({ data }: { data: HomeData }) {
  const sections = resolveSections(data);
  const show = resolveVisibility(data);
  const entry = (id: Parameters<typeof sectionById>[1]) => sectionById(sections, id);

  const top = entry("top")!;

  return (
    <>
      {/* the global background's one moving thing (ink or water): fixed behind every section (the ink lies over them, in negative, on the light ground) */}
      <CursorLayer />
      {/* everything outside the overlays; made inert while one is open */}
      <div id="site">
        <SkipLink />
        <Nav sections={sections} />
        <main id="main">
          <Hero entry={top} next={sections[1]} status={data.settings.status} />
          {entry("about") && <About entry={entry("about")!} />}
          {entry("work") && (
            <Work entry={entry("work")!} projects={data.projects} hasExperience={Boolean(entry("experience"))} />
          )}
          {entry("experience") && <Experience entry={entry("experience")!} />}
          {entry("capabilities") && <Capabilities entry={entry("capabilities")!} />}
          {entry("beyond") && (
            <Beyond
              entry={entry("beyond")!}
              show={show.beyond}
              memories={data.memories}
              obsession={data.settings.obsession}
            />
          )}
          {entry("writing") && (
            <Writing
              entry={entry("writing")!}
              show={show.writing}
              posts={data.posts}
              videos={data.videos}
              notes={data.notes}
            />
          )}
          <Contact entry={entry("contact")!} sections={sections} />
        </main>
        <Utilities />
        <Dobby />
      </div>

      <CommandPalette
        sections={sections}
        projects={data.projects.map(({ slug, title, year }) => ({ slug, title, year }))}
        posts={show.writing.posts ? data.posts.map(({ slug, title }) => ({ slug, title })) : []}
      />
      {/* reads the URL, so it needs its own Suspense boundary to keep the page static */}
      <Suspense fallback={null}>
        <OverlayHost projects={data.projects} posts={show.writing.posts ? data.posts : []} />
      </Suspense>
    </>
  );
}
