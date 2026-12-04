/*
 * What the schedules that receive a Form 3115 adjustment read: the hold a
 * change puts on the activity (placement.ts for a change that lacks an
 * answer, declined.ts for a form that does not file).
 */

import type { MethodChangeHold } from "../../facts/kinds/accountingMethodChange.js";
import { unsupported, type Unsupported } from "../../types.js";

/* The receiving line: blank while the change waits, its gap when the form does not file, else the line. */
export function heldByMethodChange<T>(
  hold: MethodChangeHold | undefined,
  line: () => T,
): T | Unsupported | undefined {
  if (hold?.kind === "waits") return undefined;
  if (hold?.kind === "gap") return unsupported(hold.reason);
  return line();
}

/* The hold's reason when it is a gap; undefined otherwise. */
export const methodChangeGapOf = (hold: MethodChangeHold | undefined): string | undefined =>
  hold?.kind === "gap" ? hold.reason : undefined;
