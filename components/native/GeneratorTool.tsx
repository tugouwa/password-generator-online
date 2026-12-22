"use client";

// The generator instrument, shared by the two tool pages. The home slab runs
// the password / PIN spec (password-pin-generator); the passphrase page's slab
// runs the passphrase spec (passphrase-generator). Everything is computed in
// the browser from lib/generator's pure functions over crypto.getRandomValues;
// nothing a visitor types or receives is ever sent anywhere. Words come from
// lib/ui-strings via the page; no literals here.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import {
  PASSWORD_LIMITS,
  PASSPHRASE_LIMITS,
  crackBucket,
  crackSeconds,
  generatePassphrase,
  generatePassword,
  strengthBand,
  type AmbiguousMode,
  type CapMode,
  type DigitMode,
  type PasswordType,
  type Separator,
  type SymbolsMode,
} from "@/lib/generator";
import { EFF_WORDS } from "@/lib/wordlist";

const CRACK_KEYS = {
  instant: "crackInstant",
  seconds: "crackSeconds",
  minutes: "crackMinutes",
  hours: "crackHours",
  days: "crackDays",
  years: "crackYears",
  centuries: "crackCenturies",
} as const;

const STRENGTH_KEYS = {
  veryWeak: "strengthVeryWeak",
  weak: "strengthWeak",
  fair: "strengthFair",
  strong: "strengthStrong",
  veryStrong: "strengthVeryStrong",
} as const;

type Outcome =
  | { kind: "ok"; value: string; bits: number }
  | { kind: "hint"; message: string };

/** The result's characters, each wrapped so digits, symbols and separators read apart. */
function Coloured({ value, mode, separator }: { value: string; mode: "password" | "passphrase"; separator?: string }) {
  return (
    <>
      {[...value].map((char, index) => {
        const cls =
          mode === "passphrase"
            ? char === separator
              ? "c-sep"
              : /[0-9]/.test(char)
                ? "c-digit"
                : ""
            : /[0-9]/.test(char)
              ? "c-digit"
              : /[a-zA-Z]/.test(char)
                ? ""
                : "c-symbol";
        // A passphrase breaks only after a separator (see the CSS override);
        // a password may break anywhere, so the extra opportunity is harmless.
        return (
          <span key={index} className={cls || undefined}>
            {char}
            {mode === "passphrase" && char === separator ? <wbr /> : null}
          </span>
        );
      })}
    </>
  );
}

/** The entropy figure, the crack-time estimate and the strength band, with a small meter. */
function Verdict({ t, bits }: { t: UiStrings; bits: number }) {
  const band = strengthBand(bits);
  const crack = crackBucket(crackSeconds(bits));
  const filled = band === "veryWeak" ? 1 : band === "weak" ? 2 : band === "fair" ? 3 : band === "strong" ? 4 : 5;
  return (
    <p className="verdict">
      <strong>{formatMessage(t.verdictBits, { bits: String(Math.round(bits)) })}</strong>
      <span>{t[CRACK_KEYS[crack]]}</span>
      <span>{t[STRENGTH_KEYS[band]]}</span>
      <span className="ss-meter" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <i key={index} className={index < filled ? "on" : undefined} />
        ))}
      </span>
    </p>
  );
}

async function writeClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    // Clipboard API refused (an embedded or legacy context): fall back to a
    // momentary selection copy. Nothing is invented if even that fails.
  }
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } catch {
    /* nothing more to try */
  }
  document.body.removeChild(area);
}

/** One shared row of label + control, on the kit's field grid. */
function ToolField({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="ss-field">
      <label className="ss-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="ss-field-control">{children}</div>
    </div>
  );
}

/** The tool's start control: it sits under the inputs, before the result, so
 * the loop reads inputs → start → result at every width, and the phone order
 * matches the order of use. The accent fill belongs to the tool's primary
 * action — Copy, beside the result (P19: one accent-filled control) — so the
 * start control takes the kit's quiet text action. data-jtbd-action marks it
 * the action a tool harness presses to run the generator (it precedes the
 * result in DOM order, so it stays the first match even while Copy waits). */
function ToolStart({ label, onStart }: { label: string; onStart: () => void }) {
  return (
    <div className="ss-action">
      <button type="button" className="ss-refresh" data-jtbd-action="start" onClick={onStart}>
        {label}
      </button>
    </div>
  );
}

/** The result's own row: Copy is the tool's primary action, the one
 * accent-filled control, and it says so with aria-disabled while there is nothing
 * to copy yet (P6, P19). Download stays the quiet second action beside it;
 * the start control lives under the inputs. */
