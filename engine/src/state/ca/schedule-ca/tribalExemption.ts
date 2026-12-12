/*
 * MANUAL EDIT: the Native American earned income exemption, from FTB 3504
 * (state/ca/3504/). "California does not tax federally recognized tribal
 * members living in California Indian country who earn income from any
 * federally recognized California Indian country"
 * (ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02).
 * "Enter earnings on Schedule CA (540), Part I ... applicable line 1a through
 * line 1h, column B. Enter any other income that is included in federal income
 * that is exempt for California on ... line 8z, column B"
 * (ftb-pub-1001-2025::sec::item-differences-between-federal::b02).
 *
 * - Line 1a column B: the exempt wages and military pay (W-2 wages). Line 1z
 *   column B then adds lines 1a to 1h (a gap row counts 0, as in line 9a).
 * - Line 8z column B: the exempt per capita income, with "FTB 3504" written
 *   on line 8z (::line-8-other-income::b15), when the per capita sources are all
 *   of column A, as a treaty exemption is (treatyExemption.ts). A source only
 *   partly exempt states its whole federal amount (the fact's federalAmount).
 *   Column C is then blank.
 * - Other exempt earned income has no line the instructions name: line 10
 *   column B is a gap.
 * - Military pay: "Native Americans who are domiciled on an Indian reservation
 *   and receive military compensation must refigure any AGI percentage
 *   calculation(s) by first subtracting military compensation from federal AGI"
 *   (ftb-pub-1001-2025::sec::item-differences-between-federal::b02). Part II
 *   lines 24 (2% of federal AGI) and 29 (the worksheet over the AGI threshold)
 *   are gaps, and so are lines 11 and 12 column B when the gifts are above 30%
 *   of the refigured AGI (schedule-ca-F8). Line 4 column C takes the medical
 *   floor of the refigured AGI.
 *
 * The amounts count only when FTB 3504 files. With no member's certification
 * every line keeps its earlier rule.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported } from "../../../types.js";
import type { Form3504FilingInfo } from "../3504/filingInfo.js";
import type { TribalExemptAmounts } from "../3504/lines.js";
import { isUnsupportedResult } from "../3801/context.js";
import { CALIFORNIA_CONSERVATION_LIMIT_RATE } from "./californiaGiftLimits.js";
import { LINE_8Z_ADDITIONS_GAP, LINE_8Z_SUBTRACTIONS_GAP } from "./childIncome.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { LINE_29_FEDERAL_AGI_THRESHOLD } from "./itemizedWorksheet.js";
import { line4ColumnCWithFloor, MEDICAL_FLOOR_RATE } from "./partIIStated.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Info = ScheduleCaFilingInfo & Pick<Form3504FilingInfo, "tribalExemptIncome">;
type Form = FormAccessor<ScheduleCa>;
type Bind = (form: Form, info: Info) => unknown;

/* The earlier reasons of lines 1a and 1z column B, with no exempt wages. */
export const LINE_1A_SUBTRACTIONS_GAP =
  "CA-specific subtraction adjustments to W-2 wages (e.g. active-duty military pay exclusions, combat zone exclusions) require specialized facts/scenarios not yet ingested.";
export const LINE_1Z_SUBTRACTIONS_GAP =
  "Aggregate of line 1 subtractions; all upstream rows are unsupported.";
const MORE_THAN_WAGES_GAP =
  "The exempt wages and military pay on FTB 3504 line 4 are more than the federal wages on line 1a, column A, so not all of them are in federal income.";
const MIXED_LINE_8Z_GAP =
  "Schedule 1 line 8z holds per capita income from FTB 3504 and another amount (or a per capita payment only partly exempt, with no federal amount stated on its FTB 3504 row): California takes the per capita income off in column B, and the other item's California rule is not modeled.";
const OTHER_EARNED_GAP =
  "FTB 3504 line 4 lists exempt earned income that is not wages, military pay or per capita income, and the instructions do not name the Schedule CA line that takes it off (lines 1a to 1h, or 8z).";
const MILITARY_AGI_GAP =
  "A tribal member with exempt military pay refigures each AGI percentage calculation after subtracting the military pay from federal AGI (ftb-pub-1001-2025::sec::item-differences-between-federal::b02); the engine does not refigure this line.";
/* The label FTB asks for on line 8z (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15). */
const FTB_3504_LABEL = "FTB 3504";

/* Lines 1a to 1h, column B: "Add line 1a through line 1h" (the form). */
const LINE_1_SUBTRACTIONS = [
  "0.line.1a_subtractions",
  "0.line.1b_subtractions",
  "0.line.1c_subtractions",
  "0.line.1d_subtractions",
  "0.line.1e_subtractions",
  "0.line.1f_subtractions",
  "0.line.1g_subtractions",
  "0.line.1h_subtractions",
] as const;

