// checks/verify-live.mjs — the site's own real-path test.
//
// Runs against SHIPSITE_URL (the deployed dev/preview Worker) in one browser
// (SHIPSITE_BROWSER: chromium | webkit). It drives every control of both
// tools with real inputs and checks the visible result (length, charset,
// independently recomputed entropy figures, clipboard, error states),
// exercises the contact form end to end, loads the legal pages, repeats the
// core job in a phone context without WebGPU, and measures overflow and
// first-screen fit at 1440x900 and 390x844. Prints one VERIFY_LIVE line and
// exits 0 only when everything passed.
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
const BROWSER = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];

const ok = (name, cond, detail) => {
  controls.push({ name, ok: !!cond, detail: String(detail ?? "").slice(0, 160) });
  return !!cond;
};

const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const AMBIGUOUS = /[il1LO0]/;
const PAGES = ["/", "/passphrase-generator/", "/contact/", "/privacy/", "/terms/", "/cookies/"];

function track(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/\[Report Only\]|delivered in report-only/i.test(msg.text()))
      consoleErrors.push(`${label}: ${msg.text().slice(0, 160)}`);
  });
  page.on("pageerror", (err) => consoleErrors.push(`${label}: ${String(err).slice(0, 160)}`));
  page.on("response", (res) => {
    try {
      if (new URL(res.url()).origin === new URL(BASE).origin && res.status() >= 400)
        failedRequests.push(`${label}: ${res.status()} ${res.url().slice(0, 140)}`);
    } catch {}
  });
  page.on("requestfailed", (req) => {
    try {
      if (new URL(req.url()).origin === new URL(BASE).origin)
        failedRequests.push(`${label}: failed ${req.url().slice(0, 140)}`);
    } catch {}
  });
}

const resultText = (page, cap = "password-pin-generator") =>
  page.locator(`[data-capability="${cap}"] code[data-tool-output]`).innerText().then((s) => s.trim());
const verdictText = (page, cap = "password-pin-generator") =>
  page.locator(`[data-capability="${cap}"] .verdict`).innerText().then((s) => s.replace(/\s+/g, " ").trim());

async function waitPassword(page, length) {
  await page.waitForFunction(
    (n) => {
      const el = document.querySelector('[data-capability="password-pin-generator"] code[data-tool-output]');
      const text = (el?.textContent ?? "").trim();
      return n === null ? text.length >= 4 : text.length === n;
    },
    length,
    { timeout: 8000 },
  );
}

async function waitPassphrase(page, words) {
  await page.waitForFunction(
    (n) => {
      const text = (document.querySelector('[data-capability="passphrase-generator"] code[data-tool-output]')?.textContent ?? "").trim();
      if (!text) return false;
      const parts = text.replace(/\d$/, "").split(/[-. ]/);
      return n === null ? parts.length >= 3 : parts.length === n;
    },
    words,
    { timeout: 8000 },
  );
}

async function checkOverflow(page, width, label) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 1) overflow.push(`${label} ${width}px: scrollWidth ${wide}px wider than viewport`);
}

async function firstScreenHolds(page, selector, label) {
  const bottom = await page.$eval(selector, (el) => el.getBoundingClientRect().bottom);
  ok(`first screen holds ${label}`, bottom <= page.viewportSize().height, `bottom ${Math.round(bottom)}px`);
}

