/*
 * Form 1040 lines 1h, 4a–4c and 5a–5c from the 1099-R facts: which line each
 * distribution goes on, and its taxable amount. Block ids are in
 * irs-1040-inst-2025::sec:: unless named.
 */

import {
  hasDistributionCode,
  isCorrectiveDistribution,
  isRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
  readRothContributionFor2020OrEarlier,
  readRothIraFact,
  readTraditionalIraFact,
  ROTH_IRA_CODES,
  type IraOwner,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";
import { pensionRowsAfterForm4972 } from "../4972/line5.js";
import { line4bOfFilers } from "../8606/lines.js";
import { line16Of, NONQUALIFIED_ROTH_CODES, partIIIFigures, partIIIRows } from "../8606/partIII.js";
import { form8606Filers } from "../8606/resolveInfo.js";
import {
  disabilityAnswersComplete,
  disabilityPensions,
  disabilityWages,
} from "./disabilityPensions.js";
import type { Form1040FilingInfo, IraLine } from "./filingInfo.js";
import { line1hDeferrals, line1hGap } from "./line1hGaps.js";
import { pensionLine } from "./pensionRows.js";
import { rowTaxable } from "./rowTaxable.js";

const OWNERS: IraOwner[] = ["taxpayer", "spouse"];
const ROLLOVER_CODES = ["G", "H"];
/* Form 1099-R box 7 code Y: a qualified charitable distribution (irs-1099r-inst-2025::sec::what-s-new::b01). */
const QCD_CODE = "Y";
/*
 * IRA recharacterizations: code N for a 2025 contribution recharacterized in
 * 2025, code R for a 2024 contribution recharacterized in 2025; the payer
 * does not check the IRA/SEP/SIMPLE box for them and enters 0 in box 2a
 * (irs-1099r-inst-2025::sec::box-7-distribution-code-s::b01,
 * ::a-b-d-k-l-m-or-y::b05, ::explanation-to-recipients-before-eligible::b05).
 */
const RECHARACTERIZED_THIS_YEAR = "N";
const RECHARACTERIZED_FOR_EARLIER_YEAR = "R";

/* A Roth IRA is an IRA (1040 inst., lines 4a/4b), so ROTH_IRA_CODES rows go on line 4. */
const isRothIra = (row: RetirementDistributionFactValue) =>
  hasDistributionCode(row, ROTH_IRA_CODES);
const isRecharacterization = (row: RetirementDistributionFactValue) =>
  hasDistributionCode(row, [RECHARACTERIZED_THIS_YEAR, RECHARACTERIZED_FOR_EARLIER_YEAR]);
const ownerOf = (row: RetirementDistributionFactValue): IraOwner => row.owner ?? "taxpayer";

export function retirementRows(inputs: ResolverInputs): RetirementDistributionFactValue[] {
  return factsInCategory(inputs, "retirement")
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as RetirementDistributionFactValue);
}

/*
 * A traditional IRA row's taxable amount. "If the distribution from your IRA
 * is fully taxable, enter the total distribution on line 4b"
 * (lines-4a-and-4b::b02): box 2a when shown, else box 1, also when box 2b says
 * the taxable amount is not determined. The exceptions that make part of it
 * not taxable are figured apart: a rollover here, Form 8606 for basis, a QCD.
 * A 2025 recharacterization (code N) goes on line 4a only: "include the
 * amount transferred ... on 2025 Form 1040 ... line 4a"
 * (irs-8606-inst-2025::sec::part-i::b01, ::b03), so nothing on line 4b.
 */
const iraRowTaxable = (row: RetirementDistributionFactValue): number =>
  hasDistributionCode(row, [RECHARACTERIZED_THIS_YEAR]) ? 0 : (rowTaxable(row) ?? row.box1);

/*
 * Exception 1: the part rolled over is not taxable. A code G row already shows
 * 0 in box 2a (1099-R inst.), so only the rollover beyond its box 1 comes off
 * the other rows. `rolledOver` counts direct rollovers, as Form 8606 line 7 does.
 */
export function traditionalTaxable(
  rows: RetirementDistributionFactValue[],
  rolledOver: number,
): number {
  const isDirect = (row: RetirementDistributionFactValue) => row.box7.includes("G");
  const direct = rows.filter(isDirect);
  const others = rows.filter((row) => !isDirect(row));
  const indirect = atLeast(0, rolledOver - sum(...direct.map((row) => row.box1)));
  return (
    sum(...direct.map(iraRowTaxable)) + atLeast(0, sum(...others.map(iraRowTaxable)) - indirect)
  );
}

