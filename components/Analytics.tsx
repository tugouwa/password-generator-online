"use client";

// The site's own measurement tags. `analyticsTags` in lib/site-config.json is
// Shipsite's to keep current; this component renders nothing (return null) and
// appends each configured tag to <head> in the browser, on the production
// build only — a preview compile (NEXT_PUBLIC_BUILD_ENV=preview or unset)
// never measures. The ids are the public analytics identifiers the owner
// configured (no secrets). Vendor bootstrap code follows each vendor's own
// runbook, written as ordinary code here (never as script text, so the CSP
// manifest's inline-script hashes and the page's own markup never diverge):
//   GA4        https://developers.google.com/tag-platform/gtagjs/install
//   Clarity    https://learn.microsoft.com/en-us/clarity/install-clarity-code
//   GTM        https://developers.google.com/tag-platform/tag-manager/web
//   Cloudflare https://developers.cloudflare.com/web-analytics/get-started/
//   Plausible  https://plausible.io/docs/plausible-script (src read from the
//              config, never written here)
// Every address named in this file is one of those vendor bootstrap URLs or
// the Plausible src that comes from the config.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

export default function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    const script = (src: string) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      document.head.appendChild(el);
      return el;
    };

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.clarity) {
      window.clarity =
        window.clarity ||
        function clarity(...args: unknown[]) {
          const fn = window.clarity!;
          fn.q = fn.q || [];
          fn.q.push(args);
        };
      script(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.cloudflare) {
      const beacon = script("https://static.cloudflareinsights.com/beacon.min.js");
      beacon.setAttribute("data-cf-beacon", JSON.stringify({ token: tags.cloudflare }));
    }

    if (tags.plausible?.src) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") {
          const plausible = script(tags.plausible.src);
          plausible.setAttribute("defer", "defer");
          if (tags.plausible.domain) plausible.setAttribute("data-domain", tags.plausible.domain);
        }
      } catch {
        // An invalid configured src is skipped, never guessed at.
      }
    }
  }, []);

  return null;
}
