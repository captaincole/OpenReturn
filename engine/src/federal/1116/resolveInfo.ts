import { isoDayOf } from "../../currency/rates.js";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  electedOnEarlierReturn,
  getContestedForeignTaxFacts,
  isDividendFactKey,
  isInterestFactKey,
  makeProvisionalCreditElectionKey,
} from "../../facts/index.js";
import {
  agreesToBoycott,
  controlledCorporationCooperated,
  readInternationalBoycottReport,
} from "../../facts/kinds/internationalBoycott.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { scheduleBCarryover } from "../1116-schedule-b/carryover.js";
import { resolve2555Info } from "../2555/resolveInfo.js";
import { resolve4563Info } from "../4563/resolveInfo.js";
import {
  boycottCreditReductionOf,
  type BoycottCreditReduction,
  type CreditCategory,
} from "../5713-schedule-c/family.js";
import { receivedOnReturn } from "../passThrough/receipts.js";
import { creditableSources, excludedIncomeTax, excludesPuertoRicoIncome } from "./creditable.js";
import type { ForeignTaxInfo, Form1116CategoryInfo, Form1116FilingInfo } from "./filingInfo.js";
import { electionLimit, isGap, type Value } from "./lines.js";
import { cfcInclusionOnReturn } from "./otherForeignIncome.js";
import {
  foreignTaxSources,
  k1ForeignTax,
  type ForeignTaxSource,
  type K1ForeignTax,
} from "./sources.js";

const MUST_FILE_KEY = "decisions.scope.must_file_1116";
export const ADJUSTMENT_EXCEPTION_DECISION_KEY =
  "decisions.foreign_tax_credit.elect_adjustment_exception";

const CARRYOVER_KEY = {
  passive: PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive,
  general: PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral,
} as const;

/* Line 10: Schedule B line 3 column (xiv) (or its gap) when a per-year answer is stated, else the one stated carryover. */
const carryoverOf = (inputs: ResolverInputs, category: keyof typeof CARRYOVER_KEY): Value =>
  scheduleBCarryover(inputs.facts, category) ?? num(inputs, CARRYOVER_KEY[category]);

const OTHER_CATEGORY_GAP =
  "A foreign tax source is in a category other than passive or general (irs-1116-inst-2025::sec::categories-of-income::b01); the engine figures only those two Forms 1116.";
const NO_SOURCE_GAP =
  "Form 1116 files by decision, but no fact holds a foreign tax or foreign-source income (1099-DIV box 7, 1099-INT box 6, a trust K-1's foreign taxes, or a stated foreign tax).";
const EXCLUDED_INCOME_GAP =
  "Form 2555 or Form 4563 files, or income from Puerto Rico is excluded: line 12 takes off the taxes on the excluded income (irs-1116-inst-2025::sec::line-12-2::b01, b02), and the engine does not figure that part.";
const LOSS_ACCOUNT_GAP =
  "An earlier year left a foreign or domestic loss account; line 16 recaptures it (irs-1116-inst-2025::sec::line-16::b06–b13), and the engine has no balances to do it.";
const FORM_5471_GAP =
  "Form 5471 files: line 22 may take a section 960(c) increase (irs-1116-inst-2025::sec::line-22::b01), and the engine has no rules for it.";

/* Form 5471 has no rules: only its must-file decision files it. Forms 2555 and 4563 file from their facts too. */
function decidedToFile(inputs: ResolverInputs, shortId: string): boolean {
  if (shortId === "2555") return resolve2555Info(inputs).mustFile?.["form-2555"]?.value === true;
  if (shortId === "4563") return resolve4563Info(inputs).mustFile?.["form-4563"]?.value === true;
  return inputs.decisionByKey.get(`decisions.scope.must_file_${shortId}`) === true;
}

/*
 * The election (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01, b02):
 * all foreign income passive, all of it and its taxes on payee statements (a
 * 1099 or a trust K-1, not a foreign account's own statement: sources.ts), and
 * the creditable taxes no more than the limit. Form 2555 income is general
 * category income, so it ends the election; so does a CFC's inclusion, which
 * no payee statement shows (otherForeignIncome.ts). A stated carryover above 0
 * does too: the election year cannot use one (part-iii-figuring-the-credit::b03, b04).
 * Open: every condition but the limit, which needs the creditable taxes.
 */
function electionOpen(sources: ForeignTaxSource[], inputs: ResolverInputs): boolean {
  const passiveCarryover = carryoverOf(inputs, "passive");
  return (
    sources.some((source) => source.foreignTaxPaid > 0) &&
    sources.every((source) => source.category === "passive" && source.onPayeeStatement) &&
    !decidedToFile(inputs, "2555") &&
    !cfcInclusionOnReturn(inputs) &&
    !isGap(passiveCarryover) &&
    (passiveCarryover ?? 0) <= 0
  );
}

