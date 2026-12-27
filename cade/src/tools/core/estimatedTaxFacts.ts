import {
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  estimatedTaxPaymentOf,
  isDollars,
  isEstimatedTaxPaymentFactKey,
  isPaymentTotalKey,
  makeEstimatedTaxPaymentFactKey,
  type EstimatedTaxPaymentFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";

interface StatedFact {
  key: string;
  value?: unknown;
  corrects?: boolean;
}

const PAYMENT_FAMILY = /^(estimated_tax|estimated_payments|ca_payments)\./;
const PAYMENT_KEYS: string[] = [
  makeEstimatedTaxPaymentFactKey("<slug>"),
  ...Object.values(ESTIMATED_TAX_KEYS),
  ...Object.values(CA_PAYMENT_KEYS),
].filter((key) => PAYMENT_FAMILY.test(key));

const DAY = z.iso.date().optional();

/*
 * The four 2025 payments were due from April 15, 2025 to January 15, 2026
 * (irs-2210-inst-2025::sec::table-1-estimated-tax-payments::b01), and the last
 * one for 2024 on January 15, 2025. A payment outside those days is often for
 * another year, and its date cannot say: the user must.
 */
const LAST_DUE_DAY_FOR_2024 = "2025-01-15";
const LAST_DUE_DAY_FOR_2025 = "2026-01-15";

/* Why record-tax-facts does not take a payment: the return would leave it out, or count another year's. */
export function paymentRefusal({ key, value }: StatedFact): string | undefined {
  const got = `Got ${JSON.stringify(value)}.`;
  if (isPaymentTotalKey(key)) {
    if (isDollars(value)) return undefined;
    return `"${key}" holds one total, a number in dollars, 0 for none. ${got}`;
  }
  if (!isEstimatedTaxPaymentFactKey(key)) {
    if (!PAYMENT_FAMILY.test(key) || PAYMENT_KEYS.includes(key)) return undefined;
    return `No form reads "${key}". The payment keys are ${PAYMENT_KEYS.join(", ")}.`;
  }
  /* The forms read a saved null, false or "" as none. A new payment says none with a 0. */
  const payment = value || value === 0 ? estimatedTaxPaymentOf(value) : undefined;
  if (!payment || !DAY.safeParse(payment.date).success) {
    return `"${key}" holds a payment for 2025: { date: "YYYY-MM-DD", amount }, or the amount alone when the user does not know the day. An amount is a number in dollars, 0 for none. ${got}`;
  }
  const { date, taxYear } = payment;
  if (date === undefined || taxYear === 2025) return undefined;
  if (date > LAST_DUE_DAY_FOR_2024 && date <= LAST_DUE_DAY_FOR_2025) return undefined;
  return `"${key}" was paid on ${date}: a payment made by ${LAST_DUE_DAY_FOR_2024} is usually the last one for 2024, and one after ${LAST_DUE_DAY_FOR_2025} is usually for 2026 or goes with an extension (${ESTIMATED_TAX_KEYS.extensionPayment}). Ask the user which tax year it was for. For 2025, record it again with taxYear: 2025 in the value.`;
}

/* The slug of the one payment that stands for all of them, when the user knows only the year's total. */
const TOTAL_KEY = makeEstimatedTaxPaymentFactKey("total");

const inWords = ({ amount, date }: EstimatedTaxPaymentFactValue) =>
  `$${amount}${date === undefined ? "" : ` on ${date}`}`;

/* The payment under each key; the last fact of a key wins. */
const paymentsByKey = (facts: readonly StatedFact[]) =>
  new Map(
    facts
      .filter((fact) => isEstimatedTaxPaymentFactKey(fact.key))
      .map(({ key, value }) => [key, estimatedTaxPaymentOf(value)]),
  );

/*
 * Why record-tax-facts does not take these payments beside the facts already
 * recorded (newest first). Two payments under one key would count as one, and
 * the year's total beside the payments in it would count twice. Code cannot tell
 * another payment from the first one corrected, so the call says which.
 */
export function paymentConflicts(
  payments: readonly StatedFact[],
  recorded: readonly StatedFact[],
): string[] {
  const held = paymentsByKey([...recorded].reverse());
  const given = paymentsByKey(payments);
  const conflicts = payments.flatMap(({ key, corrects }) => {
    const before = held.get(key);
    if (corrects) {
      return held.has(key)
        ? []
        : `"${key}" holds nothing to correct. Payments on file: ${[...held.keys()].join(", ") || "none"}. Use the key of the payment, or leave out corrects for a new payment.`;
    }
    if (!before?.amount || !given.get(key)?.amount) return [];
    return `"${key}" already holds a payment of ${inWords(before)}. The same payment needs no second call. To correct it or add its day, call again with this key and corrects: true. Another payment, such as the spouse's, gets a key of its own.`;
  });
  const counted = [...new Map([...held, ...given])].filter(([, payment]) => payment?.amount);
  if (counted.length > 1 && counted.some(([key]) => key === TOTAL_KEY)) {
    const keys = counted.map(([key]) => key).join(", ");
    conflicts.push(
      `"${TOTAL_KEY}" is the year's total, so these would count twice: ${keys}. Keep the total or the payments in it: record 0 under each key to leave out, in the same call or one before it. A total that leaves some of them out, such as one spouse's, is one payment: give it another slug.`,
    );
  }
  return conflicts;
}
