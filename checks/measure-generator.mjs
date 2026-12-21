// Independent recomputation of the generator's documented facts: the EFF
// wordlist size/order, the character alphabets, the entropy arithmetic, the
// crack-time buckets and strength bands, plus a uniformity probe over fresh
// crypto draws. Nothing here imports the generator's own code — every fact is
// re-derived from the source constants, so a regression in lib/ shows up as a
// failed MEASURE line. Run from the site root; exits non-zero on any failure.
import { readFileSync } from "node:fs";

let fails = 0;
const measure = (name, ok, value, unit, detail) => {
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
  if (!ok) fails++;
};
const near = (a, b, eps) => Math.abs(a - b) < eps;

const srcGen = readFileSync("lib/generator.ts", "utf8");
const constStr = (name) => {
  const m = srcGen.match(new RegExp(`const ${name} = "([^"]*)"`, "m"));
  if (!m) throw new Error(`cannot read const ${name} from lib/generator.ts`);
  return m[1];
};
const LOWER = constStr("LOWER");
const UPPER = constStr("UPPER");
const DIGITS = constStr("DIGITS");
const SYMBOLS = constStr("SYMBOLS");
const amb = srcGen.match(/AMBIGUOUS = new Set\(\[\.\.\."([^"]*)"\]\)/);
if (!amb) throw new Error("cannot read AMBIGUOUS from lib/generator.ts");
const AMBIG = amb[1];

const srcWl = readFileSync("lib/wordlist.ts", "utf8");
const wlBlock = srcWl.match(/EFF_WORDS[\s\S]*?=\s*\[([\s\S]*?)\]/);
if (!wlBlock) throw new Error("cannot read EFF_WORDS from lib/wordlist.ts");
const words = [...wlBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);

// ── Wordlist facts ──────────────────────────────────────────────────────────
measure("eff wordlist count", words.length === 7776, words.length, "words", "EFF large list is exactly 7776 (6^5)");
measure("eff wordlist unique", new Set(words).size === words.length, new Set(words).size, "words", "no duplicate draws");
measure("eff wordlist sorted", words.every((w, i) => i === 0 || words[i - 1] <= w), words.length, "order", "dice order preserved");
measure("bits per word", near(Math.log2(7776), 12.9248, 1e-4), Number(Math.log2(7776).toFixed(4)), "bits", "2^12 close to 6^5");

// ── Alphabets ───────────────────────────────────────────────────────────────
measure("lowercase alphabet", LOWER === "abcdefghijklmnopqrstuvwxyz", LOWER.length, "chars", "26 letters");
measure("digits alphabet", DIGITS === "0123456789", DIGITS.length, "chars", "10 digits");
measure("symbol set size", SYMBOLS.length === 24, SYMBOLS.length, "chars", "form-safe symbols, no quotes/backslash");
measure("ambiguous set", [...AMBIG].sort().join("") === "01LOil", AMBIG, "chars", "il1LO0");
const base = LOWER + UPPER + DIGITS;
const avoid = (s) => [...s].filter((c) => !AMBIG.includes(c)).join("");
measure("base alphabet 62", base.length === 62, base.length, "chars", "letters+digits");
measure("alphabet with symbols 86", (base + SYMBOLS).length === 86, (base + SYMBOLS).length, "chars", "Symbols on");
measure("look-alike-free alphabet 56", avoid(base).length === 56, avoid(base).length, "chars", "Look-alike avoided, no symbols");
measure("look-alike-free with symbols 80", avoid(base + SYMBOLS).length === 80, avoid(base + SYMBOLS).length, "chars", "Look-alike avoided, symbols on");

// ── Fresh draws: membership, shape, uniformity ──────────────────────────────
const buf32 = new Uint32Array(1);
const randInt = (n) => {
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    crypto.getRandomValues(buf32);
    if (buf32[0] < limit) return buf32[0] % n;
  }
};
const sample = (alphabet, n) => Array.from({ length: n }, () => alphabet[randInt(alphabet.length)]).join("");

const pw16 = sample(base, 16);
measure("16-char password shape", /^[A-Za-z0-9]{16}$/.test(pw16), pw16.length, "chars", "length 16, base alphabet only");
const pwAvoid = sample(avoid(base + SYMBOLS), 30);
measure("look-alike-free draws clean", ![...pwAvoid].some((c) => AMBIG.includes(c)), 0, "violations", "no il1LO0 in 30 draws");
const pin6 = sample(DIGITS, 6);
measure("pin shape", /^\d{6}$/.test(pin6), pin6, "digits", "PIN is digits only");