/*
 * The limit is on the creditable taxes: each statement's creditable part
 * (creditable.ts), less the taxes on excluded territory income that line 12
 * would take off (b03; 26 U.S.C. 931(b), 933(1)).
 */
function electionApplies(
  sources: ForeignTaxSource[],
  inputs: ResolverInputs,
  taxOnExcludedIncome: number,
): boolean {
  const taxes = sum(...sources.map((source) => source.foreignTaxPaid), -taxOnExcludedIncome);
  const status = filingStatusOf(inputs) ?? "single";
  return electionOpen(sources, inputs) && taxes <= electionLimit(status);
}

/*
 * A credit is claimed: the election is open, or a tax would file Form 1116
 * (the fallback of resolve1116Info, unless the decision says no form). The
 * creditability answer is asked then (creditable.ts).
 */
function claimsCredit(sources: ForeignTaxSource[], inputs: ResolverInputs): boolean {
  if (electionOpen(sources, inputs)) return true;
  const taxed = sources.some((source) => source.foreignTaxPaid > 0);
  return taxed && inputs.decisionByKey.get(MUST_FILE_KEY) !== false;
}

/*
 * The sources with their creditable taxes, the answers that wait, and the
 * taxes on excluded territory income (creditable.ts).
 */
function creditableOf(inputs: ResolverInputs, k1: K1ForeignTax) {
  const reported = foreignTaxSources(inputs.facts, k1);
  const { sources, missing } = creditableSources(reported, inputs, claimsCredit(reported, inputs));
  const taxOnExcludedIncome = excludedIncomeTax(sources, {
    americanSamoa: decidedToFile(inputs, "4563"),
    puertoRico: excludesPuertoRicoIncome(inputs),
  });
  return { sources, missing, taxOnExcludedIncome };
}

function categoriesOf(sources: ForeignTaxSource[], inputs: ResolverInputs): Form1116CategoryInfo[] {
  return (["passive", "general"] as const)
    .map((category) => ({
      category,
      sources: sources.filter((source) => source.category === category),
      carryover: carryoverOf(inputs, category),
    }))
    .filter((each) => each.sources.length > 0);
}

/* The answers a filed Form 1116 reads: each category's carryover, the loss accounts, each 1099's statement. */
function requiredAnswers(categories: Form1116CategoryInfo[], inputs: ResolverInputs): string[] {
  const required: Record<string, unknown> = {
    [PRIOR_YEAR_KEYS.foreignLossAccounts]: inputs.factByKey.get(
      PRIOR_YEAR_KEYS.foreignLossAccounts,
    ),
  };
  for (const each of categories) {
    if (!isGap(each.carryover)) required[CARRYOVER_KEY[each.category]] = each.carryover;
    for (const source of each.sources) {
      if (source.grossIncomeKey) required[source.grossIncomeKey] = undefined;
    }
  }
  return missingInputs(required);
}

/*
 * A 1099-INT or 1099-DIV fact in a foreign currency with no rate yet has no
 * amounts (incomeInDollars.ts): its foreign tax is not known, so the credit waits.
 */
const incomeFacts = (inputs: ResolverInputs) =>
  inputs.facts.filter((fact) => isInterestFactKey(fact.key) || isDividendFactKey(fact.key));

const foreignIncomeWaits = (inputs: ResolverInputs) =>
  incomeFacts(inputs).some((fact) => waitsForExchangeRate(fact.value));

/* One that cannot be converted (an unsupported currency, a rate the tables lack): the credit is a gap. */
const foreignIncomeGap = (inputs: ResolverInputs) =>
  incomeFacts(inputs)
    .map((fact) => exchangeRateGap(fact.value))
    .find((gap) => gap !== undefined);

/* Line h: a home address in a U.S. state is a U.S. resident (own reading, QUESTIONS.md). */
function residentOf(inputs: ResolverInputs): string | undefined {
  const state = inputs.factByKey.get("identity.address.state");
  return typeof state === "string" && state !== "" ? "United States" : undefined;
}

/*
 * A contested tax with the provisional credit election answered false (Form
 * 7204): "In general, you can’t claim a credit for a contested foreign income
 * tax liability until the contest is resolved and the amount of the liability
 * is finally determined" (irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05).
 * Its remittances are stated foreign taxes that Part II would claim, and the
 * engine does not take them out (the income on line 1a stays), so the form is
 * a gap. Proposal in federal/7204/QUESTIONS.md.
 */
