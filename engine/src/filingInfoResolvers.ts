import { bornBeforeJan2_1961 } from "./birthDate.js";
import {
  BLINDNESS_KEYS,
  CAPITAL_LOSS_CARRYOVER_KEYS,
  NET_INVESTMENT_INCOME_KEYS,
  SPOUSE_KEYS,
  form6781AmountFactKeys,
  isDividendFactKey,
  readBusinessPropertySaleFacts,
} from "./facts/index.js";
import { resolve4137Info } from "./federal/4137/resolveInfo.js";
import { resolve4255Info } from "./federal/4255/resolveInfo.js";
import { form8959OrForm4563ReachesSchedule2 } from "./federal/4563/receivers.js";
import { form4684ScheduleDFallback } from "./federal/4684/receivers.js";
import { resolve4797Info } from "./federal/4797/resolveInfo.js";
import { form4970ReachesSchedule2, resolve4970Info } from "./federal/4970/resolveInfo.js";
import { scheduleTwoNeededForEarlyDistributions } from "./federal/5329/resolveInfo.js";
import { resolve6251Info } from "./federal/6251/resolveInfo.js";
import { form6252TotalsOf } from "./federal/6252/resolveInfo.js";
import { resolve8611Info } from "./federal/8611/resolveInfo.js";
import { form8611ReachesSchedule2 } from "./federal/8611/results.js";
import { form8621Feeds } from "./federal/8621/totals.js";
import { form8697ReachesSchedule2, resolve8697Info } from "./federal/8697/resolveInfo.js";
import { resolve8828Info } from "./federal/8828/resolveInfo.js";
import { form8866ReachesSchedule2, resolve8866Info } from "./federal/8866/resolveInfo.js";
import { healthAccountsReachSchedule2 } from "./federal/8889/schedule2.js";
import { resolve8919Info } from "./federal/8919/resolveInfo.js";
import { cleanVehicleSchedules } from "./federal/8936/resolveInfo.js";
import { planForm8949Copies, totalsByBox } from "./federal/8949/copyPlan.js";
import type { Form8949FilingInfo } from "./federal/8949/filingInfo.js";
import type { Form8960FilingInfo } from "./federal/8960/filingInfo.js";
import { NIIT_THRESHOLDS } from "./federal/8960/lines.js";
import {
  investmentSignals,
  magiUpperBound,
  tradeOrBusinessAnswersMissing,
} from "./federal/8960/mustFile.js";
import { resolve8962Info } from "./federal/8962/resolveInfo.js";
import { form965AReachesSchedule2 } from "./federal/965-a/receivers.js";
import {
  k1KeysWithRoute,
  receivedAt,
  receivedOnReturn,
  routedOnReturn,
} from "./federal/passThrough/receipts.js";
import type { Route } from "./federal/passThrough/routing.js";
import type { Schedule2FilingInfo } from "./federal/schedule-2/filingInfo.js";
import { schedule2OwnLines } from "./federal/schedule-2/resolveInfo.js";
import { resolveScheduleAInfo } from "./federal/schedule-a/resolveInfo.js";
import type { ScheduleDFilingInfo } from "./federal/schedule-d/filingInfo.js";
import {
  form8824Fallback,
  scheduleDMissingInputs,
  scheduleDSalesInfo,
} from "./federal/schedule-d/salesInfo.js";
import { resolveScheduleEInfo } from "./federal/schedule-e/resolveInfo.js";
import { resolveScheduleHInfo } from "./federal/schedule-h/resolveInfo.js";
import { resolveScheduleSEInfo } from "./federal/schedule-se/resolveInfo.js";
import type { BaseFilingInfo } from "./filingInfo.js";
import type { Money } from "./money.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  missingInputs,
  num,
  reportableSalesFallbacks,
  resolveMustFile,
  sumInvestmentBox,
  text,
  type ResolverInputs,
} from "./resolverInputs.js";
import { phone, ssn } from "./values.js";

