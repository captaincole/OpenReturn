import { sum } from "../../money.js";
import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";
import { makeBusinessFactKey } from "./business.js";
import { makeFarmFactKey } from "./farm.js";
import { makeFarmRentalFactKey } from "./farmRental.js";
import { makeRentalFactKey } from "./rental.js";
import { form1099KeysOnForm8919 } from "./uncollectedWages.js";

export interface MiscIncomeFactValue {
  payerName: string;
  payerTin?: string;
  /* The businessId (business.ts) when the form reports Schedule C income: its boxes are in that business's gross receipts. */
  businessId?: string;
  /* The farmId (farm.ts) when box 9 reports Schedule F crop insurance proceeds (line 6a / 41). */
  farmId?: string;
  /* The farmId (farmRental.ts) when box 9 reports Form 4835 crop-share farm rental crop insurance proceeds (line 5a). */
  farmRentalId?: string;
  /*
   * The propertyId (rental.ts) of the rental real estate or royalty property whose
   * Schedule E line 3 (box 1) or line 4 (box 2) includes the amount. The property
   * fact states the line; this form is where the amount starts.
   */
  rentalPropertyId?: string;
  /* Box 1 is rent of personal property, not from a business: Schedule 1 line 8l includes it. */
  personalPropertyRental?: boolean;
  box1?: number; // Rents
  box2?: number; // Royalties
  box3?: number; // Other income
  box4?: number; // Federal income tax withheld
  box5?: number; // Fishing boat proceeds
  box6?: number; // Medical and health care payments
  box7?: boolean; // Direct sales of $5,000 or more (checkbox)
  box8?: number; // Substitute payments in lieu of dividends or interest
  box9?: number; // Crop insurance proceeds
  box10?: number; // Gross proceeds paid to an attorney
  box11?: number; // Fish purchased for resale
  box12?: number; // Section 409A deferrals
  box13?: boolean; // FATCA filing requirement
  box14?: number; // Excess golden parachute payments
  box15?: number; // Nonqualified deferred compensation
  box16?: number; // State tax withheld
  box17?: string; // State / payer's state number
  box18?: number; // State income
}

export interface MiscIncomeFact {
  accountSlug: string;
  misc: MiscIncomeFactValue;
  sourceFact: TaxFactRow;
}

const MISC_CATEGORY = "other";
const MISC_KEY_RE = /^account\.([^.]+)\.misc$/;

export function makeMiscIncomeFactKey(accountSlug: string): string {
  return `account.${accountSlug}.misc`;
}

export function isMiscIncomeFactKey(key: string): boolean {
  return MISC_KEY_RE.test(key);
}

export function isMiscIncomeFact(fact: TaxFactRow): boolean {
  return fact.category === MISC_CATEGORY && MISC_KEY_RE.test(fact.key);
}

export function parseMiscIncomeFact(fact: TaxFactRow): MiscIncomeFact | null {
  if (fact.category !== MISC_CATEGORY) return null;
  const match = fact.key.match(MISC_KEY_RE);
  if (!match) return null;
  const [, accountSlug] = match;
  return { accountSlug, misc: fact.value as MiscIncomeFactValue, sourceFact: fact };
}

export function getMiscIncomeFacts(facts: FactsView): MiscIncomeFact[] {
  const out: MiscIncomeFact[] = [];
  for (const fact of facts.byCategory(MISC_CATEGORY)) {
    const parsed = parseMiscIncomeFact(fact);
    if (parsed !== null) out.push(parsed);
  }
  return out;
}

type Row = { key: string; value: unknown; category: string };

const businessIdOf = (row: Row): string | undefined =>
  (row.value as MiscIncomeFactValue | undefined)?.businessId;

/* The 1099-MISC facts: each with its key and businessId. */
function miscRows(facts: ReadonlyArray<Row>): Row[] {
  return facts.filter((fact) => fact.category === MISC_CATEGORY && MISC_KEY_RE.test(fact.key));
}

/*
 * The 1099-MISCs that pay no business: their box 3 is Schedule 1 line 8z. A
 * 1099-MISC that a Form 8919 firm names holds wages (Form 1040 line 1g), so it
 * is left out (irs-8919-form-2025::sec::lines-1-through-5::b02, b03).
 */
export function miscIncomeNotForBusiness(facts: ReadonlyArray<Row>): Row[] {
  const onForm8919 = form1099KeysOnForm8919(facts);
  return miscRows(facts).filter(
    (row) => businessIdOf(row) === undefined && !onForm8919.has(row.key),
  );
}

/*
 * The keys of the 1099-MISCs whose businessId names no business fact. Cade must
 * ask which business each one belongs to, as for a 1099-NEC.
 */
