import { useMemo } from "react";
import type { FilingRecord } from "../../core/filingStore";
import type { PlanItem } from "../../core/memory";
import { displayPlan } from "../../core/readHere";
import type { AppModel } from "../../core/state/appModel";
import type { ConversationState } from "../../core/state/conversations";
import { derived, StateCell, type Readable } from "../../core/state/readable";
import { useReadable } from "../useViewModel";
import type { NavSection } from "./sections";

const NO_PLAN: Readable<PlanItem[]> = new StateCell<PlanItem[]>([]);

/* Made again when the plan or a value changes, and not with each word of a reply. */
const shownPlan = (state: Readable<ConversationState>): Readable<PlanItem[]> =>
  derived(
    [derived([state], ({ plan }) => plan), derived([state], ({ show }) => show)],
    displayPlan,
  );

/** Cade's plan in the conversation on the screen; elsewhere, in the return's conversation. */
export function usePlan(
  { conversations }: AppModel,
  filing: FilingRecord | null,
  section: NavSection,
): PlanItem[] {
  const conversation = section === "deductions" ? "deductions" : "return";
  const plan = useMemo(
    () => (filing ? shownPlan(conversations.of(filing, conversation)) : NO_PLAN),
    [conversations, filing, conversation],
  );
  return useReadable(plan);
}
