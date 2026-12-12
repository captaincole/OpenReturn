import {
  isW2FactKey,
  makeRentalFactKey,
  readBusinessPropertySaleFacts,
  RENTAL_KEYS,
  rentalsOnReturn,
  SPOUSE_KEYS,
  type RentalFactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { saleAmounts } from "../4797/saleAmount.js";
import { form8582K1Activities, hasPassiveDeductions } from "../passThrough/form8582Rows.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { limitContextOf } from "../passThrough/receipts.js";
import {
  booleanFact,
  isPassiveActivity,
  isRentalActivity,
  needsProfessionalAnswer,
  selfRentalState,
  spousePropertiesOnReturn,
} from "../rentals/passive.js";
import { netIncomeOrLoss } from "../schedule-e/lines.js";
import { placementOf, type ActivitiesInfo } from "./activities.js";
import type { Form8582FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8582";

/* A missing passive answer that is on the property, not the return's professional answer. */
function passiveAnswerOnProperty(
  value: RentalFactValue,
  realEstateProfessional: boolean | undefined,
): boolean {
  return (
    value.propertyType === "royalties" ||
    isRentalActivity(value) !== true ||
    realEstateProfessional !== undefined
  );
}

/*
 * The properties whose place in Part IV or V waits, or that the engine does not
 * model (irs-8582-inst-2025::sec::part-iv-2::b01 and placementOf): ask for the
 * fact again, so the return is not ready while the form is blank.
 */
function undecidedKeys(
  properties: Array<{ key: string; value: RentalFactValue; passive?: boolean }>,
  info: ActivitiesInfo,
  realEstateProfessional: boolean | undefined,
  linkedSaleKeys: ReadonlySet<string>,
): string[] {
  return properties
    .filter((property) => {
      /*
       * A completely disposed rental linked to a Form 4797 sale may have an
       * overall gain at evaluation time and appear on Form 8582 Part IV/V, so
       * check its non-disposition placement answers now.
       */
      const checkValue =
        property.value.disposedOfEntirely === true && linkedSaleKeys.has(property.key)
          ? { ...property.value, disposedOfEntirely: false }
          : property.value;
      const placement = placementOf(
        { factKey: property.key, value: checkValue, passive: property.passive },
        info,
        netIncomeOrLoss(property.value),
      );
      if (placement === "property") return true;
      return (
        placement === "passive" && passiveAnswerOnProperty(property.value, realEstateProfessional)
      );
    })
    .map((property) => property.key);
}

/* The K-1 Part V rows, as Schedule E's resolver puts them in the info. */
function passiveK1Rows(inputs: ResolverInputs) {
  const entities = passThroughEntitiesOnReturn(
    inputs.facts,
    spousePropertiesOnReturn(filingStatusOf(inputs)),
  ).entities;
  return form8582K1Activities(entities, limitContextOf(inputs));
}

// MANUAL EDIT: line 6 adds back excluded adoption benefits (irs-8582-inst-2025::sec::line-6::b01).
function adoptionBenefits(inputs: ResolverInputs): number | undefined {
  const amounts = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap(
      (row) => (row.value as { box12?: Array<{ code: string; amount: number }> }).box12 ?? [],
    )
    .filter((entry) => entry.code.toUpperCase() === "T")
    .map((entry) => entry.amount);
  return amounts.length > 0 ? sum(...amounts) : undefined;
}

/* A self-rental with net income: recharacterized, or waiting on its prior-year loss. */
function offFormSelfRental(value: RentalFactValue): boolean {
  const state = selfRentalState(value, netIncomeOrLoss(value));
  return state === "recharacterized" || state === "waits";
}

/* Expenses or a prior-year unallowed loss: the activity has passive activity deductions. */
function hasDeductions(property: RentalFactValue): boolean {
  const { otherDescription: _description, ...amounts } = property.expenses ?? {};
  return sum(...Object.values(amounts), property.priorYearUnallowedLoss) > 0;
}

/*
 * irs-8582-inst-2025::sec::who-must-file::b01: Form 8582 is filed by anyone with
 * passive activity deductions, including prior-year unallowed losses. The fallback
 * files it for any passive property with expenses, a prior-year loss, or a loss
 * on Form 4797 from a sale the property names (figured from the sale facts,
 * 4797/saleAmount.ts). The
 * exception (rental real estate with active participation only, a loss of $25,000
 * or less, MAGI of $100,000 or less, ...) is not modeled: when it applies, the form
 * allows the whole loss (Part II), so filing it changes no amount.
 */
export function resolve8582Info(inputs: ResolverInputs): Form8582FilingInfo {
  const status = filingStatusOf(inputs);
  const { properties, malformedKeys } = rentalsOnReturn(
    inputs.facts,
    spousePropertiesOnReturn(status),
  );
  const realEstateProfessional = booleanFact(
    inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional),
  );
  const passive = properties.map((property) => ({
    ...property,
    passive: isPassiveActivity(property.value, realEstateProfessional),
  }));
  const open = passive.filter((property) => property.passive === undefined);
  const rentalSales = readBusinessPropertySaleFacts(inputs.facts).sales.filter(
    (sale) => sale.value.rentalId !== undefined,
  );
  const linkedSaleKeys = new Set(
    rentalSales.map((sale) => makeRentalFactKey(sale.value.rentalId ?? "")),
  );
  // A loss on Form 4797 is a passive activity deduction (who-must-file::b01; 4797-F3).
  const amounts = saleAmounts(inputs.facts);
  const saleLossKeys = new Set(
    rentalSales.flatMap((sale) => {
      const amount = amounts.get(sale.key);
      const loss = amount !== undefined && "gainOrLoss" in amount && amount.gainOrLoss < 0;
      return loss ? [makeRentalFactKey(sale.value.rentalId ?? "")] : [];
    }),
  );
  // A completely disposed rental with no Form 4797 sale and a net loss stays off Form 8582 (IRC § 469(g)(1)).
  const offFormDisposedLoss = (key: string, value: RentalFactValue) => {
    if (value.disposedOfEntirely !== true || linkedSaleKeys.has(key)) return false;
    const net = netIncomeOrLoss(value);
    return net !== undefined && net - roundDollars(value.priorYearUnallowedLoss ?? 0) < 0;
  };
  // MANUAL EDIT: a self-rental's net income and its deductions stay off Form 8582 (disclosure-requirement::b05).
  const filing = passive.filter(
    (property) =>
      property.passive &&
      (hasDeductions(property.value) || saleLossKeys.has(property.key)) &&
      !offFormSelfRental(property.value) &&
      !offFormDisposedLoss(property.key, property.value),
  );
  // MANUAL EDIT: a K-1's passive activity with a loss or a carried loss files it too (who-must-file::b01).
  const k1 = passiveK1Rows(inputs);
  // A K-1 the engine cannot put on the form, with a passive loss, files it too: its amounts are then a gap.
  const k1Filing = [
    ...(k1?.rows ?? []).filter(hasPassiveDeductions).map((row) => row.factKey),
    ...(k1?.unmodeledWithDeductions ?? []),
  ];
  const k1Open = k1 !== undefined && !k1.settled;
  const hasRental = needsProfessionalAnswer(properties.map((property) => property.value));
  const livedApart = booleanFact(inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear));
  const info: ActivitiesInfo = { filingStatus: status, livedApartFromSpouseAllYear: livedApart };
  // MANUAL EDIT: MFS spouses who lived together at any time use Part V, not Part IV (part-iv-2::b01).
  const asksLivedApart =
    status === "married_filing_separately" &&
    passive.some(
      (property) =>
        property.passive &&
        property.value.propertyType !== "royalties" &&
        isRentalActivity(property.value) !== false &&
        property.value.activeParticipation === true,
    );
  return {
    adoptionBenefits: adoptionBenefits(inputs),
    mustFile: {
      "form-8582": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          malformedKeys.length > 0 ||
          ((open.length > 0 || k1Open) && filing.length + k1Filing.length === 0)
            ? []
            : [
                {
                  rule: "fallback: a passive rental, royalty or K-1 activity with deductions or a prior-year loss",
                  value: filing.length + k1Filing.length > 0,
                  triggeredByFactKeys: [...filing.map((property) => property.key), ...k1Filing],
                },
              ],
      }),
    },
    missingInputs: {
      "form-8582": missingInputs({
        ...Object.fromEntries(malformedKeys.map((key) => [key, undefined])),
        ...(hasRental ? { [RENTAL_KEYS.realEstateProfessional]: realEstateProfessional } : {}),
        ...Object.fromEntries(
          undecidedKeys(passive, info, realEstateProfessional, linkedSaleKeys).map((key) => [
            key,
            undefined,
          ]),
        ),
        ...(asksLivedApart ? { [SPOUSE_KEYS.livedApartAllYear]: livedApart } : {}),
      }),
    },
  };
}
