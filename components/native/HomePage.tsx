// The home page: the generator slab is the whole first screen — one compact
// title line above it and nothing else — and the split row below answers the
// two questions that remain (why it is safe to trust, how to choose a length),
// then the crack-time table, the strength checker for a password the visitor
// already uses, the FAQ and the closing band hand back to the tool in its own
// verb. All words come from content/home.json and lib/ui-strings.ts by key.
import { Closing, Faq, inline, type FaqEntry } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import { PasswordTool, StrengthTool } from "./GeneratorTool";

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

/** The length-by-length crack-time table: labelled rows on phones, the date
 * the estimates were last checked stated once beside it. */
function CrackTable({ table }: NonNullable<PageContent["sections"][number]["table"]> extends never ? never : { table: NonNullable<PageContent["sections"][number]["table"]> }) {
  const columns = table.columns;
  const [year, month, day] = table.lastCheckedAt?.split("-") ?? [];
  return (
    <div className="ss-table-block">
      <div className="ss-scroll">
        <table className="data-table">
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
      {year && month && day ? (
        <p className="ss-small">
          Estimates last checked {Number(day)} {MONTHS[Number(month) - 1]} {year}.
        </p>
      ) : null}
    </div>
  );
}

export default function HomePage({ content }: { content: PageContent }) {
  const t = uiStringsFor(siteConfig.language);
  const [whyLocal, howToChoose] = content.sections;
  const strengthSection = content.sections.find(
    (section) => section.id === "check-your-password",
  );
  const secondary = content.ctas.find((cta) => !cta.primary);
  const faqEntries: FaqEntry[] = (content.faq ?? []).map((item, index) => ({
    question: item.question,
    answer: inline(item.answer),
    key: `home-faq-${index}`,
  }));
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        {/* The first screen: the frozen h1 in its quiet role, the comp's display
            line at the comp's treatment, then the slab tool and nothing else. */}
        <section id="generator" aria-labelledby="home-title" className="ss-hero ss-lines">
          <div className="ss-hero-head">
            <h1 id="home-title">{content.h1}</h1>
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
                  {/* The trust path drawn in code: an eye-landing point in
                      the text stretch before the crack-time table. */}
                  <ol className="ss-localflow" aria-label="Where your password is made">
                    <li>
                      <strong>Your browser</strong>
                      <span>crypto.getRandomValues draws every character locally.</span>
                    </li>
                    <li>
                      <strong>Your device</strong>
                      <span>Generation, strength estimate and copy run without a server.</span>
                    </li>
                    <li>
                      <strong>Nothing is sent</strong>
                      <span>The site never receives a password, so it has none to leak.</span>
                    </li>
                  </ol>
                </div>
                <div className="ss-split-steps" id="how-to-choose">
                  <h2>{howToChoose.title}</h2>
                  {howToChoose.body ? <p>{inline(howToChoose.body)}</p> : null}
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
              {howToChoose.table ? <CrackTable table={howToChoose.table} /> : null}
              <p className="ss-small">
                Last updated{" "}
                <time dateTime={howToChoose.table?.lastCheckedAt ?? undefined}>
                  {(() => {
                    const [year, month, day] = (howToChoose.table?.lastCheckedAt ?? "").split("-");
                    return year && month && day
                      ? `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`
                      : null;
                  })()}
                </time>
                .
              </p>
            </div>
          </section>
        ) : null}
        {strengthSection ? (
          <section className="ss-section ss-lines" id="check-your-password">
            <div className="ss-container">
              <h2>{strengthSection.title}</h2>
              {strengthSection.body ? <p>{inline(strengthSection.body)}</p> : null}
              <StrengthTool strings={t} id="strength-checker" />
            </div>
          </section>
        ) : null}
        {faqEntries.length ? (
          <section className="ss-section ss-lines" id="faq">
            <div className="ss-container">
              <Faq items={faqEntries} />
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
