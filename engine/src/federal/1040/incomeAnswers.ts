/*
 * Form 1040 income lines that read stated answers (answers.ts): lines 1b, 1d,
 * the type of line 1h, line 1i, the boxes of lines 4c, 5c and 6c, and the
 * exclusions they bring to lines 4b and 5b. Block ids are in
 * irs-1040-inst-2025::sec:: unless named.
 */

import type { FormAccessor } from "../../defineForm.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { hasFundingDistribution } from "../8889/receivers.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import {
  PSO_LIMIT_PER_PERSON,
  QCD_LIMIT_PER_PERSON,
  cappedPerPerson,
  excludedPart,
} from "./lines.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

const answers = (info: Form1040FilingInfo) => info.form1040Answers;
const joint = (info: Form1040FilingInfo) => info.filingStatus === "married_filing_jointly";
const positive = (value: number | undefined) =>
  value !== undefined && value > 0 ? roundDollars(value) : undefined;

/* "Enter the total of your wages received as a household employee that was not reported on Form(s) W-2" (line-1b::b01). */
export const line1b = (_: unknown, info: Form1040FilingInfo) =>
  positive(answers(info)?.householdEmployeeWages);

/*
 * "Enter your taxable Medicaid waiver payments that were not reported on
 * Form(s) W-2" (line-1d::b01). The choice to add nontaxable payments here is
 * not modeled: it needs Schedule 1 line 8s to take them back out (QUESTIONS.md).
 */
export const line1d = (_: unknown, info: Form1040FilingInfo) =>
  positive(answers(info)?.medicaidWaiverPayments);

/*
 * Line 1h, "Enter type and amount": the kinds the engine puts on line 1h
 * (income.ts line1hAmount), each named when it has an amount. The instructions
 * give no fixed words (QUESTIONS.md).
 */
export function line1hType(form: Form, info: Form1040FilingInfo) {
  const amount = form["line.1h_amount"];
  if (typeof amount !== "number" || amount <= 0) return undefined;
  const kinds = [
    (info.disabilityPensionWages ?? 0) > 0 ? "Disability pension" : undefined,
    (info.correctiveDistributionWages ?? 0) > 0 ? "Corrective distribution" : undefined,
    (info.excessDeferralWages ?? 0) > 0 ? "Excess deferrals" : undefined,
    (info.movingReimbursementExcess ?? 0) > 0 ? "Form 3903" : undefined,
  ].filter((kind) => kind !== undefined);
  return kinds.length === 0 ? undefined : kinds.join(", ");
}

/*
 * "If you elect to include your nontaxable combat pay in your earned income
 * when figuring the EIC, enter the amount on line 1i" (line-1i::b01). The
 * amount is W-2 box 12 code Q. Waits while the election is asked; blank
 * without combat pay or without the election.
 */
export function line1i(_: unknown, info: Form1040FilingInfo) {
  const found = answers(info);
  if (found?.nontaxableCombatPay === undefined || found.combatPayElection !== true) {
    return undefined;
  }
  return roundDollars(found.nontaxableCombatPay);
}

/* The QCDs taken off line 4b: each person's, at most $108,000 (lines.ts). */
export const qcdExclusion = (info: Form1040FilingInfo) =>
  cappedPerPerson(answers(info)?.qcd ?? {}, QCD_LIMIT_PER_PERSON, joint(info));

const QCD_WITH_8606 =
  "A qualified charitable distribution from an IRA with basis that is not the whole of the code Y 1099-Rs: Form 8606 line 7 leaves out every code Y row (irs-8606-inst-2025::sec::line-7::b01), so the part that is not a QCD, or a QCD over the $108,000 limit, is not on line 15c, and the engine does not add it.";
const QCD_WITH_8915F =
  "A qualified charitable distribution with a Form 8915-F disaster distribution is not modeled.";

type Owner = "taxpayer" | "spouse";

/* A person's QCD, at most $108,000; the spouse's counts on a joint return only (lines.ts). */
const ownQcd = (info: Form1040FilingInfo, owner: Owner) =>
  owner === "spouse" && !joint(info)
    ? 0
    : cappedPerPerson({ taxpayer: answers(info)?.qcd?.[owner] }, QCD_LIMIT_PER_PERSON, false);

/*
 * The QCDs that come off line 4b. A Form 8606 Part I filer's code Y rows are
 * not on Form 8606 line 7 (retirementSlots.ts qcdRowsOffForm8606), so line
 * 15c already leaves them out: nothing more comes off when the person's QCD
 * is the whole of those rows, and it is a gap otherwise.
 */
function qcdOffLine4b(info: Form1040FilingInfo): number | Unsupported {
  const offForm8606 = info.iraDistributions?.qcdRowsOffForm8606 ?? {};
  const owners: Owner[] = ["taxpayer", "spouse"];
  const kept = owners.filter((owner) => offForm8606[owner] !== undefined);
  if (kept.some((owner) => roundDollars(ownQcd(info, owner)) !== roundDollars(offForm8606[owner])))
    return unsupported(QCD_WITH_8606);
  return sum(
    ...owners.filter((owner) => !kept.includes(owner)).map((owner) => ownQcd(info, owner)),
  );
}

