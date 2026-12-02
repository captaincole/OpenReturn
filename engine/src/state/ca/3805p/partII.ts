/*
 * FTB 3805P Part II, lines 5 to 8: the 2½% additional tax on an amount in
 * California income from a Coverdell ESA, a QTP or an ABLE account
 * (ca-3805p-face-2025::sec::face-part-ii::b01), and the signature area.
 */

import type { FormSpec } from "../../../defineForm.js";
import { CA_EDUCATION_ABLE_DISTRIBUTION_KEYS } from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { unsupported } from "../../../types.js";
import type { EarlyDistributionOwner, Form3805pFilingInfo } from "./filingInfo.js";
import { partIILine7, partIILine8 } from "./lines.js";
import type { Form3805p } from "./types.js";

type Bindings = FormSpec<Form3805p, Form3805pFilingInfo>["bindings"];

/* Each person who stated a yes (absent or false: no). */
export function educationAbleOwners(inputs: ResolverInputs): EarlyDistributionOwner[] {
  const owners: EarlyDistributionOwner[] = ["taxpayer", "spouse"];
  return owners.filter(
    (owner) => inputs.factByKey.get(CA_EDUCATION_ABLE_DISTRIBUTION_KEYS[owner]) === true,
  );
}

/*
 * Line 5 takes the amount from Schedule CA (540) line 8z (Coverdell ESA and
 * QTP, columns A, B and C) or line 8q (ABLE)
 * (ca-3805p-inst-2025::sec::part-ii-additional-tax-on-certain-distributions-from-education-accounts-and-able-accounts::b01).
 * The engine reads no Form 1099-Q or 1099-QA and figures no taxable earnings,
 * so no such amount reaches Schedule CA or federal Schedule 1: with a stated
 * yes, Part II is a gap (QUESTIONS.md, "Proposals for a discussion").
 */
const PART_II_GAP =
  "An amount from a Coverdell ESA, a QTP or an ABLE account is in California income; line 5 takes it from Schedule CA (540) line 8z or 8q (ca-3805p-inst-2025::sec::part-ii-additional-tax-on-certain-distributions-from-education-accounts-and-able-accounts::b01), and the engine reads no Form 1099-Q or 1099-QA, so it does not figure that amount.";

/*
 * Also read by Form 540 line 63, which adds line 8: a form's accessor reads
 * another form's gap as blank, so the receiving line asks this function.
 */
export const partIIGap = (info: Form3805pFilingInfo) =>
  (info.educationAbleOwners ?? []).length > 0 ? unsupported(PART_II_GAP) : undefined;

/*
 * Blank by the form's own rule: "Complete this part if you included an amount
 * in income on Schedule CA (540 or 540NR) from a Coverdell education savings
 * account (ESA), a qualified tuition program (QTP), or an ABLE account"
 * (ca-3805p-face-2025::sec::face-part-ii::b01). With no stated yes, nothing
 * from these accounts is in the return's California income.
 */
const lineFromSchedule = (_: unknown, info: Form3805pFilingInfo) => partIIGap(info);

/*
 * The signature area: "Signature. Complete only if you are filing this form by
 * itself and not with your tax return" (ca-3805p-face-2025::sec::face-part-iii::b01;
 * ca-3805p-inst-2025::sec::c-when-and-where-to-file::b01: "If you are filing
 * form FTB 3805P separately from Form 540 or Form 540NR, you must sign form FTB
 * 3805P"). Filed with Form 540 or Form 540NR (each fallback needs one,
 * resolveInfo.ts), the whole area is blank. Filed by itself (a must-file
 * decision with no California return), the date is written by hand with the
 * signature, and the paid preparer's PTIN, "Firm's name (or yours if
 * self-employed) and address" and "Firm's FEIN"
 * (ca-3805p-face-2025::sec::face-part-iii::b02) come from the stated paid
 * preparer, the fact Form 540 reads (facts/kinds/returnPreparer.ts); blank on
 * a self-prepared form.
 */
const dateSigned = (): undefined => undefined;

const filedAlone = (info: Form3805pFilingInfo) =>
  info.mustFile?.["form-540"]?.value !== true && info.mustFile?.["form-540nr"]?.value !== true;

const preparerFiledAlone = (info: Form3805pFilingInfo) =>
  filedAlone(info) ? info.paidPreparer : undefined;

const isDigit = (character: string) => character >= "0" && character <= "9";
const digits = (value: string | undefined) => value?.split("").filter(isDigit).join("");

const preparerPtin = (_: unknown, info: Form3805pFilingInfo) => preparerFiledAlone(info)?.ptin;

const preparerFirmNameAndAddress = (_: unknown, info: Form3805pFilingInfo) => {
  const preparer = preparerFiledAlone(info);
  if (preparer === undefined) return undefined;
  const firm = preparer.firmName ?? preparer.name;
  return preparer.firmAddress === undefined ? firm : `${firm}, ${preparer.firmAddress}`;
};

const preparerFirmEin = (_: unknown, info: Form3805pFilingInfo) =>
  digits(preparerFiledAlone(info)?.firmEin);

export const partIIBindings: Bindings = {
  "0.part2.line_5_education_able_distributions_in_income": lineFromSchedule,
  // Line 6: "the total amount that is not subject to additional tax" (::b01), from line 5's amounts.
  "0.part2.line_6_distributions_not_subject_to_tax": lineFromSchedule,
  "0.part2.line_7_amount_subject_to_additional_tax": (form, info) => {
    const gap = partIIGap(info);
    if (gap) return gap;
    const line5 = form["0.part2.line_5_education_able_distributions_in_income"];
    return line5 === undefined
      ? undefined
      : partIILine7(line5, form["0.part2.line_6_distributions_not_subject_to_tax"]);
  },
  "0.part2.line_8_education_able_tax_due": (form, info) => {
    const gap = partIIGap(info);
    if (gap) return gap;
    const line7 = form["0.part2.line_7_amount_subject_to_additional_tax"];
    return line7 === undefined ? undefined : partIILine8(line7);
  },
  "0.signing.date_signed": dateSigned,
  "0.signing.preparer_ptin": preparerPtin,
  "0.signing.preparer_firm_name_and_address": preparerFirmNameAndAddress,
  "0.signing.preparer_firm_ein": preparerFirmEin,
};
