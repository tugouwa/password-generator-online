// The legal pages' shared shell: the policy title where the eye lands, its
// sections as calm reading prose with their titled lists and FAQ rendered in
// full (the kit adds the page index beside a long read), and one closing
// action back to the tool. Words from content/<key>.json.
import { Closing, Faq, Section, inline, type FaqEntry } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";

export function LegalPage({
  path,
  domId,
  content,
}: {
  path: string;
  domId: string;
  content: PageContent;
}) {
  const t = uiStringsFor(siteConfig.language);
  const cta = content.ctas[0];
  const faqEntries: FaqEntry[] = (content.faq ?? []).map((item, index) => ({
    question: item.question,
    answer: inline(item.answer),
    key: `${domId}-faq-${index}`,
  }));
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="ss-hero ss-lines" aria-labelledby={`${domId}-page-title`}>
          <div className="ss-container">
            <div className="ss-hero-head">
              <h1 id={`${domId}-page-title`}>{content.h1}</h1>
            </div>
            {content.heroText ? (
              <div className="ss-hero-intro">
                <p>{inline(content.heroText)}</p>
              </div>
            ) : null}
          </div>
        </section>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? <p>{inline(section.body)}</p> : null}
            {section.items?.length ? (
              <div className="ss-steps">
                {section.items.map((item, index) => (
                  <div key={item.title ?? index} className="ss-step">
                    <div>
                      <h3>{item.title}</h3>
                      {item.body ? <p>{inline(item.body)}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </Section>
        ))}
        {faqEntries.length ? (
          <Section id={`${domId}-faq`} title="Frequently asked questions">
            <Faq items={faqEntries} />
          </Section>
        ) : null}
        <Closing
          title={t.closingLegalTitle}
          action={
            <a className="ss-primary" href={cta?.href ?? "/"}>
              {cta?.label ?? t.closingLegalAction}
            </a>
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
