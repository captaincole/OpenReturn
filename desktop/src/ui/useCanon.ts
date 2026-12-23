/*
 * Keeps Canon connected to the judge model in Settings, and the page up to date while its
 * reviews run in the background.
 */
import { useEffect } from "react";
import { retryUnreachedReviews } from "../../../cade/src/mastra/workflows/reviewDecision";
import { connectCanon } from "../canonHost";
import { setLawSwitches } from "../canonHost/libraryDb";
import type { DesktopSettings, FilingRecord, StoredDecisionRow } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";

const REVIEW_POLL_MS = 3000;

export function useCanon(args: {
  kernel: DesktopKernel;
  /** Null while no judge model or no corpus is there: a review then waits for one. */
  judgeModel: ModelConfig | null;
  settings: DesktopSettings;
  filing: FilingRecord | null;
  decisions: StoredDecisionRow[];
  refresh: () => Promise<unknown>;
}): void {
  const { kernel, judgeModel, settings, filing, decisions, refresh } = args;

  useEffect(() => {
    setLawSwitches([
      ...(settings.lawFederalOn ? [] : (["law:federal"] as const)),
      ...(settings.lawCaOn ? [] : (["law:CA"] as const)),
    ]);
  }, [settings.lawFederalOn, settings.lawCaOn]);

  /* A review that found no Canon runs once one is connected. */
  useEffect(() => {
    connectCanon(kernel, judgeModel);
    if (!judgeModel || !filing) return;
    void retryUnreachedReviews({ userId: filing.ownerId, filingId: filing.id })
      .then((reviews) => (reviews.length > 0 ? refresh() : undefined))
      .catch((err: unknown) => console.error("[canon] retry of waiting reviews failed:", err));
  }, [kernel, judgeModel, filing, refresh]);

  /* A review stamps its decision in the database; nothing pushes that to the page. */
  const reviewing = decisions.some((decision) => decision.verdict === "pending");
  useEffect(() => {
    if (!reviewing) return;
    const timer = setInterval(() => void refresh(), REVIEW_POLL_MS);
    return () => clearInterval(timer);
  }, [reviewing, refresh]);
}
