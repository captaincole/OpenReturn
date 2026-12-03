import {
  SELF_EMPLOYMENT_TAX_KEYS,
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  isW2FactKey,
  ownerOf,
  readSelfEmploymentTaxAnswers,
  type BusinessFactValue,
  type SelfEmploymentTaxAnswers,
  type W2FactValue,
} from "../../facts/index.js";
import { sum, sumOrBlank } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import {
  netProfit,
  grossIncome as scheduleCGrossIncome,
  tentativeProfit,
} from "../schedule-c/lines.js";
import { scheduleCOpen } from "../schedule-c/resolveInfo.js";
import { grossIncome as farmGrossIncome, grossIncomeWaits } from "../schedule-f/income.js";
import { scheduleFOpen } from "../schedule-f/resolveInfo.js";
import { farmsTotal } from "../schedule-f/totals.js";
import type { ScheduleSEFilingInfo } from "./filingInfo.js";
import { CHURCH_EMPLOYEE_INCOME_THRESHOLD, MIN_NET_EARNINGS, netEarnings } from "./lines.js";
import {
  NO_COST_OF_GOODS_SOLD,
  anyOptionalMethodApplied,
  optionalMethodWaits,
  optionalMethods,
  type NonfarmAmounts,
} from "./optionalMethods.js";
import { filesScheduleSE, partILines } from "./partI.js";
import { spouseSelfEmployment } from "./spouse.js";

type Business = { key: string; value: BusinessFactValue };

/*
 * irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01: line 4c of $400 or
 * more, or church employee income of $108.28 or more. Schedule C (line 2) and
 * Schedule F (line 1a, with line 1b) feed line 3; the optional methods (Part II)
 * feed line 4b; partnership earnings have no facts yet. A Schedule C business
 * that Form 4361 exempts stays off line 2.
 * One Schedule SE per person; a spouse's Schedule SE on a joint return is not
 * modeled, so a spouse-owned business on a joint return leaves the question open,
 * and a spouse with $400 of net earnings is a gap on the lines that add both
 * spouses' tax (spouse.ts).
 */
export function resolveScheduleSEInfo(inputs: ResolverInputs): ScheduleSEFilingInfo {
  const parts = selfEmploymentParts(inputs);
  const { own, answers, scheduleCNetProfit, line2, farm, methods, lines, regularKnown } = parts;
  const { decided, files } = mustFileAnswer(inputs, parts);
  const wages = taxpayerSocialSecurityWages(inputs);
  return {
    mustFile: {
      /*
       * A blank line 31 leaves the question open, unless only losses are unknown; so does a
       * spouse's business on a joint return, a business fact that cannot be read, or an
       * open Schedule C (a 1099-K that names no business). Farms the same way: a waiting
       * or unhandled line 34, a spouse's farm on a joint return, or an open Schedule F.
       * An elected optional method waits for its answers. Church employee income of
       * $108.28 or more settles it alone.
       */
      "schedule-se": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_schedule_se",
        fallbacks: !decided
          ? []
          : [
              {
                rule: "fallback: Schedule SE line 4c (92.35% of Schedule C and Schedule F net profit, less line 1b, plus the optional methods of Part II) is $400 or more, church employee income is $108.28 or more, or lines 1a and 2 are $434 or more with an amount on line 1b",
                value: files,
                triggeredByFactKeys: [...own.map((business) => business.key), ...farm.keys],
              },
            ],
      }),
    },
    missingInputs: {
      "schedule-se": [
        ...missingInputs(Object.fromEntries(wages.unplacedW2Keys.map((key) => [key, undefined]))),
        ...missingAnswers(answers, own.length > 0, line2.amounts.any),
      ],
    },
    scheduleCNetProfit,
    scheduleCNetProfitWaits: own.length > 0 && scheduleCNetProfit === undefined,
    line2NetProfit: line2.amounts.profit,
    line2NetProfitWaits: line2.amounts.any && !line2.known,
    farmNetProfit: farm.profit,
    farmNetProfitGap: farm.gap,
    farmNetProfitWaits: farm.waits,
    crpPayments: farm.crp,
    churchEmployeeIncome: answers.churchEmployeeIncome,
    form4361Approved: answers.form4361Approved,
    scheduleSEOptionalMethods: methods,
    selfEmploymentLine3: regularKnown ? lines.line3 : undefined,
    // 0 when Part I stops at line 4c; undefined with no line 4c, as before church income and Part II.
    selfEmploymentLine6:
      regularKnown && lines.line4c !== undefined ? (lines.line6 ?? 0) : undefined,
    w2SocialSecurityWagesAndTips: wages.wages,
    spouseSelfEmployment: spouseSelfEmployment(inputs),
  };
}