export function unlinkedMiscIncomeKeys(facts: ReadonlyArray<Row>): string[] {
  const factKeys = new Set(facts.map((fact) => fact.key));
  return miscRows(facts)
    .filter((row) => {
      const businessId = businessIdOf(row);
      return businessId !== undefined && !factKeys.has(makeBusinessFactKey(businessId));
    })
    .map((row) => row.key);
}

const positive = (amount: number | undefined) => (amount ?? 0) > 0;

/*
 * The keys of the 1099-MISCs whose box 1 rents or box 2 royalties have no place
 * yet. Box 1 goes on Schedule E line 3 (irs-1040se-inst-2025::sec::line-3::b01),
 * box 2 on line 4 (::line-4::b01), or Schedule C for a business (both blocks);
 * box 1 rent of personal property outside a business on Schedule 1 line 8l
 * (irs-1040-inst-2025::sec::line-8l::b01). A form that names a business is in its
 * gross receipts; otherwise it names the rental property whose fact exists, or
 * says its box 1 is personal property rent. Cade asks for the rest.
 */
export function unsettledMiscRentsAndRoyaltiesKeys(facts: ReadonlyArray<Row>): string[] {
  const factKeys = new Set(facts.map((fact) => fact.key));
  const settled = (misc: MiscIncomeFactValue) => {
    const onProperty =
      misc.rentalPropertyId !== undefined && factKeys.has(makeRentalFactKey(misc.rentalPropertyId));
    const rentsPlaced = !positive(misc.box1) || onProperty || misc.personalPropertyRental === true;
    const royaltiesPlaced = !positive(misc.box2) || onProperty;
    return misc.businessId !== undefined || (rentsPlaced && royaltiesPlaced);
  };
  return miscRows(facts)
    .filter((row) => !settled(row.value as MiscIncomeFactValue))
    .map((row) => row.key);
}

/* Box 1 and box 2 of the 1099-MISCs that name a rental property, by the property's fact key. */
export function miscRentsAndRoyaltiesByProperty(
  facts: ReadonlyArray<Row>,
): Map<string, { rents: number; royalties: number }> {
  const linked = miscRows(facts)
    .map((row) => row.value as MiscIncomeFactValue)
    .filter((misc) => misc.businessId === undefined && misc.rentalPropertyId !== undefined);
  const ids = [...new Set(linked.map((misc) => misc.rentalPropertyId as string))];
  return new Map(
    ids.map((id) => {
      const forms = linked.filter((misc) => misc.rentalPropertyId === id);
      return [
        makeRentalFactKey(id),
        {
          rents: sum(...forms.map((misc) => misc.box1)),
          royalties: sum(...forms.map((misc) => misc.box2)),
        },
      ];
    }),
  );
}

/*
 * The keys of the 1099-MISCs whose box 9 (crop insurance proceeds) has no place
 * yet. Box 9 goes on Schedule F line 6a / 41 (irs-1040sf-inst-2025::sec::lines-4a-and-4b::b03)
 * or Form 4835 line 5a. A form with box 9 must name an existing farm fact (farmId)
 * or farm rental fact (farmRentalId); Cade asks for the rest.
 */
export function unsettledMiscCropInsuranceKeys(facts: ReadonlyArray<Row>): string[] {
  const factKeys = new Set(facts.map((fact) => fact.key));
  const settled = (misc: MiscIncomeFactValue) => {
    if (!positive(misc.box9)) return true;
    const onFarm = misc.farmId !== undefined && factKeys.has(makeFarmFactKey(misc.farmId));
    const onFarmRental =
      misc.farmRentalId !== undefined && factKeys.has(makeFarmRentalFactKey(misc.farmRentalId));
    return onFarm || onFarmRental;
  };
  return miscRows(facts)
    .filter((row) => !settled(row.value as MiscIncomeFactValue))
    .map((row) => row.key);
}

/* Box 9 of the 1099-MISCs that name a Schedule F farm, by the farm's fact key. */
export function miscCropInsuranceByFarm(facts: ReadonlyArray<Row>): Map<string, number> {
  const linked = miscRows(facts)
    .map((row) => row.value as MiscIncomeFactValue)
    .filter((misc) => misc.farmId !== undefined && positive(misc.box9));
  const ids = [...new Set(linked.map((misc) => misc.farmId as string))];
  return new Map(
    ids.map((id) => {
      const forms = linked.filter((misc) => misc.farmId === id);
      return [makeFarmFactKey(id), sum(...forms.map((misc) => misc.box9))];
    }),
  );
}
