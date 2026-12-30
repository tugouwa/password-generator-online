import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import AboutPage from "./AboutPage";
import HomePage from "./HomePage";
import PasswordLengthPage from "./PasswordLengthPage";
import Password12Page from "./Password12Page";
import Password16Page from "./Password16Page";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import HowItWorksPage from "./HowItWorksPage";
import PassphrasePage from "./PassphrasePage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/how-it-works/": HowItWorksPage,
  "/how-long-should-a-password-be/": PasswordLengthPage,
  "/12-character-password-generator/": Password12Page,
  "/16-character-password-generator/": Password16Page,
  "/passphrase-generator/": PassphrasePage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
};

