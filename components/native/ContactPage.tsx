// The contact page: the form sits where the eye lands, right under the page's
// own one-line intro; the sections around it answer what to write, what to
// expect and what the site cannot help with. Words from content/contact.json;
// the site's own words from lib/ui-strings.
import { inline, Points, Section, type Point } from "@/components/Layout";
import { ContactForm } from "./ContactForm";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type SectionLike = {
  id?: string;
  title?: string;
  body?: string;
  items?: Array<{ title?: string; body?: string }>;
};

export default function ContactPage({ content }: { content: { h1?: string; heroText?: string; sections?: SectionLike[] } }) {
  const t = uiStringsFor(siteConfig.language);
  const sections = (content.sections ?? []) as SectionLike[];
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="ss-hero ss-lines" aria-labelledby="contact-page-title">
          <div className="ss-container">
            <div className="ss-hero-head">
              <h1 id="contact-page-title">{content.h1}</h1>
            </div>
            {content.heroText ? (
              <div className="ss-hero-intro">
                <p>{inline(content.heroText)}</p>
              </div>
            ) : null}
          </div>
        </section>
        <ContactForm strings={t} />
        {sections.map((section, index) => {
          const key = section.id ?? `section-${index}`;
          const items: Point[] = (section.items ?? [])
            .filter((item) => item.title || item.body)
            .map((item) => ({ title: item.title, text: item.body }));
          return (
            <Section key={key} id={key} title={section.title} lead={section.body}>
              {items.length ? <Points items={items} /> : null}
            </Section>
          );
        })}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
