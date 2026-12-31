// The /how-long-should-a-password-be/ guide: the short answer up front, then
// the minimum lengths, the length-by-length crack-time table and the length-
// beats-tricks steps, and a call to action into the strength checker on the
// home page — the guide teaches the task and hands the reader to the tool,
// which lives in one place (its own section on the home page). Sections render
// in content order; the FAQ items come from content.faq.
import { Closing, Faq, inline, Section, type FaqEntry } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";

const MONTHS = [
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

/** Titled items as one reading column: h3 anchors with their paragraphs. */
function TitledList({ items, ordered = false }: { items: PageSection["items"]; ordered?: boolean }) {
  const entries = (items ?? []).filter((item) => item.title || item.body);
  if (!entries.length) return null;
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className="ss-h3list">
      {entries.map((item, index) => (
        <li key={item.title ?? index}>
          {item.title ? <h3>{item.title}</h3> : null}
          {item.body ? <p>{inline(item.body)}</p> : null}
        </li>
      ))}
    </Tag>
  );
}

/** The length-by-length table: row lines and a hover tint on desktop,
 * labelled rows on phones, its check date and source stated once beside it. */
function LengthTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  const columns = table.columns;
  const source = table.rows.find((row) => row.sourceUrl)?.sourceUrl;
  const [year, month, day] = table.lastCheckedAt?.split("-") ?? [];
  return (
    <div className="ss-table-block">
      <div className="ss-scroll">
        <table className="data-table ss-length-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={row.recordKey ?? index}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex} data-label={columns[cellIndex]}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt && year && month && day ? (
        <p className="ss-small">
          Estimates last checked {Number(day)} {MONTHS[Number(month) - 1]} {year}
          {source ? (
            <>
              {" "}
              against <a href={source}>NIST SP 800-63B</a>
            </>
          ) : null}
          .
        </p>
      ) : null}
    </div>
  );
}

export default function PasswordLengthPage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const primary = content.ctas[0];
  const secondary = content.ctas[1];
  const faqEntries: FaqEntry[] = (content.faq ?? []).map((item, index) => ({
    question: item.question,
    answer: inline(item.answer),
    key: `faq-${index}`,
  }));
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        {/* The opening: the guide's title over its reading column, the short
            answer as the lead, and the two ways on. */}
        <section className="ss-hero ss-lines" aria-labelledby="password-length-title">
          <div className="ss-container">
            <div className="ss-hero-head">
              <h1 id="password-length-title">{content.h1}</h1>
            </div>
            {content.heroText ? (
              <div className="ss-hero-intro">
                <p>{inline(content.heroText)}</p>
              </div>
            ) : null}
            {primary && secondary ? (
              <div className="ss-hero-ctas">
                <a className="ss-primary" href={primary.href}>
                  {primary.label}
                </a>
                <a className="ss-secondary" href={secondary.href}>
                  {secondary.label}
                </a>
              </div>
            ) : null}
          </div>
        </section>
        <article>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            {section.table ? <LengthTable table={section.table} /> : null}
            {section.steps?.length ? <TitledList items={section.steps} ordered /> : null}
            {section.items?.length ? <TitledList items={section.items} /> : null}
            {section.id === "check-your-choice" ? (
              <div className="ss-hero-ctas">
                <a className="ss-primary" href="/#check-your-password">
                  {t.checkStrengthCta}
                </a>
              </div>
            ) : null}
            {section.id === "faq" && faqEntries.length ? <Faq items={faqEntries} /> : null}
          </Section>
        ))}
        </article>
        <Closing
          title={t.closingLengthTitle}
          line={t.closingLengthLine}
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
