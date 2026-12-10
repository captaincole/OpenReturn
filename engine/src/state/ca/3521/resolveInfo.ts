import {
  CA_HOUSING_ALLOCATIONS,
  CA_HOUSING_ENTITY_TYPES,
  CA_LOW_INCOME_HOUSING_CODE,
  CA_LOW_INCOME_HOUSING_KEYS,
  getCaLowIncomeHousingBuildingFacts,
  getCaLowIncomeHousingPassThroughFacts,
  getCaPassiveCreditFacts,
  type CaHousingApplicablePercentage,
  type CaLowIncomeHousingBuildingFact,
  type CaLowIncomeHousingPassThroughFact,
  type LowIncomeFractions,
} from "../../../facts/index.js";
import { booleanFact } from "../../../federal/rentals/passive.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import type {
  Form3521FilingInfo,
  HousingBuildingRow,
  HousingFigures,
  HousingPassThroughRow,
} from "./filingInfo.js";
import {
  applicablePercentageOf,
  buildingCreditOf,
  columnDOf,
  CREDIT_PERIOD_YEARS,
  line2Of,
  line3Of,
  line4Of,
  line6Of,
  lowIncomePortionOf,
  partIIIColumnOf,
  usesTreasuryPercentage,
  yearOfMonth,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3521";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const STATED_TWICE_GAP =
  "A 2025 low-income housing credit (code 172) is stated as an FTB 3801-CR passive credit, and FTB 3521 figures the 2025 credit from its own buildings and K-1s: the engine cannot tell whether they are the same credit. State it once, as an FTB 3521 building or K-1.";

const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function fractionsOf(value: unknown): LowIncomeFractions | undefined {
  const count = (value ?? {}) as Partial<LowIncomeFractions>;
  const parts = [
    count.lowIncomeUnits,
    count.residentialUnits,
    count.lowIncomeFloorSpace,
    count.residentialFloorSpace,
  ];
  return parts.every((part) => amount(part) !== undefined)
    ? (count as LowIncomeFractions)
    : undefined;
}

/* Line 19 in ten-thousandths, or undefined while an answer in it waits. */
function applicablePercentage(value: unknown): number | undefined {
  const spec = (value ?? {}) as Partial<CaHousingApplicablePercentage>;
  const year = spec.creditYear;
  if (!CA_HOUSING_ALLOCATIONS.includes(spec.allocation as never)) return undefined;
  if (typeof year !== "number" || !Number.isInteger(year) || year < 1) return undefined;
  if (year > CREDIT_PERIOD_YEARS) return undefined;
  const allocation = spec.allocation as CaHousingApplicablePercentage["allocation"];
  const treasury = amount(spec.treasuryPercentage);
  if (usesTreasuryPercentage(allocation) && treasury === undefined) return undefined;
  return applicablePercentageOf(allocation, year, treasury);
}

/* One building as Part I and Part III read it. */
function buildingRowOf(fact: CaLowIncomeHousingBuildingFact): HousingBuildingRow {
  const value = (fact.value ?? {}) as Partial<CaLowIncomeHousingBuildingFact["value"]>;
  const placed = filled(value.placedInService);
  const decreased = booleanFact(value.eligibleBasisDecreased);
  const row: HousingBuildingRow = {
    factKey: fact.key,
    buildingIdentificationNumber: filled(value.buildingIdentificationNumber),
    placedInService: placed !== undefined && yearOfMonth(placed) !== undefined ? placed : undefined,
    eligibleBasisDecreased: decreased,
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
  const certificate = amount(value.certificateCredit);
  const taxpayerCertification = amount(value.taxpayerCertificationCredit);
  const preliminaryReservationCap = amount(value.preliminaryReservationCreditCap);
  if (decreased === undefined) return row;
  if (!decreased)
    return {
      ...row,
      credit: buildingCreditOf({ certificate, taxpayerCertification, preliminaryReservationCap }),
    };
  const basis = amount(value.eligibleBasis);
  const yearEnd = fractionsOf(value.yearEnd);
  const percentage = applicablePercentage(value.applicablePercentage);
  if (basis === undefined || yearEnd === undefined || percentage === undefined) return row;
  const partIII = partIIIColumnOf(basis, lowIncomePortionOf(yearEnd), percentage);
  const credit = buildingCreditOf({
    certificate,
    taxpayerCertification,
    preliminaryReservationCap,
    line20: partIII.line20,
  });
  return { ...row, partIII, credit };
}

const buildingComplete = (row: HousingBuildingRow) =>
  row.buildingIdentificationNumber !== undefined &&
  row.placedInService !== undefined &&
  row.credit !== undefined;

/*
 * DECISION (2026-11-28, by the author): each K-1 credit rounds to whole
 * dollars before line 3 adds it.
 * - Text A, the Form 1040 rule the engine follows for document sums: "If you
 *   have to add two or more amounts to figure the amount to enter on a line,
 *   include cents when adding the amounts and round off only the total"
 *   (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * - Text B, line 5 takes "the amount of low-income housing credit on line 4
 *   that is from passive activities" (ca-3521-face-2025::sec::face-part-i::b01),
 *   and FTB 3801-CR lists each passive credit by activity in its worksheets,
 *   "Use California amounts when completing these worksheets"
 *   (ca-3801cr-inst-2025::sec::specific-line-instructions::b01), one whole
 *   dollar amount for each.
 * The engine follows text B, as rows A96 and A142 do for federal K-1
 * credits: line 5 then equals FTB 3801-CR's column (a) of these credits, and
 * line 6 never holds a dollar of rounding from passive credits.
 */
function passThroughRowOf(fact: CaLowIncomeHousingPassThroughFact): HousingPassThroughRow {
  const value = (fact.value ?? {}) as Partial<CaLowIncomeHousingPassThroughFact["value"]>;
  const credit = amount(value.credit);
  return {
    factKey: fact.key,
    entityType: CA_HOUSING_ENTITY_TYPES.includes(value.entityType as never)
      ? value.entityType
      : undefined,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    buildingIdentificationNumber: filled(value.buildingIdentificationNumber),
    credit: credit === undefined ? undefined : roundDollars(credit),
    passive: booleanFact(value.passive),
    before1990: booleanFact(value.interestAcquiredBefore1990),
    publiclyTradedPartnership: booleanFact(value.publiclyTradedPartnership),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const passThroughComplete = (row: HousingPassThroughRow) =>
  row.entityType !== undefined &&
  row.entityName !== undefined &&
  row.entityId !== undefined &&
  row.buildingIdentificationNumber !== undefined &&
  row.credit !== undefined &&
  row.passive !== undefined;

const buildingsOf = (inputs: ResolverInputs) =>
  getCaLowIncomeHousingBuildingFacts(inputs.facts).map(buildingRowOf);

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaLowIncomeHousingPassThroughFacts(inputs.facts)
    .map(passThroughRowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

/*
 * Prior-year unallowed passive code 172 credits on FTB 3801-CR column (b).
 * Included when no current-year code 172 credit is stated the legacy way on
 * FTB 3801-CR column (a), so FTB 3521 files to compute lines 7, 12a and 13
 * (ca-3801cr-inst-2025::sec::line-17::b01; law audit 3521-F4).
 */
const priorYearPassiveHousingFactKeys = (inputs: ResolverInputs): string[] =>
  statedAsPassiveCredit(inputs)
    ? []
    : getCaPassiveCreditFacts(inputs.facts)
        .filter(
          ({ value }) =>
            value?.creditCode === CA_LOW_INCOME_HOUSING_CODE &&
            value.column === "prior_year_unallowed" &&
            (amount(value.amount) ?? 0) > 0,
        )
        .map(({ key }) => key);

/*
 * The fact keys that put a California low-income housing credit on the
 * return: a building the taxpayer owns, a pass-through credit row, a 2024
 * carryover above 0, or a prior-year unallowed passive code 172 credit on
 * FTB 3801-CR column (b) (when not using the legacy column (a) path).
 */
export function lowIncomeHousingCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_LOW_INCOME_HOUSING_KEYS.carryover) ?? 0) > 0;
  return [
    ...buildingsOf(inputs).map((row) => row.factKey),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_LOW_INCOME_HOUSING_KEYS.carryover] : []),
    ...priorYearPassiveHousingFactKeys(inputs),
  ];
}

