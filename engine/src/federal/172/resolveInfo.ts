import {
  BUSINESS_LOSS_LIMIT_KEYS,
  CAPITAL_LOSS_CARRYOVER_KEYS,
  farmsOnReturn,
  getCasualtyEventFacts,
  getNolCarrybackWaiver,
  getNolCarrybackYear,
  getNolCarryoverRows,
  getNolSpousesMarriedAllYears,
  makeNolCarrybackYearFactKey,
  NOL_KEYS,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  filesByItsLinesFallback,
  filingStatusOf,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { form172MissingInputs, type CarrybackYears } from "./answers.js";
import type { Form172FilingInfo } from "./filingInfo.js";
import { wagesRuleOutNol } from "./lines.js";
import { nolSources, wagesOf, type NolSources } from "./nolSources.js";

export const UNREADABLE_CARRYOVERS_GAP =
  "The NOL carryover answer is not a list of rows with a year of loss and a carryover amount.";

/*
 * Who files: Form 172 figures "the amount of the NOL that is available for
 * carrying back or forward" (irs-172-inst-2025::sec::general-instructions::b01),
 * so it files when its lines show one (whoFilesByLines.ts, the spec's
 * filesWhenItsLines). The resolver cannot see the lines: "your loss must
 * generally be caused by deductions from your" trade or business, work as an
 * employee, "Casualty and theft losses resulting from a federally declared
 * disaster", moving expenses, or rental property, so one of those losses or
 * deductions (nolSources.ts) or a casualty makes the return a candidate, whose
 * lines the engine figures on the settled return. The explicit decision wins.
 */
function mustFileOf(inputs: ResolverInputs) {
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_172",
    fallbacks: [filesByItsLinesFallback(inputs, "form-172")],
  });
}

/* A loss or deduction that can make an NOL, or a casualty, is on the return. */
function canHaveNol(inputs: ResolverInputs, sources: NolSources): boolean {
  return sources.losses > 0 || getCasualtyEventFacts(inputs.facts).length > 0;
}

/*
 * Part II carries back only "the farming loss", which is never more than
 * "The NOL for the tax year" (irs-172-inst-2025::sec::when-to-use-an-nol::b02).
 * The resolver cannot see line 24, so it asks only while an NOL can exist:
 * the losses are not all known, a casualty is on the return, or the wages do
 * not rule an NOL out (wagesRuleOutNol in lines.ts). A statutory employee's
 * W-2 is not wages here: its box 1 is Schedule C income (wagesOf).
 */
export function nolRuledOut(
  inputs: ResolverInputs,
  sources: NolSources = nolSources(inputs),
): boolean {
  if (sources.unknown) return false;
  if (getCasualtyEventFacts(inputs.facts).length > 0) return false;
  return wagesRuleOutNol(wagesOf(inputs), sources.losses);
}

/*
 * The business part of the capital loss carryover (Part I line 11,
 * cfr-26-2025::sec::s1.172-3::b): asked when the return carries a capital loss
 * from 2024 and an NOL is not ruled out; 0 with no carryover or no NOL.
 */
function carryoverBusinessPart(inputs: ResolverInputs, noNol: boolean) {
  const carryover = sum(
    num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm),
    num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm),
  );
  const stated = num(inputs, NOL_KEYS.businessCapitalLossCarryover);
  if (carryover <= 0 || noNol) return { amount: 0, missing: [] };
  if (stated !== undefined) return { amount: stated, missing: [] };
  return { amount: undefined, missing: [NOL_KEYS.businessCapitalLossCarryover] };
}

/*
 * The carryover rows are optional by design: a taxpayer with no carryover
 * says nothing. Schedule 1 line 8a reads them whether or not Form 172 files.
 */
export function resolve172Info(inputs: ResolverInputs): Form172FilingInfo {
  const rows = getNolCarryoverRows(inputs.facts);
  const carryovers: Form172FilingInfo = {
    nolCarryovers: rows ?? undefined,
    nolCarryoverGap: rows === null ? UNREADABLE_CARRYOVERS_GAP : undefined,
    nolSpousesMarriedAllYears: getNolSpousesMarriedAllYears(inputs.facts),
  };
  const sources = nolSources(inputs);
  const mustFile = mustFileOf(inputs);
  // The figures and questions of a candidate return, also before its lines file the form.
  if (mustFile.value !== true && !canHaveNol(inputs, sources)) {
    return { ...carryovers, mustFile: { "form-172": mustFile } };
  }
  const { farmLoss, entityKeys } = sources;
  const noNol = nolRuledOut(inputs, sources);
  const ruledOut = farmLoss && noNol;
  const carried = carryoverBusinessPart(inputs, noNol);
  const waives = getNolCarrybackWaiver(inputs.facts);
  const carryback2023 = getNolCarrybackYear(inputs.facts, 2023);
  const carryback2024 = getNolCarrybackYear(inputs.facts, 2024);
  const years: CarrybackYears = [
    [makeNolCarrybackYearFactKey(2023), carryback2023],
    [makeNolCarrybackYearFactKey(2024), carryback2024],
  ];
  const missing = form172MissingInputs({
    asksPartII: farmLoss && !ruledOut,
    waives,
    years,
    status: filingStatusOf(inputs),
    hasCarryovers: (rows ?? []).length > 0,
    marriedAllYears: carryovers.nolSpousesMarriedAllYears,
  });
  return {
    ...carryovers,
    mustFile: { "form-172": mustFile },
    missingInputs: { "form-172": [...missing, ...carried.missing] },
    form172: {
      farmLoss,
      nolRuledOut: ruledOut,
      waivesFarmingCarryback: waives,
      carryback2023,
      carryback2024,
      farmKeys: farmsOnReturn(
        inputs.facts,
        filingStatusOf(inputs) === "married_filing_jointly",
      ).farms.map((farm) => farm.key),
      passThroughOnReturn: entityKeys.length > 0,
      businessCapitalNet: num(inputs, BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain) ?? 0,
      businessCapitalLossCarryover: carried.amount,
    },
  };
}
