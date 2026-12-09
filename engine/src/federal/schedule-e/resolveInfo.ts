import {
  BUSINESS_INTEREST_LIMIT_KEY,
  RENTAL_KEYS,
  getRemicResidualInterestFacts,
  miscRentsAndRoyaltiesByProperty,
  rentalsOnReturn,
  unsettledMiscRentsAndRoyaltiesKeys,
  type RentalFactValue,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve4835Info } from "../4835/resolveInfo.js";
import { ITEMIZE_KEY } from "../8829/deductionChoice.js";
import { withDeclinedRefuelingGap } from "../8911/declined.js";
import { form8582K1Activities } from "../passThrough/form8582Rows.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import type { LimitContext } from "../passThrough/limits.js";
import { limitContextOf } from "../passThrough/receipts.js";
import { itemsWithRoute, routeEntities } from "../passThrough/routing.js";
import {
  booleanFact,
  isPassiveActivity,
  needsProfessionalAnswer,
  selfRentalState,
  spousePropertiesOnReturn,
} from "../rentals/passive.js";
import { PROPERTY_COLUMNS, qualifiedJointVentureOpen, rentalColumnsOf } from "./columns.js";
import type { ScheduleEFilingInfo } from "./filingInfo.js";
import { deductionChoiceNeeded, netIncomeOrLoss, personalUseUnknown } from "./lines.js";
import { homeCarryoversOpen } from "./personalUse.js";
import { homeParticipation } from "./totals.js";

const MUST_FILE_KEY = "decisions.scope.must_file_schedule_e";

/*
 * Lines 1a, 1b and 2 for rental real estate: the address, a type-8 description
 * and the fair-rental days (irs-1040se-inst-2025::sec::line-1a::b01, ::line-1b::b01,
 * ::line-2::b01). A royalty has none of them.
 */
function missingPropertyAnswer(value: RentalFactValue): boolean {
  // Line 19: an "other" expense needs its description (irs-1040se-inst-2025::sec::line-19::b01).
  if ((value.expenses?.other ?? 0) > 0 && !value.expenses?.otherDescription) return true;
  if (value.propertyType === "royalties") return false;
  return (
    value.address === undefined ||
    value.fairRentalDays === undefined ||
    (value.propertyType === "other" && value.otherTypeDescription === undefined)
  );
}

/*
 * A property whose line 1a–2 answers (the QJV election's tests among them) or
 * personal-use days are unstated, whose
 * line 21 loss waits on the at-risk answer (irs-1040se-inst-2025::sec::line-21::b01),
 * a home whose carryovers from last year are unstated (personalUse.ts), or a
 * real estate professional's home with no participation answer (line 43, totals.ts):
 * ask for the fact again.
 */
function openPropertyKeys(
  properties: Array<{ key: string; value: RentalFactValue }>,
  professional: boolean | undefined,
  linked: ReturnType<typeof miscRentsAndRoyaltiesByProperty>,
  status: string | undefined,
): string[] {
  return properties
    .filter(
      ({ key, value }) =>
        missingPropertyAnswer(value) ||
        qualifiedJointVentureOpen(value, status) ||
        missingMiscAmount(value, linked.get(key)) ||
        personalUseUnknown(value) ||
        homeCarryoversOpen(value) ||
        (value.allInvestmentAtRisk === undefined && (netIncomeOrLoss(value) ?? 0) < 0) ||
        formerPassiveActivity(value, professional) ||
        (professional === true && homeParticipation(value) === undefined) ||
        selfRentalIncomeOverPriorLoss(value),
    )
    .map((property) => property.key);
}

/*
 * A property that a 1099-MISC names: line 3 includes its box 1 and line 4 its box
 * 2 (irs-1040se-inst-2025::sec::line-3::b01, ::line-4::b01). The property fact
 * states the line, so it must state the amount the form starts.
 */
function missingMiscAmount(
  value: RentalFactValue,
  misc: { rents: number; royalties: number } | undefined,
): boolean {
  if (!misc) return false;
  return (
    (misc.rents > 0 && value.rentsReceived === undefined) ||
    (misc.royalties > 0 && value.royaltiesReceived === undefined)
  );
}

/*
 * A nonpassive property with a prior-year unallowed loss is a former passive
 * activity (irs-8582-inst-2025::sec::former-passive-activities::b01); its loss is not
 * modeled, so lines 22 and 25 wait (totals.ts columnLoss): ask for it again.
 */
function formerPassiveActivity(value: RentalFactValue, professional: boolean | undefined): boolean {
  return (
    isPassiveActivity(value, professional) === false &&
    (value.priorYearUnallowedLoss ?? 0) > 0 &&
    value.disposedOfEntirely !== true
  );
}

/*
 * MANUAL EDIT: a self-rental's net income over a prior-year loss allows that loss
 * outside Form 8582 (irs-pub-925-2025::sec::disclosure-requirement::b05), which is not
 * modeled, so line 22 waits (totals.ts allowedPassiveLoss): ask for it again.
 */