export { resolve540Info, resolveScheduleCaInfo } from "./californiaFilingInfoResolvers.js";
export { resolveSchedule1Info } from "./federal/schedule-1/resolveInfo.js";
export { resolveScheduleBInfo } from "./federal/schedule-b/resolveInfo.js";
export { makeResolverInputs, type ResolverInputs } from "./resolverInputs.js";

export function resolveBaseInfo(inputs: ResolverInputs): BaseFilingInfo {
  const filingStatus = filingStatusOf(inputs);
  const ssnRaw = text(inputs, "identity.ssn");
  const spouseSsnRaw = text(inputs, SPOUSE_KEYS.ssn);
  const phoneRaw = text(inputs, "identity.phone");
  const dob = text(inputs, "identity.dob");
  const spouseDob = text(inputs, SPOUSE_KEYS.dob);

  return {
    filingStatus,
    californiaFilingStatus: californiaFilingStatusOf(inputs),
    taxpayerFirstName: text(inputs, "identity.name.first"),
    taxpayerMiddleInitial: text(inputs, "identity.name.middle_initial"),
    taxpayerLastName: text(inputs, "identity.name.last"),
    taxpayerSSN: ssnRaw ? ssn(ssnRaw) : undefined,
    taxpayerDateOfBirth: dob,
    taxpayerBornBeforeJan2_1961: bornBeforeJan2_1961(dob),
    spouseFirstName: text(inputs, SPOUSE_KEYS.firstName),
    spouseMiddleInitial: text(inputs, SPOUSE_KEYS.middleInitial),
    spouseLastName: text(inputs, SPOUSE_KEYS.lastName),
    spouseSSN: spouseSsnRaw ? ssn(spouseSsnRaw) : undefined,
    spouseDateOfBirth: spouseDob,
    spouseBornBeforeJan2_1961: bornBeforeJan2_1961(spouseDob),
    taxpayerBlind: inputs.factByKey.get(BLINDNESS_KEYS.taxpayer) === true,
    spouseBlind: inputs.factByKey.get(BLINDNESS_KEYS.spouse) === true,
    spouseOccupation: text(inputs, SPOUSE_KEYS.occupation),
    taxpayerOccupation: text(inputs, "identity.occupation"),
    taxpayerPhone: phoneRaw ? phone(phoneRaw) : undefined,
    taxpayerEmail: text(inputs, "identity.email"),
    homeAddressLine1: text(inputs, "identity.address.street"),
    homeAddressApt: text(inputs, "identity.address.apt"),
    homeAddressCity: text(inputs, "identity.address.city"),
    homeAddressState: text(inputs, "identity.address.state"),
    homeAddressZip: text(inputs, "identity.address.zip"),
    homeAddressCounty: text(inputs, "identity.address.county"),
    fullYearMEC: inputs.factByKey.get("health_coverage.full_year_mec") as boolean | undefined,
  };
}

export function resolve8949Info(inputs: ResolverInputs): Form8949FilingInfo {
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8949",
    fallbacks: reportableSalesFallbacks(inputs),
  });
  return {
    mustFile: { "form-8949": resolution },
    /* Column (a) needs the number of shares; a trade with none asks for it. */
    missingInputs: { "form-8949": inputs.trades.missingQuantityKeys },
    shortTermTrades: inputs.trades.short,
    longTermTrades: inputs.trades.long,
    form8949Copies: planForm8949Copies(inputs.trades.boxed),
    form8949BoxTotals: totalsByBox(inputs.trades.boxed),
  };
}

/*
 * Also fires for capital-gain distributions without 8949, for a capital loss
 * carried over from last year: Schedule D lines 6 and 14 take it
 * (irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02),
 * and for a section 1256 contract or a straddle: Form 6781 lines 8, 9, 11a to
 * 13b go on lines 4 and 11 (irs-6781-form-2025::sec::line-8::b01, line-9::b01,
 * line-11a::b01, line-13b::b01).
 */
