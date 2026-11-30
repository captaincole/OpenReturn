/*
 * The rows of Form 1118's deemed paid schedules (C, D and E), its reductions
 * (Schedule G) and its apportionment of deductions (Schedule H), as the filer
 * states them. corporateForeignTaxCredit.ts holds the facts that carry them.
 * Every amount is the filer's stated answer; the form's own arithmetic (the
 * ratios, the products, the totals) is in federal/1118/.
 *
 * "Report all amounts in U.S. dollars unless otherwise specified"
 * (irs-1118-inst-2025::sec::specific-instructions::b01). A column the form
 * labels "in functional currency" holds the foreign corporation's own
 * currency; every other amount is in U.S. dollars.
 */

/* A foreign corporation's identity on Schedules C, D and E: columns 1a to 4. */
export interface Form1118ForeignCorporation {
  /* Column 1a. */
  name: string;
  /* Column 1b: its EIN or the filer's reference ID number (irs-1118-inst-2025::sec::schedule-a::b03). */
  identifyingNumber: string;
  /* Column 2: the year and month its U.S. tax year ends, "YYYYMM" (irs-1118-inst-2025::sec::schedule-c::b02). */
  taxYearEnd: string;
  /* Column 3: the two-letter country code of its country of incorporation. */
  country: string;
  /* Column 4: the ISO 4217 code of its functional currency. */
  currency: string;
}

/* One Schedule C line: one subpart F income group of one foreign corporation (irs-1118-inst-2025::sec::schedule-c::b01–b06). */
export interface Form1118ScheduleCRow extends Form1118ForeignCorporation {
  /* Column 1c: the tested unit's reference ID, only for a tested unit with passive category income. */
  testedUnitId?: string;
  /* Column 5(a): the code of Regulations section 1.960-1(d)(2)(ii)(B)(2) ("DIRRA", "FBCSA", ...). */
  subpartFGroup: string;
  /* Column 5(b): "i" to "iv", the passive income groups of Regulations section 1.904-4(c)(3). */
  passiveGroup?: string;
  /* Column 5(c): the tested unit's name. */
  testedUnitName?: string;
  /* Column 6: the net income in the group, in the foreign corporation's functional currency. */
  netIncome: number;
  /* Column 7: the eligible current-year taxes in the group, in U.S. dollars. */
  eligibleTaxes: number;
  /* Column 8(a): the section 951(a)(1) inclusion attributable to the group, in functional currency. */
  inclusion: number;
}

/* One Schedule D, Part I line: a CFC with tested income (irs-1118-inst-2025::sec::part-i-foreign-corporation-s-tested-income::b01–b02). */
export interface Form1118ScheduleDRow extends Form1118ForeignCorporation {
  /* Column 5: the shareholder's pro rata share of the CFC's tested income (Schedule A (Form 8992), column (e)). */
  proRataTestedIncome: number;
  /* Column 6: the CFC's tested income (Schedule A (Form 8992), column (c)). */
  testedIncome: number;
  /* Column 8: the CFC's tested foreign income taxes (Schedule Q (Form 5471), line 3, column (xii)). */
  testedForeignIncomeTaxes: number;
}

/* Schedule D: the CFCs of Part I and the section 951A inclusions of Part II, column 1 (Form 8992, Part II, line 5). */
export interface Form1118ScheduleD {
  corporations: Form1118ScheduleDRow[];
  inclusions: number[];
}

