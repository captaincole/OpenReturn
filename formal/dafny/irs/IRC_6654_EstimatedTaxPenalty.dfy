include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

/*
 * IRC § 6654 — Underpayment of Estimated Tax by Individuals (Form 2210, TY 2025)
 *
 * Strictly blind Pass-1 formalization derived solely from:
 *   - formal/dafny/packets/IRC_6654_EstimatedTaxPenalty.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`), all ratios
 * use `RoundRatio` / `FloorDiv` (no floating-point `real`), and every clause
 * cites its exact packet `block_id`.
 *
 * Packet omissions / truncations parameterized as typed Facts inputs:
 *   1. Rate Period 4 (01/01/26–04/15/26) § 6621 underpayment rate: Worksheet line 13
 *      was truncated after line 12 in the packet (`irs-2210-inst-2025::sec::tax-year-2025::b04`).
 *      Parameterized via `Facts.rates.p4Bps`.
 *   2. Short Method factor/worksheet: Omitted from TY 2025 Form 2210 packet.
 *      Parameterized via `Facts.shortMethodRateBps` and supported alongside Regular Method.
 *   3. Schedule AI line 14 (tax on annualized taxable income) and line 16 (other taxes):
 *      QDCG worksheet lines 19–37 were partially truncated in packet; passed as inputs.
 *   4. IRC §§ 6654(d)(2), (e)(3), (f), (h), (i), (j) and § 6621 verbatim statute text:
 *      Not included in Part 1 of packet (Schedule AI, farmers/fishers, and waivers appear
 *      in Part 2 IRS instructions).
 */

module IRC_6654_EstimatedTaxPenalty {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Core Datatypes
  // =========================================================================

  datatype Quarters = Quarters(
    q1: Dollars,  // (a) Apr 15, 2025
    q2: Dollars,  // (b) Jun 15, 2025
    q3: Dollars,  // (c) Sep 15, 2025
    q4: Dollars   // (d) Jan 15, 2026
  )

  datatype Line3SignRule =
    | SubtractLine3  // line 1 + line 2 - line 3 (line-8/line-19 instructions & § 6654(d)(1)(B))
    | AddLine3       // literal "Combine lines 1, 2, and 3" reading on Form 2210 face

  datatype ZeroPriorTaxRule =
    | EnforceE2CitizenshipForZeroTax  // § 6654(e)(2)(C): citizenship/residency required for $0 prior-year safe harbor
    | LiteralD1BZeroPriorTax          // § 6654(d)(1)(B)(ii) / Form 2210 line 8: $0 prior tax allowed if 12-mo return filed

  datatype PenaltyMethod =
    | RegularMethod  // Form 2210 Part III Section B (4 rate periods, daily simple interest)
    | ShortMethod    // Legacy single-rate short method (rate parameterized in Facts)

  datatype ScheduleAIPeriodInput = ScheduleAIPeriodInput(
    periodAgi: Dollars,                // Line 1
    periodItemizedDeductions: Dollars, // Line 4 (0 if standard deduction)
    itemizes: bool,
    standardDeduction: Dollars,        // Line 7 (full-year standard deduction)
    qbiDeduction: Dollars,             // Line 9
    periodTaxOnLine13: Dollars,        // Line 14 (§ 1 tax / QDCG worksheet)
    periodNetSE: Dollars,              // Line 28 (Part II)
    periodSSWages: Dollars,            // Line 30 (Part II)
    periodOtherTaxes: Dollars,         // Line 16 (excl. SE tax; incl. Addl Medicare, NIIT, AMT, etc.)
    periodCredits: Dollars             // Line 18
  )

  datatype ScheduleAIInput = ScheduleAIInput(
    p1: ScheduleAIPeriodInput,
    p2: ScheduleAIPeriodInput,
    p3: ScheduleAIPeriodInput,
    p4: ScheduleAIPeriodInput
  )

  datatype PeriodDays = PeriodDays(
    p1Days: int,  // 04/16/25–06/30/25 (max: 76, 15, 0, 0)
    p2Days: int,  // 07/01/25–09/30/25 (max: 92, 92, 15, 0)
    p3Days: int,  // 10/01/25–12/31/25 (max: 92, 92, 92, 0)
    p4Days: int   // 01/01/26–04/15/26 (max: 105, 105, 105, 90)
  )

  datatype PaymentSlice = PaymentSlice(
    amount: Dollars,
    days: PeriodDays
  )

  datatype PenaltyRates = PenaltyRates(
    p1Bps: BasisPoints,  // 700 bps (7%) — irs-2210-inst-2025::sec::tax-year-2025::b04
    p2Bps: BasisPoints,  // 700 bps (7%) — irs-2210-inst-2025::sec::tax-year-2025::b04
    p3Bps: BasisPoints,  // 700 bps (7%) — irs-2210-inst-2025::sec::tax-year-2025::b04
    p4Bps: BasisPoints   // truncated from packet after line 12; parameterized input
  )

  datatype Policy = Policy(
    line3Sign: Line3SignRule,
    zeroPriorTax: ZeroPriorTaxRule
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Form 2210 Part I lines 1–3 (TY 2025)
    taxAfterCredits: Dollars,          // Line 1 (Form 1040 line 22)
    otherTaxes: Dollars,               // Line 2 (SE, Addl Medicare, NIIT, etc.)
    refundableCredits: Dollars,        // Line 3 (EIC, ACTC, refundable AOTC/adoption, PTC, fuels, § 1341, etc.)
    // Section 31 withholding (§ 6654(g)(1)–(2): separate election for wage vs other withholding)
    wageWithholdingTotal: Dollars,
    otherWithholdingTotal: Dollars,
    electActualWageWithholdingDates: bool,
    electActualOtherWithholdingDates: bool,
    wageWithholdingActual: Quarters,
    otherWithholdingActual: Quarters,
    // Prior year (TY 2024) facts
    priorYearReturnFiled: bool,
    priorYearWas12Months: bool,
    priorYearCitizenOrResident: bool,  // § 6654(e)(2)(C)
    priorYearTax: Dollars,             // Net prior-year tax after prior-year refundable credits
    priorYearAgi: Dollars,             // § 6654(d)(1)(C)
    // Special exceptions & waivers
    isFarmerOrFisher: bool,
    farmerFisherPaidByMar2: bool,
    waiverRequestedFull: bool,         // Part II Box A
    waiverAmount: Dollars,             // Part II Box B partial waiver amount
    filedAndPaidByJan31: bool,         // Table 1: return filed & paid by Jan 31, 2026
    // Annualized income installment method (Box C / Schedule AI)
    useScheduleAI: bool,
    scheduleAI: ScheduleAIInput,
    // Estimated tax payments (incl. 2024 overpayment applied in q1 if paid by Apr 15, 2025)
    estimatedPaymentsByPeriod: Quarters,
    // Penalty calculation method & rates
    penaltyMethod: PenaltyMethod,
    rates: PenaltyRates,
    shortMethodEligible: bool,
    shortMethodRateBps: BasisPoints,
    // Regular Method Section B payment slices per installment (FIFO order, § 6654(b)(3))
    slicesQ1: seq<PaymentSlice>,
    slicesQ2: seq<PaymentSlice>,
    slicesQ3: seq<PaymentSlice>,
    slicesQ4: seq<PaymentSlice>,
    // Part II Box E (joint return status changed between 2024 and 2025)
    jointStatusChanged: bool
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    // Form 2210 Part I
    currentYearTax: Dollars,              // Line 4
    ninetyPctCurrentTax: Dollars,         // Line 5 (90%, or 66-2/3% if farmer/fisher)
    totalWithholding: Dollars,            // Line 6
    balanceDueAfterWithholding: Dollars,  // Line 7
    priorYearMaxPayment: Dollars,         // Line 8 (0 when clause (ii) does not apply)
    requiredAnnualPayment: Dollars,       // Line 9
    // Safe harbors / exceptions
    deMinimisExempt: bool,                // § 6654(e)(1)
    zeroPriorTaxExempt: bool,             // § 6654(e)(2)
    farmerFisherExempt: bool,             // exceptions-to-the-penalty::b02
    withholdingSatisfiesRap: bool,        // Line 6 >= Line 9
    // Form 2210 Part III Section A
    requiredInstallments: Quarters,       // Line 10
    paymentsAndWithholding: Quarters,     // Line 11
    overpaymentCarryIn: Quarters,         // Line 12
    availablePayments: Quarters,          // Line 13
    priorUnpaid: Quarters,                // Line 14
    netPayment: Quarters,                 // Line 15
    remainingPriorUnpaid: Quarters,       // Line 16
    underpayments: Quarters,              // Line 17
    overpayments: Quarters,               // Line 18
    // Penalty & filing requirement
    penaltyBeforeWaiver: Dollars,
    penalty: Dollars,                     // Line 19
    mustFileForm2210: bool,
    mustFigurePenalty: bool
  )