function selfRentalIncomeOverPriorLoss(value: RentalFactValue): boolean {
  return selfRentalState(value, netIncomeOrLoss(value)) === "waits";
}

/*
 * MANUAL EDIT: line 22 waits on each property's passive status, and lines 22
 * and 43 on the real estate professional answer: ask for them (as Form 8582 does).
 */
function passiveAnswers(
  columns: Array<{ key: string; value: RentalFactValue }>,
  professional: boolean | undefined,
): Record<string, unknown> {
  const hasRental = needsProfessionalAnswer(columns.map(({ value }) => value));
  const open = columns.filter(
    ({ value }) =>
      isPassiveActivity(value, professional) === undefined &&
      (value.propertyType === "royalties" || professional !== undefined),
  );
  return {
    ...(hasRental ? { [RENTAL_KEYS.realEstateProfessional]: professional } : {}),
    ...Object.fromEntries(open.map((property) => [property.key, undefined])),
  };
}

/*
 * MANUAL EDIT: the K-1 answers Parts II and III wait on: a K-1 or holding fact
 * that cannot be read, a spouse's K-1 on a separate return, a K-1 with no
 * holding, and an answer the loss limits or routes wait on (passThrough/routing.ts).
 */
function passThroughOpenKeys(inputs: ResolverInputs): string[] {
  const status = filingStatusOf(inputs);
  const k1 = passThroughEntitiesOnReturn(inputs.facts, spousePropertiesOnReturn(status));
  const waiting = routeEntities(k1.entities, limitContextOf(inputs)).flatMap((routed) =>
    routed.kind === "waiting" ? routed.factKeys : [],
  );
  return [...k1.malformedKeys, ...k1.spouseKeys, ...k1.missingHoldingKeys, ...waiting];
}

/*
 * The K-1s that file Schedule E: every partnership and S corporation K-1
 * (Part II), and a trust K-1 with an item for Part III
 * (irs-1040se-inst-2025::sec::part-iii::b01). A trust K-1 whose items all go
 * elsewhere (Schedule B, Schedule D, Form 1040) files it only while it is
 * unsupported (line 41 shows the gap) or waits on an answer.
 */
function k1sOnScheduleE(
  k1: ReturnType<typeof passThroughEntitiesOnReturn>,
  context: LimitContext,
): string[] {
  const routed = routeEntities(k1.entities, context);
  return routed
    .filter(
      ({ entity, kind }) =>
        entity.form !== "1041" ||
        itemsWithRoute(entity, "schedule_e_part_iii").length > 0 ||
        kind !== "routed" ||
        k1.missingHoldingKeys.includes(entity.holdingKey),
    )
    .map(({ entity }) => entity.key);
}

/*
 * MANUAL EDIT: Part IV's REMIC residual interests (part-iv::b01). A spouse's is
 * on a joint return only; an unknown status counts it until known, as a spouse's
 * property. A REMIC with an answer line 38 or 39 needs waits on its key.
 */
function remicsOnReturn(inputs: ResolverInputs) {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  return getRemicResidualInterestFacts(inputs.facts).filter(
    (remic) => remic.owner === "taxpayer" || joint,
  );
}

/*
 * irs-1040se-inst-2025::sec::general-instructions::b01: Schedule E reports income
 * or loss from rental real estate and royalties (Part I), and from partnerships,
 * S corporations, estates, trusts and REMICs (Parts II–IV). Each part has its
 * facts: a rental or royalty property fact (Part I), a Schedule K-1 (Parts II
 * and III), a REMIC residual interest (Part IV) and Form 4835 (line 40) each
 * file the schedule. A fact
 * whose amounts are not numbers leaves the question open, so Cade asks again.
 * Line A asks every filer about payments that require Form 1099, line B only
 * after a yes (irs-1040se-inst-2025::sec::line-a::b01). A spouse's property is on
 * this return only when filing jointly; an unknown status counts it until known.
 * MANUAL EDIT: on a separate return, the taxpayer's part of a joint property
 * (irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b01) or half the
 * rents of a community property (irs-pub-504-2025::sec::community-income::b01)
 * belongs here. The fact holds neither share, so a spouse's or joint property
 * files the schedule and waits on its key, as a spouse's Schedule C business does.
 * MANUAL EDIT: a Schedule K-1 files it too (Parts II and III,
 * irs-1040se-inst-2025::sec::part-ii::b01), and so does any K-1 whose items have no
 * route yet, so its line 41 shows the gap (passThrough/README.md; k1sOnScheduleE).
 */
