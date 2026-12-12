/* Form 540 exemptions: lines 7 to 11, with line 10's Dependents table. */

import type { BindingFn } from "../../../defineForm.js";
import type { DependentFactValue } from "../../../facts/kinds/dependents.js";
import { sum } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { SSN, ssn } from "../../../values.js";
import { bornAndDiedIn } from "../3568/lines.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Line } from "./form540Binding.js";
import { personalExemptionCount } from "./lines.js";
import type { Form540 } from "./types.js";

/*
 * MANUAL EDIT: the dependent exemption credit pre-printed on the 2025 form
 * ("Total dependent exemptions X $475", ca-540nr-booklet-2025::sec::dependent-1-dependent-2-dependent-3::b01).
 * The instructions multiply the line 10 count by it
 * (ca-540-inst-2025::sec::line-10-dependent-exemptions::b01).
 */
const CA_DEPENDENT_EXEMPTION_2025 = 475;

/*
 * MANUAL EDIT: the personal, blind and senior exemption credit pre-printed on the
 * 2025 form: "Multiply the number you put in the line 7 box by $153" (the form's
 * lines 7, 8 and 9).
 */
const CA_EXEMPTION_CREDIT_2025 = 153;

/* Lines 7, 8 and 9: the count times the exemption credit; blank with no count. */
const exemptionCreditAmount = (count: unknown) =>
  typeof count === "number" ? count * CA_EXEMPTION_CREDIT_2025 : undefined;

/*
 * DECISION (2026-12-01, by the author, 540-1): line 6 per person. Lines 8
 * and 9: "Do not claim this credit if someone else can claim you as a
 * dependent on their tax return" (ca-540-inst-2025::sec::line-8-blind-exemptions::b01,
 * ::line-9-senior-exemptions::b01); the engine's Form 540 2EZ reads that
 * sentence as no credit for either spouse once line 6 is checked
 * (540-2ez/QUESTIONS.md, item 13). Line 7: "Married/RDP filing jointly and
 * only one spouse/RDP can be claimed as a dependent, enter 1"
 * (::line-7-personal-exemptions::b01). The engine follows line 7's per-spouse
 * count for lines 8 and 9 too: the form's own rule counts each spouse on their
 * own. The spouse's answer counts on a joint return only; no answer stated
 * counts as no when the return shows no sign that someone could claim a person
 * on it, and waits when it does (claimable-1).
 */
const claimable = (info: Form540FilingInfo) => ({
  taxpayer: info.form540Answers?.claimableTaxpayer === true,
  spouse:
    info.californiaFilingStatus === "married_filing_jointly" &&
    info.form540Answers?.claimableSpouse === true,
});

/* Line 6's answer is asked and not stated yet (claimable-1): lines 7 to 9 wait for it. */
const lineSixWaits = (info: Form540FilingInfo) => info.form540Answers?.claimableWaits === true;

/*
 * MANUAL EDIT: the count widget gets the count; the amount widget gets count × $153 (CA_EXEMPTION_CREDIT_2025).
 * With line 6 checked, the count of ca-540-inst-2025::sec::line-7-personal-exemptions::b01 (lines.ts).
 */
export const line7PersonalExemptionCount: Form540Line<"line.7_personal_exemption_count"> = (
  _,
  info,
) => {
  const status = info.californiaFilingStatus;
  if (status === undefined || lineSixWaits(info)) return undefined;
  const { taxpayer, spouse } = claimable(info);
  return personalExemptionCount(status, taxpayer, spouse);
};

export const line7PersonalExemptionAmount: Form540Line<"line.7_personal_exemption_amount"> = (
  form,
) => exemptionCreditAmount(form["line.7_personal_exemption_count"]);

/*
 * A blind spouse on a separate return: "A credit for personal exemption ...
 * for the spouse of the taxpayer if a separate return is made by the
 * taxpayer, and if the spouse is blind and, for the calendar year in which the
 * taxable year of the taxpayer begins, has no gross income and is not the
 * dependent of another taxpayer" (ca-rtc-2025::sec::s17054::f). The spouse's
 * line 6 answer (no answer counts as no) says whether another can claim the spouse.
 */
