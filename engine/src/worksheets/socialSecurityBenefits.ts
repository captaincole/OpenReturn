/*
 * 1040 instructions (2025), Social Security Benefits Worksheet. Form 1040 line
 * 6b (federal/1040/income.ts) handles the Pub. 915 exceptions before it calls
 * this worksheet: it adds Form 4563 line 15 and takes Schedule B line 2 with
 * Form 8815, and it is a gap for the lump-sum election, Form 8839, Form 2555
 * and the Pub. 590-A worksheets.
 */

import { atLeast, atMost, roundRatio } from "../money.js";
import type { FilingStatus } from "../values.js";

export interface SocialSecurityInputs {
  /** Line 1: SSA-1099 box 5 total. */
  benefits: number;
  /** Line 3: 1040 lines 1z + 2b + 3b + 4b + 5b + 7a + 8. */
  otherIncome: number;
  /** Line 4: 1040 line 2a (tax-exempt interest). */
  taxExemptInterest: number;
  /** Line 6: Schedule 1 lines 11 through 20, plus 23 and 25. */
  adjustments: number;
  filingStatus: FilingStatus;
  livedApartAllYear?: boolean;
}

export interface SocialSecurityBreakdown {
  line2: number;
  line5: number;
  line7: number;
  /** Undefined when MFS lived with the spouse (lines 8–15 are skipped). */
  line8?: number;
  line16: number;
  line17: number;
  /** 1040 line 6b. */
  taxable: number;
}

interface SocialSecurityThresholds {
  base: number;
  adjusted: number;
}

/* Lines 8 and 10. */
//@ pure
function bases(i: SocialSecurityInputs): SocialSecurityThresholds | undefined {
  if (i.filingStatus === "married_filing_jointly") return { base: 32000, adjusted: 12000 };
  if (i.filingStatus === "married_filing_separately") {
    if (i.livedApartAllYear !== true) return undefined;
  }
  return { base: 25000, adjusted: 9000 };
}

/*
 * "You repaid any benefits in 2025 and your total repayments (box 4) were more
 * than your total benefits for 2025 (box 3). None of your benefits are taxable
 * for 2025" (irs-1040-inst-2025::sec::use-the-social-security-benefits::b01).
 * Box 5 is then negative, and "a negative figure in box 5 of one form is used
 * to offset a positive figure in box 5 of another form"
 * (irs-pub-915-2025::sec::repayments-more-than-gross::b01): a net of 0 or less
 * leaves nothing taxable, and the worksheet is not used.
 */
//@ pure
export function socialSecurityTaxable(i: SocialSecurityInputs): SocialSecurityBreakdown {
  if (i.benefits <= 0) {
    return { line2: 0, line5: 0, line7: 0, line8: undefined, line16: 0, line17: 0, taxable: 0 };
  }
  const line2 = roundRatio(i.benefits, 2);
  const line5 = line2 + i.otherIncome + i.taxExemptInterest;
  const line17 = roundRatio(17 * i.benefits, 20);
  if (!(i.adjustments < line5)) {
    return { line2, line5, line7: 0, line8: undefined, line16: 0, line17, taxable: 0 };
  }
  const line7 = line5 - i.adjustments;
  const thresholds = bases(i);
  if (thresholds === undefined) {
    // MFS and lived with the spouse: skip lines 8–15; line 16 = line 7 × 85%.
    const line16 = roundRatio(17 * line7, 20);
    return {
      line2,
      line5,
      line7,
      line8: undefined,
      line16,
      line17,
      taxable: atMost(line16, line17),
    };
  }
  if (!(thresholds.base < line7)) {
    return { line2, line5, line7, line8: thresholds.base, line16: 0, line17, taxable: 0 };
  }
  const line9 = line7 - thresholds.base;
  const line11 = atLeast(0, line9 - thresholds.adjusted);
  const line12 = atMost(line9, thresholds.adjusted);
  const line13 = roundRatio(line12, 2);
  const line14 = atMost(line2, line13);
  const line15 = roundRatio(17 * line11, 20);
  const line16 = line14 + line15;
  return {
    line2,
    line5,
    line7,
    line8: thresholds.base,
    line16,
    line17,
    taxable: atMost(line16, line17),
  };
}