/* The exempt amounts; "waits" while a line 4 row is missing; undefined when FTB 3504 does not file. */
function exemptOf(info: Info): TribalExemptAmounts | "waits" | undefined {
  const exempt = info.tribalExemptIncome;
  if (exempt === undefined || info.mustFile?.["form-3504"]?.value !== true) return undefined;
  return exempt.kind === "waits" ? "waits" : exempt.amounts;
}

/*
 * The federal amount of the per capita income on line 8z column A that FTB
 * 3504 lists (the exempt part and the part received before the move); 0 when
 * FTB 3504 does not file or waits. Another line 8z item's rule (an FTB 3461
 * carryover, an FTB 5870A trust amount) counts line 8z column A as its own
 * when this is all of it (excessBusinessLoss.ts, trustDistribution.ts).
 */
export function perCapitaOnLine8z(info: Pick<Info, "mustFile" | "tribalExemptIncome">): number {
  const exempt = exemptOf(info as Info);
  return typeof exempt === "object" ? exempt.line8zFederal : 0;
}

/*
 * Line 8z column A holds no item whose California rule is not modeled: no
 * child's amount (FTB 3803), and nothing besides FTB 3504's per capita income.
 */
export const line8zHoldsNoOtherItem = (
  form: { readonly [fieldId: string]: unknown },
  info: Pick<Info, "mustFile" | "tribalExemptIncome" | "childIncomeLine8z">,
): boolean =>
  info.childIncomeLine8z === undefined &&
  sum(numberOrBlank(form["1.line.b8z_federal"])) === perCapitaOnLine8z(info);

/*
 * The per capita sources are all of line 8z column A: the exempt part, plus the
 * part of a payment received before the member moved into the tribe's Indian
 * country, which stays taxed with no adjustment.
 */
const perCapitaAlone = (form: Form, amounts: TribalExemptAmounts) =>
  amounts.line8z > 0 && sum(numberOrBlank(form["1.line.b8z_federal"])) === amounts.line8zFederal;

const genericGap = (result: unknown, reason: string) =>
  isUnsupportedResult(result) && result.reason === reason;

const line1aColumnB: Bind = (form, info) => {
  const exempt = exemptOf(info);
  if (exempt === "waits") return undefined;
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  if (exempt === undefined || exempt.line1a === 0) return assumedNone(LINE_1A_SUBTRACTIONS_GAP);
  if (exempt.line1a > sum(numberOrBlank(form["0.line.1a_federal"]))) {
    return unsupported(MORE_THAN_WAGES_GAP);
  }
  return exempt.line1a;
};

const line1zColumnB: Bind = (form, info) => {
  if (exemptOf(info) === "waits") return undefined;
  // MANUAL EDIT: a stated amount on lines 1b to 1h (partIStated.ts) also makes the rows add.
  const anyRow = LINE_1_SUBTRACTIONS.some((id) => numberOrBlank(form[id]) !== undefined);
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  if (!anyRow) return assumedNone(LINE_1Z_SUBTRACTIONS_GAP);
  return sumOrBlank(...LINE_1_SUBTRACTIONS.map((id) => form[id]));
};

/* Line 8z column B: the earlier rule plus the exempt per capita income, when its sources are all of column A. */
const line8zColumnB =
  (base: Bind | undefined): Bind =>
  (form, info) => {
    const exempt = exemptOf(info);
    if (exempt === undefined || (exempt !== "waits" && exempt.line8z === 0)) {
      return base?.(form, info);
    }
    if (exempt === "waits") return undefined;
    if (!perCapitaAlone(form, exempt)) return unsupported(MIXED_LINE_8Z_GAP);
    const result = base?.(form, info);
    if (typeof result === "number") return result + exempt.line8z;
    if (genericGap(result, LINE_8Z_SUBTRACTIONS_GAP)) return exempt.line8z;
    // Undefined waits (an FTB 3461 carryover); any other gap stays.
    return result;
  };

/* The per capita income prints in column B (the case above with a number). */
const perCapitaPrints = (form: Form, info: Info) => {
  const exempt = exemptOf(info);
  return typeof exempt === "object" && perCapitaAlone(form, exempt);
};

/* Line 8z column C: blank, not the catch-all gap, when the per capita income is all of column A. */
const line8zColumnC =
  (base: Bind | undefined): Bind =>
  (form, info) => {
    const result = base?.(form, info);
    if (!perCapitaPrints(form, info)) return result;
    return genericGap(result, LINE_8Z_ADDITIONS_GAP) ? undefined : result;
  };