const separateReturnBlindSpouse = (info: Form540FilingInfo) =>
  info.californiaFilingStatus === "married_filing_separately" &&
  info.spouseBlind === true &&
  info.form540Answers?.spouseNoGrossIncome === true &&
  info.form540Answers.claimableSpouse !== true;

/*
 * MANUAL EDIT: "If you (or your spouse/RDP) are visually impaired, enter 1; if
 * both are visually impaired, enter 2" (the form). A joint return counts the
 * spouse; a separate return counts a blind spouse with no gross income whom no
 * one can claim (separateReturnBlindSpouse). Blank when no one is
 * (ca-540-inst-2025::sec::line-8-blind-exemptions::b01). A person someone can
 * claim as a dependent (line 6) is not counted.
 */
export const line8BlindExemptionCount: Form540Line<"line.8_blind_exemption_count"> = (_, info) => {
  if (lineSixWaits(info)) return undefined;
  const { taxpayer, spouse } = claimable(info);
  const jointSpouse =
    info.californiaFilingStatus === "married_filing_jointly" && info.spouseBlind && !spouse;
  const count =
    (info.taxpayerBlind && !taxpayer ? 1 : 0) +
    (jointSpouse || separateReturnBlindSpouse(info) ? 1 : 0);
  return count > 0 ? count : undefined;
};

export const line8BlindExemptionAmount: Form540Line<"line.8_blind_exemption_amount"> = (form) =>
  exemptionCreditAmount(form["line.8_blind_exemption_count"]);

/*
 * MANUAL EDIT: 65 or older on December 31, 2025: "If you are married/or an RDP,
 * each spouse/RDP 65 years of age or older should claim an additional credit"
 * (ca-540-inst-2025::sec::line-9-senior-exemptions::b01). Only a joint return
 * counts the spouse. It waits for each date of birth it reads. A qualifying
 * surviving spouse is unmarried in 2025, so only the taxpayer counts. A person
 * someone can claim as a dependent (line 6) is not counted.
 */
export const line9SeniorExemptionCount: Form540Line<"line.9_senior_exemption_count"> = (
  _,
  info,
) => {
  const joint = info.californiaFilingStatus === "married_filing_jointly";
  if (info.taxpayerBornBeforeJan2_1961 === undefined || lineSixWaits(info)) return undefined;
  if (joint && info.spouseBornBeforeJan2_1961 === undefined) return undefined;
  const { taxpayer, spouse } = claimable(info);
  const count =
    (info.taxpayerBornBeforeJan2_1961 === true && !taxpayer ? 1 : 0) +
    (joint && info.spouseBornBeforeJan2_1961 === true && !spouse ? 1 : 0);
  return count > 0 ? count : undefined;
};

export const line9SeniorExemptionAmount: Form540Line<"line.9_senior_exemption_amount"> = (form) =>
  exemptionCreditAmount(form["line.9_senior_exemption_count"]);

/*
 * MANUAL EDIT: line 10's Dependents table, rows 1 to 3, one row per dependent
 * fact in the order recorded (the same persons as the federal return). A row
 * with no dependent stays blank; a fourth dependent needs an attached statement.
 */
type DependentRow = 1 | 2 | 3;
type DependentColumn = "first_name" | "last_name" | "ssn" | "relationship";
type DependentRowLine = BindingFn<
  Form540,
  Form540FilingInfo,
  `dependents.dep${DependentRow}_${DependentColumn}`
>;

/*
 * DECISION (2026-11-28, by the author): a dependent with no SSN or ITIN whom
 * FTB 3568 cannot identify (line 2a "No" or line 2b "Yes") is left off line 10.
 * Text A: "The persons you list as dependents must be the same persons you
 * listed as dependents on your federal income tax return"
 * (ca-540-inst-2025::sec::line-10-dependent-exemptions::b01). Text B: "you do
 * not qualify to use this form, and you must use an ITIN or SSN when claiming
 * the dependent exemption credit" (ca-3568-inst-2025::sec::line-2a::b01,
 * ::line-2b::b01), and "a dependent exemption credit is only allowed if the
 * dependent's identification number ... is included on the tax return"
 * (::general-information::b01). The engine follows Text B: the credit's own
 * rule on the number decides, and the same block of Text A lets the California
 * list differ from the federal one for FTB 3568.
 */
