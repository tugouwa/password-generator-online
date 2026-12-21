// The privacy policy: what the tool handles, who else is involved, what is
// kept (nothing), your rights, and the files rule — then back to the tool.
import { LegalPage } from "./LegalPageShell";

export default function PrivacyPage({ content }: { content: import("@/lib/content").PageContent }) {
  return <LegalPage path="/privacy/" domId="privacy" content={content} />;
}
