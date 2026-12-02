/*
 * Line 8's box and the seller's identification next to line 8b
 * (irs-1040sa-inst-2025::sec::line-8::b01–b03, line-8b::b02). Pure: the
 * resolver reads the answers, these functions decide what prints.
 */

/*
 * "Check the box on line 8 if you had one or more home mortgages in 2025 with an
 * outstanding balance and you didn't use all of your home mortgage proceeds from
 * those loans to buy, build, or substantially improve your home"
 * (irs-1040sa-inst-2025::sec::line-8::b01).
 */
export function proceedsNotAllForHome(
  form1098Loan: boolean | undefined,
  otherLoan: boolean | undefined,
): boolean {
  return form1098Loan === true || otherLoan === true;
}

export const MIXED_USE_GAP =
  "The Form 1098 loan's proceeds were not all used to buy, build, or improve the home (the line 8 box): Pub. 936 figures the deductible part of its interest (irs-1040sa-inst-2025::sec::line-8::b03), and the engine does not model that worksheet.";

/*
 * Line 8a with the box checked for the Form 1098 loan: "See Pub. 936 to figure
 * your deduction if you must check the box on line 8" (line-8::b03), and "Only
 * enter on line 8a the deductible mortgage interest and points that were reported
 * to you on Form 1098" (line-8a::b01). No interest has nothing to limit.
 */
export function mixedUseGap(
  interestForm1098: number | undefined,
  form1098Loan: boolean | undefined,
): string | undefined {
  return form1098Loan === true && (interestForm1098 ?? 0) > 0 ? MIXED_USE_GAP : undefined;
}

export interface SellerIdentification {
  name?: string;
  identifyingNumber?: string;
  address?: string;
}

/*
 * "Write that person's name, identifying number, and address on the dotted lines
 * next to line 8b" (line-8b::b02). Undefined until all three are stated.
 */
export function sellerLine(seller: SellerIdentification): string | undefined {
  const { name, identifyingNumber, address } = seller;
  if (name === undefined || identifyingNumber === undefined || address === undefined) {
    return undefined;
  }
  return `${name}, ${identifyingNumber}, ${address}`;
}

export const SHARED_FORM_1098_GAP =
  'Line 8b includes interest reported on another borrower\'s Form 1098: a paper return names that person in an attached statement and prints "See attached" (irs-1040sa-inst-2025::sec::line-8b::b02), and the engine writes no attached statements.';