/* One Schedule E, Part I line: a PTEP group of an annual PTEP account distributed by a first-tier corporation (irs-1118-inst-2025::sec::part-i-taxes-paid-accrued-and-deemed-paid::b01–b06). */
export interface Form1118ScheduleEDistribution extends Form1118ForeignCorporation {
  /* Column 5: the PTEP group code ("965a", "951A", "951a1A", ...). */
  ptepGroup: string;
  /* Column 6: the annual PTEP account, a year ("2017"). */
  annualAccount: string;
  /* Column 7: the PTEP in the group, in functional currency. */
  groupPtep: number;
  /* Column 8: the PTEP group taxes, in U.S. dollars. */
  groupTaxes: number;
  /* Column 9: the PTEP distributed from the group, in functional currency. */
  distribution: number;
  /* Column 12: the section 965(g) disallowance of the column 11 taxes. Absent: none. */
  section965gDeemedPaid?: number;
  /* Column 13: the section 960(d)(4) disallowance of the column 11 taxes. Absent: none. */
  section960d4DeemedPaid?: number;
  /* Column 14: foreign income taxes paid or accrued by the filer on the distribution (section 901). Absent: none. */
  withholdingTaxes?: number;
  /* Column 15: the section 965(g) disallowance of column 14. Absent: none. */
  section965gPaid?: number;
  /* Column 16: the section 960(d)(4) disallowance of column 14. Absent: none. */
  section960d4Paid?: number;
}

/* One Schedule E, Part II line: a PTEP distribution between two foreign corporations (irs-1118-inst-2025::sec::part-ii-tax-deemed-paid-by-first-and::b01–b07). */
export interface Form1118ScheduleETier {
  /* Columns 1a to 3: the distributing corporation; its 1a name starts with the letter of its Part I line ("A CFC2"). */
  distributor: Omit<Form1118ForeignCorporation, "currency">;
  /* Columns 4a to 6: the recipient corporation. */
  recipient: Omit<Form1118ForeignCorporation, "currency">;
  /* Column 7: the distributing corporation's functional currency. */
  currency: string;
  /* Column 8: the PTEP group code; column 9: the annual PTEP account. */
  ptepGroup: string;
  annualAccount: string;
  /* Column 10: the PTEP in the group; column 12: the PTEP distributed. Functional currency. */
  groupPtep: number;
  distributed: number;
  /* Column 11: the PTEP group taxes, in U.S. dollars. */
  groupTaxes: number;
}

export interface Form1118ScheduleE {
  distributions: Form1118ScheduleEDistribution[];
  tiers?: Form1118ScheduleETier[];
}

/*
 * Schedule G, Part I lines the filer states, and the Part II boxes. Lines F
 * and H are not here: they are the Schedule E totals (irs-1118-inst-2025::sec::schedule-g::b02–b03).
 * Absent: none.
 */
export interface Form1118Reductions {
  /* Line A: section 901(e), foreign mineral income (a separate schedule). */
  section901e?: number;
  /* Line B: foreign oil and gas taxes, Schedule I (Form 1118), Part II, line 4; read only when the category has no Schedule I (Form 1118 reads the schedule). */
  foreignOilAndGas?: number;
  /* Line C: the boycott reduction, from Schedule C (Form 5713), line 2b. */
  boycott?: number;
  /* Line D: the section 6038(c) reduction. */
  section6038c?: number;
  /* Line E: taxes paid or accrued this year that section 909 suspends. */
  section909Suspended?: number;
  /* Line G: taxes disallowed under section 245A. */
  section245A?: number;
  /* Line I: other reductions ("OTH", with a statement). */
  other?: number;
  /* Box J: a tax disqualified under section 901(m); box K: under section 901(j), (k) or (l). */
  disqualified901m?: boolean;
  disqualified901jkl?: boolean;
}

/* A separate category as Schedule H names it: "the code for the applicable separate category", with its country for 901j and RBT codes (irs-1118-inst-2025::sec::lines-6a-through-6e::b01). */
export interface Form1118Grouping {
  code: string;
  country?: string;
}

/* Gross intangible income and gross receipts: columns (a)(i) and (a)(ii), or (a)(iv) and (a)(v). */
export interface Form1118IncomeAndReceipts {
  grossIntangibleIncome: number;
  grossReceipts: number;
}

