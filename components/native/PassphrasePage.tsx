// The passphrase page: the same generator instrument, preset for words
// (3–10 words, hyphen, capitals, one digit), with the sections that answer how
// it works, where the words come from, and why words beat symbols, then hand
// back to the tool. Words from content/passphrase-generator.json.
import { Cards, Closing, HeroTool, Points, Section, inline, type Point } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { PassphraseTool } from "./GeneratorTool";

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

export default function PassphrasePage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const closing = content.ctas[0];
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <HeroTool title={content.h1} id="generator" intro={inline(content.heroText)}>
          <PassphraseTool strings={t} />
        </HeroTool>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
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
        <div className="ss-section ss-lines" data-reading>
          <div className="ss-container">
            <p className="ss-small">
              Related: <a href="/how-it-works/">are online password generators safe?</a> — how
              browser-side generation works, what the real risks are, and what never leaves your
              device.
            </p>
          </div>
        </div>
        <Closing
          title={t.closingPassTitle}
          line={
            <>
              Wondering whether an online password generator is safe?{" "}
              <a href="/how-it-works/">How it works</a> explains what runs in your browser and what
              never leaves it.
            </>
          }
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
