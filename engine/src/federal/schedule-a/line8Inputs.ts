/* The answers line 8's box and line 8b's seller identification read (line8.ts). */

import { MORTGAGE_KEYS } from "../../facts/index.js";
import { num, text, type ResolverInputs } from "../../resolverInputs.js";
import { mixedUseGap, proceedsNotAllForHome, sellerLine, SHARED_FORM_1098_GAP } from "./line8.js";

function flag(inputs: ResolverInputs, key: string): boolean | undefined {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
}

export interface Line8Answers {
  /* The line 8 box. */
  proceedsNotAllForHome: boolean;
  /* Why line 8a cannot print the Form 1098 interest: the box is checked for that loan. */
  mixedUseGap?: string;
  /* The seller's name, identifying number and address next to line 8b. */
  sellerIdentification?: string;
  /* Why the line 8b identification cannot print: an attached statement. */
  sharedForm1098Gap?: string;
}

export function line8Answers(inputs: ResolverInputs): Line8Answers {
  const form1098Loan = flag(inputs, MORTGAGE_KEYS.form1098ProceedsNotAllForHome);
  const paidToSeller = flag(inputs, MORTGAGE_KEYS.paidToSeller);
  const seller = {
    name: text(inputs, MORTGAGE_KEYS.sellerName),
    identifyingNumber: text(inputs, MORTGAGE_KEYS.sellerIdentifyingNumber),
    address: text(inputs, MORTGAGE_KEYS.sellerAddress),
  };
  const shared = flag(inputs, MORTGAGE_KEYS.interestOnOtherPersonsForm1098) === true;
  return {
    proceedsNotAllForHome: proceedsNotAllForHome(
      form1098Loan,
      flag(inputs, MORTGAGE_KEYS.otherProceedsNotAllForHome),
    ),
    mixedUseGap: mixedUseGap(num(inputs, MORTGAGE_KEYS.interestForm1098), form1098Loan),
    sellerIdentification: paidToSeller === true ? sellerLine(seller) : undefined,
    sharedForm1098Gap: shared ? SHARED_FORM_1098_GAP : undefined,
  };
}

/*
 * An answer about a loan whose interest is on line 8b: who was paid, the line 8
 * box for that loan, or another borrower's Form 1098 for it. Each one exists
 * only with line 8b interest, so line 8b's amount must be stated with it.
 */
function statesLine8bLoan(inputs: ResolverInputs): boolean {
  return (
    flag(inputs, MORTGAGE_KEYS.paidToSeller) !== undefined ||
    flag(inputs, MORTGAGE_KEYS.otherProceedsNotAllForHome) === true ||
    flag(inputs, MORTGAGE_KEYS.interestOnOtherPersonsForm1098) === true
  );
}

/*
 * Line 8b's amount is asked once an answer about its loan is stated; without
 * it the line is blank and the deduction drops with nothing to ask. Line 8b's
 * interest asks whether some went to the seller, and a seller's identification
 * is asked once it did (line-8b::b02: "you may have to pay a $50 penalty"
 * without it). The box answers are optional: absent, all proceeds went to the home.
 */
export function line8bAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const interest = num(inputs, MORTGAGE_KEYS.interestNotForm1098);
  const amount = statesLine8bLoan(inputs) ? { [MORTGAGE_KEYS.interestNotForm1098]: interest } : {};
  if ((interest ?? 0) <= 0) return amount;
  const paidToSeller = flag(inputs, MORTGAGE_KEYS.paidToSeller);
  return {
    ...amount,
    [MORTGAGE_KEYS.paidToSeller]: paidToSeller,
    ...(paidToSeller === true
      ? {
          [MORTGAGE_KEYS.sellerName]: text(inputs, MORTGAGE_KEYS.sellerName),
          [MORTGAGE_KEYS.sellerIdentifyingNumber]: text(
            inputs,
            MORTGAGE_KEYS.sellerIdentifyingNumber,
          ),
          [MORTGAGE_KEYS.sellerAddress]: text(inputs, MORTGAGE_KEYS.sellerAddress),
        }
      : {}),
  };
}
