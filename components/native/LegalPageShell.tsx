// The legal pages' shared shell: the policy title where the eye lands, its
// sections as calm reading prose (the kit adds the page index beside a long
// read), and one closing action back to the tool. Words from content/<key>.json.
import { Closing, Section, inline } from "@/components/Layout";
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
            <article className="ss-reading">
              <p>{inline(section.body)}</p>
            </article>
          </Section>
        ))}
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