const line8zIncomeType =
  (base: Bind | undefined): Bind =>
  (form, info) => {
    const result = base?.(form, info);
    if (!perCapitaPrints(form, info)) return result;
    return typeof result === "string" ? `${result}, ${FTB_3504_LABEL}` : FTB_3504_LABEL;
  };

const line10ColumnB =
  (base: Bind | undefined): Bind =>
  (form, info) => {
    const exempt = exemptOf(info);
    if (exempt === "waits") return undefined;
    if (typeof exempt === "object" && exempt.other > 0) return unsupported(OTHER_EARNED_GAP);
    return base?.(form, info);
  };

const line27ColumnB =
  (base: Bind | undefined): Bind =>
  (form, info) =>
    exemptOf(info) === "waits" ? undefined : base?.(form, info);

/* A Part II line that takes a percentage of federal AGI: a gap with exempt military pay, when it holds an amount. */
const refiguredWithMilitaryPay =
  (base: Bind | undefined, applies: (form: Form, info: Info) => boolean): Bind =>
  (form, info) => {
    const result = base?.(form, info);
    const exempt = exemptOf(info);
    const military = typeof exempt === "object" && exempt.military > 0;
    return military && typeof result === "number" && applies(form, info)
      ? unsupported(MILITARY_AGI_GAP)
      : result;
  };

/* Line 29 uses federal AGI only above the threshold (ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b02). */
const overLine29Threshold = (form: Form, info: Info) =>
  info.filingStatus !== undefined &&
  sum(numberOrBlank(form["form-1040.line.11b"])) > LINE_29_FEDERAL_AGI_THRESHOLD[info.filingStatus];

/*
 * Lines 11 and 12 column B test the gifts against federal AGI: California's
 * 50% limit (collegeAccessGift.ts, naturalHeritage.ts) and its 30% limit on
 * conservation contributions. Refigured AGI (federal AGI less the military
 * pay) changes those tests only when the gifts are above 30% of it.
 */
const giftsOverRefiguredLimit = (form: Form, info: Info) => {
  const exempt = exemptOf(info);
  const military = typeof exempt === "object" ? exempt.military : 0;
  const refiguredAgi = sum(numberOrBlank(form["form-1040.line.11b"])) - military;
  const gifts = sum(numberOrBlank(form["schedule-a.0.line.14_total_gifts"]));
  return gifts > refiguredAgi * CALIFORNIA_CONSERVATION_LIMIT_RATE;
};

/*
 * Line 4 column C: the medical floor is 7.5% of federal AGI less the exempt
 * military pay, so California allows more than the federal line 4 when there
 * is such pay (partIIStated.ts figures the difference).
 */
const line4ColumnC =
  (base: Bind | undefined): Bind =>
  (form, info) => {
    const exempt = exemptOf(info);
    const military = typeof exempt === "object" ? exempt.military : 0;
    if (military <= 0) return base?.(form, info);
    const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
    if (federalAgi === undefined) return undefined;
    const floor = roundDollars((federalAgi - military) * MEDICAL_FLOOR_RATE);
    return line4ColumnCWithFloor(form, info, atLeast(0, floor));
  };

export function withTribalExemption(bindings: Bindings): Bindings {
  const base = (key: keyof ScheduleCa) => bindings[key] as Bind | undefined;
  const overrides: Record<string, Bind> = {
    "0.line.1a_subtractions": line1aColumnB,
    "0.line.1z_subtractions": line1zColumnB,
    "1.line.b8z_subtractions": line8zColumnB(base("1.line.b8z_subtractions")),
    "1.line.b8z_additions": line8zColumnC(base("1.line.b8z_additions")),
    "1.line.b8z_income_type": line8zIncomeType(base("1.line.b8z_income_type")),
    "2.line.b10_subtractions": line10ColumnB(base("2.line.b10_subtractions")),
    "3.line.c27_subtractions": line27ColumnB(base("3.line.c27_subtractions")),
    "4.page2.medical_line4_additions": line4ColumnC(base("4.page2.medical_line4_additions")),
    "5.page2.charity_11_subtractions": refiguredWithMilitaryPay(
      base("5.page2.charity_11_subtractions"),
      giftsOverRefiguredLimit,
    ),
    "5.page2.charity_12_subtractions": refiguredWithMilitaryPay(
      base("5.page2.charity_12_subtractions"),
      giftsOverRefiguredLimit,
    ),
    "5.page2.job_expenses_24_threshold": refiguredWithMilitaryPay(
      base("5.page2.job_expenses_24_threshold"),
      () => true,
    ),
    "5.page2.total_itemized_29": refiguredWithMilitaryPay(
      base("5.page2.total_itemized_29"),
      overLine29Threshold,
    ),
  };
  return { ...bindings, ...overrides } as Bindings;
}
