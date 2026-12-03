/*
 * Married taxpayers with separate main homes: "If both you and your spouse
 * owned and lived apart in separate main homes, the limit on the amount of the
 * credit applies to each of you separately ... If you are filing a joint
 * return ... 1. Complete lines 17a through 30 of a separate Form 5695 for each
 * main home. 2. Figure the amount to be entered on line 30 of both forms and
 * enter the combined amount on line 30 of one of the forms"
 * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b03).
 * Copy 0 is the taxpayer's main home and holds the combined line 30; copy 1 is
 * the spouse's. With one main home there is one copy and nothing changes.
 */

import type {
  EnergyHomeAddress,
  EnergyImprovementItem,
  EnergyInvoiceFactValue,
} from "../../facts/index.js";
import type { Form5695FilingInfo } from "./filingInfo.js";

export const SPOUSE_HOME_COPY = 1;

const isSpouseHome = (invoice: EnergyInvoiceFactValue): boolean => invoice.spouseMainHome === true;

/* A joint return with an invoice for the spouse's separate main home. */
export function separateMainHomes(info: Form5695FilingInfo): boolean {
  return (
    info.filingStatus === "married_filing_jointly" && (info.energyInvoices ?? []).some(isSpouseHome)
  );
}

export const isSpouseHomeCopy = (info: Form5695FilingInfo): boolean =>
  info.form5695Copy === SPOUSE_HOME_COPY;

/* The invoices of this copy's main home; every invoice with one main home. */
export function copyInvoices(info: Form5695FilingInfo): readonly EnergyInvoiceFactValue[] {
  const invoices = info.energyInvoices ?? [];
  if (!separateMainHomes(info)) return invoices;
  return invoices.filter((invoice) => isSpouseHome(invoice) === isSpouseHomeCopy(info));
}

/* The items of this copy's main home; every item with one main home. */
export function copyItems(info: Form5695FilingInfo): readonly EnergyImprovementItem[] {
  if (!separateMainHomes(info)) return info.energyItems ?? [];
  return copyInvoices(info).flatMap((invoice) => invoice.items);
}

/* The FilingInfo of each main home's copy: one, or the taxpayer's and the spouse's. */
export function mainHomeViews(info: Form5695FilingInfo): Form5695FilingInfo[] {
  if (!separateMainHomes(info)) return [info];
  return [
    { ...info, form5695Copy: 0 },
    { ...info, form5695Copy: SPOUSE_HOME_COPY },
  ];
}

/* Line 17d of the spouse's copy: the first address its invoices name. */
export function spouseMainHomeAddress(info: Form5695FilingInfo): EnergyHomeAddress | undefined {
  return (info.energyInvoices ?? []).filter(isSpouseHome).find((invoice) => invoice.home)?.home;
}

/* An invoice for the spouse's main home waits for that home's address. */
export const spouseHomeAddressWaits = (
  info: Form5695FilingInfo,
  invoice: EnergyInvoiceFactValue,
): boolean => separateMainHomes(info) && isSpouseHome(invoice) && invoice.home === undefined;
