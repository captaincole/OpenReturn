import { useMemo } from "react";
import type { FilingRecord } from "../../core/filingStore";
import type { PlanItem } from "../../core/memory";
import type { AppModel } from "../../core/state/appModel";
import { derived, StateCell, type Readable } from "../../core/state/readable";
import { useReadable } from "../useViewModel";
import type { NavSection } from "./sections";

const NO_PLAN: Readable<PlanItem[]> = new StateCell<PlanItem[]>([]);

/** Cade's plan in the conversation on the screen; elsewhere, in the return's conversation. */
export function usePlan(
  { conversations }: AppModel,
  filing: FilingRecord | null,
  section: NavSection,
): PlanItem[] {
  const conversation = section === "deductions" ? "deductions" : "return";
  const plan = useMemo(
    () =>
      filing ? derived([conversations.of(filing, conversation)], (state) => state.plan) : NO_PLAN,
    [conversations, filing, conversation],
  );
  return useReadable(plan);
}
