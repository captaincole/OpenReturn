import {
  CA_EDUCATION_ABLE_DISTRIBUTION_KEYS,
  parseRetirementDistributionFact,
  readRothIraFact,
  readTraditionalIraFact,
  RETURN_PREPARER_KEY,
  type RetirementDistributionFactValue,
  type ReturnPreparerFactValue,
} from "../../../facts/index.js";
import type { TaxFactRow } from "../../../facts/rows.js";
import { traditionalTaxable } from "../../../federal/1040/resolveInfo.js";
import { rowTaxable } from "../../../federal/1040/rowTaxable.js";
import {
  line16Of,
  NONQUALIFIED_ROTH_CODES,
  partIIIFigures,
} from "../../../federal/8606/partIII.js";
import { form8606Filers } from "../../../federal/8606/resolveInfo.js";
import { resolve8853Info } from "../../../federal/8853/resolveInfo.js";
import { form8853Reaches } from "../../../federal/8853/results.js";
import { atLeast, sum } from "../../../money.js";
import {
  factsInCategory,
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { californiaExclusion } from "./exceptions.js";
import type { EarlyDistributionOwner, Form3805pFilingInfo } from "./filingInfo.js";
import { educationAbleOwners } from "./partII.js";

/*
 * ca-3805p-inst-2025::sec::b-who-must-file::b01 and ::b02: file when an early
 * taxable distribution from a qualified plan shows a box 7 code other than 2, 3
 * or 4 (those codes claim an exception; a rollover, codes G and H, is not an early
 * distribution), and not when the taxable part was all rolled over within 60
 * days. Code 1 is "early distribution, no known exception" (with a second
 * letter too: 1B, 1D, 1L…); S is a SIMPLE IRA in its first two years. Code J
 * (early Roth IRA) takes line 1 from Form 8606 line 19
 * (::sec::line-1-early-distributions-included-in-income::b05); rothEarlyAmount
 * says how much of it counts.
 */
const EARLY_NO_EXCEPTION_CODES = ["1", "S", "J"];
const ROTH_IRA_EARLY_CODE = "J";
const SIMPLE_IRA_CODE = "S";

interface EarlyRow {
  key: string;
  owner: EarlyDistributionOwner;
  distribution: RetirementDistributionFactValue;
}

const ownerOf = (distribution: RetirementDistributionFactValue): EarlyDistributionOwner =>
  distribution.owner ?? "taxpayer";

function parsedDistributions(distributions: TaxFactRow[]): RetirementDistributionFactValue[] {
  return distributions
    .map((fact) => parseRetirementDistributionFact(fact)?.distribution)
    .filter((row): row is RetirementDistributionFactValue => row !== undefined);
}

function earlyRows(distributions: TaxFactRow[]): EarlyRow[] {
  const rows: EarlyRow[] = [];
  for (const fact of distributions) {
    const parsed = parseRetirementDistributionFact(fact);
    if (!parsed) continue;
    const { box7 } = parsed.distribution;
    if (!EARLY_NO_EXCEPTION_CODES.some((code) => box7.includes(code))) continue;
    rows.push({
      key: fact.key,
      owner: ownerOf(parsed.distribution),
      distribution: parsed.distribution,
    });
  }
  return rows;
}

/*
 * Line 1 is the amount included in income (::sec::line-1-early-distributions-included-in-income::b01),
 * the 1040's rule. A pension or plan row takes its taxable amount. IRA rows
 * follow 1040 line 4b: an indirect rollover (the traditional IRA fact's
 * `rolledOver`) comes off their taxable total, and a Form 8606 Part I filer
 * recovers basis on that form, which the engine leaves to the 1040: blank here.
 * When the person also has IRA rows that are not early, the rollover cannot be
 * split between them: blank. Blank, too, while any row's taxable amount is
 * undetermined (box 2a blank, "taxable amount not determined"), as on the 1040.
 */
function amountIncludedInIncome(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  rows: EarlyRow[],
  allIraRowsOfOwner: RetirementDistributionFactValue[],
  allRothRowsOfOwner: RetirementDistributionFactValue[],
): number | undefined {
  const roth = rows.filter((row) => row.distribution.box7.includes(ROTH_IRA_EARLY_CODE));
  const rothAmount = roth.length === 0 ? 0 : rothEarlyAmount(inputs, owner, allRothRowsOfOwner);
  if (rothAmount === undefined) return undefined;
  const plan = rows
    .filter((row) => !row.distribution.box7.includes(ROTH_IRA_EARLY_CODE))
    .filter((row) => !row.distribution.box7IraSepSimple)
    .map((row) => rowTaxable(row.distribution));
  if (plan.includes(undefined)) return undefined;
  const iraRows = rows.filter(
    (row) =>
      row.distribution.box7IraSepSimple && !row.distribution.box7.includes(ROTH_IRA_EARLY_CODE),
  );
  if (iraRows.length === 0) return sum(...plan, rothAmount);
  if (form8606Filers(inputs).some((holder) => holder.owner === owner && holder.partI)) {
    return undefined;
  }
  if (allIraRowsOfOwner.length !== iraRows.length) return undefined;
  const rolledOver = readTraditionalIraFact(inputs.factByKey, owner)?.rolledOver ?? 0;
  const ira = traditionalTaxable(
    iraRows.map((row) => row.distribution),
    rolledOver,
  );
  return ira === undefined ? undefined : sum(...plan, ira, rothAmount);
}

/*
 * MANUAL EDIT: an early Roth IRA distribution (code J). Line 1 takes Form 8606
 * line 19 allocated in order: first to line 20 and to the basis in regular
 * contributions (line 22), which are not subject to the tax, then to amounts
 * that are (::line-1-early-distributions-included-in-income::b06–b07). When line 23
 * is 0, all of line 19 went to line 20 and line 22, so line 1 takes nothing.
 * With no conversion or rollover basis (line 24 is 0) the rest is earnings,
 * Form 8606 line 25c. Otherwise the allocation needs earlier years' Pub. 1005
 * worksheets, which no fact gives: undefined. Line 19 counts every code J and
 * T row of the person.
 */
function rothEarlyAmount(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  rothRows: RetirementDistributionFactValue[],
): number | undefined {
  const answers = readRothIraFact(inputs.factByKey, owner);
  if (!answers) return undefined;
  // Line 24 adds this year's Form 8606 line 16 (irs-8606-inst-2025::sec::line-24::b01).
  const converted = line16Of(readTraditionalIraFact(inputs.factByKey, owner));
  const figures = partIIIFigures(rothRows, answers, undefined, converted);
  if (figures.line23 === 0) return 0;
  return figures.line24 === 0 ? figures.line25c : undefined;
}

/* Who files (ca-3805p-inst-2025::sec::b-who-must-file::b01): one fallback for each part. */
function mustFileFallbacks(
  inputs: ResolverInputs,
  rows: EarlyRow[],
  amount: number | undefined,
  educationOwners: EarlyDistributionOwner[],
): MustFileFallback[] {
  /* The form goes with a California return: none on a federal-only return (as FTB 3532). */
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  return [
    {
      rule: `fallback: Form 540 files (${files540}), ${rows.length} early distribution(s) with no exception code, $${amount ?? "?"} included in income`,
      /* A full rollover leaves nothing in income: no form (::b02). Unknown amounts keep the form, and wait. */
      value: files540 && rows.length > 0 && (amount === undefined || amount > 0),
      triggeredByFactKeys: rows.map((row) => row.key),
      triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
    },
    {
      /* Part III: a taxable Archer MSA distribution or a Medicare Advantage MSA tax on Form 8853 (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b01). */
      rule: "fallback: Form 8853 line 8 or line 13b, with Form 540",
      value:
        files540 &&
        form8853Reaches(resolve8853Info(inputs), [
          "0.line.8_taxable_archer_msa_distributions",
          "0.line.13b_additional_50_tax",
        ]),
    },
    {
      /*
       * Part II: "Received and owe tax on distributions from Coverdell ... QTPs,
       * or ABLE accounts in excess of amounts spent" (::b01). The form files so
       * that its Part II gap shows (partII.ts).
       */
      rule: `fallback: Form 540 files (${files540}), an amount from a Coverdell ESA, QTP or ABLE account stated in California income (${educationOwners.join(", ") || "none"})`,
      value: files540 && educationOwners.length > 0,
      triggeredByFactKeys: educationOwners.map((each) => CA_EDUCATION_ABLE_DISTRIBUTION_KEYS[each]),
      triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
    },
  ];
}

/*
 * MANUAL EDIT: the form is per person (ca-3805p-inst-2025::sec::b-who-must-file::b03,
 * "Each spouse/RDP must complete a separate form FTB 3805P"). When both spouses
 * took an early distribution two forms are needed, which the engine does not
 * model: the amounts stay blank, so Form 540 line 64 waits instead of carrying
 * one combined, nameless form.
 */
export function resolve3805pInfo(inputs: ResolverInputs): Form3805pFilingInfo {
  const distributions = factsInCategory(inputs, "retirement") as TaxFactRow[];
  const rows = earlyRows(distributions);
  const owners = [...new Set(rows.map((row) => row.owner))];
  const owner = owners.length === 1 ? owners[0] : undefined;
  const allIraRowsOfOwner = parsedDistributions(distributions).filter(
    (row) => row.box7IraSepSimple && ownerOf(row) === owner,
  );
  const amount =
    owner === undefined
      ? undefined
      : amountIncludedInIncome(
          inputs,
          owner,
          rows,
          allIraRowsOfOwner,
          parsedDistributions(distributions).filter(
            (row) =>
              ownerOf(row) === owner &&
              NONQUALIFIED_ROTH_CODES.some((code) => row.box7.includes(code)),
          ),
        );
  const simpleIraAmount = rows
    .filter((row) => row.distribution.box7.includes(SIMPLE_IRA_CODE))
    .map((row) => rowTaxable(row.distribution));
  const { exclusion, invalidExceptionKeys } = californiaExclusion(inputs, owner);
  const simpleIraExcluded = exclusion.status === "excluded" ? exclusion.simpleIraExcluded : 0;
  const educationOwners = educationAbleOwners(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3805p",
    fallbacks: mustFileFallbacks(inputs, rows, amount, educationOwners),
  });
  return {
    mustFile: { "form-3805p": resolution },
    /* A stated exception Cade must ask again (unreadable, or not for this kind of plan). */
    missingInputs: {
      "form-3805p": missingInputs(
        Object.fromEntries(invalidExceptionKeys.map((key) => [key, undefined])),
      ),
    },
    earlyDistributionsInIncome: amount,
    simpleIraEarlyDistributions:
      amount === undefined || simpleIraAmount.includes(undefined)
        ? undefined
        : atLeast(0, Math.min(amount, sum(...simpleIraAmount)) - simpleIraExcluded),
    earlyDistributionExclusion: exclusion,
    earlyDistributionOwner: owner,
    educationAbleOwners: educationOwners,
    paidPreparer: paidPreparer(inputs),
  };
}

/* The stated paid preparer; undefined on a self-prepared return. */
function paidPreparer(inputs: ResolverInputs): ReturnPreparerFactValue | undefined {
  const value = inputs.factByKey.get(RETURN_PREPARER_KEY);
  return typeof value === "object" && value !== null
    ? (value as ReturnPreparerFactValue)
    : undefined;
}