/*
 * A person's Roth IRA rows. Code Q is not taxable. Code T is not taxable
 * either when the person made a Roth IRA contribution for 2020 or earlier:
 * "If either (a) or (b) below applies, enter -0- on line 4b; you don't have
 * to see Form 8606" (attach-form-s-1099-r-to::b02); the answer is asked. Codes
 * J, and T without that contribution, take Form 8606 line 25c (Part III,
 * partIII.ts), once for all of them, when the Roth IRA answers are there.
 */
function rothTaxable(
  inputs: ResolverInputs,
  owner: IraOwner,
  rows: RetirementDistributionFactValue[],
): Array<number | undefined> {
  const by2020 = readRothContributionFor2020OrEarlier(inputs.factByKey, owner);
  const qualified = rows.filter((row) => !hasDistributionCode(row, NONQUALIFIED_ROTH_CODES));
  const codeT = rows.filter((row) => hasDistributionCode(row, ["T"]));
  const partIII = partIIIRows(rows, inputs.factByKey);
  // A qualified code T row (isQualifiedCodeT) adds 0; while the answer is missing, line 4b waits.
  const fromRows = [
    ...qualified.map(rowTaxable),
    ...(codeT.length > 0 && by2020 === undefined ? [undefined] : []),
  ];
  if (partIII.length === 0) return fromRows;
  const answers = readRothIraFact(inputs.factByKey, owner);
  const converted = line16Of(readTraditionalIraFact(inputs.factByKey, owner));
  const line25c = answers
    ? partIIIFigures(partIII, answers, undefined, converted).line25c
    : undefined;
  return [...fromRows, line25c];
}

/* The people with a code T Roth IRA distribution: asked about a contribution for 2020 or earlier. */
function rothQuestions(inputs: ResolverInputs, rows: RetirementDistributionFactValue[]) {
  const owners = OWNERS.filter((owner) =>
    rows.some((row) => ownerOf(row) === owner && hasDistributionCode(row, ["T"])),
  );
  return Object.fromEntries(
    owners.map((owner) => [
      makeRothContributionFor2020OrEarlierKey(owner),
      readRothContributionFor2020OrEarlier(inputs.factByKey, owner),
    ]),
  );
}

/*
 * Exception 2: a person who files Form 8606 takes the taxable part from it
 * (the line 4b binding): line 18 for a Roth conversion, and line 15c for the
 * other distributions when Part I applies. Without Part I there is no basis
 * to share out, so those distributions stay taxable as the 1099-Rs show.
 */
function iraLine(inputs: ResolverInputs, rows: RetirementDistributionFactValue[]): IraLine {
  const filers = form8606Filers(inputs);
  const filerOf = (owner: IraOwner) => filers.find((holder) => holder.owner === owner);
  const ownerTaxable = (owner: IraOwner): number | undefined => {
    const own = rows.filter((row) => ownerOf(row) === owner);
    const roth = rothTaxable(inputs, owner, own.filter(isRothIra));
    const ira = readTraditionalIraFact(inputs.factByKey, owner);
    const filer = filerOf(owner);
    // A conversion is taken off the rows here, because line 18 gives its taxable part.
    const notOnRows = (ira?.rolledOver ?? 0) + (filer ? (ira?.convertedToRoth ?? 0) : 0);
    const traditional = filer?.partI
      ? 0
      : traditionalTaxable(
          own.filter((row) => !isRothIra(row)),
          notOnRows,
        );
    if (roth.includes(undefined)) return undefined;
    return sum(...roth, traditional);
  };
  const perOwner = OWNERS.map(ownerTaxable);
  return {
    gross: sum(...rows.map((distribution) => distribution.box1)),
    taxable: perOwner.includes(undefined) ? undefined : sum(...perOwner),
    rollover:
      rows.some((distribution) => hasDistributionCode(distribution, ROLLOVER_CODES)) ||
      OWNERS.some(
        (owner) => (readTraditionalIraFact(inputs.factByKey, owner)?.rolledOver ?? 0) > 0,
      ),
    form8606Filers: filers.length,
    // Part I without a distribution or a conversion leaves line 15c blank and adds nothing.
    form8606PartI:
      filers.length === 1 &&
      filers[0].partI &&
      (filers[0].line7 > 0 || (filers[0].ira?.convertedToRoth ?? 0) > 0),
    form8606Line1Gap: filers.length === 1 ? filers[0].line1Gap : undefined,
    form8606BothFilers: filers.length > 1 ? line4bOfFilers(filers) : undefined,
    qcdRowsOffForm8606: qcdRowsOffForm8606(rows, filers),
  };
}