/* The parts of Schedule SE from facts: the businesses, the farms, Part II and lines 1a to 6. */
function selfEmploymentParts(inputs: ResolverInputs) {
  // An unknown filing status may turn out joint, so a spouse's business counts until it is known.
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const { businesses, malformedKeys } = businessesOnReturn(inputs.facts, joint);
  const own = businesses.filter((business) => ownerOf(business.value) === "taxpayer");
  const onReturn = businesses.map((business) => business.value);
  const answers = readSelfEmploymentTaxAnswers(inputs.facts);
  const exempt = exemptBusinessKeys(answers);
  const profitOf = (business: Business) => netProfit(business.value, onReturn);
  const profits = own.map(profitOf);
  const allKnown = profits.every((profit) => profit !== undefined);
  const scheduleCNetProfit = own.length === 0 || !allKnown ? undefined : sum(...profits);
  const line2Businesses = own.filter((business) => !exempt.has(business.key));
  const line2 = line2Part(line2Businesses, profitOf);
  const farm = farmPart(inputs, joint);
  const methods = optionalMethods(answers, farm, line2.amounts);
  const lines = partILines({
    farmProfit: farm.profit,
    crp: farm.crp,
    any: { farm: farm.any, nonfarm: line2.amounts.any },
    nonfarmProfit: line2.amounts.profit,
    churchEmployeeIncome: answers.churchEmployeeIncome,
    methods,
  });
  const regularKnown = line2.known && farm.known && !optionalMethodWaits(methods);
  const ownKeys = own.map((business) => business.key);
  const exemptKnown = [...exempt].every((key) => ownKeys.includes(key));
  const businessesSettled =
    businesses.length === own.length && malformedKeys.length === 0 && exemptKnown;
  return {
    own,
    answers,
    scheduleCNetProfit,
    line2,
    farm,
    methods,
    lines,
    regularKnown,
    businessesSettled,
  };
}

type Parts = ReturnType<typeof selfEmploymentParts>;

/*
 * Who files, and whether the facts settle it. A blank line 31 leaves the
 * question open, unless only losses are unknown and the known profits stay
 * under $400; so does a spouse's business on a joint return, a business fact
 * that cannot be read, an exempt business that names no business, or an open
 * Schedule C or F. Church employee income of $108.28 or more settles it alone.
 * An elected method that waits for its answers files, so the form asks for
 * them (QUESTIONS.md).
 */
function mustFileAnswer(inputs: ResolverInputs, parts: Parts) {
  const { answers, line2, farm, methods, lines, regularKnown } = parts;
  /*
   * MANUAL EDIT: an approved Form 4029 ("In this case, don't file Schedule SE",
   * irs-1040sse-inst-2025::sec::members-of-certain-religious-sects::b01), or income
   * exempt under a social security agreement ("Don't complete Schedule SE",
   * ::u-s-citizens-or-resident-aliens-living-outside::b02): Schedule 2 line 4 checks a box instead.
   */
  if (answers.form4029Approved === true || answers.socialSecurityAgreementExempt === true) {
    return { decided: true, files: false };
  }
  const churchFiles = (answers.churchEmployeeIncome ?? 0) >= CHURCH_EMPLOYEE_INCOME_THRESHOLD;
  const electionWaits = optionalMethodWaits(methods);
  const files = churchFiles || electionWaits || (regularKnown && filesScheduleSE(lines));
  const onlyLossesOpen =
    line2.onlyLossesUnknown &&
    farm.known &&
    !anyOptionalMethodApplied(methods) &&
    netEarnings(line2.knownProfit + sum(farm.profit) - sum(farm.crp)) < MIN_NET_EARNINGS;
  const decided =
    churchFiles ||
    electionWaits ||
    (parts.businessesSettled &&
      !scheduleCOpen(inputs) &&
      farm.decided &&
      (regularKnown || onlyLossesOpen));
  return { decided, files };
}

/* The Schedule C businesses Form 4361 exempts; none without an approved Form 4361. */
function exemptBusinessKeys(answers: SelfEmploymentTaxAnswers): Set<string> {
  return new Set(answers.form4361Approved === true ? (answers.form4361ExemptBusinesses ?? []) : []);
}

/*
 * The answers Schedule SE waits for: the exempt businesses of an approved Form
 * 4361 when the taxpayer has a business, and the nonfarm optional method's two
 * answers about earlier years when that method is elected.
 */
function missingAnswers(
  answers: SelfEmploymentTaxAnswers,
  hasBusiness: boolean,
  nonfarm: boolean,
): string[] {
  const keys = SELF_EMPLOYMENT_TAX_KEYS;
  const exemptAsked = answers.form4361Approved === true && hasBusiness;
  const nonfarmAsked = answers.nonfarmOptionalMethod === true && nonfarm;
  return missingInputs({
    [keys.form4361ExemptBusinesses]: exemptAsked ? answers.form4361ExemptBusinesses : [],
    [keys.regularlySelfEmployed]: nonfarmAsked ? answers.regularlySelfEmployed : true,
    [keys.nonfarmOptionalPriorYears]: nonfarmAsked ? answers.nonfarmOptionalPriorYears : 0,
  });
}