  // =========================================================================
  // 2. Statutory Conflicts & Overrides (Single Source of Truth)
  // =========================================================================

  // Form 2210 face wording ambiguity: Line 4 says "Combine lines 1, 2, and 3"
  // whereas Line 3 lists refundable credits (subtracted in line-8/line-19 instructions).
  const ACTIVE_LINE3_SIGN_RULE: RuleChoice<Line3SignRule> := RuleChoice(
    "6654-LINE3-SIGN",
    SubtractLine3,
    AddLine3,
    IrsSourceIds.CORPUS_irs_2210_inst_2025__line_19__b02,
    IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i__b01,
    "Form 2210 face says 'Combine lines 1, 2, and 3' after listing refundable credits on line 3. Instructions for prior-year line 8 and line 19 and § 6654(d)(1)(B) require subtracting refundable credits from total tax (form_mechanics)."
  )

  // Statutory tension: § 6654(e)(2)(C) requires US citizenship/residency throughout the
  // preceding year for the zero prior-year tax safe harbor, whereas § 6654(d)(1)(B)(ii)
  // and Form 2210 line 8 do not repeat that citizenship check.
  const ACTIVE_ZERO_PRIOR_TAX_RULE: RuleChoice<ZeroPriorTaxRule> := RuleChoice(
    "6654-PRIOR-ZERO-CITIZENSHIP",
    EnforceE2CitizenshipForZeroTax,
    LiteralD1BZeroPriorTax,
    IrsSourceIds.USC_s6654__e_2,
    IrsSourceIds.CORPUS_irs_2210_inst_2025__line_19__b03,
    "Statute beats form instructions: § 6654(e)(2)(C) explicitly requires US citizenship or residency throughout the preceding 12-month taxable year to qualify for the zero prior-year tax safe harbor; non-citizen/non-resident zero-tax filers fall back to 90% of current-year tax."
  )

  // Partial override: Form 2210 Box D presents a single election for withholding dates,
  // while § 6654(g)(2) allows applying equal-vs-actual dates separately to wage vs other § 31 withholding.
  const WITHHOLDING_SPLIT_OVERRIDE: RuleOverride := RuleOverride(
    "6654-WITHHOLDING-SPLIT",
    IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_ii__b01,
    IrsSourceIds.USC_s6654__g,
    "Taxpayer has both wage withholding and other § 31 withholding and elects actual dates for only one category",
    "Statute § 6654(g)(2) grants taxpayers the right to apply paragraph (1) separately to (A) wage withholding and (B) all other § 31 withholding."
  )