export function resolveScheduleDInfo(inputs: ResolverInputs): ScheduleDFilingInfo {
  const carryoverKeys = Object.values(CAPITAL_LOSS_CARRYOVER_KEYS).filter(
    (key) => (num(inputs, key) ?? 0) > 0,
  );
  const section1256Keys = form6781AmountFactKeys(inputs.facts);
  // irs-1041k1-inst-2025::sec::boxes-3-and-4a-net-short-term-and-net::b01: lines 5 and 12.
  const k1Keys = [...new Set(SCHEDULE_D_ROUTES.flatMap((route) => k1KeysWithRoute(inputs, route)))];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_d",
    fallbacks: [
      ...reportableSalesFallbacks(inputs),
      {
        rule: "fallback: a capital loss carryover from last year",
        value: carryoverKeys.length > 0,
        triggeredByFactKeys: carryoverKeys,
      },
      {
        rule: "fallback: a section 1256 contract or a straddle (Form 6781 Parts I and II)",
        value: section1256Keys.length > 0,
        triggeredByFactKeys: section1256Keys,
      },
      {
        rule: "fallback: a Schedule K-1 capital gain or loss (lines 5 and 12)",
        value: k1Keys.length > 0,
        triggeredByFactKeys: k1Keys,
      },
      form8621Feeds(inputs).scheduleDFallback,
      form4797Fallback(inputs),
      form6252Fallback(inputs),
      form8824Fallback(inputs),
      form4684ScheduleDFallback(inputs),
    ],
  });
  const routed = routedOnReturn(inputs);
  const positive = (value?: number) => ((value ?? 0) > 0 ? (value as Money) : undefined);
  return {
    mustFile: { "schedule-d": resolution },
    missingInputs: { "schedule-d": scheduleDMissingInputs(inputs, resolution.value === true) },
    capitalGainDistributions: positive(sumInvestmentBox(inputs, "box2a", isDividendFactKey)),
    shortTermLossCarryover: positive(num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm)),
    longTermLossCarryover: positive(num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm)),
    passThroughShortTermGain: receivedAt(routed, "schedule_d_line_5"),
    passThroughLongTermGain: receivedAt(routed, "schedule_d_line_12"),
    passThrough28RateGain: receivedAt(routed, "schedule_d_line_18"),
    passThroughUnrecaptured1250Gain: receivedAt(routed, "schedule_d_line_19"),
    dividendUnrecaptured1250Gain: positive(sumInvestmentBox(inputs, "box2b", isDividendFactKey)),
    dividendCollectiblesGain: positive(sumInvestmentBox(inputs, "box2d", isDividendFactKey)),
    ...scheduleDSalesInfo(inputs),
  };
}

/*
 * A Form 4797 section 1231 gain goes to line 11 as a long-term capital gain
 * (irs-4797-inst-2025::sec::line-7::b01, line-9::b01). While the line 8 answer is
 * missing, the gain may still go there.
 */
function form4797Fallback(inputs: ResolverInputs) {
  const form4797 = resolve4797Info(inputs).form4797;
  const sends = (form4797?.scheduleDGain ?? 0) > 0 || form4797?.waitsForLine8 === true;
  return {
    rule: "fallback: a Form 4797 section 1231 gain (line 11)",
    value: sends,
    triggeredByFactKeys: sends
      ? readBusinessPropertySaleFacts(inputs.facts).sales.map((sale) => sale.key)
      : [],
  };
}

/*
 * A Form 6252 gain on a capital asset goes on line 4 or line 11
 * (irs-pub-537-2025::sec::reporting-an-installment-sale::b03).
 */
function form6252Fallback(inputs: ResolverInputs) {
  const forms = form6252TotalsOf(inputs)?.forms ?? [];
  const keys = forms.filter((form) => form.sale.use === "capital_asset").map((form) => form.key);
  return {
    rule: "fallback: a Form 6252 installment sale of a capital asset (line 4 or 11)",
    value: keys.length > 0,
    triggeredByFactKeys: keys,
  };
}