/*
 * Exception 3: "If the total amount distributed is a QCD, enter -0- on line
 * 4b. If only part of the distribution is a QCD, enter the part that is not a
 * QCD on line 4b" (attach-form-s-1099-r-to::b03). Takes the QCDs off line 4b,
 * no more than line 4b. "If your IRA includes nondeductible contributions, the
 * distribution is first considered to be paid out of otherwise taxable
 * income" (same block): with Form 8606, see qcdOffLine4b. With Form 8915-F it
 * is a gap.
 */
export function line4bLessQcd<T extends number | Unsupported | undefined>(
  line4b: T,
  info: Form1040FilingInfo,
): T | number | Unsupported | undefined {
  if (typeof line4b !== "number") return line4b;
  // A code Y row's QCD is asked (answers.ts): line 4b waits for it.
  const found = answers(info);
  if (found?.qcdCodedOwners.some((owner) => found.qcd[owner] === undefined)) return undefined;
  const rowsOffForm8606 = Object.values(info.iraDistributions?.qcdRowsOffForm8606 ?? {});
  if (qcdExclusion(info) === 0 && !rowsOffForm8606.some((gross) => (gross ?? 0) > 0)) return line4b;
  if (info.form8915FReturn) return unsupported(QCD_WITH_8915F);
  const off = qcdOffLine4b(info);
  if (typeof off !== "number") return off;
  return line4b - excludedPart(line4b, off);
}

/* "If Exception 3 applies to you, check box 2 on line 4c" (line-4c::b01). */
export const line4cQcd = (_: unknown, info: Form1040FilingInfo) =>
  info.iraDistributions !== undefined && qcdExclusion(info) > 0 ? true : undefined;

/*
 * "If Exception 4 applies to you, check box 3 on line 4c and enter “HFD” in
 * the entry space next to box 3" (line-4c::b01): a Form 8889 with an amount on
 * line 10 (federal/8889/receivers.ts).
 */
export const line4cBox3 = (_: unknown, info: Form1040FilingInfo) =>
  info.iraDistributions !== undefined && hasFundingDistribution(info) ? true : undefined;

const WORD_IN_AMOUNT_FIELD =
  'The entry space next to box 3 holds a word ("HFD"); the catalog types the field as an amount, so the engine cannot print the word (QUESTIONS.md, proposals).';

/* The entry space next to box 3: "HFD" with box 3; blank otherwise. */
export const line4cBox3Amount = (form: Form, info: Form1040FilingInfo) =>
  line4cBox3(form, info) === true ? unsupported(WORD_IN_AMOUNT_FIELD) : undefined;

/* The premiums a retired public safety officer excludes: each person's, at most $3,000 (lines.ts). */
export const psoExclusion = (info: Form1040FilingInfo) =>
  cappedPerPerson(answers(info)?.psoPremiums ?? {}, PSO_LIMIT_PER_PERSON, joint(info));

/*
 * "If you make this election, reduce the otherwise taxable amount of your
 * pension or annuity by the amount excluded ... Report your total
 * distributions on line 5a and the taxable amount on line 5b. Also check box 2
 * on line 5c" (insurance-premiums-for-retired::b02). No more than line 5b.
 */
export function line5bLessPso<T extends number | Unsupported | undefined>(
  line5b: T,
  info: Form1040FilingInfo,
): T | number {
  const pso = psoExclusion(info);
  if (pso === 0 || typeof line5b !== "number") return line5b;
  return line5b - excludedPart(line5b, pso);
}

export const line5cPso = (_: unknown, info: Form1040FilingInfo) =>
  info.pensionDistributions !== undefined && psoExclusion(info) > 0 ? true : undefined;

/*
 * Blank by rule: "If another publication or instruction tells you to write a
 * word or a code next to line 5b, check box 3 on line 5c and enter that word
 * or code on the entry space next to box 3" (line-5c::b02). No rule the
 * engine applies writes a word next to line 5b.
 */
export const line5cBox3 = () => undefined;
export const line5cBox3Amount = () => undefined;

/*
 * "Check the box on line 6c if you elect to use the lump-sum election method
 * for your benefits" (line-6c::b01). Checked with benefits on line 6a and the
 * stated election.
 */
export const line6cLumpSumElection = (_: unknown, info: Form1040FilingInfo) =>
  info.socialSecurityBenefits !== undefined && answers(info)?.lumpSumElection === true
    ? true
    : undefined;

/* With the election, line 6b comes from Pub. 915's lump-sum worksheets, which the engine does not have. */
export const LUMP_SUM_ELECTION_GAP = unsupported(
  "The lump-sum election method for social security benefits (irs-1040-inst-2025::sec::line-6c::b01) figures line 6b with Pub. 915 Worksheets 2 to 4, which need each earlier year's income; they are not modeled.",
);
