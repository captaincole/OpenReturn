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
import type { Form8995AScheduleCFilingInfo } from "./filingInfo.js";

const LINE_3 = "form-8995-a-schedule-c.0.line.3_total_losses";

export function scheduleCLinesVerdict(
  lines: LineLookup,
  info: Pick<Form8995AScheduleCFilingInfo, "mustFile">,
): LinesVerdict {
  // The schedule attaches to Form 8995-A: with Form 8995, it does not file.
  if (info.mustFile?.["form-8995-a"]?.value !== true) return "does_not_file";
  const result = lines(LINE_3);
  if (result === undefined) return "waits";
  if (!result.ok) return result.unsupported === true ? "gap" : "waits";
  return typeof result.value === "number" && result.value > 0 ? "files" : "does_not_file";
}
