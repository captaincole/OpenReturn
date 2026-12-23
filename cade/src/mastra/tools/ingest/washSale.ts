import { zeroAmountAllowed } from "@openreturn/engine";
import { isVariousDate, type Form8949Box, type TradeFactValue } from "@openreturn/engine/facts";

/* The fields of one sale that its Form 8949 columns (f) and (g) come from. */
export interface WashSaleInput {
  description: string;
  dateAcquired?: string;
  dateSold: string;
  proceeds: number;
  costBasis?: number;
  adjustmentCode?: string;
  adjustmentAmount?: number;
  washSaleLossDisallowed?: number;
}

type TradeAdjustment = Pick<TradeFactValue, "adjustmentCode" | "adjustmentAmount">;

const WASH_SALE_CODE = "W";

const hasWashSaleCode = (code: string | undefined): boolean =>
  (code ?? "").toUpperCase().includes(WASH_SALE_CODE);

const cents = (amount: number): number => Math.round(amount * 100);

/*
 * The column (g) amount of the other codes: as stated, else 0 when every
 * other code lets column (g) hold -0- (code B on box B, E, H or K: "enter the
 * correct basis in column (e), and enter -0- in column (g)",
 * irs-8949-inst-2025::sec::part-ii::b31). Undefined when it is not known.
 */
function otherCodesAmount(code: string, amount: number | undefined, box: Form8949Box) {
  if (amount !== undefined) return amount;
  return zeroAmountAllowed(code, box) ? 0 : undefined;
}

/*
 * Form 1099-B box 1g (Form 1099-DA box 1i), the wash sale loss disallowed, is
 * Form 8949 code W: "Enter "W" in column (f). Enter as a positive number in
 * column (g) the amount of the loss not allowed"
 * (irs-1040sd-inst-2025::sec::wash-sales::b02; irs-8949-inst-2025::sec::part-ii::b38).
 * With another code, column (f) takes every code and column (g) "the net
 * adjustment" (irs-8949-inst-2025::sec::part-ii::b29). A stated code W
 * already holds the wash sale; the wash sale amount then only fills a missing
 * amount. An amount of 0 is no wash sale. Undefined when the two cannot be
 * netted: another code with no known amount, or an amount with no code that
 * is not the wash sale amount.
 */
export function adjustmentWithWashSale(
  input: WashSaleInput,
  box: Form8949Box,
): TradeAdjustment | undefined {
  const wash = input.washSaleLossDisallowed ?? 0;
  const statedCode = input.adjustmentCode;
  const statedAmount = input.adjustmentAmount;
  if (wash === 0) return { adjustmentCode: statedCode, adjustmentAmount: statedAmount };
  if (hasWashSaleCode(statedCode)) {
    return { adjustmentCode: statedCode, adjustmentAmount: statedAmount ?? wash };
  }
  const otherCode = (statedCode ?? "").trim().toUpperCase();
  if (otherCode === "") {
    const sameAmount = statedAmount === undefined || statedAmount === wash;
    return sameAmount ? { adjustmentCode: WASH_SALE_CODE, adjustmentAmount: wash } : undefined;
  }
  const other = otherCodesAmount(otherCode, statedAmount, box);
  if (other === undefined) return undefined;
  return { adjustmentCode: `${otherCode}${WASH_SALE_CODE}`, adjustmentAmount: other + wash };
}

/* A row with one printed acquisition date is one lot; VARIOUS or a blank date can hold several. */
const isOneLot = (input: WashSaleInput): boolean =>
  input.dateAcquired !== undefined &&
  input.dateAcquired.trim() !== "" &&
  !isVariousDate(input.dateAcquired);

/*
 * Section 1091(a) disallows only a loss: "no deduction shall be allowed under
 * section 165" (usc-26-2025::sec::s1091::a). So the amount is never negative,
 * and for one lot it is never more than the loss of the sale. A row of
 * several lots (VARIOUS) nets their gains and losses, so its disallowed loss
 * can be more than the row's net loss: the amount stands. With no basis (a
 * noncovered sale) the loss is not known yet, and the amount stands.
 */
function washSaleFitsTheLoss(input: WashSaleInput): boolean {
  const wash = input.washSaleLossDisallowed ?? 0;
  if (wash < 0) return false;
  if (wash === 0 || input.costBasis === undefined || !isOneLot(input)) return true;
  const loss = Math.max(0, cents(input.costBasis) - cents(input.proceeds));
  return cents(wash) <= loss;
}

/* Why the tool refuses this sale, or undefined when its wash sale is usable. */
export function washSaleRefusal(input: WashSaleInput, box: Form8949Box): string | undefined {
  const sale = `Sale "${input.description}" (${input.dateSold})`;
  if (!washSaleFitsTheLoss(input)) {
    return `${sale}: the wash sale loss disallowed must be a positive amount no larger than the loss (cost basis minus proceeds). Check that the amount is the wash sale loss disallowed and not another box.`;
  }
  if (adjustmentWithWashSale(input, box) === undefined) {
    return `${sale}: the wash sale loss disallowed cannot be combined with the other adjustment as given. Pass adjustmentCode with every code, W included, and adjustmentAmount with the net column (g) amount.`;
  }
  return undefined;
}