const californiaDependents = (info: Form540FilingInfo) => {
  const leftOff = new Set(info.form3568IneligibleDependentKeys ?? []);
  return (info.dependents ?? []).filter((row) => !leftOff.has(row.factKey));
};

const dependentRowOf = (row: DependentRow, info: Form540FilingInfo) =>
  californiaDependents(info)[row - 1];

const dependentInRow = (row: DependentRow, info: Form540FilingInfo) =>
  dependentRowOf(row, info)?.dependent;

/*
 * The SSN cell of a dependent FTB 3568 identifies: "write “no id” in the SSN
 * field of line 10" (ca-540-inst-2025::sec::line-10-dependent-exemptions::b02).
 */
export const NO_ID = "no id";
/* A child born and died in 2025 with no SSN or ITIN: "write “Died” in the space provided for the SSN" (::b04). */
export const DIED = "Died";
const TAX_YEAR = 2025;

// MANUAL EDIT: the SSN, else the ITIN ("SSN or ITIN", line 10 instructions), as nine digits for the formatter.
function dependentTin(dep: DependentFactValue | undefined) {
  const raw = dep?.ssn ?? dep?.tin;
  return raw === undefined ? undefined : ssn(raw);
}

/* The SSN or ITIN; "Died" or "no id" without one; gap on invalid FTB 3568 documentation; blank while answers wait. */
function dependentIdCell(row: DependentRow, info: Form540FilingInfo) {
  const found = dependentRowOf(row, info);
  const tin = dependentTin(found?.dependent);
  if (tin !== undefined || found === undefined) return tin;
  if (bornAndDiedIn(found.dependent, TAX_YEAR)) return DIED;
  const docGap = info.form3568DocumentGaps?.[found.factKey];
  if (docGap !== undefined) return unsupported(docGap);
  return info.form3568NoIdDependentKeys?.includes(found.factKey) ? NO_ID : undefined;
}

/* The SSN cell's printed form: an SSN or ITIN dashed, "no id" and "Died" as written. */
export const formatDependentId = (value: unknown): string =>
  value === NO_ID || value === DIED ? value : SSN.format(value as Parameters<typeof SSN.format>[0]);

export const line10DependentFirstName =
  (row: DependentRow): DependentRowLine =>
  (_, info) =>
    dependentInRow(row, info)?.firstName;
export const line10DependentLastName =
  (row: DependentRow): DependentRowLine =>
  (_, info) =>
    dependentInRow(row, info)?.lastName;
export const line10DependentSsn =
  (row: DependentRow): DependentRowLine =>
  (_, info) =>
    dependentIdCell(row, info);
export const line10DependentRelationship =
  (row: DependentRow): DependentRowLine =>
  (_, info) =>
    dependentInRow(row, info)?.relationship;

/*
 * MANUAL EDIT: "Count the number of dependents listed and enter the total
 * in the box on line 10. Multiply the number you entered by the
 * pre-printed dollar amount" (ca-540-inst-2025::sec::line-10-dependent-exemptions::b01).
 * No dependents: both widgets stay blank. A dependent FTB 3568 cannot
 * identify is not listed (californiaDependents).
 */
export const line10DependentExemptionCount: Form540Line<"line.10_dependent_exemption_count"> = (
  _,
  info,
) => {
  const listed = californiaDependents(info);
  const docGap = listed
    .map((row) => info.form3568DocumentGaps?.[row.factKey])
    .find((reason) => reason !== undefined);
  if (docGap !== undefined) return unsupported(docGap);
  return listed.length > 0 ? listed.length : undefined;
};

export const line10DependentExemptionAmount: Form540Line<"line.10_dependent_exemption_amount"> = (
  form,
) => {
  const count = form["line.10_dependent_exemption_count"];
  return typeof count === "number" ? count * CA_DEPENDENT_EXEMPTION_2025 : undefined;
};

export const line11TotalExemptionAmount: Form540Line<"line.11_total_exemption_amount"> = (form) =>
  sum(
    form["line.7_personal_exemption_amount"],
    form["line.8_blind_exemption_amount"],
    form["line.9_senior_exemption_amount"],
    form["line.10_dependent_exemption_amount"],
  );
