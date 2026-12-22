// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  navAria: "Primary navigation",

  // Password / PIN tool
  toolAria: "Password generator",
  typeLabel: "Type",
  typeAria: "Password type",
  typePassword: "Password",
  typePin: "PIN",
  lengthLabel: "Length",
  lengthAria: "Password length in characters",
  symbolsLabel: "Symbols",
  symbolsInclude: "Include",
  symbolsExclude: "Exclude",
  ambiguousLabel: "Look-alikes",
  ambiguousAllow: "Allow",
  ambiguousAvoid: "Avoid",
  resultAriaPassword: "Generated password",
  resultAriaPin: "Generated PIN",
  copyPassword: "Copy password",
  copyPin: "Copy PIN",
  copied: "Copied",
  copyAria: "Copy to clipboard",
  refreshPassword: "New password",
  refreshPin: "New PIN",
  refreshAria: "Generate another one",
  errorLength: "Choose a length between 4 and 100 characters.",
  privacyLine:
    "Made on this device with your browser's secure random source. Nothing is sent anywhere.",

  // Passphrase tool
  passToolAria: "Passphrase generator",
  wordsLabel: "Words",
  wordsAria: "Number of words",
  separatorLabel: "Separator",
  sepHyphen: "Hyphen",
  sepPeriod: "Period",
  sepSpace: "Space",
  capLabel: "Capitalisation",
  capLower: "lowercase",
  capTitle: "Title Case",
  capUpper: "UPPERCASE",
  digitLabel: "Digit at the end",
  digitNone: "None",
  digitAppend: "One digit",
  resultAriaPassphrase: "Generated passphrase",
  copyPassphrase: "Copy passphrase",
  refreshPassphrase: "New passphrase",
  downloadTxt: "Download .txt",
  passphraseLine:
    "Copy puts it on your clipboard, and Download saves the passphrase as a plain .txt file on this device.",
  errorWords: "Choose between 3 and 10 words.",
  strengthLabel: "Strength",
  meterAriaTemplate: "Strength: {label}",

  // Shared verdict vocabulary
  verdictBits: "{bits} bits of entropy",
  crackInstant: "Instant to crack",
  crackSeconds: "Seconds to crack",
  crackMinutes: "Minutes to crack",
  crackHours: "Hours to crack",
  crackDays: "Days to crack",
  crackYears: "Years to crack",
  crackCenturies: "Centuries to crack",
  strengthVeryWeak: "Very weak",
  strengthWeak: "Weak",
  strengthFair: "Fair",
  strengthStrong: "Strong",
  strengthVeryStrong: "Very strong",

  // Contact form
  emailLabel: "Your email",
  emailAria: "Email address to reply to",
  messageLabel: "Your message",
  messagePlaceholder: "What is it about?",
  submit: "Send message",
  sending: "Sending…",
  sent: "Thank you — your message was sent and stored.",
  errorEmail: "Enter a valid email address so the owner can reply.",
  errorMessage: "Your message needs at least 10 characters.",
  errorSend: "The message could not be sent. Check your connection and try again.",

  // The site's own furniture: the contact form's region name and the closing bands
  contactFormAria: "Send a message to the site's owner",
  closingHomeTitle: "A strong password in one glance.",
  closingHomeLine:
    "Pick a length, get a strong password in your browser, copy it in one tap — nothing ever leaves your device.",
  closingPassTitle: "Words you can remember.",
  closingLegalTitle: "Use the generator",
  closingLegalAction: "Generate a password now",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
