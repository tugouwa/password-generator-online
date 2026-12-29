// The home page: the generator slab is the whole first screen — the h1 above
// it and nothing else — and the sections below answer how it works, what makes
// a password strong, and the questions people ask, then hand back to the tool.
// Words from content/home.json, in its own order; the site's own words from
// lib/ui-strings.
import { Cards, Closing, HeroTool, Points, Section, inline, type Point } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { PasswordTool } from "./PasswordTool";

function SectionBody({ section }: { section: PageSection }) {
  if (section.steps?.length) {
    const items: Point[] = section.steps
      .filter((step) => step.title || step.body)
      .map((step) => ({ title: step.title, text: step.body }));
    return <Points items={items} />;
  }
  if (section.items?.length) {
    return (
      <Cards>
        {section.items.map((item, index) => (
          <article key={index} className="ss-card">
            <h3>{item.title}</h3>
            <p>{inline(item.body)}</p>
          </article>
        ))}
      </Cards>
    );
  }
  return null;
}

const UPDATED_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-22" -> "22 December 2026" (time-zone independent). */
function formatUpdated(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${d} ${UPDATED_MONTHS[m - 1]} ${y}` : iso;
}

export default function HomePage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const closing = content.ctas[0];
  const updated = ((content as { schema?: { "@graph"?: Array<{ dateModified?: string }> } }).schema?.["@graph"] ?? []).find(
    (node) => node.dateModified,
  )?.dateModified;
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <HeroTool title={content.h1} intro={inline(content.heroText)}>
          <PasswordTool strings={t} />
        </HeroTool>
        {content.sections.map((section) => (
          <Section
            key={section.id}
            id={section.id}
            title={section.title}
            lead={section.body}
            aside={
              section.id === "what-makes-strong" ? (
                // The design plan's one section-media entry for this page
                // (design-direction.md asset_plan): the site's tile motif
                // beside the strength criteria.
                <img
                  src="/images/entropy-tiles.png"
                  alt="Abstract arrangement of rounded evergreen tiles, one lit green"
                  width={800}
                  height={600}
                  loading="lazy"
                />
              ) : undefined
            }
          >
            <SectionBody section={section} />
            {section.id === "faq" && content.faq?.length ? (
              <div className="ss-faq">
                {content.faq.map((item, index) => (
                  <details key={index} className="ss-faq-item" open={index === 0}>
                    <summary>{item.question}</summary>
                    <div className="ss-faq-answer">{inline(item.answer)}</div>
                  </details>
                ))}
              </div>
            ) : null}
          </Section>
        ))}
        {updated ? (
          <div className="ss-container">
            <p className="ss-updated">
              Last updated <time dateTime={updated}>{formatUpdated(updated)}</time>.
            </p>
          </div>
        ) : null}
        <Closing
          title={t.closingHomeTitle}
          line={t.closingHomeLine}
          action={
            <a className="ss-primary" href="#generator">
              {closing?.label ?? t.closingLegalAction}
            </a>
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