export function resolveScheduleEInfo(inputs: ResolverInputs): ScheduleEFilingInfo {
  const status = filingStatusOf(inputs);
  const {
    properties: rawProperties,
    spouseKeys,
    malformedKeys,
  } = rentalsOnReturn(inputs.facts, spousePropertiesOnReturn(status));
  const properties = withDeclinedRefuelingGap(rawProperties, inputs);
  const k1 = passThroughEntitiesOnReturn(inputs.facts, spousePropertiesOnReturn(status));
  const paymentsRequire1099 = booleanFact(inputs.factByKey.get(RENTAL_KEYS.paymentsRequire1099));
  const filed1099s = booleanFact(inputs.factByKey.get(RENTAL_KEYS.filedRequired1099s));
  const professional = booleanFact(inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional));
  const rentalFiles = properties.length + spouseKeys.length > 0;
  const context = limitContextOf(inputs);
  const k1Keys = k1sOnScheduleE(k1, context);
  // MANUAL EDIT: Form 4835's net goes on line 40 (irs-4835-inst-2025::sec::face-part-ii::b02).
  const form4835 = resolve4835Info(inputs).mustFile?.["form-4835"];
  const farmRental = form4835?.value === true;
  const remics = remicsOnReturn(inputs);
  const files =
    rentalFiles || farmRental || remics.length > 0 || k1Keys.length + k1.spouseKeys.length > 0;
  const columns = properties.slice(0, PROPERTY_COLUMNS.length);
  const rentalColumns = rentalColumnsOf(inputs);
  /*
   * MANUAL EDIT: a fourth property needs another Schedule E, which the engine does not
   * fill (irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b01): it stays open.
   */
  const overflowKeys = properties.slice(PROPERTY_COLUMNS.length).map((property) => property.key);
  // MANUAL EDIT: a 1099-MISC's rents or royalties with no place yet leave the schedule open (miscIncome.ts).
  const miscOpen = unsettledMiscRentsAndRoyaltiesKeys(inputs.facts);
  const open =
    malformedKeys.length + k1.malformedKeys.length > 0 || (miscOpen.length > 0 && !files);
  return {
    mustFile: {
      "schedule-e": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks: open
          ? []
          : [
              {
                rule: "fallback: a rental real estate or royalty property fact, a Schedule K-1, Form 4835, or a REMIC residual interest",
                value: files,
                triggeredByDecisionKeys: farmRental
                  ? (form4835?.derivation?.triggeredByDecisionKeys ?? [])
                  : [],
                triggeredByFactKeys: [
                  ...(farmRental ? (form4835?.derivation?.triggeredByFactKeys ?? []) : []),
                  ...properties.map((property) => property.key),
                  ...spouseKeys,
                  ...k1Keys,
                  ...k1.spouseKeys,
                  ...remics.map((remic) => remic.key),
                ],
              },
            ],
      }),
    },
    missingInputs: {
      "schedule-e": missingInputs({
        ...Object.fromEntries([...malformedKeys, ...spouseKeys].map((key) => [key, undefined])),
        ...Object.fromEntries(
          openPropertyKeys(
            columns,
            professional,
            miscRentsAndRoyaltiesByProperty(inputs.facts),
            status,
          ).map((key) => [key, undefined]),
        ),
        ...Object.fromEntries(overflowKeys.map((key) => [key, undefined])),
        ...Object.fromEntries(miscOpen.map((key) => [key, undefined])),
        ...Object.fromEntries(passThroughOpenKeys(inputs).map((key) => [key, undefined])),
        ...Object.fromEntries(
          remics.filter((remic) => remic.missing.length > 0).map((remic) => [remic.key, undefined]),
        ),
        ...(rentalFiles ? { [RENTAL_KEYS.paymentsRequire1099]: paymentsRequire1099 } : {}),
        ...passiveAnswers(columns, professional),
        ...(paymentsRequire1099 === true ? { [RENTAL_KEYS.filedRequired1099s]: filed1099s } : {}),
        // A home's limit with interest or taxes waits on the deduction choice (personalUse.ts).
        ...(columns.some(({ value }) => deductionChoiceNeeded(value))
          ? { [ITEMIZE_KEY]: inputs.decisionByKey.get(ITEMIZE_KEY) }
          : {}),
        // Lines 12 and 13 of a rental business wait on the Form 8990 answers (rentals/interestLimit.ts).
        ...(columns.some(({ value }) => value.interestLimitHold?.kind === "waits")
          ? { [BUSINESS_INTEREST_LIMIT_KEY]: undefined }
          : {}),
      }),
    },
    rentalProperties: rentalColumns.properties,
    rentalPropertiesOverflow: rentalColumns.overflow,
    partIInUse: rentalFiles || malformedKeys.length > 0,
    passThroughEntities: k1.entities.length > 0 ? k1.entities : undefined,
    passThroughLimitContext: k1.entities.length > 0 ? context : undefined,
    passiveK1Activities: form8582K1Activities(k1.entities, context),
    rentalPaymentsRequire1099: paymentsRequire1099,
    rentalFiled1099s: filed1099s,
    realEstateProfessional: professional,
    remicResidualInterests: remics.length > 0 ? remics : undefined,
  };
}
