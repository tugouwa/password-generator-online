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

  // Password generator (the character tool on the home and 16-character pages)
  toolAria: "Password generator",
  lengthLabel: "Length",
  lengthAria: "Password length in characters",
  setsLabel: "Character sets",
  setsAll: "Letters, digits and symbols",
  setsLettersDigits: "Letters and digits",
  setsLetters: "Letters only",
  setsDigits: "Digits only (PIN)",
  ambiguousLabel: "Ambiguous characters",
  ambiguousAllow: "Allow i l 1 L O 0",
  ambiguousAvoid: "Avoid ambiguous characters",
  moreOptions: "More options",
  resultAriaPassword: "Generated password",
  copyPassword: "Copy password",
  copied: "Copied!",
  copyAria: "Copy to clipboard",
  refreshPassword: "New password",
  refreshAria: "Generate another one",
  errorLength: "Choose a length between 4 and 128 characters.",
  verdictChars: "{chars} characters",
  privacyLine: "Runs in your browser — nothing is sent anywhere.",

  // Passphrase tool
  passToolAria: "Passphrase generator",
  wordsLabel: "Words",
  wordsAria: "Number of words",
  separatorLabel: "Separator",
  sepHyphen: "Hyphen",
  sepSpace: "Space",
  sepPeriod: "Period",
  sepNone: "None",
  capLabel: "Capitals",
  capNone: "all lowercase",
  capCapitalized: "Capitalize Each Word",
  digitLabel: "Add a digit",
  digitNo: "No digit",
  digitYes: "Append one digit",
  resultAriaPassphrase: "Generated passphrase",
  copyPassphrase: "Copy passphrase",
  refreshPassphrase: "New passphrase",
  downloadTxt: "Export .txt",
  passphraseLine:
    "Copy puts it on your clipboard, and Export saves the passphrase as a plain .txt file on this device.",
  verdictWords: "{words} words",
  errorWords: "Choose between 3 and 10 words.",

  // Strength checker (the home page's tool)
  checkToolAria: "Password strength checker",
  candidateLabel: "Type or paste a password to check",
  candidateHint: "Its verdict appears here as you type.",
  checkAction: "Check strength",
  checkPrivacyLine: "Checked on this device — the password never leaves your browser.",
  checkStrengthCta: "Open the strength checker",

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

  // The site's own furniture: the chrome's menu button, the contact form's
  // region name and the closing bands
  menuLabel: "Menu",
  contactFormAria: "Send a message to the site's owner",
  closingHomeTitle: "A strong password in one glance.",
  closingHomeLine:
    "Pick a length, get a strong password in your browser, copy it in one tap — nothing ever leaves your device.",
  closingPassTitle: "Words you can remember.",
  closingHomeAction: "Copy a new password now",
  closingLengthTitle: "Generate the right length now.",
  closingLengthLine:
    "Open the generator, set the length this guide recommends, and copy it in one tap — nothing ever leaves your device.",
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