/* A 2025 credit of code 172 stated as an FTB 3801-CR fact (column (a)) next to FTB 3521. */
const statedAsPassiveCredit = (inputs: ResolverInputs) =>
  getCaPassiveCreditFacts(inputs.facts).some(
    ({ value }) =>
      value?.creditCode === CA_LOW_INCOME_HOUSING_CODE &&
      value.column === "current" &&
      (amount(value.amount) ?? 0) > 0,
  );

/*
 * Line 5 and its gap, or undefined while the passive answers wait. A
 * building the taxpayer owns is a rental activity, passive for California
 * even for a real estate professional: "California did not conform to this
 * provision. For California purposes, all rental activities are treated as
 * passive activities" (ca-3801cr-inst-2025::sec::material-participation-in-real-property-business-irc-section-469-c-7::b01;
 * "Section 469(c)(7) ... shall not apply", ca-rtc-2025::sec::s17561::a).
 */
function line5Of(
  inputs: ResolverInputs,
  buildings: HousingBuildingRow[],
  rows: HousingPassThroughRow[],
): { line5?: number; gap?: string } {
  if (statedAsPassiveCredit(inputs)) return { gap: STATED_TWICE_GAP };
  const owned = buildings.filter((row) => (row.credit ?? 0) > 0);
  const waits =
    buildings.some((row) => row.credit === undefined) ||
    rows.some((row) => row.passive === undefined || row.credit === undefined);
  if (waits) return {};
  const passiveRows = rows.filter((row) => row.passive === true);
  return { line5: sum(...owned.map((row) => row.credit), ...passiveRows.map((row) => row.credit)) };
}

