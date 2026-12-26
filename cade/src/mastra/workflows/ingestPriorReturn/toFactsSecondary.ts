/*
 * Secondary converters for buildPriorYearTaxFacts: AMT/carryovers, entity
 * carryovers, recurring payers, and California forms.
 */

import {
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearBusinessCarryover,
  type PriorYearEntityCarryoversFactValue,
  type PriorYearForm540FactValue,
  type PriorYearK1Carryover,
  type PriorYearRecurringSourcesFactValue,
  type PriorYearRentalCarryover,
} from "@openreturn/engine/facts";
import type { ExtractedGroupBundle } from "./extractors";
import type { FactCollector } from "./toFacts";
import { cleanObj, linesToRecord, noteFor, num, push, str, tri } from "./toFacts";

export function addFederalAmt(
  ctx: FactCollector,
  year: number,
  bundle: ExtractedGroupBundle,
): void {
  const amt = bundle.federalAmtCarryovers;
  if (!amt) return;
  const note = noteFor(ctx, "federal_amt_carryovers", `${year} Form 6251/8801/8606`);
  const lines6251 = amt.hasForm6251 ? linesToRecord(amt.form6251Lines) : undefined;
  if (
    lines6251 &&
    lines6251.line1 !== undefined &&
    lines6251.line10 !== undefined &&
    lines6251.line11 !== undefined
  ) {
    push(ctx, PRIOR_YEAR_RETURN_KEYS.form6251, { returnYear: year, ...lines6251 }, note);
  }
  if (amt.form8801Line26 && amt.form8801Line26 > 0) {
    push(
      ctx,
      PRIOR_YEAR_RETURN_KEYS.form8801,
      { returnYear: year, line26: amt.form8801Line26 },
      note,
    );
  }
  for (const ira of amt.form8606) {
    const key =
      ira.owner === "spouse"
        ? PRIOR_YEAR_RETURN_KEYS.form8606Spouse
        : PRIOR_YEAR_RETURN_KEYS.form8606Taxpayer;
    push(ctx, key, { returnYear: year, owner: ira.owner, line14: ira.line14 }, note);
  }
}

export function addFederalOtherCarryovers(
  ctx: FactCollector,
  year: number,
  bundle: ExtractedGroupBundle,
): void {
  const amt = bundle.federalAmtCarryovers;
  if (!amt) return;
  const note = noteFor(ctx, "federal_amt_carryovers", `${year} carryovers`);
  if (
    amt.form8995Kind !== "none" &&
    ((amt.qbiLossCarryforward ?? 0) > 0 || (amt.reitPtpLossCarryforward ?? 0) > 0)
  ) {
    const val = cleanObj({
      returnYear: year,
      formKind: amt.form8995Kind,
      qbiLossCarryforward: num(amt.qbiLossCarryforward),
      reitPtpLossCarryforward: num(amt.reitPtpLossCarryforward),
    });
    push(ctx, PRIOR_YEAR_RETURN_KEYS.form8995, val, note);
  }
  if ((amt.foreignTaxPassiveCarryover ?? 0) > 0 || (amt.foreignTaxGeneralCarryover ?? 0) > 0) {
    const val = cleanObj({
      returnYear: year,
      passiveCarryover: num(amt.foreignTaxPassiveCarryover),
      generalCarryover: num(amt.foreignTaxGeneralCarryover),
    });
    push(ctx, PRIOR_YEAR_RETURN_KEYS.form1116, val, note);
  }
  if (amt.nolCarryovers.length > 0) {
    const rows = amt.nolCarryovers.map((row) =>
      cleanObj({
        yearOfLoss: row.yearOfLoss,
        [`carryoverTo${year + 1}`]: row.carryoverToNextYear,
        excessBusinessLossQbi: num(row.excessBusinessLossQbi),
      }),
    );
    push(ctx, PRIOR_YEAR_RETURN_KEYS.nol, { returnYear: year, carryovers: rows }, note);
  }
}

function mapK1s(bundle: ExtractedGroupBundle): PriorYearK1Carryover[] {
  return bundle.federalEntities.flatMap((part) =>
    part.k1s.map(
      (k1) =>
        cleanObj({
          entityName: k1.entityName,
          ein: str(k1.ein),
          entityType: k1.entityType === "unknown" ? undefined : k1.entityType,
          finalInPriorYear: tri(k1.finalInPriorYear),
          endingBasis: num(k1.endingBasis),
          suspendedBasisLoss: num(k1.suspendedBasisLoss),
          suspendedAtRiskLoss: num(k1.suspendedAtRiskLoss),
          suspendedPassiveLoss: num(k1.suspendedPassiveLoss),
        }) as PriorYearK1Carryover,
    ),
  );
}