function contestedWithoutElectionGap(
  inputs: ResolverInputs,
  sources: ForeignTaxSource[],
): string | undefined {
  const claimed = new Set(sources.map((source) => source.factKey));
  const contest = getContestedForeignTaxFacts(inputs.facts).find(
    (fact) =>
      inputs.factByKey.get(makeProvisionalCreditElectionKey(fact.key)) === false &&
      (fact.value.foreignTaxKeys ?? []).some((key) => claimed.has(key)),
  );
  return contest === undefined
    ? undefined
    : `${contest.key} is a contested foreign tax with no provisional credit election, so its stated foreign taxes cannot be claimed until the contest is resolved (irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05), and the engine does not take them out of Part II.`;
}

const TAX_YEAR = 2025;

/*
 * Cash-basis taxpayers may make the provisional credit election only for the
 * tax year in which the contested foreign income tax is remitted
 * (irs-7204-inst-2025::sec::how-to-file::b01, line-1::b01; 26 CFR 1.905-1(c)(3)).
 * A cash-basis 2025 contest that links a stated foreign tax remitted in another
 * year cannot be claimed on the 2025 Form 1116.
 */
function contestedRemittanceYearGap(
  inputs: ResolverInputs,
  sources: ForeignTaxSource[],
): string | undefined {
  if (inputs.factByKey.get(FOREIGN_TAX_CREDIT_KEYS.claimAccrued) === true) return undefined;
  const sourceByKey = new Map(sources.map((source) => [source.factKey, source]));
  for (const contest of getContestedForeignTaxFacts(inputs.facts)) {
    if (electedOnEarlierReturn(contest.value, TAX_YEAR)) continue;
    for (const key of contest.value.foreignTaxKeys ?? []) {
      const datePaid = sourceByKey.get(key)?.datePaid;
      const isoDay = isoDayOf(datePaid);
      if (isoDay !== undefined && Number(isoDay.slice(0, 4)) !== TAX_YEAR) {
        return `${contest.key} names ${key} (remitted ${datePaid}), which is not a ${TAX_YEAR} remittance: for a cash-basis taxpayer, a ${TAX_YEAR} provisional credit election covers only contested foreign income taxes remitted in ${TAX_YEAR} (irs-7204-inst-2025::sec::how-to-file::b01, line-1::b01; 26 CFR § 1.905-1(c)(3)).`;
      }
    }
  }
  return undefined;
}

function formGaps(inputs: ResolverInputs, sources: ForeignTaxSource[], filesForm: boolean) {
  const otherCategory = sources.some(
    (source) => source.category !== "passive" && source.category !== "general",
  );
  const excluded =
    decidedToFile(inputs, "2555") ||
    decidedToFile(inputs, "4563") ||
    excludesPuertoRicoIncome(inputs);
  const lossAccounts = inputs.factByKey.get(PRIOR_YEAR_KEYS.foreignLossAccounts) === true;
  return {
    formGap: otherCategory
      ? OTHER_CATEGORY_GAP
      : filesForm && sources.length === 0
        ? NO_SOURCE_GAP
        : (contestedWithoutElectionGap(inputs, sources) ??
          contestedRemittanceYearGap(inputs, sources)),
    line12Gap: excluded ? EXCLUDED_INCOME_GAP : undefined,
    line16Gap: lossAccounts ? LOSS_ACCOUNT_GAP : undefined,
    line22Gap: decidedToFile(inputs, "5471") ? FORM_5471_GAP : undefined,
  };
}

/*
 * Lines 12 and 34: "if you agree to participate in, or cooperate with, an
 * international boycott ... you must reduce either the total taxes available
 * for credit or the credit otherwise allowable" (irs-1116-inst-2025::sec::line-12-2::b04),
 * by the taxes specifically attributable to the boycott operations on line 12,
 * or by the international boycott factor on line 34 (b05). Schedules A or B
 * and C (Form 5713) figure it (federal/5713-schedule-c/family.ts); while their
 * answers wait, a boycott agreement makes the reduced credit a gap that names them.
 */
const BOYCOTT_GAP = (waitingFor: readonly string[]) =>
  `The international boycott report (Form 5713 line 12) shows a boycott agreement, so the foreign tax credit must be reduced by the international boycott factor or by the taxes attributable to the boycott (irs-1116-inst-2025::sec::line-12-2::b04, b05), figured on Schedules A or B and C (Form 5713), and they wait for ${waitingFor.length > 0 ? waitingFor.join(", ") : "their answers"}.`;

const CONTROLLED_CORP_BOYCOTT_GAP =
  "Form 5713 line 7e reports that a section 304(c)-controlled corporation outside this report participated in or cooperated with an international boycott, which is presumed to be participation or cooperation by the controlling person under IRC § 999(e)(1) and requires reducing the foreign tax credit under IRC § 908(a); the engine has no fact for rebuttal or that corporation's boycott operations.";

const attributableGap = (category: string) =>
  `Schedule B (Form 5713) attributes ${category} category foreign taxes to the boycott that are more than the ${category} category foreign taxes the return claims, so line 12 cannot take them (irs-5713-schc-form-2025::sec::line-2b::b01).`;

