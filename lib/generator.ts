// The site's randomness and strength math, in one place and entirely local:
// every value a visitor sees is derived here from crypto.getRandomValues or
// from plain arithmetic over the alphabet the tool is using. No network, no
// storage — the functions are pure, so a page can render them on the server
// and the browser re-runs the same numbers on the visitor's device.

/** Length limits the character tool accepts (matches the slider's range). */
export const PASSWORD_LIMITS = { min: 4, max: 128 } as const;
/** Word-count limits the passphrase tool accepts. */
export const PASSPHRASE_LIMITS = { min: 3, max: 10 } as const;

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
// Printable ASCII punctuation — 32 characters, which with 52 letters and 10
// digits makes the 94-character pool the site's pages quote ("about 94
// characters including special characters", roughly 6.6 bits per character).
const SYMBOLS = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";
// Look-alike pairs the avoid-ambiguous setting drops from every pool.
const AMBIGUOUS = "il1LO0";

export type CharacterSets = "all" | "letters_digits" | "letters" | "digits";
export type AmbiguousMode = "allow" | "avoid";
export type SeparatorKind = "hyphen" | "space" | "period" | "none";
export type CapMode = "none" | "capitalized";
export type DigitMode = "no" | "yes";
export type StrengthBand = "veryWeak" | "weak" | "fair" | "strong" | "veryStrong";
export type CrackBucket = "instant" | "seconds" | "minutes" | "hours" | "days" | "years" | "centuries";

/** The characters a setting draws from, with look-alikes removed when asked. */
export function alphabetFor(sets: CharacterSets, ambiguous: AmbiguousMode): string {
  const base =
    sets === "digits"
      ? DIGITS
      : sets === "letters"
        ? LOWER + UPPER
        : sets === "letters_digits"
          ? LOWER + UPPER + DIGITS
          : LOWER + UPPER + DIGITS + SYMBOLS;
  if (ambiguous === "avoid") {
    return [...base].filter((ch) => !AMBIGUOUS.includes(ch)).join("");
  }
  return base;
}

/** One unbiased integer in [0, max): rejection sampling over random bytes. */
function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let draw = 0;
  do {
    crypto.getRandomValues(buf);
    draw = buf[0];
  } while (draw >= limit);
  return draw % max;
}

function pick(alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[randomInt(alphabet.length)];
  }
  return out;
}

export interface GeneratedPassword {
  value: string;
  bits: number;
}

/** A random password: entropy = length x log2(pool). */
export function generatePassword(sets: CharacterSets, length: number, ambiguous: AmbiguousMode): GeneratedPassword {
  const alphabet = alphabetFor(sets, ambiguous);
  return { value: pick(alphabet, length), bits: length * Math.log2(alphabet.length) };
}

const SEPARATOR_CHARS: Record<SeparatorKind, string> = { hyphen: "-", space: " ", period: ".", none: "" };

function capitalWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export interface GeneratedPassphrase {
  value: string;
  bits: number;
}

/** A random passphrase from the EFF large list (7,776 words ≈ 12.9 bits per
 * word); the appended digit adds log2(10) when asked for. */
export function generatePassphrase(
  words: readonly string[],
  count: number,
  separator: SeparatorKind,
  cap: CapMode,
  digit: DigitMode,
): GeneratedPassphrase {
  const chosen: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const word = words[randomInt(words.length)];
    chosen.push(cap === "capitalized" ? capitalWord(word) : word);
  }
  if (digit === "yes") {
    chosen.push(String(randomInt(10)));
  }
  const value = chosen.join(SEPARATOR_CHARS[separator]);
  const bits = count * Math.log2(words.length) + (digit === "yes" ? Math.log2(10) : 0);
  return { value, bits };
}

export function strengthBand(bits: number): StrengthBand {
  if (bits >= 90) return "veryStrong";
  if (bits >= 60) return "strong";
  if (bits >= 36) return "fair";
  if (bits >= 28) return "weak";
  return "veryWeak";
}

/** Estimated seconds for an offline attack at about 10 billion guesses per
 * second — the same assumption the site's crack-time tables state. */
export function crackSeconds(bits: number): number {
  return Math.pow(2, Math.max(bits, 0) - 1) / 1e10;
}

export function crackBucket(seconds: number): CrackBucket {
  if (seconds < 1) return "instant";
  if (seconds < 60) return "seconds";
  if (seconds < 3600) return "minutes";
  if (seconds < 86400) return "hours";
  if (seconds < 86400 * 365) return "days";
  if (seconds < 86400 * 365 * 100) return "years";
  return "centuries";
}

export interface StrengthResult {
  bits: number;
  band: StrengthBand;
}

/** Entropy for a typed password: the pool its character classes draw from,
 * with repeated characters penalised — only unique characters count. */
export function estimateStrength(candidate: string): StrengthResult {
  const text = typeof candidate === "string" ? candidate : "";
  if (!text.trim()) return { bits: 0, band: "veryWeak" };
  let pool = 0;
  if (/[a-z]/.test(text)) pool += 26;
  if (/[A-Z]/.test(text)) pool += 26;
  if (/[0-9]/.test(text)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(text)) pool += SYMBOLS.length;
  if (pool === 0) pool = 26;
  const unique = new Set(text.split("")).size;
  const bits = Math.max(unique, 1) * Math.log2(pool);
  return { bits, band: strengthBand(bits) };
}
