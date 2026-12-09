/*
 * Schedule C (Form 8995-A)'s `filesWhenItsLines` (spec.ts; the mechanism is
 * filesWhenItsLines.ts at the engine's root). The schedule files when "you have
 * a qualified business loss" or a carryforward
 * (irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01).
 * A business's QBI is its income less the deductions attributable to it: Form
 * 4797's ordinary loss, the deductible part of SE tax, the self-employed plan
 * and health insurance deductions (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15).
 * The resolver sees only Schedule C line 31 and Schedule E line 21, so a
 * business with a profit and a QBI loss is found here: line 3, the losses of
 * column (a) and line 2, above 0. The schedule reads Form 8995-A's Part I
 * list and each business's QBI, never Form 8995-A line 2, so filing it
 * changes none of the lines this test reads.
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import { partIBusinesses } from "../8995-a/lines.js";
import { AGGREGATION_GAP } from "../8995-a/schedules.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";
import { qbiGapOf } from "../qbi/lines.js";
import { FOUR_OR_MORE_GAP } from "./bindings.js";
import type { Form8995AScheduleCFilingInfo } from "./filingInfo.js";

const LINE_3 = "form-8995-a-schedule-c.0.line.3_total_losses";

type VerdictInfo = Form8995AScheduleCFilingInfo &
  Pick<
    QbiFilingInfo,
    "form7206Plans" | "form7206Line5" | "form2555Filers" | "schedule1A" | "scheduleSEPeople"
  >;

/*
 * When line 3 is guarded only by a Schedule C structural limit (an aggregation
 * or 4+ Part I businesses), check whether any Part I business actually has a
 * QBI loss or QBI gap before deciding to file Schedule C: profitable businesses
 * with no loss and no carryforward do not file Schedule C.
 */
function rawQbiLossVerdict(lines: LineLookup, info: VerdictInfo): LinesVerdict {
  const form = new Proxy<Record<string, unknown>>(
    {},
    {
      get(_target, key) {
        if (typeof key !== "string") return undefined;
        const result = lines(key);
        return result?.ok ? result.value : undefined;
      },
    },
  );
  const businesses = partIBusinesses(form, info);
  if (!businesses) return "waits";
  if (qbiGapOf(businesses)) return "gap";
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold === "waiting") return "waits";
  if (hold !== undefined) return "gap";
  const amounts = businesses.map((business) => qbiOf(form, info, business));
  if (amounts.includes(undefined)) return "waits";
  return amounts.some((amount) => amount !== undefined && amount < 0) ? "files" : "does_not_file";
}

export function scheduleCLinesVerdict(lines: LineLookup, info: VerdictInfo): LinesVerdict {
  // The schedule attaches to Form 8995-A: with Form 8995, it does not file.
  if (info.mustFile?.["form-8995-a"]?.value !== true) return "does_not_file";
  const result = lines(LINE_3);
  if (result === undefined) return "waits";
  if (!result.ok) {
    if (result.unsupported !== true) return "waits";
    if (result.reason === AGGREGATION_GAP || result.reason === FOUR_OR_MORE_GAP) {
      return rawQbiLossVerdict(lines, info);
    }
    return "gap";
  }
  return typeof result.value === "number" && result.value > 0 ? "files" : "does_not_file";
}
