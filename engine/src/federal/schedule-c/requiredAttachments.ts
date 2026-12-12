/*
 * The documents a Schedule C needs with the return. Part III of the form
 * (irs-1040sc-face-2025::sec::face-part-iii::b01) asks for two explanations:
 * line 33c, "Other (attach explanation)", for a method of valuing closing
 * inventory that is neither cost nor the lower of cost or market; and line
 * 34, "If 'Yes,' attach explanation", for a change in determining quantities,
 * costs or valuations between opening and closing inventory. The taxpayer
 * writes each one. Each business files its own Schedule C, so each business
 * needs its own.
 */

import type { BusinessFactValue } from "../../facts/index.js";
import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { ScheduleCFilingInfo } from "./filingInfo.js";

const PART_III = "irs-1040sc-face-2025::sec::face-part-iii::b01";

/* "business.<id>" names its business by the id. */
const idOf = (businessKey: string): string => businessKey.slice(businessKey.indexOf(".") + 1);

/* One need for each business that sells goods and passes the test. */
function businessesThat(
  info: ScheduleCFilingInfo,
  test: (business: BusinessFactValue) => boolean,
): AttachmentNeed[] {
  const businesses = info.businesses ?? [];
  const keys = info.businessKeys ?? [];
  return businesses.flatMap((business, index) => {
    const key = keys[index];
    if (key === undefined || business.sellsGoods !== true || !test(business)) return [];
    return [{ instance: idOf(key), about: business.name ?? business.activity }];
  });
}

export const scheduleCAttachments: ReadonlyArray<DeclaredAttachment<ScheduleCFilingInfo>> = [
  {
    id: "schedule-c.inventory-method-explanation",
    title: "Explanation of the method used to value closing inventory (Schedule C line 33c)",
    kind: "taxpayer_statement",
    source: PART_III,
    requiredFor: (info) =>
      businessesThat(
        info,
        (business) => business.costOfGoodsSold?.inventoryMethods?.includes("other") === true,
      ),
  },
  {
    id: "schedule-c.inventory-change-explanation",
    title:
      "Explanation of the change in determining quantities, costs or valuations of inventory (Schedule C line 34)",
    kind: "taxpayer_statement",
    source: PART_III,
    requiredFor: (info) =>
      businessesThat(info, (business) => business.costOfGoodsSold?.inventoryChange === true),
  },
];