/* Lines 4a to 4c or 6x(1) to 6x(3): the taxpayer's, the controlled parties' and the uncontrolled parties' amounts. */
export interface Form1118ReceiptsByParty {
  taxpayer: Form1118IncomeAndReceipts;
  controlled: Form1118IncomeAndReceipts;
  uncontrolled: Form1118IncomeAndReceipts;
}

/* One product line of Schedule H, Part I (irs-1118-inst-2025::sec::column-a-gross-receipts-method::b01). */
export interface Form1118ProductLine {
  sicCode: string;
  /* Line 1: worldwide gross intangible income, gross receipts and R&E deductions. */
  worldwide: Form1118IncomeAndReceipts & { researchDeductions: number };
  /* Lines 2a and 2b: where more than 50% of the R&E was performed (irs-1118-inst-2025::sec::line-1-3::b01). */
  performedMostly: "united_states" | "abroad" | "neither";
  /* Lines 4a to 4c. */
  usSource: Form1118ReceiptsByParty;
  /* Lines 6a(1) to 6e(3), one for each grouping of Schedule H, in its order. */
  byGrouping: Form1118ReceiptsByParty[];
}

/* Schedule H, Part II columns (a)(i), (a)(ii), (c), (d) and (e) of one line 3 row. */
export interface Form1118AssetRow {
  nonfinancialAssets?: number;
  financialAssets?: number;
  stewardship?: number;
  damages?: number;
  other?: number;
}

/* The section 245A dividend row (1) and the other row (2) of one grouping. */
export interface Form1118DividendSplit<Row> {
  section245A: Row;
  other: Row;
}

/* Schedule H, Part II (irs-1118-inst-2025::sec::part-ii-deductions-allocated-and-apportioned::b01). */
export interface Form1118AssetApportionment {
  method: "tax_book_value" | "alternative_tax_book_value";
  /* Line 1a: average assets, interest deductions and the totals of columns (c) to (e). */
  totals: {
    nonfinancialAssets: number;
    financialAssets: number;
    nonfinancialInterest: number;
    financialInterest: number;
    stewardship?: number;
    damages?: number;
    other?: number;
  };
  /* Lines 1b and 1c: assets and the interest they attract specifically. Absent: none. */
  excessRelatedParty?: Form1118AssetsAndInterest;
  otherSpecific?: Form1118AssetsAndInterest;
  /* Line 1d: assets excluded from the formula. Absent: none. */
  excluded?: { nonfinancialAssets?: number; financialAssets?: number };
  /* Lines 3a to 3e, in the groupings' order, and line 3f, the residual U.S. source grouping. */
  byGrouping: Form1118DividendSplit<Form1118AssetRow>[];
  residual: Form1118DividendSplit<Form1118AssetRow>;
}

export interface Form1118AssetsAndInterest {
  nonfinancialAssets?: number;
  financialAssets?: number;
  nonfinancialInterest?: number;
  financialInterest?: number;
}

/* Schedule H, Part III columns (a) to (e) of one row. Absent: none. */
export interface Form1118OtherDeductionRow {
  officersCompensation?: number;
  amortization?: number;
  depletion?: number;
  productLiability?: number;
  other?: number;
}

/* Schedule H, Part III (irs-1118-inst-2025::sec::part-iii-other-deductions::b01). */
export interface Form1118OtherDeductions {
  /* Line 1: the totals to be apportioned. */
  totals: Form1118OtherDeductionRow;
  /* Lines 2a to 2e, in the groupings' order, and line 2f, the residual grouping. */
  byGrouping: Form1118DividendSplit<Form1118OtherDeductionRow>[];
  residual: Form1118DividendSplit<Form1118OtherDeductionRow>;
}

/* Schedule H, completed once for all categories. Each part absent: the filer has none of its deductions. */
export interface Form1118ScheduleHValue {
  /* The statutory groupings a to e of Parts I, II and III, in one order. */
  groupings: Form1118Grouping[];
  productLines?: Form1118ProductLine[];
  assets?: Form1118AssetApportionment;
  otherDeductions?: Form1118OtherDeductions;
}