/*
 * Form 8606 line 7 leaves out a QCD (irs-8606-inst-2025::sec::line-7::b01): it
 * keeps every code Y row with the IRA box checked off the line
 * (8606/resolveInfo.ts). For each Part I filer, the box 1 total of those rows,
 * so line 4b does not take the QCD off line 15c a second time (incomeAnswers.ts).
 */
function qcdRowsOffForm8606(
  rows: RetirementDistributionFactValue[],
  filers: ReturnType<typeof form8606Filers>,
): IraLine["qcdRowsOffForm8606"] {
  const partIOwners = filers.filter((holder) => holder.partI).map((holder) => holder.owner);
  if (partIOwners.length === 0) return undefined;
  const grossOf = (owner: IraOwner) =>
    sum(
      ...rows
        .filter(
          (row) =>
            ownerOf(row) === owner &&
            row.box7IraSepSimple &&
            hasDistributionCode(row, [QCD_CODE]) &&
            !isRothIra(row),
        )
        .map((row) => row.box1),
    );
  return Object.fromEntries(partIOwners.map((owner) => [owner, grossOf(owner)]));
}

export interface RetirementSlots {
  slots: Form1040FilingInfo;
  /* The answers lines 4b and 5b wait for, for the form's missing inputs. */
  questions: Record<string, unknown>;
}

/*
 * A disability pension before the minimum retirement age goes on line 1h, not
 * line 5 (disabilityPensions.ts), and so does a corrective distribution
 * (isCorrectiveDistribution). While a pension's answer is missing, lines 1h and
 * 5a–5b wait. A Form 4972 takes its rows off line 5, or leaves their ordinary
 * income part (federal/4972/line5.ts). An IRA recharacterization (code N or R)
 * is an IRA row, though its IRA box is not checked; one for an earlier year
 * (code R) is reported "only in the attached statement, and not on your 2025
 * or 2026 tax return" (irs-8606-inst-2025::sec::part-i::b01), so on no line.
 */
export function resolveRetirementSlots(inputs: ResolverInputs): RetirementSlots {
  const rows = retirementRows(inputs).filter(
    (row) => !hasDistributionCode(row, [RECHARACTERIZED_FOR_EARLIER_YEAR]),
  );
  const isIra = (distribution: RetirementDistributionFactValue) =>
    distribution.box7IraSepSimple || isRothIra(distribution) || isRecharacterization(distribution);
  const iraRows = rows.filter(isIra);
  const disability = disabilityPensions(inputs);
  const onLine1h = new Set(
    disability
      .filter((pension) => pension.beforeMinimumRetirementAge === true)
      .map((pension) => pension.distribution),
  );
  const corrective = rows.filter(isCorrectiveDistribution);
  const afterForm4972 = pensionRowsAfterForm4972(
    inputs,
    rows.filter((row) => !isIra(row) && !onLine1h.has(row) && !isCorrectiveDistribution(row)),
  );
  const answered = disabilityAnswersComplete(disability);
  const disabilityPensionWages = onLine1h.size === 0 ? undefined : disabilityWages(disability);
  const correctiveTaxable = corrective.map(rowTaxable);
  const pensions = pensionLine(inputs, afterForm4972.rows);
  // MANUAL EDIT: line 1h's excess elective deferrals (excessDeferrals.ts).
  const deferrals = line1hDeferrals(inputs, corrective.length);
  return {
    slots: {
      iraDistributions: iraRows.length === 0 ? undefined : iraLine(inputs, iraRows),
      disabilityPensionWages,
      correctiveDistributionWages:
        corrective.length === 0 || correctiveTaxable.includes(undefined)
          ? undefined
          : sum(...correctiveTaxable),
      line1hWaits:
        !answered ||
        (onLine1h.size > 0 && disabilityPensionWages === undefined) ||
        correctiveTaxable.includes(undefined) ||
        deferrals.waits,
      excessDeferralWages: deferrals.wages,
      line1hGap: line1hGap(inputs) ?? deferrals.gap,
      pensionDistributionsGap: afterForm4972.gap,
      pensionDistributions:
        afterForm4972.rows.length === 0 || !answered ? undefined : pensions.line,
    },
    questions: {
      ...rothQuestions(inputs, iraRows),
      ...pensions.questions,
      ...deferrals.questions,
    },
  };
}
