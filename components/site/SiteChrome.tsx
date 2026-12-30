"use client";

// The site's shared chrome: the header bar and the footer. A client component
// only because the nav's aria-current comes from usePathname(); the chrome's
// words come from lib/ui-strings by key and every page passes the site config
// in as a prop, so this file imports nothing from lib/site-config.
import { usePathname } from "next/navigation";
import { SiteEvents } from "@/components/SiteEvents";
import { uiStringsFor } from "@/lib/ui-strings";

type NavLink = { label: string; href: string };
type LinkGroup = { title: string; links: NavLink[] };

/** The shape of the config this chrome reads. Structural on purpose: pages pass the parsed lib/site-config.json object. */
type SiteConfig = {
  brandName?: string;
  brandLogo?: string | null;
  language?: string;
  nav?: NavLink[];
  footerGroups?: LinkGroup[];
  footerNote?: string | null;
};

/** True when `href` names the page at `path` (both normalised to a trailing slash). */
function samePage(href: string, path: string): boolean {
  const norm = (value: string) => (value.length > 1 && value.endsWith("/") ? value : `${value}/`);
  return norm(href) === norm(path || "/");
}

/** The nav links with their aria-current, shared by the desktop row and the phone drawer. */
function NavLinks({ config, pathname }: { config: SiteConfig; pathname: string }) {
  const nav = config.nav ?? [];
  return (
    <>
      {nav.map((link) => (
        <a key={link.href} href={link.href} aria-current={samePage(link.href, pathname) ? "page" : undefined}>
          {link.label}
        </a>
      ))}
    </>
  );
}

/** The skip link and the brand + nav row. aria-current comes from usePathname(); `currentPath` is only a prerender fallback. */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language ?? "en");
  const pathname = usePathname() ?? currentPath ?? "";
  return (
    <>
      <a href="#main" className="skip-link">
        {t.skipToContent}
      </a>
      <header className="site-topbar" data-chrome="site">
        <SiteEvents />
        <div className="ss-container">
          <a className="site-brand" href="/">
            {config.brandLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="brand-logo" src={config.brandLogo} alt="" width={28} height={28} />
            ) : null}
            <span className="site-brand-name">{config.brandName}</span>
          </a>
          <nav className="site-nav" aria-label={t.navAria}>
            <NavLinks config={config} pathname={pathname} />
          </nav>
          <details className="site-menu">
            <summary className="site-menu-toggle">{t.menuLabel}</summary>
            <nav className="site-menu-panel" aria-label={t.menuLabel}>
              <NavLinks config={config} pathname={pathname} />
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}

/** The footer: one column per group (every page of the site is in one), then the small print. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer" data-chrome="site">
      <div className="ss-container">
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
        {config.footerNote ? <p className="site-footer-small">{config.footerNote}</p> : null}
      </div>
    </footer>
  );
}
