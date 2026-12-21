// The terms of service: what the tool generates, who owns the output, and how
// the site limits its liability — then back to the tool.
import { LegalPage } from "./LegalPageShell";

export default function TermsPage({ content }: { content: import("@/lib/content").PageContent }) {
  return <LegalPage path="/terms/" domId="terms" content={content} />;
}