const SCHEDULE_D_ROUTES: Route[] = [
  "schedule_d_line_5",
  "schedule_d_line_12",
  "schedule_d_line_18",
  "schedule_d_line_19",
];

/*
 * irs-8960-inst-2025::sec::who-must-file::b01 and application-to-individuals::b01:
 * MAGI over the filing-status threshold, with investment income (investmentSignals).
 * MAGI is an upper bound from facts (magiUpperBound), so a missed 8960 needs income
 * with no facts; set decisions.scope.must_file_8960 for that case.
 */
export function resolve8960Info(inputs: ResolverInputs): Form8960FilingInfo {
  const status = filingStatusOf(inputs);
  const threshold = status ? NIIT_THRESHOLDS[status] : undefined;
  // With no filing status yet, count a spouse's income too, and test the lowest threshold.
  const joint = status === undefined || status === "married_filing_jointly";
  const { hasInvestment, ...signals } = investmentSignals(inputs, joint);
  const magi = magiUpperBound(inputs, joint);
  const underEvery = magi <= Math.min(...Object.values(NIIT_THRESHOLDS));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8960",
    fallbacks:
      threshold === undefined && hasInvestment && !underEvery
        ? []
        : [
            {
              rule: `fallback: investment income present (${hasInvestment}) and MAGI (upper bound) $${magi} > $${threshold ?? "?"}`,
              value: hasInvestment && threshold !== undefined && magi > threshold,
            },
          ],
  });
  // Line 9b (…::sec::line-9b-state-local-and-foreign-income-tax::b02): the taxpayer's allocation.
  const allocableTax = num(inputs, "state_local_tax.allocable_to_investment_income");
  const itemizes = resolveScheduleAInfo(inputs).mustFile?.["schedule-a"]?.value === true;
  const asked = resolution.value === true && itemizes;
  // Line 4b reads Schedule E's lines, so only while Schedule E files.
  const scheduleE = resolveScheduleEInfo(inputs);
  const rentalProperties =
    scheduleE.mustFile?.["schedule-e"]?.value === true ? scheduleE.rentalProperties : undefined;
  const openAnswers =
    resolution.value === true ? tradeOrBusinessAnswersMissing(inputs, rentalProperties) : [];
  // Line 10 (…::sec::line-10-additional-modifications::b01): optional, recorded only when stated.
  const additionalModifications = num(inputs, NET_INVESTMENT_INCOME_KEYS.additionalModifications);
  return {
    mustFile: { "form-8960": resolution },
    missingInputs: {
      "form-8960": [
        ...(asked
          ? missingInputs({ "state_local_tax.allocable_to_investment_income": allocableTax })
          : []),
        ...openAnswers,
      ],
    },
    // Line 4b's scheduleCNonpassive; line 5b's nonpassiveBusinessKeys and capitalLossCarriedIn.
    ...signals,
    rentalProperties,
    stateLocalTaxAllocableToInvestmentIncome: allocableTax,
    additionalModifications,
    passThroughBusiness: receivedOnReturn(inputs, "schedule_e_part_ii"),
    passThroughNetInvestmentAdjustment: receivedOnReturn(inputs, "form_8960_line_7"),
  };
}

/*
 * Default: required when Schedule SE (line 4), Form 4137 (line 5), Form 8919
 * (line 6), Form 8959 (line 11), Form 8960 (line 12), Schedule H (line 9), Form 6251 (line 2) or
 * Form 8962 (line 1a) is filed, an early distribution owes the additional tax
 * (line 8), Form 8853 has an additional tax for lines 17e and 17f, Form 8697
 * or Form 8866 has look-back interest owed (line 17n), or Form
 * 4255 files (its line 3 columns (q) and (r) go on the return,
 * irs-4255-inst-2025::sec::lines-1-and-2::b02). While
 * none is filed and one is still undecided, Schedule 2 is undecided too. KNOWN
 * GAP: the resolver cannot see Form 6251 line 11 or Form 8962 line 29,
 * so a filed Form 6251 with no AMT, or a Form 8962 with no repayment, still files
 * Schedule 2 with 0 or blank lines.
 */
