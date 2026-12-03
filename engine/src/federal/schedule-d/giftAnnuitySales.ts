/*
 * A charitable gift annuity's capital gain: "If you are the beneficiary of a
 * charitable gift annuity and receive a Form 1099-R showing an amount in box
 * 3, report the box 3 amount on Part II with box F or box L checked. Enter
 * "Form 1099-R" in column (a). Enter the box 3 amount in column (d). Also,
 * complete column (h)" (irs-8949-inst-2025::sec::part-ii::b09, b10). The payer
 * enters "Code F in box 7" for a charitable gift annuity
 * (irs-1099r-inst-2025::sec::box-3-capital-gain-included-in-box-2a::b01).
 * Columns (b), (c) and (e) stay blank.
 */

import {
  hasDistributionCode,
  isRetirementDistributionFactKey,
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  type RetirementDistributionFactValue,
  type TradeFactValue,
} from "../../facts/index.js";
import { noDocumentSales, type DocumentSales } from "./distributionSales.js";

type FactRow = { key: string; value: unknown; category: string };

const CHARITABLE_GIFT_ANNUITY = "F";

/* A Form 1099-R with code F and an amount in box 3. */
export function isGiftAnnuityGain(distribution: RetirementDistributionFactValue): boolean {
  return (
    typeof distribution.box7 === "string" &&
    hasDistributionCode(distribution, [CHARITABLE_GIFT_ANNUITY]) &&
    (distribution.box3 ?? 0) > 0
  );
}

/* payer.<slug>.distributions.<id> → its slug and id. */
const partsOf = (key: string) => {
  const parts = key.split(".");
  return { payerSlug: parts[1] ?? "", distributionId: parts[3] ?? "" };
};

function giftAnnuityForms(facts: ReadonlyArray<FactRow>) {
  return facts.filter(
    (row) =>
      row.category === "retirement" &&
      isRetirementDistributionFactKey(row.key) &&
      isGiftAnnuityGain(row.value as RetirementDistributionFactValue),
  );
}

export const giftAnnuityFormKeys = (facts: ReadonlyArray<FactRow>): string[] =>
  giftAnnuityForms(facts).map((row) => row.key);

/*
 * Form 1040 line 5b takes "the part taxed as ordinary income (box 2a minus box
 * 3)" (irs-pub-525-2025::sec::other-income::b06). The engine's line 5b
 * (federal/1040/rowTaxable.ts) still takes all of box 2a, so the box 3 gain
 * would count twice: Schedule D lines 7, 15 and 16 are a gap until line 5b
 * takes box 3 off.
 */
export function giftAnnuityGap(formKeys: readonly string[]): string {
  return `Form 1099-R ${formKeys.join(", ")}: a charitable gift annuity's box 3 capital gain is on Form 8949, and Form 1040 line 5b still counts it as ordinary income (box 2a minus box 3 is not figured yet; irs-pub-525-2025::sec::other-income::b06).`;
}

export function giftAnnuitySales(facts: ReadonlyArray<FactRow>): DocumentSales {
  const out = noDocumentSales();
  for (const row of giftAnnuityForms(facts)) {
    const distribution = row.value as RetirementDistributionFactValue;
    const { payerSlug, distributionId } = partsOf(row.key);
    const tradeId = `gift-annuity-${payerSlug}-${distributionId}`;
    const trade: TradeFactValue = {
      tradeId,
      description: "Form 1099-R",
      noShareCount: true,
      dateSold: "",
      proceeds: distribution.box3 ?? 0,
      basisColumnBlank: true,
    };
    out.rows.push({
      key: makeTradeFactKey(payerSlug, tradeId),
      value: trade,
      category: "investment_income",
    });
    out.boxes.push([makeForm8949BoxDecisionKey(tradeId), "partII.boxF"]);
  }
  return out;
}
