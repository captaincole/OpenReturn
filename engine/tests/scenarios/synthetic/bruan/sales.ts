/*
 * The Form 4797 sales that report Bruan's gains on Schedule H Part I and
 * Part V (README.md). Under the gain deferral method he recognizes the
 * remaining built-in gain "that would have been allocated to the U.S.
 * transferor if the section 721(c) partnership had sold the section 721(c)
 * property immediately before the acceleration event"
 * (cfr-26-2025::sec::s1.721(c)-4::c-1), and for the part of a section 367
 * transfer outside section 367 (cfr-26-2025::sec::s1.721(c)-5::e). So each
 * gain is reported as a sale of the property on the date of its event, and
 * the event names the sale (reportedOnSaleKey).
 *
 * Bruan created the patents, the process and the designs by his own work. In
 * his hands, and in the hands of a partnership that holds them with his
 * basis, they are neither capital assets nor section 1231 property (sections
 * 1221(a)(3) and 1231(b)(1)(C)), so the gain is ordinary: Form 4797 Part II.
 * The polishing machine is equipment he bought; its depreciation covers its
 * gain, so all of it is section 1245 recapture: Part III. Each column (f) is
 * his basis at contribution (Schedule G), and the gross sales price is that
 * basis plus the gain he recognizes, so each row reports the gain and no
 * more. He does not work in Halvren's business, so no business on his return
 * used the property, and the gains are net investment income on Form 8960.
 */

import {
  NO_BUSINESS,
  makeBusinessPropertySaleFactKey,
  type BusinessPropertySaleFactValue,
} from "../../../../src/facts/index.js";

export const SALE_KEYS = {
  lensCoatingPatent: makeBusinessPropertySaleFactKey("lens-coating-patent"),
  thinFilmProcess: makeBusinessPropertySaleFactKey("thin-film-process"),
  polishingMachine: makeBusinessPropertySaleFactKey("polishing-machine"),
  coatingFormulaPatent: makeBusinessPropertySaleFactKey("coating-formula-patent"),
  curingOvenDesign: makeBusinessPropertySaleFactKey("curing-oven-design"),
  lensTintingPatent: makeBusinessPropertySaleFactKey("lens-tinting-patent"),
} as const;

/* Property he created: ordinary whatever the holding period, no depreciation stated. */
const created = (
  description: string,
  dateAcquired: string,
  dateSold: string,
  basis: number,
  gain: number,
): BusinessPropertySaleFactValue => ({
  description,
  kind: "ordinary",
  dateAcquired,
  dateSold,
  grossSalesPrice: basis + gain,
  costOrOtherBasis: basis,
  businessId: NO_BUSINESS,
});

export const bruanSales: Array<{ key: string; value: BusinessPropertySaleFactValue }> = [
  {
    // Schedule H Part I row 1: full acceleration, the remaining built-in gain.
    key: SALE_KEYS.lensCoatingPatent,
    value: created(
      "Lens-coating patent (sec. 721(c))",
      "2019-08-20",
      "2025-03-14",
      780000,
      412350.4,
    ),
  },
  {
    // Part I row 2: the section 734 adjustment less the section 731(a) gain.
    key: SALE_KEYS.thinFilmProcess,
    value: created("Thin-film process (sec. 721(c))", "2018-05-14", "2025-06-30", 600000, 83250),
  },
  {
    // Part I row 3: the regulatory allocation. Bought for $900,000; $260,000 of depreciation.
    key: SALE_KEYS.polishingMachine,
    value: {
      description: "Polishing machine (sec. 721(c))",
      kind: "section_1245",
      dateAcquired: "2020-02-03",
      dateSold: "2025-09-30",
      grossSalesPrice: 640000 + 18725.6,
      costOrOtherBasis: 900000,
      depreciationAllowed: 260000,
      businessId: NO_BUSINESS,
    },
  },
  {
    // Part V row 1: 40% of $300,000 is outside section 367.
    key: SALE_KEYS.coatingFormulaPatent,
    value: created(
      "Coating-formula patent (sec. 721(c))",
      "2017-10-02",
      "2025-05-30",
      20000,
      120000,
    ),
  },
  {
    // Part V row 2 (indirect): 40% of $75,000.50.
    key: SALE_KEYS.curingOvenDesign,
    value: created("Curing-oven design (sec. 721(c))", "2019-03-11", "2025-09-09", 210000, 30000.2),
  },
  {
    // Part V row 3: 40% of $52,345.
    key: SALE_KEYS.lensTintingPatent,
    value: created("Lens-tinting patent (sec. 721(c))", "2020-06-15", "2025-12-01", 180000, 20938),
  },
];
