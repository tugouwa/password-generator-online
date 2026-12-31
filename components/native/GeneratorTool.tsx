"use client";
// The generator instrument shared by the home and 16-character pages, plus
// the helpers every tool on this site composes from: one field row, the
// result's actions row, the verdict line and the clipboard/download plumbing.
// All the math is local — lib/generator.ts over crypto.getRandomValues — and
// every label, state and error is a key from lib/ui-strings.ts passed in as
// props, so the pages never hold tool words of their own.

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import {
  PASSWORD_LIMITS,
  crackBucket,
  crackSeconds,
  generatePassword,
  strengthBand,
  type AmbiguousMode,
  type CharacterSets,
  type CrackBucket,
  type StrengthBand,
} from "@/lib/generator";

const CRACK_KEYS: Record<CrackBucket, keyof UiStrings> = {
  instant: "crackInstant",
  seconds: "crackSeconds",
  minutes: "crackMinutes",
  hours: "crackHours",
  days: "crackDays",
  years: "crackYears",
  centuries: "crackCenturies",
};

const STRENGTH_KEYS: Record<StrengthBand, keyof UiStrings> = {
  veryWeak: "strengthVeryWeak",
  weak: "strengthWeak",
  fair: "strengthFair",
  strong: "strengthStrong",
  veryStrong: "strengthVeryStrong",
};

export type Outcome =
  | { ok: true; value: string; bits: number }
  | { ok: false; error: "length" | "words" };

/** Clipboard write with a textarea fallback for browsers that refuse the async
 * API; resolves false when neither path worked so the button never claims a
 * copy that did not happen. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the textarea path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function useCopy(value: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const copy = useCallback(() => {
    if (!value) return;
    void writeClipboard(value).then((ok) => {
      if (!ok) return;
      setCopied(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    });
  }, [value]);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  return { copied, copy };
}

/** Saves the current result as a plain .txt file at press time: the resting
 * link never carries a data: address, the press builds a fresh object URL,
 * fires the download and revokes it again a moment later. */
