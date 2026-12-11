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
const ROLLOVER_EXCEPTION =
  "The Archer MSA rollover that California taxes (msaRollover.ts) may meet the federal exception for age 65 for part of the year only (the account holder turned 65 in 2025, or the distributions fall both ways), and no answer states the excepted part of the rollover, so line 10b is not known.";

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
 * Line 9: federal Form 8853 line 8, plus the Archer MSA rollover that
 * California taxes: "If a difference exists, enter the taxable amount of MSA
 * distributions that was included on Schedule CA (540), Part I, Section B,
 * line 8e, column A plus column C" (::b02; msaRollover.ts). Blank when Form
 * 8853 does not file: no 1099-SA reports an MSA distribution, so "Complete
 * this part if you reported a taxable distribution from an MSA on federal
 * Form 8853" (ca-3805p-face-2025::sec::face-part-iii::b01) does not apply.
 */
function line9(info: Info): number | Unsupported | undefined {
  if (!files8853(info)) return undefined;
  const owner = msaOwner(info);
  if (typeof owner === "object") return owner;
  const line8 = form8853Total(info, [LINE_8]);
  const rollover = info.msaRollover;
  if (rollover === undefined) return above0(line8);
  if (rollover.amount === undefined || line8 === undefined) return undefined;
  return typeof line8 === "number" ? above0(line8 + rollover.amount) : line8;
}

/* The rollover's part of line 9 that meets no exception; 0 with none. */
function rolloverSubject(info: Info): number | Unsupported | undefined {
  const rollover = info.msaRollover;
  const amount = rollover?.amount ?? 0;
  if (rollover === undefined || amount <= 0) return 0;
  if (rollover.exception.rule === "all") return 0;
  if (rollover.exception.rule === "none") return amount;
  return rollover.exception.rule === "waits" ? undefined : unsupported(ROLLOVER_EXCEPTION);
}

/* Line 10b: 12.5% of the part of line 9 that meets no exception (the form; ::b02). */
function line10b(info: Info): number | Unsupported | undefined {
  const nine = line9(info);
  if (typeof nine !== "number") return nine;
  const rolled = rolloverSubject(info);
  if (typeof rolled !== "number") return rolled;
  const line8 = form8853Total(info, [LINE_8]);
  const federal = line8 === 0 ? 0 : info.form8853ArcherSubjectToTax;
  if (federal === undefined) return undefined;
  return roundDollars((federal + rolled) * CA_MSA_ADDITIONAL_TAX_RATE);
}

/* The rollover's amount is not stated yet: line 9 waits for it, never 0. */
const rolloverWaits = (info: Info) =>
  info.msaRollover !== undefined && info.msaRollover.amount === undefined;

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
  const blank = line9(msa) === undefined && !rolloverWaits(msa);
  const tenB = blank ? asPart(msa, undefined, LINE_8) : line10b(msa);
  return sumWhenAllKnown(tenB, asPart(msa, line11(msa), LINE_13B));
}

export const partIIIBindings: Bindings = {
  "0.part3.line_9_taxable_archer_msa_distribution": (_, info) => line9(info),
  // Line 10a: checked when the federal line 9a is (::b02): the federal exceptions apply.
  "0.part3.line_10a_archer_msa_tax_exception": (_, info) => {
    const nine = line9(info);
    if (typeof nine !== "number") return nine;
    const msa = info as Info;
    // The rollover's distributions meet the same federal exception (msaRollover.ts).
    const rolloverExcepted =
      (msa.msaRollover?.amount ?? 0) > 0 && msa.msaRollover?.exception.rule === "all";
    if (rolloverExcepted) return true;
    return msa.form8853Lines?.["0.line.9a_exception_additional_20_tax"] as boolean | undefined;
  },
  "0.part3.line_10b_archer_msa_tax_due": (_, info) => line10b(info),
  "0.part3.line_11_medicare_advantage_msa_tax_due": (_, info) => line11(info),
};
