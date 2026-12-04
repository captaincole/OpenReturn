/*
 * The inputs of Form 540NR line 73's other taxes beyond the forms it reads:
 * the 5% tax on income under a plan that fails section 409A ("NQDC") and the
 * interest on deferred tax of installment obligations ("IRC Section 453A
 * interest") (ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b01).
 * Form 540's rules figure them (540/otherTaxAnswers.ts) on the amounts
 * California taxes on this return, which the taxpayer states
 * (facts/kinds/caOtherTaxes.ts).
 */

/*
 * DECISION (2026-12-02, by the author, 540nr-2): the line says "Income
 * received under IRC Section 409A is subject to an additional 5% tax plus
 * interest" and names no part
 * (ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b01);
 * the 5% is "of the compensation which is required to be included in gross
 * income" (usc-26-2025::sec::s409a::a-1-B, 5% by ca-rtc-2025::sec::s17508.2::a),
 * and a nonresident's gross income "includes only the gross income from
 * sources within this state" (ca-rtc-2025::sec::s17951::a). The engine
 * follows the statute: the 5% and the 453A interest are figured on the part
 * California taxes, because the line's text is silent on it.
 */

import {
  CA_OTHER_TAX_KEYS,
  readAdditionalTaxAnswers,
  readDeferredTaxObligations,
} from "../../../facts/index.js";
import { section409AIncome } from "../../../federal/schedule-2/resolveInfo.js";
import type { PartAmount } from "../../../lineAmount.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";
import {
  hasResidentialLotInterest,
  installmentInterest,
  nqdcTax,
  residentialLotInterest,
  type Form540OtherTaxInputs,
} from "../540/otherTaxAnswers.js";

export interface Form540NROtherTaxInputs {
  /* There is section 409A income on the federal return (W-2 box 12 code Z, Form 1099-MISC box 15). */
  hasSection409AIncome: boolean;
  /* There is a section 453A obligation on the federal return. */
  hasDeferredTaxObligations: boolean;
  /* The California part of each, as Form 540's rules read them. */
  california: Form540OtherTaxInputs;
}

export function form540NROtherTaxInputs(inputs: ResolverInputs): {
  otherTaxes: Form540NROtherTaxInputs;
  asked: Record<string, unknown>;
} {
  const hasSection409AIncome = section409AIncome(inputs).length > 0;
  const federalObligations = readAdditionalTaxAnswers(inputs.facts).deferredTaxObligations ?? [];
  const hasDeferredTaxObligations = federalObligations.length > 0;
  const californiaIncome = num(inputs, CA_OTHER_TAX_KEYS.section409ACaliforniaIncome);
  const interest = num(inputs, CA_OTHER_TAX_KEYS.section409AInterest);
  const obligations = readDeferredTaxObligations(
    inputs.factByKey.get(CA_OTHER_TAX_KEYS.section453ACaliforniaObligations),
  );
  const residentialLots = hasResidentialLotInterest(inputs);
  const lotInterest = num(inputs, CA_OTHER_TAX_KEYS.section453LInterest);
  return {
    otherTaxes: {
      hasSection409AIncome,
      hasDeferredTaxObligations,
      california: {
        section409AIncome: hasSection409AIncome ? californiaIncome : undefined,
        section409AInterest: interest,
        deferredTaxObligations: hasDeferredTaxObligations ? obligations : undefined,
        hasResidentialLotInterest: residentialLots,
        section453LInterest: lotInterest,
      },
    },
    asked: {
      // The California part; its interest unless that part is 0 (0 is an answer).
      ...(hasSection409AIncome
        ? { [CA_OTHER_TAX_KEYS.section409ACaliforniaIncome]: californiaIncome }
        : {}),
      ...(hasSection409AIncome && californiaIncome !== 0
        ? { [CA_OTHER_TAX_KEYS.section409AInterest]: interest }
        : {}),
      ...(hasDeferredTaxObligations
        ? { [CA_OTHER_TAX_KEYS.section453ACaliforniaObligations]: obligations }
        : {}),
      // The interest on the California tax California's return figures (caOtherTaxes.ts).
      ...(residentialLots ? { [CA_OTHER_TAX_KEYS.section453LInterest]: lotInterest } : {}),
    },
  };
}

/*
 * NQDC on Form 540NR: Form 540's 5% plus the stated interest, on the
 * California part. "none" with no such income; blank while an answer waits.
 */
export function nonresidentNqdcTax(found: Form540NROtherTaxInputs | undefined): PartAmount {
  if (found?.hasSection409AIncome !== true) return "none";
  if (found.california.section409AIncome === undefined) return undefined;
  return nqdcTax(found.california);
}

/* IRC Section 453A interest on the California obligations; blank while the list waits. */
export function nonresidentInstallmentInterest(
  found: Form540NROtherTaxInputs | undefined,
): PartAmount {
  if (found?.hasDeferredTaxObligations !== true) return "none";
  if (found.california.deferredTaxObligations === undefined) return undefined;
  return installmentInterest(found.california);
}

/* IRC Section 453 interest on a timeshare or residential lot: the stated California amount. */
export const nonresidentResidentialLotInterest = (
  found: Form540NROtherTaxInputs | undefined,
): PartAmount => residentialLotInterest(found?.california);