function ToolActions({
  t,
  copied,
  ready,
  onCopy,
  copyLabel,
  download,
}: {
  t: UiStrings;
  copied: boolean;
  ready: boolean;
  onCopy: () => void;
  copyLabel: string;
  download?: { href: string | null; filename: string; onAttach: () => void };
}) {
  return (
    <div className="capability-actions ss-result-actions">
      <button
        type="button"
        className="ss-primary"
        data-jtbd-action="copy"
        data-copied={copied ? "true" : undefined}
        aria-disabled={!ready || undefined}
        onClick={onCopy}
      >
        {copied ? t.copied : copyLabel}
      </button>
      {download ? (
        <a className="ss-refresh" href={download.href ?? "#"} download={download.filename} data-shipsite-export="txt" onClick={download.onAttach}>
          {t.downloadTxt}
        </a>
      ) : null}
    </div>
  );
}

/** An object URL for the current result, so the Export action can save it as a
 * plain .txt file. The URL is attached only at press time and dropped again a
 * moment later, so the resting link never carries a data: address. */
function useTxtDownload(value: string) {
  const [href, setHref] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const attach = useCallback(() => {
    if (!value) return;
    const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=utf-8" }));
    setHref(url);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      URL.revokeObjectURL(url);
      setHref(null);
    }, 4000);
  }, [value]);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  return { href, attach };
}