export function downloadTxt(value: string, filename: string, event: MouseEvent<HTMLAnchorElement>): void {
  event.preventDefault();
  if (!value) return;
  const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One shared row of label + control, on the kit's field grid. */
export function ToolField({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="ss-field">
      <label className="ss-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="ss-field-control">{children}</div>
    </div>
  );
}

/** The result's own actions row: Copy is the accent-filled primary (the one
 * action that finishes the job once a password exists), New and Export sit
 * beside it as quiet text actions. Copy names its own action and its copied
 * state; a press before there is anything to copy answers with aria-disabled. */
export function ToolActions({
  t,
  ready,
  copied,
  copyLabel,
  refreshLabel,
  onCopy,
  onRefresh,
  download,
}: {
  t: UiStrings;
  ready: boolean;
  copied: boolean;
  copyLabel: string;
  refreshLabel: string;
  onCopy: () => void;
  onRefresh: () => void;
  download?: { filename: string; onAttach: (event: MouseEvent<HTMLAnchorElement>) => void };
}): ReactNode {
  return (
    <div className="capability-actions ss-result-actions">
      <button
        type="button"
        className="ss-primary"
        data-tool-primary="copy"
        data-jtbd-action="copy"
        data-copied={copied ? "true" : undefined}
        aria-disabled={!ready || undefined}
        onClick={onCopy}
      >
        {copied ? t.copied : copyLabel}
      </button>
      <button type="button" className="ss-refresh" data-jtbd-action="regenerate" onClick={onRefresh}>
        {refreshLabel}
      </button>
      {download ? (
        <a
          className="ss-refresh"
          href="#"
          download={download.filename}
          data-shipsite-export="txt"
          onClick={download.onAttach}
        >
          {t.downloadTxt}
        </a>
      ) : null}
      {copied ? (
        <p className="ss-copy-status" role="status">
          {t.copied}
        </p>
      ) : null}
    </div>
  );
}

/** The literal result, with its character classes colour-coded: digits take
 * the mint tint, symbols the warm one, passphrase separators the soft one. */
export function Coloured({ value, mode }: { value: string; mode: "password" | "passphrase" }): ReactNode {
  if (!value) return null;
  if (mode === "passphrase") {
    return value
      .split(/([ .\-])/)
      .map((part, index) => {
        if (!part) return null;
        if (/^[ .\-]$/.test(part)) {
          return (
            <span key={index} className="c-sep">
              {part}
            </span>
          );
        }
        return (
          <span key={index} className={/^[0-9]$/.test(part) ? "c-digit" : undefined}>
            {part}
          </span>
        );
      });
  }
  return [...value].map((ch, index) => {
    if (/[0-9]/.test(ch)) {
      return (
        <span key={index} className="c-digit">
          {ch}
        </span>
      );
    }
    if (/[a-zA-Z]/.test(ch)) {
      return <span key={index}>{ch}</span>;
    }
    return (
      <span key={index} className="c-symbol">
        {ch}
      </span>
    );
  });
}

/** The verdict line: entropy in bits, the crack time in plain words, the
 * strength band — and the character or word count it was computed from. */
export function Verdict({
  t,
  bits,
  extra,
  meter = false,
}: {
  t: UiStrings;
  bits: number;
  extra?: ReactNode;
  meter?: boolean;
}): ReactNode {
  const band = strengthBand(bits);
  const crack = CRACK_KEYS[crackBucket(crackSeconds(bits))];
  return (
    <p className="verdict">
      <span>
        <strong>{formatMessage(t.verdictBits, { bits: Math.round(bits) })}</strong>
      </span>
      {extra}
      <span>{t[crack]}</span>
      <span>{t[STRENGTH_KEYS[band]]}</span>
      {meter ? <StrengthMeter band={band} /> : null}
    </p>
  );
}

/** Five segments fill with the band; the band's own word sits beside it, so
 * the meter is decoration and stays out of the accessibility tree. */
export function StrengthMeter({ band }: { band: StrengthBand }): ReactNode {
  const order: StrengthBand[] = ["veryWeak", "weak", "fair", "strong", "veryStrong"];
  const filled = order.indexOf(band) + 1;
  return (
    <span className="ss-meter" aria-hidden="true">
      {order.map((step, index) => (
        <i key={step} className={index < filled ? "on" : undefined} />
      ))}
    </span>
  );
}

// ── Character password generator (home + 16-character page) ─────────────────

export function PasswordTool({ strings: t, id = "generator", presetLength = "16" }: { strings: UiStrings; id?: string; presetLength?: string }): ReactNode {
  const [lengthText, setLengthText] = useState(presetLength);
  const [sets, setSets] = useState<CharacterSets>("all");
  const [ambiguous, setAmbiguous] = useState<AmbiguousMode>("allow");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const build = useCallback(
    (lengthText: string, sets: CharacterSets, ambiguous: AmbiguousMode): Outcome => {
      const length = Number(lengthText);
      if (!Number.isInteger(length) || length < PASSWORD_LIMITS.min || length > PASSWORD_LIMITS.max) {
        return { ok: false, error: "length" };
      }
      const generated = generatePassword(sets, length, ambiguous);
      return { ok: true, value: generated.value, bits: generated.bits };
    },
    [],
  );

  // The tool generates on arrival and again whenever a setting moves: the
  // slab always shows a working example of exactly what the settings make.
  useEffect(() => {
    setOutcome(build(lengthText, sets, ambiguous));
  }, [build, lengthText, sets, ambiguous]);

  const regenerate = useCallback(() => {
    setOutcome(build(lengthText, sets, ambiguous));
  }, [build, lengthText, sets, ambiguous]);

  const { copied, copy } = useCopy(outcome?.ok ? outcome.value : "");
  const currentValue = outcome?.ok ? outcome.value : "";

  return (
    <section
      id={id}
      className="ss-tool site-tool"
      aria-label={t.toolAria}
      data-capability="password-generator"
      data-operation="tool-spec"
      data-state={outcome ? (outcome.ok ? "result" : "error") : "working"}
    >
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part ss-tool-controls">
          <ToolField id={`${id}-length`} label={t.lengthLabel}>
            <input
              id={`${id}-length`}
              data-tool-input="length"
              type="range"
              min={PASSWORD_LIMITS.min}
              max={PASSWORD_LIMITS.max}
              step={1}
              value={lengthText}
              onChange={(event) => setLengthText(event.target.value)}
            />
            <output className="ss-field-value" htmlFor={`${id}-length`}>
              {lengthText}
            </output>
          </ToolField>
          <ToolField id={`${id}-sets`} label={t.setsLabel}>
            <select
              id={`${id}-sets`}
              data-tool-input="character-sets"
              value={sets}
              onChange={(event) => setSets(event.target.value as CharacterSets)}
            >
              <option value="all">{t.setsAll}</option>
              <option value="letters_digits">{t.setsLettersDigits}</option>
              <option value="letters">{t.setsLetters}</option>
              <option value="digits">{t.setsDigits}</option>
            </select>
          </ToolField>
          <details className="ss-more">
            <summary>{t.moreOptions}</summary>
            <div className="ss-more-body">
              <ToolField id={`${id}-ambiguous`} label={t.ambiguousLabel}>
                <select
                  id={`${id}-ambiguous`}
                  data-tool-input="avoid-ambiguous"
                  value={ambiguous}
                  onChange={(event) => setAmbiguous(event.target.value as AmbiguousMode)}
                >
                  <option value="allow">{t.ambiguousAllow}</option>
                  <option value="avoid">{t.ambiguousAvoid}</option>
                </select>
              </ToolField>
            </div>
          </details>
        </div>
        <div className="ss-tool-part ss-tool-result">
          <p className="ss-result">
            {outcome?.ok ? (
              <code data-tool-output role="status" aria-live="polite" aria-label={t.resultAriaPassword}>
                <Coloured value={outcome.value} mode="password" />
              </code>
            ) : outcome ? (
              <code data-tool-output aria-live="assertive">
                <span className="ss-hint">{t.errorLength}</span>
              </code>
            ) : null}
          </p>
          {outcome?.ok ? (
            <Verdict
              t={t}
              bits={outcome.bits}
              extra={<span>{formatMessage(t.verdictChars, { chars: outcome.value.length })}</span>}
            />
          ) : null}
          <ToolActions
            t={t}
            ready={outcome?.ok ?? false}
            copied={copied}
            copyLabel={t.copyPassword}
            refreshLabel={t.refreshPassword}
            onCopy={() => void copy()}
            onRefresh={regenerate}
            download={{ filename: "password.txt", onAttach: (event) => downloadTxt(currentValue, "password.txt", event) }}
          />
          <p className="ss-privacy-line">{t.privacyLine}</p>
        </div>
      </div>
    </section>
  );
}

export { PassphraseTool } from "./PassphraseTool";
export { StrengthTool } from "./StrengthTool";
