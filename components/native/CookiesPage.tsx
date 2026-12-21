// The cookie policy: this site sets no tracking cookies and stores nothing
// about you — then back to the tool.
import { LegalPage } from "./LegalPageShell";

export default function CookiesPage({ content }: { content: import("@/lib/content").PageContent }) {
  return <LegalPage path="/cookies/" domId="cookies" content={content} />;
}
