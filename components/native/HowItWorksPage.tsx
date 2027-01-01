// The /how-it-works/ guide: "Are online password generators safe?" — a
// content page in the same family as the passphrase page (same header,
// footer, hero and section kit, cards for the galleries), with the FAQ from
// content/how-it-works.json rendered as-is and one closing action back to
// the generator on the home page.
import { Fragment } from "react";
import { Closing, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { imageDerivatives } from "@/lib/images";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageImage, PageSection } from "@/lib/content";

function StepFigure({ image }: { image: PageImage }) {
  const derived = imageDerivatives(image.src);
  return (
    <figure className="ss-figure">
      <picture>
        {derived?.sources.map((source) => (
          <source key={source.type} type={source.type} srcSet={source.srcSet} />
        ))}
        <img src={image.src} alt={image.alt} width={derived?.width} height={derived?.height} loading="lazy" />
      </picture>
      {image.credit ? <figcaption>{image.credit}</figcaption> : null}
    </figure>
  );
}

function SectionBody({ section }: { section: PageSection }) {
  // Long-prose galleries read best at the kit's full measure: plain reading
  // tags in the section flow (.ss-flow caps paragraphs at its 80ch measure),
  // not three-column cards at ~320px. Step figures still follow their steps.
  if (section.steps?.length) {
    const figures = section.steps.filter((step) => step.image);
    return (
      <>
        {section.steps
          .filter((step) => step.title || step.body)
          .map((step, index) => (
            <Fragment key={index}>
              {step.title ? <h3>{step.title}</h3> : null}
              {step.body ? <p>{inline(step.body)}</p> : null}
            </Fragment>
          ))}
        {figures.map((step) => (
          <StepFigure key={step.image!.src} image={step.image!} />
        ))}
      </>
    );
  }
  if (section.items?.length) {
    return (
      <>
        {section.items.map((item, index) => (
          <Fragment key={index}>
            {item.title ? <h3>{item.title}</h3> : null}
            {item.body ? <p>{inline(item.body)}</p> : null}
          </Fragment>
        ))}
      </>
    );
  }
  return null;
}

export default function HowItWorksPage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const cta = content.ctas[0];
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="ss-hero ss-lines" aria-labelledby="how-it-works-page-title">
          <div className="ss-container">
            <div className="ss-hero-head">
              <h1 id="how-it-works-page-title">{content.h1}</h1>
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