/* The attributable taxes of each category fit within that category's taxes (with the election, all of them). */
function misplacedCategory(
  reduction: BoycottCreditReduction,
  sources: ForeignTaxSource[],
  filesForm: boolean,
): string | undefined {
  if (reduction.method !== "specific_attribution") return undefined;
  const taxesOf = (category?: string) =>
    sum(
      ...sources
        .filter((source) => category === undefined || source.category === category)
        .map((source) => source.foreignTaxPaid),
    );
  if (!filesForm) {
    const total = reduction.taxes.passive + reduction.taxes.general;
    return total > taxesOf() ? "passive" : undefined;
  }
  return (["passive", "general"] as const).find(
    (category) => reduction.taxes[category] > taxesOf(category),
  );
}

/* A filed Form 1116 asks for the Form 5713 schedules' answers while line 34 waits for them. */
const boycottAnswers = (foreignTax: ForeignTaxInfo): string[] => foreignTax.boycottWaitingFor ?? [];

/* The categories whose taxes the credit claims: the election's are passive. */
function claimedCategories(sources: ForeignTaxSource[], filesForm: boolean): CreditCategory[] {
  if (!filesForm) return ["passive"];
  const taxed = sources.filter((source) => source.foreignTaxPaid > 0);
  return (["passive", "general"] as const).filter((category) =>
    taxed.some((source) => source.category === category),
  );
}

function boycottOf(
  inputs: ResolverInputs,
  sources: ForeignTaxSource[],
  filesForm: boolean,
): Pick<ForeignTaxInfo, "boycottGap" | "boycottReduction" | "boycottWaitingFor"> {
  const { report } = readInternationalBoycottReport(inputs.facts);
  if (report === undefined) return {};
  if (!agreesToBoycott(report.value)) {
    return controlledCorporationCooperated(report.value)
      ? { boycottGap: CONTROLLED_CORP_BOYCOTT_GAP }
      : {};
  }
  const outcome = boycottCreditReductionOf(inputs, claimedCategories(sources, filesForm));
  if ("gap" in outcome) return { boycottGap: outcome.gap };
  if ("waitingFor" in outcome) {
    return { boycottGap: BOYCOTT_GAP(outcome.waitingFor), boycottWaitingFor: outcome.waitingFor };
  }
  const misplaced = misplacedCategory(outcome.reduction, sources, filesForm);
  return misplaced === undefined
    ? { boycottReduction: outcome.reduction }
    : { boycottGap: attributableGap(misplaced) };
}

/*
 * Who files (irs-1116-inst-2025::sec::purpose-of-form::b01): a filer who paid
 * a creditable foreign tax and for whom the election does not apply. The
 * election is the default when it applies; the explicit decision wins either
 * way (true files the form instead of the election).
 */
export function resolve1116Info(inputs: ResolverInputs): Form1116FilingInfo {
  // A K-1's foreign taxes (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b02).
  const k1 = k1ForeignTax(receivedOnReturn(inputs, "schedule_3_line_1"));
  const { sources, missing, taxOnExcludedIncome } = creditableOf(inputs, k1);
  const taxed = sources.filter((source) => source.foreignTaxPaid > 0);
  const election = electionApplies(sources, inputs, taxOnExcludedIncome);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${taxed.length} foreign tax source(s); the election ${election ? "applies" : "does not apply"}`,
        value: taxed.length > 0 && !election,
        triggeredByFactKeys: taxed.map((source) => source.factKey),
      },
    ],
  });
  const filesForm = mustFile.value === true;
  const categories = filesForm ? categoriesOf(sources, inputs) : [];
  const foreignTax: ForeignTaxInfo = {
    sources,
    election: !filesForm && election,
    taxOnExcludedIncome: taxOnExcludedIncome > 0 ? taxOnExcludedIncome : undefined,
    creditabilityMissing: missing,
    categories,
    claimAccrued: inputs.factByKey.get(FOREIGN_TAX_CREDIT_KEYS.claimAccrued) === true,
    electAdjustmentException: inputs.decisionByKey.get(ADJUSTMENT_EXCEPTION_DECISION_KEY) !== false,
    residentOf: residentOf(inputs),
    k1Gap: k1.gap,
    taxesWaiting: k1.waiting || foreignIncomeWaits(inputs) || missing.length > 0,
    currencyGap: foreignIncomeGap(inputs),
    ...formGaps(inputs, sources, filesForm),
    ...boycottOf(inputs, sources, filesForm),
  };
  return {
    mustFile: { "form-1116": mustFile },
    missingInputs: {
      "form-1116": filesForm
        ? [...requiredAnswers(categories, inputs), ...missing, ...boycottAnswers(foreignTax)]
        : [],
    },
    foreignTax,
  };
}
