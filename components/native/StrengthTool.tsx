"use client";
// The strength checker on the home page: one paste field and its verdict
// in place, so the guide pages hand the reader here instead of embedding it. estimateStrength (lib/generator.ts) infers the pool from the
// character classes present and penalises repeated characters; everything is
// computed on this device, so the verdict is server-rendered too and a press
// only re-checks. Labels and states are ui-strings keys passed in as props.

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";
import { estimateStrength } from "@/lib/generator";
import { StrengthMeter, ToolField, Verdict } from "./GeneratorTool";

export function StrengthTool({ strings: t, id = "strength" }: { strings: UiStrings; id?: string }): ReactNode {
  // The checker opens on the guide's own weak example: the visitor sees a real
  // verdict immediately and types over it with their own password. Checking is
  // instant, so the press reports its own start and outcome (the observer is
  // told not to count state transitions for this tool).
  const [candidate, setCandidate] = useState("password123");
  const [presses, setPresses] = useState(0);
  const result = useMemo(() => estimateStrength(candidate), [candidate]);
  const hasCandidate = candidate.trim().length > 0;

  const check = useCallback(() => {
    if (!hasCandidate) return;
    track("task_start", { tool: "strength-estimator" });
    setPresses((value) => value + 1);
    track("task_complete", { tool: "strength-estimator", length: candidate.length });
  }, [candidate.length, hasCandidate]);

  return (
    <section
      id={id}
      className="ss-tool site-tool ss-tool--check"
      aria-label={t.checkToolAria}
      data-capability="strength-estimator"
      data-operation="tool-spec"
      data-state={hasCandidate ? "result" : "idle"}
      data-shipsite-manual-tasks="true"
    >
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part ss-tool-controls">
          <ToolField id={`${id}-candidate`} label={t.candidateLabel}>
            <input
              id={`${id}-candidate`}
              data-tool-input="candidate"
              type="text"
              className="ss-candidate"
              value={candidate}
              onChange={(event) => setCandidate(event.target.value)}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
            />
          </ToolField>
          <div className="ss-check-action">
            <button
              type="button"
              className="ss-primary"
              data-tool-primary="start"
              data-jtbd-action="check"
              onClick={check}
            >
              {t.checkAction}
            </button>
          </div>
          <p className="ss-privacy-line">{t.checkPrivacyLine}</p>
        </div>
        <div className="ss-tool-part ss-tool-result">
          {hasCandidate ? (
            <div className="ss-strength-verdict" data-tool-output aria-live="polite" key={presses}>
              <Verdict t={t} bits={result.bits} meter />
            </div>
          ) : (
            <p className="ss-result-hint">{t.candidateHint}</p>
          )}
        </div>
      </div>
    </section>
  );
}
