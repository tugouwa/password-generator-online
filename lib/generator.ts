// The site's own randomness: everything the two tools compute, in pure
// functions a browser, a worker or a measurement script can run alike.
// Security source: crypto.getRandomValues with rejection sampling, so every
// character of every result is uniform over its alphabet (modulo bias would
// shrink entropy for free).

export type PasswordType = "password" | "pin";
export type SymbolsMode = "include" | "exclude";
export type AmbiguousMode = "allow" | "avoid";

export const PASSWORD_LIMITS = { min: 4, max: 100 } as const;

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
// A compact, widely accepted symbol set: nothing that breaks most sign-up
// forms, no quote or backslash that escapes into HTML or SQL contexts.
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const AMBIGUOUS = new Set([..."il1LO0"]);

export function alphabetFor(type: PasswordType, symbols: SymbolsMode, ambiguous: AmbiguousMode): string {
  if (type === "pin") return DIGITS;
  let chars = LOWER + UPPER + DIGITS;
  if (symbols === "include") chars += SYMBOLS;
  if (ambiguous === "avoid") chars = [...chars].filter((c) => !AMBIGUOUS.has(c)).join("");
  return chars;
}

/** Uniform character from `alphabet` using rejection sampling. */
function pickChar(alphabet: string): string {
  const len = alphabet.length;
  const max = 256 - (256 % len);
  const buf = new Uint8Array(1);
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    throw new Error("no_crypto_random");
  }
  for (;;) {
    cryptoObj.getRandomValues(buf);
    if (buf[0] < max) return alphabet[buf[0] % len];
  }
}

export function generateString(alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += pickChar(alphabet);
  return out;
}

/** Bits of entropy for one draw over an alphabet. */
export function bitsPerChar(alphabet: string): number {
  return Math.log2(alphabet.length);
}

/** Average offline guesses (half the keyspace) at 10 billion guesses/second. */
export function crackSeconds(bits: number): number {
  return Math.pow(2, bits - 1) / 1e10;
}

/** Which verdict bucket a crack time falls into. */
export type CrackBucket = "instant" | "seconds" | "minutes" | "hours" | "days" | "years" | "centuries";
export function crackBucket(seconds: number): CrackBucket {
  const year = 60 * 60 * 24 * 365;
  if (seconds < 1) return "instant";
  if (seconds < 60) return "seconds";
  if (seconds < 3600) return "minutes";
  if (seconds < 60 * 60 * 24) return "hours";
  if (seconds < year) return "days";
  if (seconds < year * 100) return "years";
  return "centuries";
}

/** Strength band by entropy bits. */
export type StrengthBand = "veryWeak" | "weak" | "fair" | "strong" | "veryStrong";
export function strengthBand(bits: number): StrengthBand {
  if (bits < 28) return "veryWeak";
  if (bits < 36) return "weak";
  if (bits < 60) return "fair";
  if (bits < 90) return "strong";
  return "veryStrong";
}

export interface PasswordResult {
  value: string;
  bits: number;
  type: PasswordType;
}

export function generatePassword(
  type: PasswordType,
  length: number,
  symbols: SymbolsMode,
  ambiguous: AmbiguousMode,
): PasswordResult {
  const alphabet = alphabetFor(type, symbols, ambiguous);
  const value = generateString(alphabet, length);
  const bits = length * bitsPerChar(alphabet);
  return { value, bits, type };
}

// ── Passphrase ──────────────────────────────────────────────────────────────

export type Separator = "-" | "." | " ";
export type CapMode = "lower" | "title" | "upper";
export type DigitMode = "none" | "append";

export const PASSPHRASE_LIMITS = { min: 3, max: 10 } as const;

/** EFF large wordlist: 7776 words, 12.925 bits each, written for dice. */
export function wordlistBits(): number {
  return Math.log2(7776);
}

function pickIndex(count: number): number {
  // Rejection sampling over a full 32-bit draw. A byte-sized draw cannot serve
  // the 7,776-word EFF list: 256 % 7776 = 256, so a byte loop has no acceptable
  // value and never returns (the passphrase page froze at hydration on it).
  // 2^32 % count rejects fewer than count draws — a bias far below audible.
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / count) * count;
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % count;
  }
}

function capWord(word: string, mode: CapMode): string {
  if (mode === "title") return word.charAt(0).toUpperCase() + word.slice(1);
  if (mode === "upper") return word.toUpperCase();
  return word;
}

export interface PassphraseResult {
  value: string;
  words: string[];
  bits: number;
}

export function generatePassphrase(
  words: readonly string[],
  count: number,
  separator: Separator,
  cap: CapMode,
  digit: DigitMode,
): PassphraseResult {
  const picked: string[] = [];
  for (let i = 0; i < count; i++) picked.push(words[pickIndex(words.length)]);
  const cased = picked.map((w) => capWord(w, cap));
  let value = cased.join(separator);
  let bits = count * Math.log2(words.length);
  if (digit === "append") {
    value += String(pickIndex(10));
    bits += Math.log2(10);
  }
  return { value, words: cased, bits };
}