function useCopy(value: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const copy = useCallback(() => {
    if (!value) return;
    void writeClipboard(value).then(() => {
      setCopied(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    });
  }, [value]);
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  return { copied, copy };
}

// ── Home slab: password / PIN ───────────────────────────────────────────────

export function PasswordTool({ strings: t }: { strings: UiStrings }) {
  const [type, setType] = useState<PasswordType>("password");
  const [lengthText, setLengthText] = useState("16");
  const [symbols, setSymbols] = useState<SymbolsMode>("include");
  const [ambiguous, setAmbiguous] = useState<AmbiguousMode>("allow");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const regenerate = useCallback(() => {
    const n = Number(lengthText);
    if (!Number.isInteger(n) || n < PASSWORD_LIMITS.min || n > PASSWORD_LIMITS.max) {
      setOutcome({ kind: "hint", message: t.errorLength });
      return;
    }
    const result = generatePassword(type, n, symbols, ambiguous);
    setOutcome({ kind: "ok", value: result.value, bits: result.bits });
  }, [type, lengthText, symbols, ambiguous, t]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const { copied, copy } = useCopy(outcome?.kind === "ok" ? outcome.value : "");
  const { href: downloadHref, attach: attachDownload } = useTxtDownload(outcome?.kind === "ok" ? outcome.value : "");
  const state = outcome ? "result" : "idle";

  return (
    <section
      id="generator"
      className="ss-tool site-tool"
      aria-label={t.toolAria}
      data-capability="password-pin-generator"
      data-operation="tool-spec"
      data-state={state}
    >
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part ss-tool-controls">
          <div className="ss-field--pair">
            <ToolField id="pw-type" label={t.typeLabel}>
              <select
                id="pw-type"
                data-tool-input="type"
                value={type}
                onChange={(event) => setType(event.target.value as PasswordType)}
              >
                <option value="password">{t.typePassword}</option>
                <option value="pin">{t.typePin}</option>
              </select>
            </ToolField>
            <ToolField id="pw-length" label={t.lengthLabel}>
              <input
                id="pw-length"
                data-tool-input="length"
                type="number"
                inputMode="numeric"
                min={PASSWORD_LIMITS.min}
                max={PASSWORD_LIMITS.max}
                step={1}
                value={lengthText}
                onChange={(event) => setLengthText(event.target.value)}
              />
            </ToolField>
          </div>
          <div className="ss-field--pair">
            <ToolField id="pw-symbols" label={t.symbolsLabel}>
              <select
                id="pw-symbols"
                data-tool-input="symbols"
                value={symbols}
                onChange={(event) => setSymbols(event.target.value as SymbolsMode)}
              >
                <option value="include">{t.symbolsInclude}</option>
                <option value="exclude">{t.symbolsExclude}</option>
              </select>
            </ToolField>
            <ToolField id="pw-ambiguous" label={t.ambiguousLabel}>
              <select
                id="pw-ambiguous"
                data-tool-input="ambiguous"
                value={ambiguous}
                onChange={(event) => setAmbiguous(event.target.value as AmbiguousMode)}
              >
                <option value="allow">{t.ambiguousAllow}</option>
                <option value="avoid">{t.ambiguousAvoid}</option>
              </select>
            </ToolField>
          </div>
          <ToolStart label={type === "pin" ? t.refreshPin : t.refreshPassword} onStart={regenerate} />
        </div>
        <div className="ss-tool-part ss-tool-result">
          <p className="ss-result">
            <code data-tool-output>
              {outcome?.kind === "ok" ? (
                <Coloured value={outcome.value} mode="password" />
              ) : outcome ? (
                <span className="ss-hint">{outcome.message}</span>
              ) : null}
            </code>
          </p>
          {outcome?.kind === "ok" ? <Verdict t={t} bits={outcome.bits} /> : null}
          <ToolActions
            t={t}
            copied={copied}
            ready={outcome?.kind === "ok"}
            onCopy={copy}
            copyLabel={type === "pin" ? t.copyPin : t.copyPassword}
            download={downloadHref ? { href: downloadHref, filename: "password.txt", onAttach: attachDownload } : undefined}
          />
        </div>
      </div>
      <p className="ss-privacy-line">{t.privacyLine}</p>
    </section>
  );
}

// ── Passphrase slab ─────────────────────────────────────────────────────────

export function PassphraseTool({ strings: t, id = "generator" }: { strings: UiStrings; id?: string }) {
  const [wordsText, setWordsText] = useState("4");
  const [separator, setSeparator] = useState<Separator>("-");
  const [cap, setCap] = useState<CapMode>("title");
  const [digit, setDigit] = useState<DigitMode>("append");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const regenerate = useCallback(() => {
    const n = Number(wordsText);
    if (!Number.isInteger(n) || n < PASSPHRASE_LIMITS.min || n > PASSPHRASE_LIMITS.max) {
      setOutcome({ kind: "hint", message: t.errorWords });
      return;
    }
    const result = generatePassphrase(EFF_WORDS, n, separator, cap, digit);
    setOutcome({ kind: "ok", value: result.value, bits: result.bits });
  }, [wordsText, separator, cap, digit, t]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const { copied, copy } = useCopy(outcome?.kind === "ok" ? outcome.value : "");
  const { href: downloadHref, attach: attachDownload } = useTxtDownload(outcome?.kind === "ok" ? outcome.value : "");
  const state = outcome ? "result" : "idle";

  return (
    <section
      id={id}
      className="ss-tool site-tool"
      aria-label={t.passToolAria}
      data-capability="passphrase-generator"
      data-operation="tool-spec"
      data-state={state}
    >
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part ss-tool-controls">
          <div className="ss-field--pair">
            <ToolField id="pp-words" label={t.wordsLabel}>
              <input
                id="pp-words"
                data-tool-input="words"
                type="number"
                inputMode="numeric"
                min={PASSPHRASE_LIMITS.min}
                max={PASSPHRASE_LIMITS.max}
                step={1}
                value={wordsText}
                onChange={(event) => setWordsText(event.target.value)}
              />
            </ToolField>
            <ToolField id="pp-separator" label={t.separatorLabel}>
              <select
                id="pp-separator"
                data-tool-input="separator"
                value={separator}
                onChange={(event) => setSeparator(event.target.value as Separator)}
              >
                <option value="-">{t.sepHyphen}</option>
                <option value=".">{t.sepPeriod}</option>
                <option value=" ">{t.sepSpace}</option>
              </select>
            </ToolField>
          </div>
          <div className="ss-field--pair">
            <ToolField id="pp-cap" label={t.capLabel}>
              <select
                id="pp-cap"
                data-tool-input="capitalization"
                value={cap}
                onChange={(event) => setCap(event.target.value as CapMode)}
              >
                <option value="lower">{t.capLower}</option>
                <option value="title">{t.capTitle}</option>
                <option value="upper">{t.capUpper}</option>
              </select>
            </ToolField>
            <ToolField id="pp-digit" label={t.digitLabel}>
              <select
                id="pp-digit"
                data-tool-input="digit"
                value={digit}
                onChange={(event) => setDigit(event.target.value as DigitMode)}
              >
                <option value="none">{t.digitNone}</option>
                <option value="append">{t.digitAppend}</option>
              </select>
            </ToolField>
          </div>
          <ToolStart label={t.refreshPassphrase} onStart={regenerate} />
        </div>
        <div className="ss-tool-part ss-tool-result">
          <p className="ss-result">
            <code data-tool-output>
              {outcome?.kind === "ok" ? (
                <Coloured value={outcome.value} mode="passphrase" separator={separator} />
              ) : outcome ? (
                <span className="ss-hint">{outcome.message}</span>
              ) : null}
            </code>
          </p>
          {outcome?.kind === "ok" ? <Verdict t={t} bits={outcome.bits} /> : null}
          <ToolActions
            t={t}
            copied={copied}
            ready={outcome?.kind === "ok"}
            onCopy={copy}
            copyLabel={t.copyPassphrase}
            download={downloadHref ? { href: downloadHref, filename: "passphrase.txt", onAttach: attachDownload } : undefined}
          />
        </div>
      </div>
      <p className="ss-privacy-line">{t.passphraseLine}</p>
    </section>
  );
}