export function resolveSchedule2Info(inputs: ResolverInputs): Schedule2FilingInfo {
  const scheduleSEFiles = resolveScheduleSEInfo(inputs).mustFile?.["schedule-se"]?.value;
  // Line 4's boxes and lines 13, 14, 15, 17g–17k, 17m and 17o (federal/schedule-2/resolveInfo.ts).
  const own = schedule2OwnLines(inputs, scheduleSEFiles);
  const feeders = [
    scheduleSEFiles,
    own.files,
    resolve4137Info(inputs).mustFile?.["form-4137"]?.value,
    resolve8919Info(inputs).mustFile?.["form-8919"]?.value,
    // Form 8959, or a Form 4563 gap on line 4 or 11 (federal/4563/receivers.ts), so it shows.
    form8959OrForm4563ReachesSchedule2(inputs),
    resolve8960Info(inputs).mustFile?.["form-8960"]?.value,
    resolveScheduleHInfo(inputs).mustFile?.["schedule-h"]?.value,
    resolve6251Info(inputs).mustFile?.["form-6251"]?.value,
    resolve8962Info(inputs).mustFile?.["form-8962"]?.value,
    // Form 8853 lines 9b and 13b (lines 17e and 17f), Form 8889 lines 17b and 21 (lines 17c and 17d).
    healthAccountsReachSchedule2(inputs),
    scheduleTwoNeededForEarlyDistributions(inputs),
    // A clean vehicle credit transferred to the dealer may be repaid on line 1b or 1c.
    cleanVehicleSchedules(inputs).repayment,
    // Form 8621 lines 16f, 23 and 24 (lines 17p, 17z and 17q).
    form8621Feeds(inputs).scheduleTwo,
    // Form 4970 line 28 (line 17l).
    form4970ReachesSchedule2(resolve4970Info(inputs)),
    // Form 8697 and Form 8866 net look-back interest owed, or a gap (line 17n).
    form8697ReachesSchedule2(resolve8697Info(inputs)),
    form8866ReachesSchedule2(resolve8866Info(inputs)),
    // Form 8828 line 23 (line 17b), when its facts allow a tax above 0.
    resolve8828Info(inputs).form8828ReachesSchedule2 === true,
    // Form 8611 line 14 (line 16), when a copy has a tax above 0, waits or has a gap.
    form8611ReachesSchedule2(resolve8611Info(inputs)),
    // Form 4255 line 3 columns (q) and (r) (lines 1d–1f, 1y, 17a, 17z, 19).
    resolve4255Info(inputs).mustFile?.["form-4255"]?.value,
    // Form 965-A Part II Totals, column (k) (line 20), a payment for 2025 or a gap.
    form965AReachesSchedule2(inputs),
  ];
  const required = feeders.some((value) => value === true);
  const open = !required && feeders.some((value) => value === undefined);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_2",
    fallbacks: open
      ? []
      : [
          {
            rule: "fallback: Schedule SE (line 4), Form 4137 (line 5), Form 8919 (line 6), Form 8959 (line 11), Form 8960 (line 12), Schedule H (line 9), Form 6251 (line 2), Form 8962 (line 1a), or an early distribution tax (line 8) is required, or Form 8853 has an additional tax (lines 17e and 17f), or a clean vehicle credit was transferred (lines 1b, 1c), or Form 4970 has a partial tax (line 17l), or Form 8697 or Form 8866 has look-back interest owed (line 17n), or Form 4255 is filed (lines 1d–1f, 1y, 17a, 17z, 19), or Form 965-A has a 2025 installment (line 20), or Form 8889 has an additional tax (lines 17c and 17d), or line 4 has an exemption box, or lines 13, 14, 15, 17g–17k, 17m or 17o have an amount",
            value: required,
          },
        ],
  });
  return {
    mustFile: { "schedule-2": resolution },
    missingInputs: { "schedule-2": own.missing },
    ...own.info,
  };
}
