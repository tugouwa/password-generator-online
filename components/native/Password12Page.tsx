// The /12-character-password-generator/ tool variant: the same generator
// instrument as the home page, opened on its 12-character default, with the
// sections that answer why 12 is the practical minimum, privacy, and where to
// go for a different length. Words from
// content/12-character-password-generator.json, as-is.
import { Cards, Closing, HeroTool, Points, Section, inline, type Point } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { PasswordTool } from "./GeneratorTool";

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

export default function Password12Page({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const primary = content.ctas[0];
  const secondary = content.ctas[1];
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <HeroTool id="generator" title={content.h1} intro={inline(content.heroText)}>
          <PasswordTool strings={t} presetLength="12" />
        </HeroTool>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            <SectionBody section={section} />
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
          title={t.closingLegalTitle}
          line="The tool above is already set to 12 characters with every character set on — copy the password it shows straight into the account it belongs to."
          action={
            <>
              <a className="ss-primary" href={primary?.href?.endsWith("/") && primary.href !== "/12-character-password-generator/" ? primary.href : "#generator"}>
                {primary?.label ?? t.closingLegalAction}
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