function mapRentalsAndBusinesses(bundle: ExtractedGroupBundle): {
  rentals: PriorYearRentalCarryover[];
  businesses: PriorYearBusinessCarryover[];
} {
  const rentals = bundle.federalEntities.flatMap((part) =>
    part.rentals.map(
      (rental) =>
        cleanObj({
          description: rental.description,
          address: str(rental.address),
          propertyType: str(rental.propertyType),
          ubia: num(rental.ubia),
          suspendedPassiveLoss: num(rental.suspendedPassiveLoss),
          priorYearDepreciation: num(rental.priorYearDepreciation),
        }) as PriorYearRentalCarryover,
    ),
  );
  const businesses = bundle.federalEntities.flatMap((part) =>
    part.businesses.map(
      (biz) =>
        cleanObj({
          name: biz.name,
          principalBusiness: str(biz.principalBusiness),
          businessCode: str(biz.businessCode),
          ein: str(biz.ein),
          homeOfficeOperatingCarryover: num(biz.homeOfficeOperatingCarryover),
          homeOfficeDepreciationCarryover: num(biz.homeOfficeDepreciationCarryover),
          priorYearDepreciation: num(biz.priorYearDepreciation),
        }) as PriorYearBusinessCarryover,
    ),
  );
  return { rentals, businesses };
}

export function addEntityCarryovers(
  ctx: FactCollector,
  year: number,
  bundle: ExtractedGroupBundle,
): void {
  const k1s = mapK1s(bundle);
  const { rentals, businesses } = mapRentalsAndBusinesses(bundle);
  if (k1s.length === 0 && rentals.length === 0 && businesses.length === 0) return;
  const value: PriorYearEntityCarryoversFactValue = {
    returnYear: year,
    ...(k1s.length > 0 ? { k1s } : {}),
    ...(rentals.length > 0 ? { rentals } : {}),
    ...(businesses.length > 0 ? { businesses } : {}),
  };
  push(
    ctx,
    PRIOR_YEAR_RETURN_KEYS.entityCarryovers,
    value,
    noteFor(ctx, "federal_entities", `${year} entities & carryovers`),
  );
}

export function addRecurringSources(
  ctx: FactCollector,
  year: number,
  bundle: ExtractedGroupBundle,
  formsDetected: readonly string[],
): void {
  const interest = new Set<string>();
  const dividends = new Set<string>();
  const childcare = new Set<string>();
  let hasHouseholdEmployee = false;
  let hasForeignAccounts = false;
  for (const part of bundle.federalEntities) {
    part.interestPayers.forEach((name) => interest.add(name));
    part.dividendPayers.forEach((name) => dividends.add(name));
    part.childcareProviders.forEach((name) => childcare.add(name));
    if (part.hasHouseholdEmployee === "yes") hasHouseholdEmployee = true;
    if (part.hasForeignAccounts === "yes") hasForeignAccounts = true;
  }
  const recurring: PriorYearRecurringSourcesFactValue = {
    returnYear: year,
    ...(interest.size > 0 ? { interestPayers: Array.from(interest) } : {}),
    ...(dividends.size > 0 ? { dividendPayers: Array.from(dividends) } : {}),
    ...(childcare.size > 0 ? { childcareProviders: Array.from(childcare) } : {}),
    ...(hasHouseholdEmployee ? { hasHouseholdEmployee: true } : {}),
    ...(hasForeignAccounts ? { hasForeignAccounts: true } : {}),
    ...(formsDetected.length > 0 ? { formsPresent: [...formsDetected] } : {}),
  };
  if (Object.keys(recurring).length > 1) {
    push(
      ctx,
      PRIOR_YEAR_RETURN_KEYS.recurringSources,
      recurring,
      noteFor(ctx, "federal_entities", `${year} recurring sources`),
    );
  }
}

export function addCalifornia(ctx: FactCollector, bundle: ExtractedGroupBundle): void {
  const ca = bundle.californiaCore;
  if (!ca) return;
  const year = ca.returnYear;
  const note = noteFor(ctx, "california_core", `${year} California return`);
  const form540 = cleanObj<PriorYearForm540FactValue>({
    returnYear: year,
    returnForm: ca.returnForm,
    filingStatus: ca.filingStatus === "unknown" ? undefined : ca.filingStatus,
    lines: linesToRecord(ca.form540Lines) ?? {},
  });
  push(ctx, PRIOR_YEAR_RETURN_KEYS.form540, form540, note);
  if (ca.caCapitalLossCarryover && ca.caCapitalLossCarryover > 0) {
    push(
      ctx,
      PRIOR_YEAR_RETURN_KEYS.scheduleDCa,
      { returnYear: year, capitalLossCarryover: ca.caCapitalLossCarryover },
      note,
    );
  }
  if (ca.ftb3526Line7 && ca.ftb3526Line7 > 0) {
    push(ctx, PRIOR_YEAR_RETURN_KEYS.ftb3526, { returnYear: year, line7: ca.ftb3526Line7 }, note);
  }
  if ((ca.caAmt ?? 0) > 0 || (ca.caAmtCreditCarryover ?? 0) > 0) {
    const val = cleanObj({
      returnYear: year,
      amt: num(ca.caAmt),
      creditCarryover: num(ca.caAmtCreditCarryover),
    });
    push(ctx, PRIOR_YEAR_RETURN_KEYS.schedulePCa, val, note);
  }
  if (ca.ftb3805vCarryovers.length > 0) {
    const rows = ca.ftb3805vCarryovers.map((row) =>
      cleanObj({
        yearOfLoss: row.yearOfLoss,
        code: str(row.code),
        type: row.type,
        initialLoss: row.initialLoss,
        [`carryoverFrom${year}`]: row.carryoverToNextYear,
      }),
    );
    push(ctx, PRIOR_YEAR_RETURN_KEYS.ftb3805v, { returnYear: year, carryovers: rows }, note);
  }
}