/*
 * Line 2: the taxpayer's businesses that Form 4361 does not exempt. Line 31 is
 * their net profit; line 7, their gross income, is what the nonfarm optional
 * method reads (the form, Part II, note 4).
 */
function line2Part(
  line2Businesses: Business[],
  profitOf: (business: Business) => number | undefined,
) {
  const profits = line2Businesses.map(profitOf);
  const known = profits.every((profit) => profit !== undefined);
  const grossParts = line2Businesses.map((business) => scheduleCGrossIncome(business.value));
  const sellsGoods = line2Businesses.some((business) => business.value.sellsGoods === true);
  const amounts: NonfarmAmounts = {
    any: line2Businesses.length > 0,
    profit: line2Businesses.length === 0 || !known ? undefined : sum(...profits),
    grossIncome: grossParts.every((part) => part !== undefined) ? sum(...grossParts) : undefined,
    grossIncomeGap: sellsGoods ? NO_COST_OF_GOODS_SOLD : undefined,
  };
  /*
   * A blank line 31 that is a tentative loss (line 29 < 0) can only add a limited
   * loss, so when the known profits alone stay under $400 the answer is still no.
   */
  const onlyLossesUnknown = line2Businesses.every(
    (business, index) => profits[index] !== undefined || (tentativeProfit(business.value) ?? 0) < 0,
  );
  const knownProfit = sum(...profits.filter((value) => value !== undefined));
  return { amounts, known, onlyLossesUnknown, knownProfit };
}

/*
 * Line 1a: the taxpayer's farms, Schedule F line 34 (irs-1040sf-inst-2025::sec::line-34::b02);
 * line 1b: their taxable CRP payments received while on social security
 * (irs-1040sse-inst-2025::sec::line-1b::b01); Schedule F line 9, the gross farm
 * income the farm optional method reads. A spouse's farm on a joint return
 * needs the spouse's Schedule SE, which is not modeled, so the answer stays open.
 */
function farmPart(inputs: ResolverInputs, joint: boolean) {
  const { farms, malformedKeys } = farmsOnReturn(inputs.facts, joint);
  const own = farms.filter((farm) => farmOwnerOf(farm.value) === "taxpayer");
  const total = farmsTotal(own);
  const crp = sumOrBlank(...own.map((farm) => farm.value.crpPaymentsWhileReceivingSocialSecurity));
  const grossWaits = own.some((farm) => grossIncomeWaits(farm.value));
  return {
    keys: own.map((farm) => farm.key),
    any: own.length > 0,
    profit: total?.kind === "amount" ? total.amount : undefined,
    grossIncome: grossWaits ? undefined : sum(...own.map((farm) => farmGrossIncome(farm.value))),
    gap: total?.kind === "gap" ? total.reason : undefined,
    waits: total?.kind === "waits",
    known: total === undefined || total.kind === "amount",
    decided:
      own.length === farms.length &&
      malformedKeys.length === 0 &&
      !scheduleFOpen(inputs) &&
      total?.kind !== "gap",
    crp: crp === undefined || crp === 0 ? undefined : crp,
  };
}

/*
 * Line 6 from facts, for Form 8959's Who Must File and Form 4563: line 4c
 * (0 under $400 without church employee income) plus line 5b. 0 when Schedule
 * SE is not filed, undefined while its must-file answer or a part of line 3 is open.
 */
export function selfEmploymentIncome(info: ScheduleSEFilingInfo): number | undefined {
  const filed = info.mustFile?.["schedule-se"]?.value;
  if (filed === false) return 0;
  if (filed === undefined) return undefined;
  return info.selfEmploymentLine6;
}

/*
 * Line 8a: the taxpayer's W-2 social security wages and tips (boxes 3 and 7). On
 * a joint return only the taxpayer's W-2s count: the fact's owner when Cade
 * recorded one, else the employee SSN. A W-2 with neither cannot be placed, so
 * line 8a waits and Cade is asked about it. On any other status every W-2 on
 * the return is the filer's.
 */
function taxpayerSocialSecurityWages(inputs: ResolverInputs): {
  wages: number | undefined;
  unplacedW2Keys: string[];
} {
  const w2s = inputs.facts
    .filter((fact) => fact.category === "wages" && isW2FactKey(fact.key))
    .map((fact) => ({ key: fact.key, w2: fact.value as W2FactValue }));
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const unplacedW2Keys = joint
    ? w2s.filter(({ w2 }) => w2Owner(inputs, w2) === undefined).map(({ key }) => key)
    : [];
  const own = joint ? w2s.filter(({ w2 }) => w2Owner(inputs, w2) === "taxpayer") : w2s;
  const wages =
    own.length === 0 || unplacedW2Keys.length > 0
      ? undefined
      : sum(...own.flatMap(({ w2 }) => [w2.box3, w2.box7]));
  return { wages, unplacedW2Keys };
}