/* Lines 2 to 6 and 8; a line waits while an answer it adds waits. */
function figuresOf(
  inputs: ResolverInputs,
  buildings: HousingBuildingRow[],
  rows: HousingPassThroughRow[],
): { figures: HousingFigures; passiveGap?: string } {
  const buildingCredits = buildings.map((row) => row.credit);
  const line2 = buildingCredits.some((credit) => credit === undefined)
    ? undefined
    : line2Of(buildingCredits as number[]);
  const rowsWait = rows.some((row) => row.credit === undefined || row.entityType === undefined);
  const line3 = rowsWait
    ? undefined
    : line3Of(CA_HOUSING_ENTITY_TYPES.map((type) => columnDOf(creditsOfType(rows, type))));
  const waits = line2 === undefined && buildings.length > 0;
  const line4 = waits || rowsWait ? undefined : line4Of(line2, line3);
  const { line5, gap } = line5Of(inputs, buildings, rows);
  const line6 = line4 === undefined || line5 === undefined ? undefined : line6Of(line4, line5);
  const carryover = num(inputs, CA_LOW_INCOME_HOUSING_KEYS.carryover);
  const line8 = carryover === undefined ? undefined : roundDollars(atLeast(0, carryover));
  return { figures: { line2, line3, line4, line5, line6, line8 }, passiveGap: gap };
}

/* The credits of one line 3 row, whole dollars each. */
export const creditsOfType = (rows: HousingPassThroughRow[], type: string): number[] =>
  rows.filter((row) => row.entityType === type).map((row) => row.credit ?? 0);

/* The answers the form reads that are missing or not complete. */
function missingOf(
  inputs: ResolverInputs,
  buildings: HousingBuildingRow[],
  rows: HousingPassThroughRow[],
): string[] {
  return [
    ...buildings.filter((row) => !buildingComplete(row)).map((row) => row.factKey),
    ...rows.filter((row) => !passThroughComplete(row)).map((row) => row.factKey),
    ...(num(inputs, CA_LOW_INCOME_HOUSING_KEYS.carryover) === undefined
      ? [CA_LOW_INCOME_HOUSING_KEYS.carryover]
      : []),
  ];
}

/*
 * Who files: "Use form FTB 3521, Low-Income Housing Credit, if you are an
 * owner of a residential rental project providing low-income housing in
 * California. Also, use form FTB 3521 to claim a credit that was ...
 * Passed through from S corporations, estates, trusts, partnerships, or
 * limited liability companies" (ca-3521-inst-2025::sec::a-purpose::b01), and
 * "To claim this credit, attach a copy of form FTB 3521 to your tax return"
 * (ca-100s-sched-k1-inst-2025::sec::line-13a-low-income-housing-credit::b01),
 * and a taxpayer with a carryover from 2024 (line 8). The form files with a
 * California return that has one of these (an answer not stated yet counts,
 * so it is asked). The explicit decision still wins: false is a taxpayer who
 * does not claim the credit.
 */
export function resolve3521Info(inputs: ResolverInputs): Form3521FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = lowIncomeHousingCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} low-income housing credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3521": resolution }, missingInputs: { "form-3521": [] } };
  }
  const buildings = buildingsOf(inputs);
  const rows = passThroughRowsOf(inputs);
  const { figures, passiveGap } = figuresOf(inputs, buildings, rows);
  const carryoverThroughDisregardedSmllc =
    (figures.line8 ?? 0) > 0 &&
    inputs.factByKey.get(CA_LOW_INCOME_HOUSING_KEYS.carryoverThroughDisregardedSmllc) === true;
  const throughLlc =
    carryoverThroughDisregardedSmllc ||
    [...buildings, ...rows].some((row) => row.throughDisregardedSmllc);
  const llcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return {
    mustFile: { "form-3521": resolution },
    missingInputs: {
      "form-3521": [...missingOf(inputs, buildings, rows), ...llcTaxMissing(throughLlc, llcTaxes)],
    },
    form3521: {
      buildings,
      passThroughRows: rows,
      figures,
      passiveGap,
      carryoverThroughDisregardedSmllc,
      llcTaxes,
    },
  };
}
