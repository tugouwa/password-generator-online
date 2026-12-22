// The about page: what the site does, why strong unique passwords matter,
// and what happens (nothing) to the passwords it generates — then back to
// the tool.
import { LegalPage } from "./LegalPageShell";

export default function AboutPage({ content }: { content: import("@/lib/content").PageContent }) {
  return <LegalPage path="/about/" domId="about" content={content} />;
}