async function runDesktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  if (BROWSER === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  const page = await context.newPage();
  track(page, "desktop");
  const h = page.viewportSize().height;

  // ── / — the password tool ──────────────────────────────────────────────
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  const tool = page.locator('[data-capability="password-pin-generator"]');
  await tool.waitFor();
  await waitPassword(page, null);
  let txt = await resultText(page);
  ok("home opens with a finished 16-char password", txt.length === 16 && /^[\x21-\x7e]+$/.test(txt), `len ${txt.length}`);
  ok("home tool state is result", (await tool.getAttribute("data-state")) === "result", await tool.getAttribute("data-state"));
  let verdict = await verdictText(page);
  ok("home verdict 103 bits (16 x log2 88)", verdict.includes("103 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));
  ok("home shows a crack-time estimate", /crack/i.test(verdict), verdict.replace(/\s+/g, " ").slice(0, 90));
  ok("home shows a strength band", /strong|weak|fair/i.test(verdict), verdict.replace(/\s+/g, " ").slice(0, 90));

  // Length: 4 to 100.
  const pwStart = page.locator('[data-capability="password-pin-generator"] button[data-jtbd-action="start"]');
  ok("password slab has exactly one start button", (await pwStart.count()) === 1, `${await pwStart.count()} start`);
  await page.fill("#pw-length", "20");
  await waitPassword(page, 20);
  txt = await resultText(page);
  ok("length 20 gives 20 characters", txt.length === 20, `len ${txt.length}`);
  verdict = await verdictText(page);
  ok("length 20 verdict 129 bits (20 x log2 88)", verdict.includes("129 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  // Type: PIN is digits only.
  await page.selectOption("#pw-type", { label: "PIN" });
  await waitPassword(page, 20);
  txt = await resultText(page);
  ok("PIN mode draws digits only", /^[0-9]+$/.test(txt), txt.slice(0, 24));
  verdict = await verdictText(page);
  ok("PIN verdict 66 bits (20 x log2 10)", verdict.includes("66 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));
  ok("PIN copy button says Copy PIN", (await page.locator('[data-capability="password-pin-generator"] button.ss-secondary').innerText()) === "Copy PIN", "Copy PIN");

  // Back to a password without symbols.
  await page.selectOption("#pw-type", { label: "Password" });
  await page.selectOption("#pw-symbols", { label: "Exclude" });
  await waitPassword(page, 20);
  txt = await resultText(page);
  ok("No symbols drops every punctuation character", ![...txt].some((c) => SYMBOLS.includes(c)), txt.slice(0, 24));
  verdict = await verdictText(page);
  ok("no-symbols verdict 119 bits (20 x log2 62)", verdict.includes("119 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  // Look-alikes.
  await page.selectOption("#pw-ambiguous", { label: "Avoid" });
  await waitPassword(page, 20);
  txt = await resultText(page);
  ok("Avoid them drops I l 1 L O 0", !AMBIGUOUS.test(txt), txt.slice(0, 24));
  verdict = await verdictText(page);
  ok("look-alike-free verdict 116 bits (20 x log2 56)", verdict.includes("116 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  // Copy and regenerate.
  const password = txt;
  const copyBtn = page.locator('[data-capability="password-pin-generator"] button.ss-secondary');
  await copyBtn.click();
  await page.waitForTimeout(150);
  ok("copy button answers Copied", (await copyBtn.innerText()) === "Copied", await copyBtn.innerText());
  if (BROWSER === "chromium") {
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    ok("clipboard holds the copied password", clip === password, `${clip.length} chars`);
  }

  // The result regenerates on every input change (one action, one control: Copy).
  await page.fill("#pw-length", "24");
  await waitPassword(page, 24);
  txt = await resultText(page);
  ok("changing the input draws a different password", txt !== password && txt.length === 24, `len ${txt.length}`);

  // Out-of-range length shows the hint, then recovers. The sample presses
  // the start button, so the pressed path itself carries the hint.
  await page.fill("#pw-length", "2");
  await pwStart.click();
  await page.waitForFunction(() => !!document.querySelector('[data-capability="password-pin-generator"] .ss-hint'), null, { timeout: 8000 });
  const hint = await page.locator('[data-capability="password-pin-generator"] .ss-hint').innerText();
  ok("length 2 shows the range hint", hint.includes("between 4 and 100"), hint);
  await page.fill("#pw-length", "20");
  await waitPassword(page, 20);
  ok("result returns after the hint", (await resultText(page)).length === 20, "recovered");

  // First screen at 1440x900 holds inputs, result and both actions.
  for (const [sel, label] of [
    ["#pw-type", "type select"],
    ["#pw-length", "length field"],
    ["#pw-symbols", "symbols select"],
    ["#pw-ambiguous", "look-alikes select"],
    ['[data-capability="password-pin-generator"] code[data-tool-output]', "result"],
    ['[data-capability="password-pin-generator"] button.ss-primary', "start button"],
    ['[data-capability="password-pin-generator"] button.ss-secondary', "copy button"],
  ]) {
    await firstScreenHolds(page, sel, label);
  }

  // FAQ is interactive.
  const summary = page.locator(".ss-faq-item:nth-child(3) summary");
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  ok("FAQ item toggles open", await page.locator(".ss-faq-item:nth-child(3)").evaluate((el) => el.open), "details[open]");

  // The home page also hosts the passphrase tool.
  const homePass = page.locator('[data-capability="passphrase-generator"]');
  await homePass.scrollIntoViewIfNeeded();
  await waitPassphrase(page, 4);
  ok("home passphrase opens with 4 Title Case words + digit", /^([A-Z][a-z]+-){3}[A-Z][a-z]+\d$/.test(await resultText(page, "passphrase-generator")), await resultText(page, "passphrase-generator"));
  await page.fill("#pp-words", "6");
  await waitPassphrase(page, 6);
  ok("home passphrase regenerates at 6 words", (await resultText(page, "passphrase-generator")).replace(/\d$/, "").split("-").length === 6, "6 words");
  await homePass.locator("button.ss-secondary").click();
  await page.waitForTimeout(120);
  ok("home passphrase copy answers Copied", (await homePass.locator("button.ss-secondary").innerText()) === "Copied", await homePass.locator("button.ss-secondary").innerText());

  // ── /passphrase-generator/ — the passphrase tool ───────────────────────
  await page.goto(`${BASE}/passphrase-generator/`, { waitUntil: "load" });
  const pass = page.locator('[data-capability="passphrase-generator"]');
  await pass.waitFor();
  await waitPassphrase(page, 4);
  txt = await resultText(page, "passphrase-generator");
  ok("passphrase opens with 4 Title Case words + digit", /^([A-Z][a-z]+-){3}[A-Z][a-z]+\d$/.test(txt), txt);
  verdict = await verdictText(page, "passphrase-generator");
  ok("default verdict 55 bits (4 x 12.93 + 3.32)", verdict.includes("55 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  await page.fill("#pp-words", "10");
  await waitPassphrase(page, 10);
  txt = await resultText(page, "passphrase-generator");
  ok("10 words drawn from the wordlist", txt.replace(/\d$/, "").split("-").length === 10 && /^[A-Za-z-]+\d?$/.test(txt), `${txt.length} chars`);
  verdict = await verdictText(page, "passphrase-generator");
  ok("10-word verdict 133 bits (10 x 12.93 + digit 3.32)", verdict.includes("133 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  await page.fill("#pp-words", "7");
  await page.selectOption("#pp-separator", { label: "Period" });
  await page.selectOption("#pp-digit", { label: "None" });
  await waitPassphrase(page, 7);
  txt = await resultText(page, "passphrase-generator");
  ok("period separator, 7 words, no digit", txt.split(".").length === 7 && /^[A-Za-z.]+$/.test(txt), txt);
  verdict = await verdictText(page, "passphrase-generator");
  ok("7-word verdict 90 bits", verdict.includes("90 bits of entropy"), verdict.replace(/\s+/g, " ").slice(0, 90));

  await page.selectOption("#pp-cap", { label: "UPPERCASE" });
  await waitPassphrase(page, 7);
  txt = await resultText(page, "passphrase-generator");
  ok("UPPERCASE capitalisation", /^[A-Z.]+$/.test(txt), txt.slice(0, 30));

  await page.selectOption("#pp-cap", { label: "lowercase" });
  await page.selectOption("#pp-separator", { label: "Space" });
  await waitPassphrase(page, 7);
  txt = await resultText(page, "passphrase-generator");
  ok("space separator, lowercase words", /^[a-z ]+$/.test(txt) && txt.split(" ").length === 7, txt.slice(0, 40));

  await page.selectOption("#pp-cap", { label: "Title Case" });
  await page.selectOption("#pp-separator", { label: "Hyphen" });
  await page.selectOption("#pp-digit", { label: "One digit" });
  await waitPassphrase(page, 7);
  txt = await resultText(page, "passphrase-generator");
  ok("Title Case + hyphen + one digit again", /^([A-Z][a-z]+-){6}[A-Z][a-z]+\d$/.test(txt), txt.slice(0, 40));
  const passphrase = txt;
  const pCopy = page.locator('[data-capability="passphrase-generator"] button.ss-secondary');
  await pCopy.click();
  await page.waitForTimeout(150);
  ok("passphrase copy answers Copied", (await pCopy.innerText()) === "Copied", await pCopy.innerText());
  if (BROWSER === "chromium") {
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    ok("clipboard holds the passphrase", clip === passphrase, `${clip.length} chars`);
  }

  await page.fill("#pp-words", "9");
  await waitPassphrase(page, 9);
  txt = await resultText(page, "passphrase-generator");
  ok("changing the input draws a different passphrase", txt !== passphrase && txt.replace(/\d$/, "").split("-").length === 9, "9 words");

  await page.fill("#pp-words", "2");
  const ppStart = page.locator('[data-capability="passphrase-generator"] button[data-jtbd-action="start"]');
  ok("passphrase slab has exactly one start button", (await ppStart.count()) === 1, `${await ppStart.count()} start`);
  await ppStart.click();
  await page.waitForFunction(() => !!document.querySelector('[data-capability="passphrase-generator"] .ss-hint'), null, { timeout: 8000 });
  const phint = await page.locator('[data-capability="passphrase-generator"] .ss-hint').innerText();
  ok("2 words shows the range hint", phint.includes("between 3 and 10"), phint);
  await page.fill("#pp-words", "6");
  await waitPassphrase(page, 6);
  ok("passphrase result returns after the hint", (await resultText(page, "passphrase-generator")).split("-").length === 6, "recovered");

  for (const [sel, label] of [
    ["#pp-words", "words field"],
    ["#pp-separator", "separator select"],
    ["#pp-cap", "capitalisation select"],
    ["#pp-digit", "digit select"],
    ['[data-capability="passphrase-generator"] code[data-tool-output]', "result"],
    ['[data-capability="passphrase-generator"] button.ss-primary', "start button"],
    ['[data-capability="passphrase-generator"] button.ss-secondary', "copy button"],
  ]) {
    await firstScreenHolds(page, sel, label);
  }

  // ── /contact/ — the contact form ───────────────────────────────────────
  await page.goto(`${BASE}/contact/`, { waitUntil: "load" });
  const form = page.locator("form[data-shipsite-contact]");
  await form.waitFor();
  await page.fill('input[type="email"][name="email"]', "not-an-email");
  await page.fill('textarea[name="message"]', "Automated verification message from checks/verify-live.mjs.");
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForTimeout(600);
  const invalid = await page.locator("form[data-shipsite-contact]").innerText();
  ok("invalid email shows a readable error", /valid email/i.test(invalid), "error shown by the form");

  await page.fill('input[type="email"][name="email"]', "qa@example.com");
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForFunction(
    () => {
      const el = document.querySelector("[data-shipsite-status]");
      const text = el?.textContent ?? "";
      return text.length > 0 && !/sending/i.test(text);
    },
    null,
    { timeout: 20000 },
  );
  const status = await page.locator("[data-shipsite-status]").innerText();
  ok("contact form stores the message", /sent|stored/i.test(status) && !/could not be sent/i.test(status), status.slice(0, 90));

  // ── legal pages load with real content ─────────────────────────────────
  for (const path of ["/privacy/", "/terms/", "/cookies/"]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "load" });
    const h1 = (await page.locator("h1").first().innerText()).trim();
    const words = (await page.locator("main").innerText()).split(/\s+/).length;
    ok(`legal page ${path} renders`, h1.length > 3 && words > 80, `h1 "${h1.slice(0, 40)}", ${words} words`);
    await checkOverflow(page, 1440, path);
  }

  // The footer lists every page; the nav reaches the tools.
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  for (const path of PAGES) {
    ok(`home footer links ${path}`, (await page.locator(`footer a[href="${path}"]`).count()) > 0, "footer link");
  }
  ok("header reaches the passphrase tool", (await page.locator('header a[href="/passphrase-generator/"]').count()) > 0, "nav link");
  await checkOverflow(page, 1440, "/");

  await context.close();
}

async function runPhone(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript(() => {
    delete Navigator.prototype.gpu;
  });
  const page = await context.newPage();
  track(page, "phone");

  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForFunction(() => (document.querySelector("code[data-tool-output]")?.textContent ?? "").trim().length >= 4);
  ok("phone home generates without WebGPU", true, "result present");
  const resBox = await page.locator('[data-capability="password-pin-generator"] code[data-tool-output]').boundingBox();
  ok("phone result starts on the first screen", resBox && resBox.y < 844 - 40, `top ${Math.round(resBox?.y ?? -1)}px`);
  await page.fill("#pw-length", "12");
  await waitPassword(page, 12);
  ok("phone length change applies", (await resultText(page)).length === 12, "len 12");
  await page.selectOption("#pw-type", { label: "PIN" });
  await waitPassword(page, 12);
  ok("phone PIN mode works", /^[0-9]{12}$/.test(await resultText(page)), "digits only");
  await checkOverflow(page, 390, "/");

  await page.goto(`${BASE}/passphrase-generator/`, { waitUntil: "load" });
  await waitPassphrase(page, 4);
  await page.fill("#pp-words", "6");
  await waitPassphrase(page, 6);
  ok("phone passphrase regenerates at 6 words", true, "6 words");
  await checkOverflow(page, 390, "/passphrase-generator/");

  for (const path of ["/contact/", "/privacy/", "/terms/", "/cookies/"]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "load" });
    await checkOverflow(page, 390, path);
    const h1 = (await page.locator("h1").first().innerText()).trim();
    ok(`phone ${path} renders`, h1.length > 3, h1.slice(0, 40));
  }

  await context.close();
}

const browser = await (BROWSER === "webkit" ? webkit : chromium).launch();
try {
  await runDesktop(browser);
  if (BROWSER === "chromium") await runPhone(browser);
} catch (err) {
  controls.push({ name: "script completed", ok: false, detail: String(err).slice(0, 200) });
} finally {
  await browser.close();
}

const passed =
  controls.every((c) => c.ok) && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
console.log(
  "VERIFY_LIVE " +
    JSON.stringify({ controls, overflow, consoleErrors, failedRequests }),
);
process.exit(passed ? 0 : 1);
