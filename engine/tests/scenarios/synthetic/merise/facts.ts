/*
 * A made-up taxpayer (README.md): every name and amount is invented. The
 * documents in docs/ print the same objects (generate-docs.ts). The sales are
 * recorded as Cade's record-employer-shares tool records them.
 */

import {
  makeReportedBasisFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type TradeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import type { StockPlanSale } from "../../documents/stockPlanSupplement.js";

export const MERISE_USER_ID = "merise-synthetic";
export const MERISE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-22T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MERISE_USER_ID,
  taxYear: MERISE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MERISE = {
  taxpayer: { firstName: "Merise", lastName: "Haldane", ssn: "400-00-1177" },
  street: "418 Cottonwood Bend",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const address = { line1: MERISE.street, city: MERISE.city, state: MERISE.state, zip: MERISE.zip };

/* Box 1 includes the $20,000 value of the shares that vested. */
export const meriseW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Tremalking Software Inc",
  employerEin: "00-0001177",
  employerAddress: { line1: "900 Harbor Glass Way", city: "Austin", state: "TX", zip: "78701" },
  employee: { ...MERISE.taxpayer, address },
  box1: 262000,
  box2: 55000,
  box3: 176100,
  box4: 10918.2,
  box5: 262000,
  box6: 4357,
  box14: [{ label: "RSU", amount: 20000 }],
};

const MERISE_BROKER_SLUG = "windfinder";

const sharesOf = (sale: Omit<TradeFactValue, "description" | "cusip" | "symbol">) => ({
  description: "TREMALKING SOFTWARE INC",
  cusip: "000000AA7",
  symbol: "TRMK",
  ...sale,
});

/* The two sales with the $0 that box 1e prints, and the supplement's row for each. */
export const MERISE_STOCK_PLAN_SALES: StockPlanSale[] = [
  {
    // 100 shares vested at $80 and sold at $87.
    sale: sharesOf({
      tradeId: "trmk-2025-05-20-q100",
      quantity: 100,
      dateAcquired: "03/14/25",
      dateSold: "05/20/25",
      proceeds: 8700,
      costBasis: 0,
    }),
    ordinaryIncome: 8000,
    adjustedCostBasis: 8000,
    adjustedGain: 700,
    grantType: "RSU",
    grantNumber: "RS4471",
  },
  {
    // 120 shares vested at $100 and sold at $102.50.
    sale: sharesOf({
      tradeId: "trmk-2025-11-12-q120",
      quantity: 120,
      dateAcquired: "09/15/25",
      dateSold: "11/12/25",
      proceeds: 12300,
      costBasis: 0,
    }),
    ordinaryIncome: 12000,
    adjustedCostBasis: 12000,
    adjustedGain: 300,
    grantType: "RSU",
    grantNumber: "RS4471",
  },
];

const SUPPLEMENT = "Stock Plan Transactions Supplement (docs/03-stock-plan-supplement.pdf).";

/*
 * One sale: box 1e stays $0, and column (g) takes the income that was in wages.
 * "Increase your basis by any amount you included in income upon grant or
 * exercise of the option" (irs-8949-inst-2025::sec::part-ii::b23); code B with
 * box A: "Correct the error by entering an adjustment in column (g)" (b31).
 */
const saleFacts = ({ sale, ordinaryIncome, adjustedCostBasis }: StockPlanSale): TaxFactRow[] => [
  fact(
    "investment_income",
    makeTradeFactKey(MERISE_BROKER_SLUG, sale.tradeId),
    { ...sale, adjustmentCode: "B", adjustmentAmount: -ordinaryIncome },
    `Form 1099-B (docs/02-1099-b-windfinder.pdf) prints a basis of $0. ${SUPPLEMENT}`,
  ),
  fact(
    "capital_gains",
    makeReportedBasisFactKey(MERISE_BROKER_SLUG, sale.tradeId),
    adjustedCostBasis,
    SUPPLEMENT,
  ),
];

const identity = (key: string, value: string) =>
  identityFact({
    userId: MERISE_USER_ID,
    taxYear: MERISE_TAX_YEAR,
    suffix: key,
    value,
    sourceNote: "Verbal, 2026-12-22.",
  });

export const meriseFacts: TaxFactRow[] = [
  identity("name.first", MERISE.taxpayer.firstName),
  identity("name.last", MERISE.taxpayer.lastName),
  identity("ssn", MERISE.taxpayer.ssn),
  identity("dob", "06/02/1988"),
  identity("address.street", MERISE.street),
  identity("address.city", MERISE.city),
  identity("address.state", MERISE.state),
  identity("address.zip", MERISE.zip),
  identity("occupation", "Software engineer"),
  identity("phone", "5125550117"),
  fact("wages", makeW2FactKey("tremalking-software"), meriseW2, "W-2 (docs/01-w2-tremalking.pdf)."),
  ...MERISE_STOCK_PLAN_SALES.flatMap(saleFacts),
];