  // Partial override: IRS instructions substitute 66-2/3% for 90% and add March 2 safe harbor
  // for qualifying farmers and fishers (statutory IRC § 6654(i) was omitted from packet Part 1).
  const FARMER_FISHER_OVERRIDE: RuleOverride := RuleOverride(
    "6654-FARMER-FISHER-OVERRIDE",
    IrsSourceIds.USC_s6654__d_1_B,
    IrsSourceIds.CORPUS_irs_2210_inst_2025__who_must_pay_the_underpayment__b01,
    "At least two-thirds of gross income for 2024 or 2025 is from farming or fishing",
    "Qualifying farmers and fishers substitute 66-2/3% for 90% and owe zero penalty if they file and pay in full by March 2, 2026."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_LINE3_SIGN_RULE.chosen,
    ACTIVE_ZERO_PRIOR_TAX_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_LINE3_SIGN_RULE.id,
        "IRC_6654_EstimatedTaxPenalty",
        "choice",
        "SubtractLine3",
        "AddLine3",
        ACTIVE_LINE3_SIGN_RULE.chosenSource,
        ACTIVE_LINE3_SIGN_RULE.rejectedSource,
        "refundableCredits > 0",
        ACTIVE_LINE3_SIGN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ZERO_PRIOR_TAX_RULE.id,
        "IRC_6654_EstimatedTaxPenalty",
        "choice",
        "EnforceE2CitizenshipForZeroTax",
        "LiteralD1BZeroPriorTax",
        ACTIVE_ZERO_PRIOR_TAX_RULE.chosenSource,
        ACTIVE_ZERO_PRIOR_TAX_RULE.rejectedSource,
        "priorYearTax == 0 && priorYearWas12Months && priorYearReturnFiled && !priorYearCitizenOrResident",
        ACTIVE_ZERO_PRIOR_TAX_RULE.reason
      ),
      RuleConflictRecord(
        WITHHOLDING_SPLIT_OVERRIDE.id,
        "IRC_6654_EstimatedTaxPenalty",
        "partial_override",
        "Separate wage vs other § 31 actual-date election",
        "Single Box D withholding election",
        WITHHOLDING_SPLIT_OVERRIDE.overrideSource,
        WITHHOLDING_SPLIT_OVERRIDE.baseSource,
        WITHHOLDING_SPLIT_OVERRIDE.whenDesc,
        WITHHOLDING_SPLIT_OVERRIDE.reason
      ),
      RuleConflictRecord(
        FARMER_FISHER_OVERRIDE.id,
        "IRC_6654_EstimatedTaxPenalty",
        "partial_override",
        "66-2/3% required annual payment and March 2 full-pay safe harbor",
        "90% general required annual payment",
        FARMER_FISHER_OVERRIDE.overrideSource,
        FARMER_FISHER_OVERRIDE.baseSource,
        FARMER_FISHER_OVERRIDE.whenDesc,
        FARMER_FISHER_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Quarter & Sequence Helpers + Preconditions
  // =========================================================================

  function SumQuarters(q: Quarters): Dollars {
    q.q1 + q.q2 + q.q3 + q.q4
  }

  predicate QuartersNonNeg(q: Quarters) {
    q.q1 >= 0 && q.q2 >= 0 && q.q3 >= 0 && q.q4 >= 0
  }

  function AddQuarters(a: Quarters, b: Quarters): Quarters {
    Quarters(a.q1 + b.q1, a.q2 + b.q2, a.q3 + b.q3, a.q4 + b.q4)
  }

  // Exact total-conserving equal split across 4 installments (§ 6654(g)(1)).
  // When `total % 4 == 0`, all 4 quarters are identically `total / 4`.
  function EqualQuarterSplit(total: Dollars): Quarters {
    var base := FloorDiv(total, 4);
    var rem := total - 4 * base;
    Quarters(
      base + (if rem >= 1 then 1 else 0),
      base + (if rem >= 2 then 1 else 0),
      base + (if rem >= 3 then 1 else 0),
      base
    )
  }

  predicate ValidDaysForCol(d: PeriodDays, col: int)
    requires 1 <= col <= 4
  {
    // irs-2210-inst-2025::sec::table-2-chart-of-total-days::b01
    if col == 1 then
      0 <= d.p1Days <= 76 && 0 <= d.p2Days <= 92 && 0 <= d.p3Days <= 92 && 0 <= d.p4Days <= 105
    else if col == 2 then
      0 <= d.p1Days <= 15 && 0 <= d.p2Days <= 92 && 0 <= d.p3Days <= 92 && 0 <= d.p4Days <= 105
    else if col == 3 then
      d.p1Days == 0 && 0 <= d.p2Days <= 15 && 0 <= d.p3Days <= 92 && 0 <= d.p4Days <= 105
    else
      d.p1Days == 0 && d.p2Days == 0 && d.p3Days == 0 && 0 <= d.p4Days <= 90
  }

  predicate ValidRatesNonNeg(r: PenaltyRates) {
    r.p1Bps >= 0 && r.p2Bps >= 0 && r.p3Bps >= 0 && r.p4Bps >= 0
  }

  predicate ValidSlices(slices: seq<PaymentSlice>, col: int)
    requires 1 <= col <= 4
  {
    forall i :: 0 <= i < |slices| ==>
      slices[i].amount >= 0 && ValidDaysForCol(slices[i].days, col)
  }

  function SumSliceAmounts(slices: seq<PaymentSlice>): Dollars {
    if |slices| == 0 then 0
    else slices[0].amount + SumSliceAmounts(slices[1..])
  }

  predicate ValidPeriodInput(p: ScheduleAIPeriodInput) {
    p.periodAgi >= 0 &&
    p.periodItemizedDeductions >= 0 &&
    p.standardDeduction >= 0 &&
    p.qbiDeduction >= 0 &&
    p.periodTaxOnLine13 >= 0 &&
    p.periodNetSE >= 0 &&
    p.periodSSWages >= 0 &&
    p.periodOtherTaxes >= 0 &&
    p.periodCredits >= 0
  }

  predicate ValidFacts(f: Facts) {
    f.taxAfterCredits >= 0 &&
    f.otherTaxes >= 0 &&
    f.refundableCredits >= 0 &&
    f.wageWithholdingTotal >= 0 &&
    f.otherWithholdingTotal >= 0 &&
    QuartersNonNeg(f.wageWithholdingActual) &&
    QuartersNonNeg(f.otherWithholdingActual) &&
    SumQuarters(f.wageWithholdingActual) == f.wageWithholdingTotal &&
    SumQuarters(f.otherWithholdingActual) == f.otherWithholdingTotal &&
    f.priorYearTax >= 0 &&
    f.priorYearAgi >= 0 &&
    f.waiverAmount >= 0 &&
    QuartersNonNeg(f.estimatedPaymentsByPeriod) &&
    ValidPeriodInput(f.scheduleAI.p1) &&
    ValidPeriodInput(f.scheduleAI.p2) &&
    ValidPeriodInput(f.scheduleAI.p3) &&
    ValidPeriodInput(f.scheduleAI.p4) &&
    ValidRatesNonNeg(f.rates) &&
    f.shortMethodRateBps >= 0 &&
    ValidSlices(f.slicesQ1, 1) &&
    ValidSlices(f.slicesQ2, 2) &&
    ValidSlices(f.slicesQ3, 3) &&
    ValidSlices(f.slicesQ4, 4)
  }

  // =========================================================================
  // 4. Clause-Atomic Statutory Functions (Form 2210 Part I & § 6654)
  // =========================================================================

  // irs-2210-face-2025::sec::face-part-i::b01 (Lines 1-4),
  // irs-2210-inst-2025::sec::line-19::b02 (refundable credits subtracted),
  // usc-26-2025::sec::s6654::d-1-B
  function Clause_2210_Line4_CurrentYearTax(
    taxAfterCredits: Dollars,
    otherTaxes: Dollars,
    refundableCredits: Dollars,
    rule: Line3SignRule
  ): Dollars {
    var combined := match rule
      case SubtractLine3 => taxAfterCredits + otherTaxes - refundableCredits
      case AddLine3 => taxAfterCredits + otherTaxes + refundableCredits;
    Pos(combined)
  }

  // irs-2210-face-2025::sec::face-part-i::b01 (Line 5),
  // usc-26-2025::sec::s6654::d-1-B,
  // irs-2210-inst-2025::sec::who-must-pay-the-underpayment::b01 (66-2/3% for farmers/fishers)
  function Clause_6654_d_1_B_i_CurrentYearPctAmount(
    currentYearTax: Dollars,
    isFarmerOrFisher: bool
  ): Dollars {
    if isFarmerOrFisher then
      RoundRatio(currentYearTax * 2, 3)
    else
      RoundRatio(currentYearTax * 90, 100)
  }

  // usc-26-2025::sec::s6654::g, irs-2210-face-2025::sec::face-part-i::b01 (Line 6)
  function Clause_2210_Line6_TotalWithholding(
    wageWithholdingTotal: Dollars,
    otherWithholdingTotal: Dollars
  ): Dollars {
    wageWithholdingTotal + otherWithholdingTotal
  }

  // usc-26-2025::sec::s6654::e-1, irs-2210-face-2025::sec::face-part-i::b01 (Line 7)
  function Clause_2210_Line7_BalanceDue(
    currentYearTax: Dollars,
    totalWithholding: Dollars
  ): Dollars {
    currentYearTax - totalWithholding
  }

  // usc-26-2025::sec::s6654::e-1
  predicate Clause_6654_e_1_DeMinimisExempt(
    currentYearTax: Dollars,
    totalWithholding: Dollars
  ) {
    Clause_2210_Line7_BalanceDue(currentYearTax, totalWithholding) < 1000
  }

  // irs-2210-face-2025::sec::face-part-i::b01 (Line 4 early stop)
  predicate Clause_2210_Line4_Under1000(currentYearTax: Dollars) {
    currentYearTax < 1000
  }

  // usc-26-2025::sec::s6654::e-2
  predicate Clause_6654_e_2_ZeroPriorTaxExempt(
    priorYearWas12Months: bool,
    priorYearTax: Dollars,
    priorYearCitizenOrResident: bool
  ) {
    priorYearWas12Months && priorYearTax == 0 && priorYearCitizenOrResident
  }

  // irs-2210-inst-2025::sec::exceptions-to-the-penalty::b02
  predicate Clause_2210_FarmerFisher_Mar2Exempt(
    isFarmerOrFisher: bool,
    farmerFisherPaidByMar2: bool
  ) {
    isFarmerOrFisher && farmerFisherPaidByMar2
  }

  // usc-26-2025::sec::s6654::d-1-C (i) & (ii)
  function Clause_6654_d_1_C_AgiThreshold(fs: FilingStatus): Dollars {
    if fs == MFS then 75000 else 150000
  }

  // usc-26-2025::sec::s6654::d-1-C
  predicate Clause_6654_d_1_C_IsHighEarner(priorYearAgi: Dollars, fs: FilingStatus) {
    priorYearAgi > Clause_6654_d_1_C_AgiThreshold(fs)
  }

  // usc-26-2025::sec::s6654::d-1-B (ii), usc-26-2025::sec::s6654::d-1-C
  function Clause_6654_d_1_C_PriorYearRatePct(priorYearAgi: Dollars, fs: FilingStatus): int {
    if Clause_6654_d_1_C_IsHighEarner(priorYearAgi, fs) then 110 else 100
  }

  // usc-26-2025::sec::s6654::d-1-B (ii), usc-26-2025::sec::s6654::d-1-C
  function Clause_6654_d_1_C_PriorYearMaxPayment(
    priorYearTax: Dollars,
    priorYearAgi: Dollars,
    fs: FilingStatus
  ): Dollars {
    RoundRatio(priorYearTax * Clause_6654_d_1_C_PriorYearRatePct(priorYearAgi, fs), 100)
  }

  // usc-26-2025::sec::s6654::d-1-B (flush sentence), usc-26-2025::sec::s6654::e-2
  predicate Clause_6654_d_1_B_ii_PriorYearApplies(
    priorYearReturnFiled: bool,
    priorYearWas12Months: bool,
    priorYearTax: Dollars,
    priorYearCitizenOrResident: bool,
    rule: ZeroPriorTaxRule
  ) {
    priorYearReturnFiled &&
    priorYearWas12Months &&
    (match rule
      case EnforceE2CitizenshipForZeroTax =>
        priorYearTax > 0 || priorYearCitizenOrResident
      case LiteralD1BZeroPriorTax =>
        true)
  }

  // usc-26-2025::sec::s6654::d-1-B, irs-2210-face-2025::sec::face-part-i::b01 (Lines 8-9)
  function Clause_6654_d_1_B_RequiredAnnualPayment(
    currentYearPctAmount: Dollars,
    priorYearApplies: bool,
    priorYearMaxPayment: Dollars
  ): Dollars {
    if priorYearApplies then Min(currentYearPctAmount, priorYearMaxPayment)
    else currentYearPctAmount
  }

  // usc-26-2025::sec::s6654::d-1-A, irs-2210-face-2025::sec::face-part-iii::b01 (Line 10)
  function Clause_6654_d_1_A_EqualInstallment(rap: Dollars): Dollars {
    RoundRatio(rap, 4)
  }

  // usc-26-2025::sec::s6654::g (1) & (2)
  function Clause_6654_g_WithholdingByQuarter(
    wageTotal: Dollars,
    otherTotal: Dollars,
    electActualWage: bool,
    electActualOther: bool,
    wageActual: Quarters,
    otherActual: Quarters
  ): Quarters {
    var wq := if electActualWage then wageActual else EqualQuarterSplit(wageTotal);
    var oq := if electActualOther then otherActual else EqualQuarterSplit(otherTotal);
    AddQuarters(wq, oq)
  }

  // =========================================================================
  // 5. Schedule AI — Annualized Income Installment Method
  //    (irs-2210-face-2025::sec::face-part-i-2::b01, b02, face-part-ii-2::b01)
  // =========================================================================

  // Line 2 & Line 5 annualization amounts: 4 (4/1), 2.4 (12/5), 1.5 (3/2), 1 (1/1)
  function ScheduleAI_AnnNum(col: int): int
    requires 1 <= col <= 4
  {
    if col == 1 then 4
    else if col == 2 then 12
    else if col == 3 then 3
    else 1
  }

  function ScheduleAI_AnnDen(col: int): int
    requires 1 <= col <= 4
    ensures ScheduleAI_AnnDen(col) > 0
  {
    if col == 1 then 1
    else if col == 2 then 5
    else if col == 3 then 2
    else 1
  }

  // Line 20 applicable percentages: 22.5%, 45%, 67.5%, 90% (in tenths of a percent)
  function ScheduleAI_PctPerMille(col: int): int
    requires 1 <= col <= 4
  {
    if col == 1 then 225
    else if col == 2 then 450
    else if col == 3 then 675
    else 900
  }

  // Part II Line 29 prorated 2025 Social Security wage base limit
  // (irs-2210-face-2025::sec::face-part-ii-2::b01)
  function ScheduleAI_ProratedSSLimit(col: int): Dollars
    requires 1 <= col <= 4
  {
    if col == 1 then 44025
    else if col == 2 then 73375
    else if col == 3 then 117400
    else 176100
  }

  // Part II Line 32 SS tax annualization amounts: 0.496, 0.2976, 0.186, 0.124
  function ScheduleAI_SSRateTenThousandths(col: int): int
    requires 1 <= col <= 4
  {
    if col == 1 then 4960
    else if col == 2 then 2976
    else if col == 3 then 1860
    else 1240
  }

  // Part II Line 34 Medicare tax annualization amounts: 0.116, 0.0696, 0.0435, 0.029
  function ScheduleAI_MedRateTenThousandths(col: int): int
    requires 1 <= col <= 4
  {
    if col == 1 then 1160
    else if col == 2 then 696
    else if col == 3 then 435
    else 290
  }

  // Schedule AI Part II Lines 28–36 (irs-2210-face-2025::sec::face-part-ii-2::b01)
  function Clause_ScheduleAI_PartII_SETax(p: ScheduleAIPeriodInput, col: int): Dollars
    requires 1 <= col <= 4
  {
    var line29 := ScheduleAI_ProratedSSLimit(col);
    var line31 := Pos(line29 - p.periodSSWages);
    var line33 := RoundRatio(Min(p.periodNetSE, line31) * ScheduleAI_SSRateTenThousandths(col), 10000);
    var line35 := RoundRatio(p.periodNetSE * ScheduleAI_MedRateTenThousandths(col), 10000);
    line33 + line35
  }

  // Schedule AI Part I Lines 1–21 (irs-2210-face-2025::sec::face-part-i-2::b01, b02)
  function Clause_ScheduleAI_PartI_Line21(p: ScheduleAIPeriodInput, col: int): Dollars
    requires 1 <= col <= 4
  {
    var num := ScheduleAI_AnnNum(col);
    var den := ScheduleAI_AnnDen(col);
    var line3 := RoundRatio(p.periodAgi * num, den);
    var line4 := if p.itemizes then p.periodItemizedDeductions else 0;
    var line6 := RoundRatio(line4 * num, den);
    var line8 := Max(line6, p.standardDeduction);
    var line10 := line8 + p.qbiDeduction;
    var line11 := line3 - line10;
    var line13 := Pos(line11); // Line 12 is 0 for individuals
    var line15 := Clause_ScheduleAI_PartII_SETax(p, col);
    var line17 := p.periodTaxOnLine13 + line15 + p.periodOtherTaxes;
    var line19 := Pos(line17 - p.periodCredits);
    RoundRatio(line19 * ScheduleAI_PctPerMille(col), 1000)
  }

  // Schedule AI Part I Lines 22–27 across all 4 columns
  function Clause_ScheduleAI_RequiredInstallments(ai: ScheduleAIInput, rap: Dollars): Quarters {
    var line24 := Clause_6654_d_1_A_EqualInstallment(rap);

    // Col (a)
    var l21_1 := Clause_ScheduleAI_PartI_Line21(ai.p1, 1);
    var l23_1 := Pos(l21_1);
    var l26_1 := line24;
    var l27_1 := Min(l23_1, l26_1);

    // Col (b)
    var l21_2 := Clause_ScheduleAI_PartI_Line21(ai.p2, 2);
    var l23_2 := Pos(l21_2 - l27_1);
    var l25_2 := l26_1 - l27_1;
    var l26_2 := line24 + l25_2;
    var l27_2 := Min(l23_2, l26_2);

    // Col (c)
    var l21_3 := Clause_ScheduleAI_PartI_Line21(ai.p3, 3);
    var l23_3 := Pos(l21_3 - (l27_1 + l27_2));
    var l25_3 := l26_2 - l27_2;
    var l26_3 := line24 + l25_3;
    var l27_3 := Min(l23_3, l26_3);

    // Col (d)
    var l21_4 := Clause_ScheduleAI_PartI_Line21(ai.p4, 4);
    var l23_4 := Pos(l21_4 - (l27_1 + l27_2 + l27_3));
    var l25_4 := l26_3 - l27_3;
    var l26_4 := line24 + l25_4;
    var l27_4 := Min(l23_4, l26_4);

    Quarters(l27_1, l27_2, l27_3, l27_4)
  }

  // =========================================================================
  // 6. Form 2210 Part III Section A — Underpayment / Overpayment Rollforward
  //    (usc-26-2025::sec::s6654::b, irs-2210-face-2025::sec::face-part-iii::b01, b02)
  // =========================================================================

  datatype SectionAResult = SectionAResult(
    overpaymentCarryIn: Quarters,    // Line 12
    availablePayments: Quarters,     // Line 13
    priorUnpaid: Quarters,           // Line 14
    netPayment: Quarters,            // Line 15
    remainingPriorUnpaid: Quarters,  // Line 16
    underpayments: Quarters,         // Line 17
    overpayments: Quarters           // Line 18
  )

  // Step one column of Form 2210 Part III Section A (Lines 12–18)
  function ComputeSectionACol(
    reqInst: Dollars,    // Line 10
    paid: Dollars,       // Line 11
    prevL18: Dollars,    // Previous column Line 18 (0 for col a)
    prevL16: Dollars,    // Previous column Line 16 (0 for col a)
    prevL17: Dollars     // Previous column Line 17 (0 for col a)
  ): (Dollars, Dollars, Dollars, Dollars, Dollars, Dollars, Dollars) {
    var l12 := prevL18;
    var l13 := paid + l12;
    var l14 := prevL16 + prevL17;
    var l15 := Pos(l13 - l14);
    var l16 := if l15 == 0 then l14 - l13 else 0;
    var l17 := if reqInst >= l15 then reqInst - l15 else 0;
    var l18 := if l15 > reqInst then l15 - reqInst else 0;
    (l12, l13, l14, l15, l16, l17, l18)
  }

  function Clause_2210_SectionA(req: Quarters, paid: Quarters): SectionAResult {
    var c1 := ComputeSectionACol(req.q1, paid.q1, 0, 0, 0);
    var c2 := ComputeSectionACol(req.q2, paid.q2, c1.6, c1.4, c1.5);
    var c3 := ComputeSectionACol(req.q3, paid.q3, c2.6, c2.4, c2.5);
    var c4 := ComputeSectionACol(req.q4, paid.q4, c3.6, c3.4, c3.5);
    SectionAResult(
      Quarters(c1.0, c2.0, c3.0, c4.0),
      Quarters(c1.1, c2.1, c3.1, c4.1),
      Quarters(c1.2, c2.2, c3.2, c4.2),
      Quarters(c1.3, c2.3, c3.3, c4.3),
      Quarters(c1.4, c2.4, c3.4, c4.4),
      Quarters(c1.5, c2.5, c3.5, c4.5),
      Quarters(c1.6, c2.6, c3.6, c4.6)
    )
  }

  // =========================================================================
  // 7. Penalty Computation — Regular Method (Sec B) vs Short Method
  //    (usc-26-2025::sec::s6654::a, irs-2210-inst-2025::sec::tax-year-2025::b04)
  // =========================================================================

  function Clause_2210_SecB_RatePeriodPenalty(
    amount: Dollars,
    days: int,
    rateBps: BasisPoints
  ): Dollars
    requires amount >= 0 && days >= 0 && rateBps >= 0
  {
    RoundRatio(amount * days * rateBps, 365 * 10000)
  }

  function Clause_2210_SecB_SlicePenalty(
    s: PaymentSlice,
    rates: PenaltyRates,
    col: int
  ): Dollars
    requires 1 <= col <= 4
    requires s.amount >= 0 && ValidDaysForCol(s.days, col) && ValidRatesNonNeg(rates)
  {
    Clause_2210_SecB_RatePeriodPenalty(s.amount, s.days.p1Days, rates.p1Bps) +
    Clause_2210_SecB_RatePeriodPenalty(s.amount, s.days.p2Days, rates.p2Bps) +
    Clause_2210_SecB_RatePeriodPenalty(s.amount, s.days.p3Days, rates.p3Bps) +
    Clause_2210_SecB_RatePeriodPenalty(s.amount, s.days.p4Days, rates.p4Bps)
  }

  function SumSlicePenalties(
    slices: seq<PaymentSlice>,
    rates: PenaltyRates,
    col: int
  ): Dollars
    requires 1 <= col <= 4
    requires ValidSlices(slices, col) && ValidRatesNonNeg(rates)
  {
    if |slices| == 0 then 0
    else
      Clause_2210_SecB_SlicePenalty(slices[0], rates, col) +
      SumSlicePenalties(slices[1..], rates, col)
  }

  function Clause_2210_SecB_RegularPenalty(
    underpayments: Quarters,
    s1: seq<PaymentSlice>,
    s2: seq<PaymentSlice>,
    s3: seq<PaymentSlice>,
    s4: seq<PaymentSlice>,
    rates: PenaltyRates
  ): Dollars
    requires ValidSlices(s1, 1) && ValidSlices(s2, 2) && ValidSlices(s3, 3) && ValidSlices(s4, 4)
    requires ValidRatesNonNeg(rates)
  {
    (if underpayments.q1 > 0 then SumSlicePenalties(s1, rates, 1) else 0) +
    (if underpayments.q2 > 0 then SumSlicePenalties(s2, rates, 2) else 0) +
    (if underpayments.q3 > 0 then SumSlicePenalties(s3, rates, 3) else 0) +
    (if underpayments.q4 > 0 then SumSlicePenalties(s4, rates, 4) else 0)
  }

  // Legacy Short Method (omitted from TY 2025 Form 2210 packet; rate parameterized)
  function Clause_2210_ShortMethod_Penalty(
    rap: Dollars,
    totalWithholding: Dollars,
    totalEstPayments: Dollars,
    rateBps: BasisPoints
  ): Dollars
    requires rateBps >= 0
  {
    var totalUnderpayment := Pos(rap - totalWithholding - totalEstPayments);
    RoundRatio(totalUnderpayment * rateBps, 10000)
  }

  // irs-2210-inst-2025::sec::waiver-of-penalty::b01 (Box A full / Box B partial)
  function Clause_2210_ApplyWaiver(
    penaltyBeforeWaiver: Dollars,
    waiverRequestedFull: bool,
    waiverAmount: Dollars
  ): Dollars {
    if waiverRequestedFull then 0
    else Pos(penaltyBeforeWaiver - waiverAmount)
  }

  // =========================================================================
  // 8. Canonical Expected Return Computation & Declarative Specification
  // =========================================================================

  function ExpectedReturn(f: Facts, policy: Policy): ReturnSnapshot
    requires ValidFacts(f)
  {
    // Part I
    var line4 := Clause_2210_Line4_CurrentYearTax(
      f.taxAfterCredits, f.otherTaxes, f.refundableCredits, policy.line3Sign
    );
    var line5 := Clause_6654_d_1_B_i_CurrentYearPctAmount(line4, f.isFarmerOrFisher);
    var line6 := Clause_2210_Line6_TotalWithholding(f.wageWithholdingTotal, f.otherWithholdingTotal);
    var line7 := Clause_2210_Line7_BalanceDue(line4, line6);

    var priorApplies := Clause_6654_d_1_B_ii_PriorYearApplies(
      f.priorYearReturnFiled, f.priorYearWas12Months, f.priorYearTax, f.priorYearCitizenOrResident, policy.zeroPriorTax
    );
    var line8 := if priorApplies then
      Clause_6654_d_1_C_PriorYearMaxPayment(f.priorYearTax, f.priorYearAgi, f.filingStatus)
    else 0;
    var line9 := Clause_6654_d_1_B_RequiredAnnualPayment(line5, priorApplies, line8);

    // Safe harbors & exceptions
    var deMinimis := Clause_2210_Line4_Under1000(line4) || Clause_6654_e_1_DeMinimisExempt(line4, line6);
    var zeroPrior := Clause_6654_e_2_ZeroPriorTaxExempt(f.priorYearWas12Months, f.priorYearTax, f.priorYearCitizenOrResident);
    var farmFish := Clause_2210_FarmerFisher_Mar2Exempt(f.isFarmerOrFisher, f.farmerFisherPaidByMar2);
    var whSatisfies := line6 >= line9;
    var exempt := deMinimis || zeroPrior || farmFish || whSatisfies;

    // Part III Section A
    var eqInst := Clause_6654_d_1_A_EqualInstallment(line9);
    var reqInst := if f.useScheduleAI then
      Clause_ScheduleAI_RequiredInstallments(f.scheduleAI, line9)
    else
      Quarters(eqInst, eqInst, eqInst, eqInst);

    var whQ := Clause_6654_g_WithholdingByQuarter(
      f.wageWithholdingTotal, f.otherWithholdingTotal,
      f.electActualWageWithholdingDates, f.electActualOtherWithholdingDates,
      f.wageWithholdingActual, f.otherWithholdingActual
    );
    var line11 := AddQuarters(whQ, f.estimatedPaymentsByPeriod);

    var secA := if f.filedAndPaidByJan31 then
      // table-1-estimated-tax-payments::b02: filing & paying by Jan 31, 2026 eliminates Q4 penalty
      var baseSecA := Clause_2210_SectionA(reqInst, line11);
      SectionAResult(
        baseSecA.overpaymentCarryIn,
        baseSecA.availablePayments,
        baseSecA.priorUnpaid,
        baseSecA.netPayment,
        baseSecA.remainingPriorUnpaid,
        Quarters(baseSecA.underpayments.q1, baseSecA.underpayments.q2, baseSecA.underpayments.q3, 0),
        baseSecA.overpayments
      )
    else
      Clause_2210_SectionA(reqInst, line11);

    // Penalty before waiver
    var penBeforeWaiver := if exempt then 0
      else match f.penaltyMethod
        case RegularMethod =>
          Clause_2210_SecB_RegularPenalty(
            secA.underpayments, f.slicesQ1, f.slicesQ2, f.slicesQ3, f.slicesQ4, f.rates
          )
        case ShortMethod =>
          Clause_2210_ShortMethod_Penalty(
            line9, line6, SumQuarters(f.estimatedPaymentsByPeriod), f.shortMethodRateBps
          );

    var pen := Clause_2210_ApplyWaiver(penBeforeWaiver, f.waiverRequestedFull, f.waiverAmount);

    // Filing requirement flowchart (irs-2210-face-2025::sec::figure-do-you-have-to-file::b01)
    var boxA := f.waiverRequestedFull;
    var boxB := f.waiverAmount > 0;
    var boxC := f.useScheduleAI;
    var boxD := f.electActualWageWithholdingDates || f.electActualOtherWithholdingDates;
    var boxE := f.jointStatusChanged;

    var mustFigure := !deMinimis && !zeroPrior && !farmFish && !whSatisfies && (boxB || boxC || boxD);
    var mustFile :=
      if deMinimis || zeroPrior || farmFish then false
      else if whSatisfies then boxE
      else (boxA || boxB || boxC || boxD || boxE);

    ReturnSnapshot(
      line4, line5, line6, line7, line8, line9,
      deMinimis, zeroPrior, farmFish, whSatisfies,
      reqInst, line11,
      secA.overpaymentCarryIn, secA.availablePayments, secA.priorUnpaid,
      secA.netPayment, secA.remainingPriorUnpaid,
      secA.underpayments, secA.overpayments,
      penBeforeWaiver, pen,
      mustFile, mustFigure
    )
  }

  // Optional consistency check: when RegularMethod is used on a non-exempt return,
  // each unpaid period's payment slices must sum to that period's Line 17 underpayment.
  predicate SlicesCoverUnderpayments(f: Facts, r: ReturnSnapshot) {
    if r.deMinimisExempt || r.zeroPriorTaxExempt || r.farmerFisherExempt || r.withholdingSatisfiesRap then
      true
    else match f.penaltyMethod
      case RegularMethod =>
        (r.underpayments.q1 > 0 ==> SumSliceAmounts(f.slicesQ1) == r.underpayments.q1) &&
        (r.underpayments.q2 > 0 ==> SumSliceAmounts(f.slicesQ2) == r.underpayments.q2) &&
        (r.underpayments.q3 > 0 ==> SumSliceAmounts(f.slicesQ3) == r.underpayments.q3) &&
        (r.underpayments.q4 > 0 ==> SumSliceAmounts(f.slicesQ4) == r.underpayments.q4)
      case ShortMethod =>
        f.shortMethodEligible
  }

  predicate ReturnObeys_IRC_6654(f: Facts, policy: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    r == ExpectedReturn(f, policy) && SlicesCoverUnderpayments(f, r)
  }

  // =========================================================================
  // 9. Runtime Checker Returning Clause-Level Violations
  // =========================================================================

  function CheckEq(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_6654", clause, reason, expected, actual)]
  }

  function CheckBool(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_6654", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckQuarters(clause: string, reason: string, expected: Quarters, actual: Quarters): seq<ClauseViolation> {
    CheckEq(clause + ".q1", reason, expected.q1, actual.q1) +
    CheckEq(clause + ".q2", reason, expected.q2, actual.q2) +
    CheckEq(clause + ".q3", reason, expected.q3, actual.q3) +
    CheckEq(clause + ".q4", reason, expected.q4, actual.q4)
  }

  function Check_IRC_6654(f: Facts, policy: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_6654(f, policy, r)| == 0 ==> ReturnObeys_IRC_6654(f, policy, r)
  {
    var e := ExpectedReturn(f, policy);
    var v :=
      CheckEq("2210.Line4", "Current year tax mismatch", e.currentYearTax, r.currentYearTax) +
      CheckEq("2210.Line5", "90% (or 66-2/3%) current year tax mismatch", e.ninetyPctCurrentTax, r.ninetyPctCurrentTax) +
      CheckEq("2210.Line6", "Total withholding mismatch", e.totalWithholding, r.totalWithholding) +
      CheckEq("2210.Line7", "Balance due after withholding mismatch", e.balanceDueAfterWithholding, r.balanceDueAfterWithholding) +
      CheckEq("2210.Line8", "Prior year max required payment mismatch", e.priorYearMaxPayment, r.priorYearMaxPayment) +
      CheckEq("2210.Line9", "Required annual payment mismatch", e.requiredAnnualPayment, r.requiredAnnualPayment) +
      CheckBool("6654(e)(1)", "De minimis $1,000 safe harbor flag mismatch", e.deMinimisExempt, r.deMinimisExempt) +
      CheckBool("6654(e)(2)", "Zero prior-year tax safe harbor flag mismatch", e.zeroPriorTaxExempt, r.zeroPriorTaxExempt) +
      CheckBool("2210.FarmerFisher [" + FARMER_FISHER_OVERRIDE.id + "]", "Farmer/fisher March 2 safe harbor flag mismatch", e.farmerFisherExempt, r.farmerFisherExempt) +
      CheckBool("2210.Line6>=Line9", "Withholding satisfies RAP flag mismatch", e.withholdingSatisfiesRap, r.withholdingSatisfiesRap) +
      CheckQuarters("2210.Line10", "Required installments mismatch", e.requiredInstallments, r.requiredInstallments) +
      CheckQuarters("2210.Line11 [" + WITHHOLDING_SPLIT_OVERRIDE.id + "]", "Payments and withholding mismatch", e.paymentsAndWithholding, r.paymentsAndWithholding) +
      CheckQuarters("2210.Line12", "Overpayment carry-in mismatch", e.overpaymentCarryIn, r.overpaymentCarryIn) +
      CheckQuarters("2210.Line13", "Available payments mismatch", e.availablePayments, r.availablePayments) +
      CheckQuarters("2210.Line14", "Prior unpaid mismatch", e.priorUnpaid, r.priorUnpaid) +
      CheckQuarters("2210.Line15", "Net payment mismatch", e.netPayment, r.netPayment) +
      CheckQuarters("2210.Line16", "Remaining prior unpaid mismatch", e.remainingPriorUnpaid, r.remainingPriorUnpaid) +
      CheckQuarters("2210.Line17", "Underpayment mismatch", e.underpayments, r.underpayments) +
      CheckQuarters("2210.Line18", "Overpayment mismatch", e.overpayments, r.overpayments) +
      CheckEq("2210.SecB", "Penalty before waiver mismatch", e.penaltyBeforeWaiver, r.penaltyBeforeWaiver) +
      CheckEq("2210.Line19", "Final penalty mismatch", e.penalty, r.penalty) +
      CheckBool("2210.MustFile", "Must-file Form 2210 flag mismatch", e.mustFileForm2210, r.mustFileForm2210) +
      CheckBool("2210.MustFigure", "Must-figure penalty flag mismatch", e.mustFigurePenalty, r.mustFigurePenalty);

    var sliceChecks :=
      if r.deMinimisExempt || r.zeroPriorTaxExempt || r.farmerFisherExempt || r.withholdingSatisfiesRap then
        []
      else match f.penaltyMethod
        case RegularMethod =>
          (if r.underpayments.q1 > 0 then CheckEq("2210.SecB.SlicesQ1", "Q1 payment slices do not sum to Line 17 underpayment", r.underpayments.q1, SumSliceAmounts(f.slicesQ1)) else []) +
          (if r.underpayments.q2 > 0 then CheckEq("2210.SecB.SlicesQ2", "Q2 payment slices do not sum to Line 17 underpayment", r.underpayments.q2, SumSliceAmounts(f.slicesQ2)) else []) +
          (if r.underpayments.q3 > 0 then CheckEq("2210.SecB.SlicesQ3", "Q3 payment slices do not sum to Line 17 underpayment", r.underpayments.q3, SumSliceAmounts(f.slicesQ3)) else []) +
          (if r.underpayments.q4 > 0 then CheckEq("2210.SecB.SlicesQ4", "Q4 payment slices do not sum to Line 17 underpayment", r.underpayments.q4, SumSliceAmounts(f.slicesQ4)) else [])
        case ShortMethod =>
          CheckBool("2210.ShortMethod.Eligible", "Short method used when ineligible", true, f.shortMethodEligible);

    v + sliceChecks
  }

  function Check_IRC_6654_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_6654_Default(f, r)| == 0 ==> ReturnObeys_IRC_6654(f, DEFAULT_POLICY, r)
  {
    Check_IRC_6654(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 10. Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Helper lemma: non-negativity of a single slice penalty
  lemma Lemma_SlicePenaltyNonNeg(s: PaymentSlice, rates: PenaltyRates, col: int)
    requires 1 <= col <= 4
    requires s.amount >= 0 && ValidDaysForCol(s.days, col) && ValidRatesNonNeg(rates)
    ensures Clause_2210_SecB_SlicePenalty(s, rates, col) >= 0
  {
    RoundRatioNonNeg(s.amount * s.days.p1Days * rates.p1Bps, 365 * 10000);
    RoundRatioNonNeg(s.amount * s.days.p2Days * rates.p2Bps, 365 * 10000);
    RoundRatioNonNeg(s.amount * s.days.p3Days * rates.p3Bps, 365 * 10000);
    RoundRatioNonNeg(s.amount * s.days.p4Days * rates.p4Bps, 365 * 10000);
  }

  lemma Lemma_SumSlicePenaltiesNonNeg(slices: seq<PaymentSlice>, rates: PenaltyRates, col: int)
    requires 1 <= col <= 4
    requires ValidSlices(slices, col) && ValidRatesNonNeg(rates)
    ensures SumSlicePenalties(slices, rates, col) >= 0
  {
    if |slices| > 0 {
      Lemma_SlicePenaltyNonNeg(slices[0], rates, col);
      Lemma_SumSlicePenaltiesNonNeg(slices[1..], rates, col);
    }
  }

  // Theorem 1: Soundness of the runtime checker
  lemma Lemma_Soundness(f: Facts, policy: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires |Check_IRC_6654(f, policy, r)| == 0
    ensures ReturnObeys_IRC_6654(f, policy, r)
  {}

  // Theorem 2: Uniqueness (zero loophole — at most one valid ReturnSnapshot per Facts & Policy)
  lemma Lemma_Uniqueness(f: Facts, policy: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_6654(f, policy, r1)
    requires ReturnObeys_IRC_6654(f, policy, r2)
    ensures r1 == r2
  {}

  // Helper lemma: single column of Form 2210 Part III Section A preserves non-negativity
  lemma Lemma_SectionACol_NonNeg(
    reqInst: Dollars,
    paid: Dollars,
    prevL18: Dollars,
    prevL16: Dollars,
    prevL17: Dollars
  )
    requires reqInst >= 0 && paid >= 0 && prevL18 >= 0 && prevL16 >= 0 && prevL17 >= 0
    ensures var c := ComputeSectionACol(reqInst, paid, prevL18, prevL16, prevL17);
      c.0 >= 0 && c.1 >= 0 && c.2 >= 0 && c.3 >= 0 && c.4 >= 0 && c.5 >= 0 && c.6 >= 0
  {}

  lemma Lemma_SectionA_NonNeg(req: Quarters, paid: Quarters)
    requires QuartersNonNeg(req) && QuartersNonNeg(paid)
    ensures var s := Clause_2210_SectionA(req, paid);
      QuartersNonNeg(s.underpayments) && QuartersNonNeg(s.overpayments)
  {
    Lemma_SectionACol_NonNeg(req.q1, paid.q1, 0, 0, 0);
    var c1 := ComputeSectionACol(req.q1, paid.q1, 0, 0, 0);
    Lemma_SectionACol_NonNeg(req.q2, paid.q2, c1.6, c1.4, c1.5);
    var c2 := ComputeSectionACol(req.q2, paid.q2, c1.6, c1.4, c1.5);
    Lemma_SectionACol_NonNeg(req.q3, paid.q3, c2.6, c2.4, c2.5);
    var c3 := ComputeSectionACol(req.q3, paid.q3, c2.6, c2.4, c2.5);
    Lemma_SectionACol_NonNeg(req.q4, paid.q4, c3.6, c3.4, c3.5);
  }

  lemma Lemma_EqualQuarterSplit_NonNeg(total: Dollars)
    requires total >= 0
    ensures QuartersNonNeg(EqualQuarterSplit(total))
  {}

  // Theorem 3: Non-negativity & statutory bounds
  lemma Lemma_Bounds_NonNegativity(f: Facts, policy: Policy)
    requires ValidFacts(f)
    ensures var r := ExpectedReturn(f, policy);
      r.currentYearTax >= 0 &&
      r.ninetyPctCurrentTax >= 0 &&
      r.totalWithholding >= 0 &&
      r.priorYearMaxPayment >= 0 &&
      r.requiredAnnualPayment >= 0 &&
      r.requiredAnnualPayment <= r.ninetyPctCurrentTax &&
      QuartersNonNeg(r.requiredInstallments) &&
      QuartersNonNeg(r.underpayments) &&
      QuartersNonNeg(r.overpayments) &&
      r.penaltyBeforeWaiver >= 0 &&
      r.penalty >= 0 &&
      r.penalty <= r.penaltyBeforeWaiver
  {
    var line4 := Clause_2210_Line4_CurrentYearTax(
      f.taxAfterCredits, f.otherTaxes, f.refundableCredits, policy.line3Sign
    );
    assert line4 >= 0;
    RoundRatioNonNeg(line4 * 2, 3);
    RoundRatioNonNeg(line4 * 90, 100);
    var line5 := Clause_6654_d_1_B_i_CurrentYearPctAmount(line4, f.isFarmerOrFisher);
    assert line5 >= 0;

    var priorRate := Clause_6654_d_1_C_PriorYearRatePct(f.priorYearAgi, f.filingStatus);
    RoundRatioNonNeg(f.priorYearTax * priorRate, 100);
    var priorMax := Clause_6654_d_1_C_PriorYearMaxPayment(f.priorYearTax, f.priorYearAgi, f.filingStatus);
    assert priorMax >= 0;

    var priorApplies := Clause_6654_d_1_B_ii_PriorYearApplies(
      f.priorYearReturnFiled, f.priorYearWas12Months, f.priorYearTax, f.priorYearCitizenOrResident, policy.zeroPriorTax
    );
    var line9 := Clause_6654_d_1_B_RequiredAnnualPayment(line5, priorApplies, priorMax);
    assert 0 <= line9 <= line5;

    RoundRatioNonNeg(line9, 4);
    var eqInst := Clause_6654_d_1_A_EqualInstallment(line9);
    assert eqInst >= 0;
    var reqInst := if f.useScheduleAI then
      Clause_ScheduleAI_RequiredInstallments(f.scheduleAI, line9)
    else
      Quarters(eqInst, eqInst, eqInst, eqInst);
    if f.useScheduleAI {
      Lemma_ScheduleAI_SumBoundedByRegularCap(f.scheduleAI, line9);
    }
    assert QuartersNonNeg(reqInst);

    Lemma_EqualQuarterSplit_NonNeg(f.wageWithholdingTotal);
    Lemma_EqualQuarterSplit_NonNeg(f.otherWithholdingTotal);
    var whQ := Clause_6654_g_WithholdingByQuarter(
      f.wageWithholdingTotal, f.otherWithholdingTotal,
      f.electActualWageWithholdingDates, f.electActualOtherWithholdingDates,
      f.wageWithholdingActual, f.otherWithholdingActual
    );
    var line11 := AddQuarters(whQ, f.estimatedPaymentsByPeriod);
    assert QuartersNonNeg(line11);
    Lemma_SectionA_NonNeg(reqInst, line11);

    var r := ExpectedReturn(f, policy);
    assert r.currentYearTax == line4;
    assert r.ninetyPctCurrentTax == line5;
    assert r.requiredAnnualPayment == line9;
    assert r.requiredInstallments == reqInst;
    assert QuartersNonNeg(r.underpayments);
    assert QuartersNonNeg(r.overpayments);

    if !r.deMinimisExempt && !r.zeroPriorTaxExempt && !r.farmerFisherExempt && !r.withholdingSatisfiesRap {
      match f.penaltyMethod
        case RegularMethod =>
          Lemma_SumSlicePenaltiesNonNeg(f.slicesQ1, f.rates, 1);
          Lemma_SumSlicePenaltiesNonNeg(f.slicesQ2, f.rates, 2);
          Lemma_SumSlicePenaltiesNonNeg(f.slicesQ3, f.rates, 3);
          Lemma_SumSlicePenaltiesNonNeg(f.slicesQ4, f.rates, 4);
        case ShortMethod =>
          RoundRatioNonNeg(Pos(line9 - r.totalWithholding - SumQuarters(f.estimatedPaymentsByPeriod)) * f.shortMethodRateBps, 10000);
    }
    assert r.penaltyBeforeWaiver >= 0;
  }

  // Theorem 4: § 6654(e)(1) De Minimis $1,000 safe harbor => zero penalty
  // Also proves Form 2210 Line 4 < $1,000 implies Line 7 < $1,000 (when withholding >= 0).
  lemma Lemma_SafeHarbor_DeMinimisZeroPenalty(f: Facts, policy: Policy)
    requires ValidFacts(f)
    requires Clause_2210_Line4_CurrentYearTax(f.taxAfterCredits, f.otherTaxes, f.refundableCredits, policy.line3Sign)
             - (f.wageWithholdingTotal + f.otherWithholdingTotal) < 1000
    ensures ExpectedReturn(f, policy).deMinimisExempt
    ensures ExpectedReturn(f, policy).penaltyBeforeWaiver == 0
    ensures ExpectedReturn(f, policy).penalty == 0
  {}

  lemma Lemma_Line4Under1000_Implies_Line7Under1000(currentYearTax: Dollars, withholding: Dollars)
    requires currentYearTax < 1000 && withholding >= 0
    ensures Clause_6654_e_1_DeMinimisExempt(currentYearTax, withholding)
  {}

  // Theorem 5: § 6654(e)(2) Zero prior-year tax safe harbor => zero penalty
  lemma Lemma_SafeHarbor_ZeroPriorTax(f: Facts, policy: Policy)
    requires ValidFacts(f)
    requires f.priorYearWas12Months && f.priorYearTax == 0 && f.priorYearCitizenOrResident
    ensures ExpectedReturn(f, policy).zeroPriorTaxExempt
    ensures ExpectedReturn(f, policy).penaltyBeforeWaiver == 0
    ensures ExpectedReturn(f, policy).penalty == 0
  {}

  // Theorem 6: Withholding >= Required Annual Payment => zero penalty
  lemma Lemma_SafeHarbor_WithholdingMeetsRAP(f: Facts, policy: Policy)
    requires ValidFacts(f)
    requires ExpectedReturn(f, policy).totalWithholding >= ExpectedReturn(f, policy).requiredAnnualPayment
    ensures ExpectedReturn(f, policy).withholdingSatisfiesRap
    ensures ExpectedReturn(f, policy).penaltyBeforeWaiver == 0
    ensures ExpectedReturn(f, policy).penalty == 0
  {}

  // Theorem 7: Zero underpayments across all 4 quarters => zero penalty (Regular Method)
  lemma Lemma_ZeroUnderpayments_ZeroPenalty(f: Facts, policy: Policy)
    requires ValidFacts(f)
    requires f.penaltyMethod == RegularMethod
    requires ExpectedReturn(f, policy).underpayments == Quarters(0, 0, 0, 0)
    ensures ExpectedReturn(f, policy).penaltyBeforeWaiver == 0
    ensures ExpectedReturn(f, policy).penalty == 0
  {}

  // Theorem 8: § 6654(d)(1)(C) High-earner 110% threshold monotonicity & exact boundaries
  lemma Lemma_HighEarner_ThresholdMonotonicity(
    priorYearTax: Dollars,
    agi1: Dollars,
    agi2: Dollars,
    fs: FilingStatus
  )
    requires priorYearTax >= 0 && agi1 <= agi2
    ensures Clause_6654_d_1_C_PriorYearRatePct(agi1, fs) <= Clause_6654_d_1_C_PriorYearRatePct(agi2, fs)
    ensures Clause_6654_d_1_C_PriorYearMaxPayment(priorYearTax, agi1, fs)
            <= Clause_6654_d_1_C_PriorYearMaxPayment(priorYearTax, agi2, fs)
  {
    var r1 := Clause_6654_d_1_C_PriorYearRatePct(agi1, fs);
    var r2 := Clause_6654_d_1_C_PriorYearRatePct(agi2, fs);
    RoundRatioMonotone(priorYearTax * r1, priorYearTax * r2, 100);
  }

  lemma Lemma_HighEarner_ExactBoundaries()
    ensures Clause_6654_d_1_C_PriorYearRatePct(150000, Single) == 100
    ensures Clause_6654_d_1_C_PriorYearRatePct(150001, Single) == 110
    ensures Clause_6654_d_1_C_PriorYearRatePct(150000, MFJ) == 100
    ensures Clause_6654_d_1_C_PriorYearRatePct(150001, MFJ) == 110
    ensures Clause_6654_d_1_C_PriorYearRatePct(75000, MFS) == 100
    ensures Clause_6654_d_1_C_PriorYearRatePct(75001, MFS) == 110
  {}

  // Theorem 9: Schedule AI total required installments never exceed 4 * RoundRatio(RAP, 4)
  // (telescoping cap proof across lines 24–27 of Schedule AI)
  lemma Lemma_ScheduleAI_SumBoundedByRegularCap(ai: ScheduleAIInput, rap: Dollars)
    requires rap >= 0
    ensures var q := Clause_ScheduleAI_RequiredInstallments(ai, rap);
      var l24 := Clause_6654_d_1_A_EqualInstallment(rap);
      q.q1 >= 0 && q.q2 >= 0 && q.q3 >= 0 && q.q4 >= 0 &&
      SumQuarters(q) <= 4 * l24
  {
    RoundRatioNonNeg(rap, 4);
  }

  // Theorem 10: Exact unrounded equivalence for 4 equal installments unpaid through 04/15/26
  // Total max days across columns (a)-(d): 365 + 304 + 212 + 90 = 971 days.
  lemma Lemma_UniformRate_TotalDayDollars(u: Dollars, rateBps: BasisPoints)
    requires u >= 0 && rateBps >= 0
    ensures (u * (76 + 92 + 92 + 105) * rateBps) +
            (u * (15 + 92 + 92 + 105) * rateBps) +
            (u * (0 + 15 + 92 + 105) * rateBps) +
            (u * (0 + 0 + 0 + 90) * rateBps)
            == u * 971 * rateBps
  {}

  // Theorem 11: EqualQuarterSplit conserves total withholding identically
  lemma Lemma_EqualQuarterSplit_ConservesTotal(total: Dollars)
    ensures SumQuarters(EqualQuarterSplit(total)) == total
  {}

  // Theorem 12: Conflict divergence & boundary lemmas for `6654-LINE3-SIGN`
  lemma Lemma_Line3Sign_DivergesWhenCreditsPositive()
    ensures Clause_2210_Line4_CurrentYearTax(10000, 0, 2000, SubtractLine3) == 8000
    ensures Clause_2210_Line4_CurrentYearTax(10000, 0, 2000, AddLine3) == 12000
    ensures Clause_2210_Line4_CurrentYearTax(10000, 0, 2000, SubtractLine3) !=
            Clause_2210_Line4_CurrentYearTax(10000, 0, 2000, AddLine3)
  {}

  lemma Lemma_Line3Sign_AgreesWhenCreditsZero(taxAfterCredits: Dollars, otherTaxes: Dollars)
    ensures Clause_2210_Line4_CurrentYearTax(taxAfterCredits, otherTaxes, 0, SubtractLine3) ==
            Clause_2210_Line4_CurrentYearTax(taxAfterCredits, otherTaxes, 0, AddLine3)
  {}

  // Theorem 13: Conflict divergence & boundary lemmas for `6654-PRIOR-ZERO-CITIZENSHIP`
  lemma Lemma_ZeroPriorTax_DivergesForNonCitizenZeroTax()
    ensures Clause_6654_d_1_B_ii_PriorYearApplies(true, true, 0, false, EnforceE2CitizenshipForZeroTax) == false
    ensures Clause_6654_d_1_B_ii_PriorYearApplies(true, true, 0, false, LiteralD1BZeroPriorTax) == true
  {}

  lemma Lemma_ZeroPriorTax_AgreesOutsideZone(
    filed: bool,
    was12: bool,
    priorTax: Dollars,
    citizenOrRes: bool
  )
    requires priorTax > 0 || citizenOrRes || !filed || !was12
    ensures Clause_6654_d_1_B_ii_PriorYearApplies(filed, was12, priorTax, citizenOrRes, EnforceE2CitizenshipForZeroTax) ==
            Clause_6654_d_1_B_ii_PriorYearApplies(filed, was12, priorTax, citizenOrRes, LiteralD1BZeroPriorTax)
  {}

  // Theorem 14: Conflict IDs are pairwise distinct
  lemma Lemma_ConflictIdsUnique()
    ensures var cs := ConflictRecords();
      forall i, j :: 0 <= i < |cs| && 0 <= j < |cs| && i != j ==> cs[i].id != cs[j].id
  {}

  // =========================================================================
  // 11. Statutory Subdivision Coverage Manifest (IRC § 6654)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_2210_Line4_CurrentYearTax", [IrsSourceIds.USC_s6654__f, IrsSourceIds.USC_s6654__m, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_2210_inst_2025__line_19__b02]),
      ClauseCitation("Clause_6654_d_1_B_i_CurrentYearPctAmount", [IrsSourceIds.USC_s6654__d_1_B, IrsSourceIds.USC_s6654__i, IrsSourceIds.USC_s6654__i_1, IrsSourceIds.CORPUS_irs_2210_inst_2025__who_must_pay_the_underpayment__b01]),
      ClauseCitation("Clause_2210_Line6_TotalWithholding", [IrsSourceIds.USC_s6654__g, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_2210_Line7_BalanceDue", [IrsSourceIds.USC_s6654__e_1, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_6654_e_1_DeMinimisExempt", [IrsSourceIds.USC_s6654__e_1]),
      ClauseCitation("Clause_2210_Line4_Under1000", [IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_6654_e_2_ZeroPriorTaxExempt", [IrsSourceIds.USC_s6654__e_2]),
      ClauseCitation("Clause_2210_FarmerFisher_Mar2Exempt", [IrsSourceIds.USC_s6654__i_1, IrsSourceIds.USC_s6654__i_2, IrsSourceIds.CORPUS_irs_2210_inst_2025__exceptions_to_the_penalty__b02]),
      ClauseCitation("Clause_6654_d_1_C_AgiThreshold", [IrsSourceIds.USC_s6654__d_1_C]),
      ClauseCitation("Clause_6654_d_1_C_IsHighEarner", [IrsSourceIds.USC_s6654__d_1_C]),
      ClauseCitation("Clause_6654_d_1_C_PriorYearRatePct", [IrsSourceIds.USC_s6654__d_1_C]),
      ClauseCitation("Clause_6654_d_1_C_PriorYearMaxPayment", [IrsSourceIds.USC_s6654__d_1_B, IrsSourceIds.USC_s6654__d_1_C]),
      ClauseCitation("Clause_6654_d_1_B_ii_PriorYearApplies", [IrsSourceIds.USC_s6654__d_1_B, IrsSourceIds.USC_s6654__e_2]),
      ClauseCitation("Clause_6654_d_1_B_RequiredAnnualPayment", [IrsSourceIds.USC_s6654__d, IrsSourceIds.USC_s6654__d_1_B]),
      ClauseCitation("Clause_6654_d_1_A_EqualInstallment", [IrsSourceIds.USC_s6654__c, IrsSourceIds.USC_s6654__d_1_A]),
      ClauseCitation("Clause_6654_g_WithholdingByQuarter", [IrsSourceIds.USC_s6654__g]),
      ClauseCitation("Clause_ScheduleAI_PartII_SETax", [IrsSourceIds.USC_s6654__d_2_C, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_ScheduleAI_PartI_Line21", [IrsSourceIds.USC_s6654__d_2_B, IrsSourceIds.USC_s6654__d_2_C, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_i_2__b01]),
      ClauseCitation("Clause_ScheduleAI_RequiredInstallments", [IrsSourceIds.USC_s6654__d_2_A, IrsSourceIds.USC_s6654__d_2_B]),
      ClauseCitation("Clause_2210_SectionA", [IrsSourceIds.USC_s6654__b, IrsSourceIds.USC_s6654__h, IrsSourceIds.CORPUS_irs_2210_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_2210_SecB_RatePeriodPenalty", [IrsSourceIds.USC_s6654__a, IrsSourceIds.CORPUS_irs_2210_inst_2025__tax_year_2025__b04]),
      ClauseCitation("Clause_2210_SecB_SlicePenalty", [IrsSourceIds.USC_s6654__a, IrsSourceIds.CORPUS_irs_2210_inst_2025__table_2_chart_of_total_days__b01]),
      ClauseCitation("Clause_2210_SecB_RegularPenalty", [IrsSourceIds.USC_s6654__a]),
      ClauseCitation("Clause_2210_ShortMethod_Penalty", [IrsSourceIds.USC_s6654__a]),
      ClauseCitation("Clause_2210_ApplyWaiver", [IrsSourceIds.USC_s6654__e_3, IrsSourceIds.CORPUS_irs_2210_inst_2025__waiver_of_penalty__b01])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s6654__d_2_D, "Subpart F / § 936 inclusion timing under annualized income installment method is handled upstream when populating Schedule AI period AGI."),
      OutOfScopeBlock(IrsSourceIds.USC_s6654__j, "Nonresident alien three-installment schedule (June 15 start) is outside standard 4-installment Form 1040 Form 2210."),
      OutOfScopeBlock(IrsSourceIds.USC_s6654__k, "Fiscal-year and short taxable-year installment adjustments are outside calendar-year TY 2025 Form 2210."),
      OutOfScopeBlock(IrsSourceIds.USC_s6654__l, "Estates and trusts (Form 1041) estimated tax 2-year exemption rules are outside individual Form 1040 Form 2210."),
      OutOfScopeBlock(IrsSourceIds.USC_s6654__n, "Treasury regulatory authority under § 6654(n) contains no self-executing Form 2210 calculation formula.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_6654_EstimatedTaxPenalty",
      [IrsSourceIds.SEC_USC_s6654],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
