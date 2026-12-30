"use client";
// The passphrase instrument, shared by the passphrase page: word count,
// separator, capitals and one appended digit, all computed locally by
// lib/generator.ts over the EFF large wordlist (7,776 words, ~12.9 bits per
// word). Labels and states are ui-strings keys passed in as props.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import {
  PASSPHRASE_LIMITS,
  generatePassphrase,
  type CapMode,
  type DigitMode,
  type SeparatorKind,
} from "@/lib/generator";
import { EFF_WORDS } from "@/lib/wordlist";
import { Coloured, ToolActions, ToolField, Verdict, downloadTxt, useCopy, type Outcome } from "./GeneratorTool";

export function PassphraseTool({ strings: t, id = "generator" }: { strings: UiStrings; id?: string }): ReactNode {
  const [wordsText, setWordsText] = useState("4");
  const [separator, setSeparator] = useState<SeparatorKind>("hyphen");
  const [cap, setCap] = useState<CapMode>("capitalized");
  const [digit, setDigit] = useState<DigitMode>("yes");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const build = useCallback(
    (wordsText: string, separator: SeparatorKind, cap: CapMode, digit: DigitMode): Outcome => {
      const count = Number(wordsText);
      if (!Number.isInteger(count) || count < PASSPHRASE_LIMITS.min || count > PASSPHRASE_LIMITS.max) {
        return { ok: false, error: "words" };
      }
      const generated = generatePassphrase(EFF_WORDS, count, separator, cap, digit);
      return { ok: true, value: generated.value, bits: generated.bits };
    },
    [],
  );

  // A fresh passphrase on arrival and whenever a setting moves.
  useEffect(() => {
    setOutcome(build(wordsText, separator, cap, digit));
  }, [build, wordsText, separator, cap, digit]);

  const regenerate = useCallback(() => {
    setOutcome(build(wordsText, separator, cap, digit));
  }, [build, wordsText, separator, cap, digit]);

  const { copied, copy } = useCopy(outcome?.ok ? outcome.value : "");
  const currentValue = outcome?.ok ? outcome.value : "";

  return (
    <section
      id={id}
      className="ss-tool site-tool"
      aria-label={t.passToolAria}
      data-capability="passphrase-generator"
      data-operation="tool-spec"
      data-state={outcome ? (outcome.ok ? "result" : "error") : "working"}
    >
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part ss-tool-controls">
          <ToolField id={`${id}-words`} label={t.wordsLabel}>
            <input
              id={`${id}-words`}
              data-tool-input="word-count"
              type="number"
              inputMode="numeric"
              min={PASSPHRASE_LIMITS.min}
              max={PASSPHRASE_LIMITS.max}
              step={1}
              value={wordsText}
              onChange={(event) => setWordsText(event.target.value)}
            />
          </ToolField>
          <ToolField id={`${id}-separator`} label={t.separatorLabel}>
            <select
              id={`${id}-separator`}
              data-tool-input="separator"
              value={separator}
              onChange={(event) => setSeparator(event.target.value as SeparatorKind)}
            >
              <option value="hyphen">{t.sepHyphen}</option>
              <option value="space">{t.sepSpace}</option>
              <option value="period">{t.sepPeriod}</option>
              <option value="none">{t.sepNone}</option>
            </select>
          </ToolField>
          <details className="ss-more">
            <summary>{t.moreOptions}</summary>
            <div className="ss-more-body">
              <ToolField id={`${id}-cap`} label={t.capLabel}>
                <select
                  id={`${id}-cap`}
                  data-tool-input="capitalization"
                  value={cap}
                  onChange={(event) => setCap(event.target.value as CapMode)}
                >
                  <option value="none">{t.capNone}</option>
                  <option value="capitalized">{t.capCapitalized}</option>
                </select>
              </ToolField>
              <ToolField id={`${id}-digit`} label={t.digitLabel}>
                <select
                  id={`${id}-digit`}
                  data-tool-input="add-digit"
                  value={digit}
                  onChange={(event) => setDigit(event.target.value as DigitMode)}
                >
                  <option value="no">{t.digitNo}</option>
                  <option value="yes">{t.digitYes}</option>
                </select>
              </ToolField>
            </div>
          </details>
        </div>
        <div className="ss-tool-part ss-tool-result">
          <p className="ss-result">
            {outcome?.ok ? (
              <code data-tool-output role="status" aria-live="polite" aria-label={t.resultAriaPassphrase}>
                <Coloured value={outcome.value} mode="passphrase" />
              </code>
            ) : outcome ? (
              <code data-tool-output aria-live="assertive">
                <span className="ss-hint">{t.errorWords}</span>
              </code>
            ) : null}
          </p>
          {outcome?.ok ? (
            <Verdict
              t={t}
              bits={outcome.bits}
              extra={<span>{formatMessage(t.verdictWords, { words: Number(wordsText) })}</span>}
            />
          ) : null}
          <ToolActions
            t={t}
            ready={outcome?.ok ?? false}
            copied={copied}
            copyLabel={t.copyPassphrase}
            refreshLabel={t.refreshPassphrase}
            onCopy={() => void copy()}
            onRefresh={regenerate}
            download={{ filename: "passphrase.txt", onAttach: (event) => downloadTxt(currentValue, "passphrase.txt", event) }}
          />
          <p className="ss-privacy-line">{t.passphraseLine}</p>
        </div>
      </div>
    </section>
  );
}
