/*
 * FTB 3805P Part III: the California additional tax on Archer MSA and Medicare
 * Advantage MSA distributions, from federal Form 8853
 * (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b01–b03).
 */

import type { FormSpec } from "../../../defineForm.js";
import type { Form8853FilingInfo } from "../../../federal/8853/filingInfo.js";
import { files8853, form8853Reaches, form8853Total } from "../../../federal/8853/results.js";
import type { Form8853 } from "../../../federal/8853/types.js";
import { sumWhenAllKnown, type LineAmount } from "../../../lineAmount.js";
import { roundDollars } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3805pFilingInfo } from "./filingInfo.js";
import type { Form3805p } from "./types.js";

/* Line 10b: "multiply line 9 by 12.5% (.125)" (the form); California's rate, not the federal 20% (::b01). */
export const CA_MSA_ADDITIONAL_TAX_RATE = 0.125;

const TWO_PEOPLE =
  "More than one person on the return has an MSA or an early distribution: each spouse/RDP completes a separate FTB 3805P (ca-3805p-inst-2025::sec::b-who-must-file::b03), and the engine prints one.";
/*
 * R&TC 17215.1: "Section 220(f)(5) of the Internal Revenue Code, relating to
 * rollover contributions, shall not apply", so every Archer MSA rollover is in
 * California income and on line 9 (::b01). Federal Form 8853 line 6b holds the
 * rollovers and the excess contributions withdrawn by the due date together,
 * and no fact splits them.
 */
const ROLLOVER =
  'Form 8853 line 6b holds a rollover, which California taxes: "If you have an amount on federal Form 8853, line 6b due to an MSA rollover to an HSA, then you must include this amount in line 9" (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b01; R&TC 17215.1). Line 6b also holds excess contributions withdrawn, and no fact splits the two, so line 9 is not known.';

type Info = Form3805pFilingInfo & Form8853FilingInfo;
type Bindings = FormSpec<Form3805p, Form3805pFilingInfo>["bindings"];

const LINE_8: keyof Form8853 = "0.line.8_taxable_archer_msa_distributions";
const LINE_13B: keyof Form8853 = "0.line.13b_additional_50_tax";

/* The one person Part III is for, or the reason the engine cannot print it. */
export function msaOwner(info: Info): "taxpayer" | "spouse" | Unsupported | undefined {
  if (!files8853(info)) return undefined;
  const holders = info.form8853MsaHolders ?? [];
  if (holders.length > 1) return unsupported(TWO_PEOPLE);
  const early = info.earlyDistributionOwners ?? [];
  if (holders.length === 1 && early.some((person) => person !== holders[0]))
    return unsupported(TWO_PEOPLE);
  return holders[0];
}

const above0 = (value: number | Unsupported | undefined) =>
  typeof value === "number" && value <= 0 ? undefined : value;

/*
 * Line 9: federal Form 8853 line 8 when there is no difference (::b02). Blank
 * when Form 8853 does not file: no 1099-SA reports an MSA distribution, so
 * "Complete this part if you reported a taxable distribution from an MSA on
 * federal Form 8853" (ca-3805p-face-2025::sec::face-part-iii::b01) does not apply.
 */
function line9(info: Info): number | Unsupported | undefined {
  if (!files8853(info)) return undefined;
  const owner = msaOwner(info);
  if (typeof owner === "object") return owner;
  if ((info.form8853Lines?.["0.line.6b_rollovers_excess_withdrawn"] ?? 0) !== 0)
    return unsupported(ROLLOVER);
  return above0(form8853Total(info, [LINE_8]));
}

/* Line 10b: 12.5% of the part of line 9 that meets no exception (the form; ::b02). */
function line10b(info: Info): number | Unsupported | undefined {
  const nine = line9(info);
  if (typeof nine !== "number") return nine;
  const subject = info.form8853ArcherSubjectToTax;
  return subject === undefined ? undefined : roundDollars(subject * CA_MSA_ADDITIONAL_TAX_RATE);
}

/* Line 11: "Enter the amount from federal Form 8853, line 13b" (::b03). */
function line11(info: Info): number | Unsupported | undefined {
  if (!files8853(info)) return undefined;
  const owner = msaOwner(info);
  if (typeof owner === "object") return owner;
  return above0(form8853Total(info, [LINE_13B]));
}

/* A Part III line as a part of Form 540 line 63: a blank line is 0 unless Form 8853 still waits for it. */
const asPart = (info: Info, line: number | Unsupported | undefined, source: keyof Form8853) =>
  line === undefined && !form8853Reaches(info, [source]) ? 0 : line;

/* Part III's tax for Form 540 line 63: lines 10b and 11 (sumWhenAllKnown). */
export function partIIITax(info: Form3805pFilingInfo): LineAmount {
  const msa = info as Info;
  if (!files8853(msa)) return 0;
  const tenB = line9(msa) === undefined ? asPart(msa, undefined, LINE_8) : line10b(msa);
  return sumWhenAllKnown(tenB, asPart(msa, line11(msa), LINE_13B));
}

export const partIIIBindings: Bindings = {
  "0.part3.line_9_taxable_archer_msa_distribution": (_, info) => line9(info),
  // Line 10a: checked when the federal line 9a is (::b02): the federal exceptions apply.
  "0.part3.line_10a_archer_msa_tax_exception": (_, info) => {
    const nine = line9(info);
    if (typeof nine !== "number") return nine;
    return (info as Info).form8853Lines?.["0.line.9a_exception_additional_20_tax"] as
      boolean | undefined;
  },
  "0.part3.line_10b_archer_msa_tax_due": (_, info) => line10b(info),
  "0.part3.line_11_medicare_advantage_msa_tax_due": (_, info) => line11(info),
};
