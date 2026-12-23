// The /how-long-should-a-password-be/ guide: "How Long Should a Password Be?" —
// a content page in the same family as /how-it-works/ (same header, footer,
// hero and section kit, cards for the galleries), with the copy from
// content/how-long-should-a-password-be.json rendered as-is and the closing
// action back to the generator.
import { Cards, Closing, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

export default function PasswordLengthPage({ content }: { content: PageContent }) {
  const primary = content.ctas[0];
  const secondary = content.ctas[1];
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="ss-hero ss-lines" aria-labelledby="password-length-page-title">
          <div className="ss-container">
            <div className="ss-hero-head">
              <h1 id="password-length-page-title">{content.h1}</h1>
            </div>
            {content.heroText ? (
              <div className="ss-hero-intro">
                <p>{inline(content.heroText)}</p>
              </div>
            ) : null}
          </div>
        </section>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            {section.items?.length ? (
              <Cards>
                {section.items.map((item, index) => (
                  <article key={index} className="ss-card">
                    <h3>{item.title}</h3>
                    <p>{inline(item.body)}</p>
                  </article>
                ))}
              </Cards>
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Frequently asked questions">
            <div className="ss-faq">
              {content.faq.map((item, index) => (
                <details key={index} className="ss-faq-item" open={index === 0}>
                  <summary>{item.question}</summary>
                  <div className="ss-faq-answer">{inline(item.answer)}</div>
                </details>
              ))}
            </div>
          </Section>
        ) : null}
        <Closing
          title="Ready to use your length?"
          action={
            <>
              {primary ? (
                <a className="ss-primary" href={primary.href}>
                  {primary.label}
                </a>
              ) : null}
              {secondary ? (
                <a className="ss-secondary" href={secondary.href}>
                  {secondary.label}
                </a>
              ) : null}
            </>
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