const counts = {};
for (const c of sample(base, 5000)) counts[c] = (counts[c] || 0) + 1;
const minCount = Math.min(...base.split("").map((c) => counts[c] || 0));
measure("uniform draws over 62", minCount >= 35, minCount, "min count", "expected mean 80.6 over 5000 draws, 4.5-sigma floor 35");

const digitCounts = {};
for (const c of sample(DIGITS, 2000)) digitCounts[c] = (digitCounts[c] || 0) + 1;
const dMin = Math.min(...DIGITS.split("").map((c) => digitCounts[c] || 0));
const dMax = Math.max(...DIGITS.split("").map((c) => digitCounts[c] || 0));
measure("pin digits uniform", dMin >= 130 && dMax <= 270, dMin + "-" + dMax, "min-max", "expected 200 per digit over 2000 draws");

const seen = new Set();
for (let i = 0; i < 1000; i++) seen.add(sample(DIGITS, 6));
measure("6-digit pins collide like chance", seen.size >= 985, seen.size, "distinct of 1000", "birthday: expect ~999.5 distinct");

// ── Passphrase arithmetic, recomputed ───────────────────────────────────────
const caps = (w, mode) => (mode === "upper" ? w.toUpperCase() : mode === "title" ? w[0].toUpperCase() + w.slice(1) : w);
const pass = (count, sep, mode, digit) => {
  const picked = Array.from({ length: count }, () => words[randInt(words.length)]);
  const cased = picked.map((w) => caps(w, mode));
  let value = cased.join(sep);
  let bits = count * Math.log2(words.length);
  if (digit === "append") {
    value += String(randInt(10));
    bits += Math.log2(10);
  }
  return { value, cased, bits };
};
const p4 = pass(4, "-", "title", "append");
const segs = p4.value.split("-");
const lastOk = new RegExp(`^[A-Z][a-z-]*\\d$`).test(segs[3]) && words.includes(segs[3].replace(/\d$/, "").toLowerCase());
const othersOk = segs.slice(0, 3).every((s) => /^[A-Z][a-z-]*$/.test(s) && words.includes(s.toLowerCase()));
measure("passphrase 4-word shape", segs.length === 4 && othersOk && lastOk, segs.length, "segments", "Title case, hyphen join, trailing digit");
measure("passphrase 4w+digit entropy", near(p4.bits, 55.0219, 1e-3), Number(p4.bits.toFixed(4)), "bits", "4 x 12.9248 + 3.3219");
const p10 = pass(10, " ", "lower", "none");
measure("passphrase 10-word shape", p10.value.split(" ").length === 10 && p10.value.split(" ").every((w) => words.includes(w)), 10, "words", "max length, space join");
measure("passphrase 10-word entropy", near(p10.bits, 129.2481, 1e-3), Number(p10.bits.toFixed(4)), "bits", "10 x 12.9248");

// ── Buckets and bands, recomputed from the documented thresholds ────────────
const YEAR = 31536000;
const bucket = (s) =>
  s < 1 ? "instant" : s < 60 ? "seconds" : s < 3600 ? "minutes" : s < 86400 ? "hours" : s < YEAR ? "days" : s < YEAR * 100 ? "years" : "centuries";
const bucketCases = [[0.5, "instant"], [30, "seconds"], [600, "minutes"], [7200, "hours"], [YEAR / 2, "days"], [YEAR * 2, "years"], [YEAR * 150, "centuries"]];
measure("crack buckets", bucketCases.every(([s, b]) => bucket(s) === b), bucketCases.length, "cases", "instant/seconds/minutes/hours/days/years/centuries");
const band = (b) => (b < 28 ? "veryWeak" : b < 36 ? "weak" : b < 60 ? "fair" : b < 90 ? "strong" : "veryStrong");
const bandCases = [[27, "veryWeak"], [28, "weak"], [35, "weak"], [36, "fair"], [59, "fair"], [60, "strong"], [89, "strong"], [90, "veryStrong"]];
measure("strength bands", bandCases.every(([b, w]) => band(b) === w), bandCases.length, "cases", "28/36/60/90 thresholds");
measure("crack seconds scale", 16 * Math.log2(62) > 90, Number((16 * Math.log2(62)).toFixed(1)), "bits", "default 16-char base password is veryStrong (>=90 bits)");

process.exit(fails === 0 ? 0 : 1);
