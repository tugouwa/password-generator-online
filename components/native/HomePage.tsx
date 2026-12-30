// The home page: the generator slab is the whole first screen — one compact
// title line above it and nothing else — and the split row below answers the
// two questions that remain (why it is safe to trust, how to choose a length),
// then the closing band hands back to the tool in its own verb. All words come
// from content/home.json and lib/ui-strings.ts by key.
import { Closing, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import { PasswordTool } from "./GeneratorTool";

export default function HomePage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const [whyLocal, howToChoose] = content.sections;
  const secondary = content.ctas.find((cta) => !cta.primary);
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        {/* The first screen: the frozen h1 in its quiet role, the comp's display
            line at the comp's treatment, then the slab tool and nothing else. */}
        <section id="generator" aria-labelledby="home-title" className="ss-hero ss-lines">
          <div className="ss-hero-head">
            <h1 id="home-title">{content.h1}</h1>
            <p className="ss-hero-display">{siteConfig.brandName}</p>
          </div>
          <div className="ss-hero-tool">
            <PasswordTool strings={t} />
          </div>
          {content.heroText ? (
            <div className="ss-hero-intro">
              <p>{inline(content.heroText)}</p>
            </div>
          ) : null}
        </section>
        {whyLocal && howToChoose ? (
          <section className="ss-section ss-lines">
            <div className="ss-container">
              <div className="ss-split">
                <div className="ss-split-prose" id="why-local">
                  <h2>{whyLocal.title}</h2>
                  {whyLocal.body ? <p>{inline(whyLocal.body)}</p> : null}
                </div>
                <div className="ss-split-steps" id="how-to-choose">
                  <h2>{howToChoose.title}</h2>
                  {howToChoose.items?.length ? (
                    <div className="ss-steps">
                      {howToChoose.items.map((item, index) => (
                        <div key={item.title ?? index} className="ss-step">
                          <div>
                            <h3>{item.title}</h3>
                            {item.body ? <p>{inline(item.body)}</p> : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : null}
        <Closing
          title={t.closingHomeTitle}
          line={t.closingHomeLine}
          action={
            <>
              <a className="ss-primary" href="#generator">
                {t.closingHomeAction}
              </a>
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
