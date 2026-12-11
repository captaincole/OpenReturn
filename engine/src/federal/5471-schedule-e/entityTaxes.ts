/*
 * The foreign income taxes of a disregarded entity or foreign branch that a
 * controlled foreign corporation owns, on the corporation's Schedule E. "If
 * you are required to attach Form 8858 to Form 5471, the amounts reported on
 * certain schedules on Form 8858 must be included ... Form 8858, Schedule J
 * [in] Schedules E and E-1 (Form 5471)" (irs-5471-inst-2025::sec::question-3a::b01);
 * the owner of a disregarded entity's assets "is considered to pay the tax"
 * (cfr-26-2025::sec::s1.901-2::f-4-ii); and "If the tax is paid or accrued by
 * the pass-through entity, enter the name of such entity"
 * (::section-1-taxes-paid-or-accrued-directly-by::b01). Each Schedule J tax
 * becomes a Section 1 row under the entity's name, with the columns Schedule
 * J lacks stated on the tax (EntityTaxOnScheduleE). An entity the filer
 * already lists as a payor by hand adds nothing, so no tax counts twice.
 */

import type {
  ForeignCorporationFactValue,
  ForeignCorporationScheduleEValue,
  ForeignDisregardedEntityFact,
  ForeignEntityIncomeTax,
  ScheduleECategory,
  ScheduleEDirectTax,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { digitsOf } from "../5471/copy.js";
import { usesPaymentDateRate, type CorporationTerms } from "./lines.js";

/* The corporation's Schedule E with its entities' taxes added, and the entity facts still waiting for an answer. */
export interface WithEntityTaxes {
  answers: ForeignCorporationScheduleEValue;
  waitingOn: string[];
}

interface Corporation {
  fact: ForeignCorporationFactValue;
}

const normalizedId = (value: string | undefined) => (value ?? "").trim().toUpperCase();
const normalizedDigits = (value: string | undefined) =>
  value === undefined ? "" : digitsOf(value);
const sameId = (left: string, right: string) => left !== "" && left === right;

/* The entity's tax owner is this corporation: the same owner on the return, and the same EIN or reference ID. */
export function ownedByCorporation(
  fde: ForeignDisregardedEntityFact,
  corporation: Corporation,
): boolean {
  if ((fde.value.owner ?? "taxpayer") !== corporation.fact.owner) return false;
  if (fde.value.taxOwner.kind !== "cfc") return false;
  const party = fde.value.taxOwner.party;
  const sameEin = sameId(
    normalizedDigits(corporation.fact.ein),
    normalizedDigits(party.usIdentifyingNumber),
  );
  return (
    sameEin || sameId(normalizedId(corporation.fact.referenceId), normalizedId(party.referenceId))
  );
}

/* A Section 1 row the filer stated names the entity as payor (column (a) or (b)). */
function listedByHand(
  fde: ForeignDisregardedEntityFact,
  answers: ForeignCorporationScheduleEValue,
) {
  const ein = normalizedDigits(fde.value.ein);
  const reference = normalizedId(fde.value.referenceId);
  const name = fde.value.nameAndAddress.trim().toLowerCase();
  const rows = answers.categories.flatMap((category) => category.directTaxes ?? []);
  return rows.some((row) => {
    if (sameId(ein, normalizedDigits(row.payorId))) return true;
    if (sameId(reference, normalizedId(row.payorId))) return true;
    const payor = row.payorName.trim().toLowerCase();
    return payor !== "" && name.startsWith(payor);
  });
}

/* Line a: Schedule J's passive and general categories are PAS and GEN; another category needs the stated code. */
function codeOf(tax: ForeignEntityIncomeTax): string | undefined {
  if (tax.form5471ScheduleE?.code !== undefined) return tax.form5471ScheduleE.code;
  if (tax.category === "passive") return "PAS";
  if (tax.category === "general") return "GEN";
  return undefined;
}

/* The Section 1 row of one Schedule J tax, or undefined while an answer it needs is missing. */
function rowOf(
  fde: ForeignDisregardedEntityFact,
  tax: ForeignEntityIncomeTax,
  terms: CorporationTerms,
): ScheduleEDirectTax | undefined {
  const extra = tax.form5471ScheduleE;
  if (extra === undefined) return undefined;
  const row: ScheduleEDirectTax = {
    payorName: fde.value.nameAndAddress,
    payorId: fde.value.ein ?? fde.value.referenceId ?? "",
    country: tax.country,
    foreignTaxYearEnd: tax.foreignTaxYearEnd,
    incomeSubjectToTax: extra.incomeSubjectToTax,
    usSourceIncome: extra.usSourceIncome,
    localCurrency: tax.currency,
    taxInLocalCurrency: tax.amount,
    rateException: extra.rateException,
    paidOn: tax.paidOnForSpotRate,
    useProvisionalYearEndRate: tax.useProvisionalYearEndRate,
    taxInFunctionalCurrency: extra.taxInFunctionalCurrency,
    group: extra.group,
  };
  // Schedule J took a payment-date or year-end rate: Schedule E needs the exception that allows it.
  const spotOnScheduleJ =
    tax.paidOnForSpotRate !== undefined || tax.useProvisionalYearEndRate === true;
  if (spotOnScheduleJ && !usesPaymentDateRate(row, terms)) return undefined;
  return row;
}

/* The categories with one more row in the category of `code` (a new category when there is none). */
function withRow(
  categories: ScheduleECategory[],
  code: string,
  row: ScheduleEDirectTax,
): ScheduleECategory[] {
  const index = categories.findIndex((category) => category.code === code);
  if (index === -1) return [...categories, { code, directTaxes: [row] }];
  return categories.map((category, at) =>
    at === index ? { ...category, directTaxes: [...(category.directTaxes ?? []), row] } : category,
  );
}

export function withEntityTaxes(
  corporation: Corporation,
  answers: ForeignCorporationScheduleEValue,
  fdes: readonly ForeignDisregardedEntityFact[],
  terms: CorporationTerms,
): WithEntityTaxes {
  let categories = answers.categories;
  const waitingOn: string[] = [];
  const owned = fdes.filter(
    (fde) => ownedByCorporation(fde, corporation) && !listedByHand(fde, answers),
  );
  for (const fde of owned) {
    const taxes = (fde.value.incomeTaxes ?? []).filter((tax) => roundDollars(tax.amount) !== 0);
    for (const tax of taxes) {
      const code = codeOf(tax);
      const row = rowOf(fde, tax, terms);
      if (code === undefined || row === undefined) {
        if (!waitingOn.includes(fde.key)) waitingOn.push(fde.key);
        continue;
      }
      categories = withRow(categories, code, row);
    }
  }
  return { answers: { ...answers, categories }, waitingOn };
}
