/*
 * Keeps Canon connected to the judge model in Settings. A review stamps its decision in the
 * database, and the return on the screen is read again after each write.
 */
import { useEffect } from "react";
import { retryUnreachedReviews } from "../../../cade/src/mastra/workflows/reviewDecision";
import { connectCanon } from "../canonHost";
import { setLawSwitches } from "../canonHost/libraryDb";
import type { DesktopSettings, FilingRecord } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";

export function useCanon(args: {
  kernel: DesktopKernel;
  /** Null while no judge model or no corpus is there: a review then waits for one. */
  judgeModel: ModelConfig | null;
  settings: DesktopSettings;
  filing: FilingRecord | null;
}): void {
  const { kernel, judgeModel, settings, filing } = args;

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
    void retryUnreachedReviews({ userId: filing.ownerId, filingId: filing.id }).catch(
      (err: unknown) => console.error("[canon] retry of waiting reviews failed:", err),
    );
  }, [kernel, judgeModel, filing]);
}
