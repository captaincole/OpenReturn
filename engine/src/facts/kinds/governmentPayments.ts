/*
 * One fact per Form 1099-G (certain government payments). Box 1 goes on
 * Schedule 1 line 7 (irs-1040-inst-2025::sec::line-7::b01) and on Schedule CA
 * (540) line 7 column B, as California does not tax it. Box 4 goes on Form 1040
 * line 25b. The other boxes are held as printed; no line reads them yet.
 */

import { sum } from "../../money.js";
import { makeFarmFactKey } from "./farm.js";
import { makeFarmRentalFactKey } from "./farmRental.js";

type FactRow = { key: string; value: unknown; category: string };

export interface GovernmentPaymentsFactValue {
  payerName: string;
  payerTin?: string;
  accountNumber?: string;
  /* The farmId (farm.ts) when box 7 or box 9 reports Schedule F agricultural program payments or market gain. */
  farmId?: string;
  /* The farmId (farmRental.ts) when box 7 or box 9 reports Form 4835 crop-share farm rental payments or market gain. */
  farmRentalId?: string;
  box1?: number; // Unemployment compensation
  box2?: number; // State or local income tax refunds, credits, or offsets
  box3?: string; // Box 2 amount is for tax year
  box4?: number; // Federal income tax withheld
  box5?: number; // RTAA payments
  box6?: number; // Taxable grants
  box7?: number; // Agriculture payments
  box8?: boolean; // Box 2 is trade or business income (checkbox)
  box9?: number; // Market gain
  box10a?: string; // State
  box10b?: string; // State identification no.
  box11?: number; // State income tax withheld
}

const GOVERNMENT_PAYMENTS_CATEGORY = "other";

/* One payer can send several 1099-Gs (one per spouse or account), so the key also holds an id for the form. */
export function makeGovernmentPaymentsFactKey(payerSlug: string, formId: string): string {
  return `payer.${payerSlug}.1099g.${formId}`;
}

export function isGovernmentPaymentsFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 4 && parts[0] === "payer" && parts[2] === "1099g";
}

export function getGovernmentPaymentsFacts(
  facts: ReadonlyArray<FactRow>,
): GovernmentPaymentsFactValue[] {
  return facts
    .filter(
      (fact) =>
        fact.category === GOVERNMENT_PAYMENTS_CATEGORY && isGovernmentPaymentsFactKey(fact.key),
    )
    .map((fact) => fact.value as GovernmentPaymentsFactValue);
}

const positive = (amount: number | undefined) => (amount ?? 0) > 0;

function governmentPaymentRows(facts: ReadonlyArray<FactRow>): FactRow[] {
  return facts.filter(
    (fact) =>
      fact.category === GOVERNMENT_PAYMENTS_CATEGORY && isGovernmentPaymentsFactKey(fact.key),
  );
}

/*
 * The keys of the 1099-Gs whose box 7 (agriculture payments) or box 9 (market
 * gain) have no place yet. Box 7 goes on Schedule F line 4a or 6a (or Form 4835
 * line 3a or 5a), and box 9 goes in line 4a and marketGain (irs-1040sf-inst-2025
 * ::sec::part-i::b02, ::lines-4a-and-4b::b01). A form with either box must name
 * an existing farm fact (farmId) or farm rental fact (farmRentalId); Cade asks
 * for the rest.
 */
export function unsettledGovernmentFarmPaymentKeys(facts: ReadonlyArray<FactRow>): string[] {
  const factKeys = new Set(facts.map((fact) => fact.key));
  const settled = (gov: GovernmentPaymentsFactValue) => {
    if (!positive(gov.box7) && !positive(gov.box9)) return true;
    const onFarm = gov.farmId !== undefined && factKeys.has(makeFarmFactKey(gov.farmId));
    const onFarmRental =
      gov.farmRentalId !== undefined && factKeys.has(makeFarmRentalFactKey(gov.farmRentalId));
    return onFarm || onFarmRental;
  };
  return governmentPaymentRows(facts)
    .filter((row) => !settled(row.value as GovernmentPaymentsFactValue))
    .map((row) => row.key);
}

/* Box 7 and box 9 of the 1099-Gs that name a Schedule F farm, by the farm's fact key. */
export function governmentFarmPaymentsByFarm(
  facts: ReadonlyArray<FactRow>,
): Map<string, { box7: number; box9: number }> {
  const linked = governmentPaymentRows(facts)
    .map((row) => row.value as GovernmentPaymentsFactValue)
    .filter((gov) => gov.farmId !== undefined && (positive(gov.box7) || positive(gov.box9)));
  const ids = [...new Set(linked.map((gov) => gov.farmId as string))];
  return new Map(
    ids.map((id) => {
      const forms = linked.filter((gov) => gov.farmId === id);
      return [
        makeFarmFactKey(id),
        {
          box7: sum(...forms.map((gov) => gov.box7)),
          box9: sum(...forms.map((gov) => gov.box9)),
        },
      ];
    }),
  );
}
