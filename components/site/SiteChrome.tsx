// The site's shared chrome: the header bar and the footer. The platform paints
// no chrome of its own — every page renders <SiteHeader /> and <SiteFooter />
// itself, so the skip link, the nav's aria-current and the footer's groups all
// live here. Server component: it may read lib/site-config; it writes no words
// of its own (everything comes from lib/ui-strings or the config).
import { SiteEvents } from "@/components/SiteEvents";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type NavLink = { label: string; href: string };
type LinkGroup = { title: string; links: NavLink[] };

/** True when `href` names the page at `path` (both normalised to a trailing slash). */
function samePage(href: string, path: string): boolean {
  const norm = (value: string) => (value.length > 1 && value.endsWith("/") ? value : `${value}/`);
  return norm(href) === norm(path || "/");
}

/** The skip link and the brand + nav row. `path` is the page's own route, so the current page's link reads aria-current="page". */
export function SiteHeader({ path }: { path: string }) {
  const t = uiStringsFor(siteConfig.language);
  const nav = (siteConfig.nav ?? []) as NavLink[];
  return (
    <>
      <a href="#main" className="skip-link">
        {t.skipToContent}
      </a>
      <header className="site-topbar" data-chrome="site">
        <SiteEvents />
        <div className="site-topbar-row">
          <a className="site-brand" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.brandLogo} alt="" width={28} height={28} />
            <span className="site-brand-name">{siteConfig.brandName}</span>
          </a>
          <nav className="site-nav" aria-label={t.navAria}>
            {nav.map((link) => (
              <a key={link.href} href={link.href} aria-current={samePage(link.href, path) ? "page" : undefined}>
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}

/** The footer: one column per group (every page of the site is in one), then the small print. */
export function SiteFooter() {
  const groups = (siteConfig.footerGroups ?? []) as LinkGroup[];
  return (
    <footer className="site-footer" data-chrome="site">
      <div className="site-footer-inner">
        <div className="site-footer-cols">
          {groups.map((group) => (
            <div key={group.title} className="site-footer-col">
              <h2 className="site-footer-title">{group.title}</h2>
              <ul className="site-footer-links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="site-footer-note">{siteConfig.footerNote}</p>
      </div>
    </footer>
  );
}
