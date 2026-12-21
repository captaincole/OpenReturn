include "../shared/TaxCore.dfy"

/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * IRC §§ 3121(x), 3306, 3510 — Household Employment Taxes (Schedule H, TY 2025)
 *
 * Source packet: formal/dafny/packets/IRC_3121_3510_HouseholdTax.md
 * All dollar amounts are exact unbounded integers (`Dollars`), rates in basis
 * points (`BasisPoints`, where 10000 = 100%), and whole-dollar rounding uses
 * `TaxCore.RoundRatio` (zero floating-point arithmetic).
 */

module IRC_3121_3510_HouseholdTax {
  import opened TaxCore

  // ===========================================================================
  // 1. Statutory & 2025 IRS Schedule H Constants
  // ===========================================================================

  // usc-26-2025::sec::s3121::x (unindexed 1995 statutory base dollar amount)
  const FICA_THRESHOLD_STATUTORY_BASE_1995: Dollars := 1000

  // irs-1040sh-face-2025::sec::face-header::b01
  // irs-1040sh-inst-2025::sec::what-s-new::b01
  // irs-1040sh-inst-2025::sec::part-i::b03
  const FICA_THRESHOLD_TY2025: Dollars := 2800

  // irs-1040sh-inst-2025::sec::what-s-new::b01
  // irs-1040sh-inst-2025::sec::part-i::b01
  // irs-1040sh-inst-2025::sec::line-1::b01
  const SS_WAGE_BASE_TY2025: Dollars := 176100

  // irs-1040sh-inst-2025::sec::part-i::b01 (6.2% each for employee and employer)
  const SS_SHARE_RATE_BP: BasisPoints := 620
  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::line-2::b01 (12.4% combined)
  const SS_COMBINED_RATE_BP: BasisPoints := 1240

  // irs-1040sh-inst-2025::sec::part-i::b01 (1.45% each for employee and employer)
  const MEDICARE_SHARE_RATE_BP: BasisPoints := 145
  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::line-4::b01 (2.9% combined)
  const MEDICARE_COMBINED_RATE_BP: BasisPoints := 290

  // irs-1040sh-inst-2025::sec::part-i::b02 (0.9% over $200,000 per employee)
  const ADDL_MEDICARE_THRESHOLD: Dollars := 200000
  const ADDL_MEDICARE_RATE_BP: BasisPoints := 90

  // usc-26-2025::sec::s3306::c-2
  // irs-1040sh-face-2025::sec::face-header::b01
  // irs-1040sh-inst-2025::sec::part-ii::b01
  const FUTA_QUARTERLY_THRESHOLD: Dollars := 1000

  // usc-26-2025::sec::s3306::b-1
  // irs-1040sh-inst-2025::sec::part-ii::b01
  // irs-1040sh-inst-2025::sec::line-15::b01
  const FUTA_WAGE_BASE: Dollars := 7000

  // irs-1040sh-face-2025::sec::face-part-ii::b01
  // irs-1040sh-face-2025::sec::face-part-ii::b02
  // irs-1040sh-inst-2025::sec::part-ii::b01
  const FUTA_GROSS_RATE_BP: BasisPoints := 600       // 6.0%
  const FUTA_MAX_CREDIT_RATE_BP: BasisPoints := 540  // 5.4%
  const FUTA_NET_RATE_BP: BasisPoints := 60          // 0.6%

  // irs-1040sh-inst-2025::sec::section-b::b01
  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b01
  const LATE_STATE_CONTRIB_CREDIT_PCT: int := 90     // 90%

  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b04
  const CREDIT_REDUCTION_CA_BP: BasisPoints := 120   // 0.012 (1.2%)
  const CREDIT_REDUCTION_VI_BP: BasisPoints := 450   // 0.045 (4.5%)

  // ===========================================================================
  // 2. Typed Rule Conflicts / Ambiguities (Single Source of Truth)
  // ===========================================================================

  datatype FicaRoundingMode =
    | CombinedRate      // Line 2: RoundRatio(w * 1240, 10000); Line 4: RoundRatio(w * 290, 10000)
    | DoubleHalfShare   // 2 * RoundRatio(w * 620, 10000); 2 * RoundRatio(w * 145, 10000)

  // Delegated SSA indexing: § 3121(x) states the $1,000 base (1995) and delegates
  // annual indexing under SSA § 215(a)(1)(B)(ii); 2025 IRS Schedule H states $2,800.
  const ACTIVE_FICA_THRESHOLD_RULE: RuleChoice<Dollars> := RuleChoice(
    "3121X-COLA-2025",
    FICA_THRESHOLD_TY2025,
    FICA_THRESHOLD_STATUTORY_BASE_1995,
    "irs-1040sh-face-2025::sec::face-header::b01; irs-1040sh-inst-2025::sec::what-s-new::b01",
    "usc-26-2025::sec::s3121::x",
    "IRC s3121(x) delegates annual indexing of the $1,000 (1995) base under Social Security Act s215(a)(1)(B)(ii) rounded down to a multiple of $100; TY 2025 indexed threshold is $2,800 (SSA factor omitted from packet)."
  )

  // Form mechanics: Schedule H Lines 2 & 4 multiply wages by combined 12.4% / 2.9%,
  // whereas instructions state 6.2% / 1.45% each for employer and employee.
  // Independent whole-dollar rounding can diverge by $1.
  const ACTIVE_FICA_ROUNDING_RULE: RuleChoice<FicaRoundingMode> := RuleChoice(
    "3510-SCH-H-FICA-ROUNDING",
    CombinedRate,
    DoubleHalfShare,
    "irs-1040sh-face-2025::sec::face-part-i::b01; irs-1040sh-inst-2025::sec::line-2::b01; irs-1040sh-inst-2025::sec::line-4::b01",
    "irs-1040sh-inst-2025::sec::what-s-new::b01; irs-1040sh-inst-2025::sec::part-i::b01",
    "Schedule H face lines 2 and 4 multiply total taxable wages by combined 12.4% and 2.9% directly; doubling the rounded half-share can differ by $1 on whole-dollar rounding."
  )

  // Wording ambiguity in line-9::b01 ("If the total for any quarter in 2024 or 2025
  // is not $1,000 or more, check No") vs statutory s3306(c)(2) & line-9::b02 / line C.
  datatype QuarterlyTriggerReading =
    | AnyQuarterAtLeast1000     // Existential: exists q in 2024..2025 with wages >= $1,000
    | AllQuartersAtLeast1000    // Literal misreading of "any quarter is not >= $1,000"

  const ACTIVE_FUTA_QUARTERLY_READING: RuleChoice<QuarterlyTriggerReading> := RuleChoice(
    "3306C2-LINE9-QUARTERLY-WORDING",
    AnyQuarterAtLeast1000,
    AllQuartersAtLeast1000,
    "usc-26-2025::sec::s3306::c-2; irs-1040sh-face-2025::sec::face-header::b01; irs-1040sh-inst-2025::sec::line-9::b02",
    "irs-1040sh-inst-2025::sec::line-9::b01",
    "line-9::b01 phrasing 'if the total for any quarter ... is not $1,000 or more' is ambiguous; s3306(c)(2), face line C, and line-9::b02 unambiguously trigger FUTA if at least one calendar quarter in 2024 or 2025 reached $1,000."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_FICA_THRESHOLD_RULE.id,
        "IRC_3121_3510_HouseholdTax",
        "delegated_table",
        "$2,800 (TY 2025 SSA-indexed threshold)",
        "$1,000 (1995 unindexed base)",
        ACTIVE_FICA_THRESHOLD_RULE.chosenSource,
        ACTIVE_FICA_THRESHOLD_RULE.rejectedSource,
        "All TY 2025 household employees",
        ACTIVE_FICA_THRESHOLD_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_FICA_ROUNDING_RULE.id,
        "IRC_3121_3510_HouseholdTax",
        "form_mechanics",
        "Combined 12.4% / 2.9% rounded once",
        "2 x (6.2% / 1.45% rounded half-share)",
        ACTIVE_FICA_ROUNDING_RULE.chosenSource,
        ACTIVE_FICA_ROUNDING_RULE.rejectedSource,
        "Line 2 SS tax and Line 4 Medicare tax ($1 rounding divergence zone)",
        ACTIVE_FICA_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_FUTA_QUARTERLY_READING.id,
        "IRC_3121_3510_HouseholdTax",
        "choice",
        "At least one quarter >= $1,000",
        "All quarters >= $1,000 (literal misreading of line-9::b01)",
        ACTIVE_FUTA_QUARTERLY_READING.chosenSource,
        ACTIVE_FUTA_QUARTERLY_READING.rejectedSource,
        "FUTA quarterly trigger (Line C / Line 9)",
        ACTIVE_FUTA_QUARTERLY_READING.reason
      )
    ]
  }

  // ===========================================================================
  // 3. Domain Datatypes: Policy, Facts, ReturnSnapshot
  // ===========================================================================

  datatype Policy = Policy(
    ficaThreshold: Dollars,
    ficaRounding: FicaRoundingMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_FICA_THRESHOLD_RULE.chosen,
    ACTIVE_FICA_ROUNDING_RULE.chosen
  )

  // Per-employee facts. Legal/factual status booleans are owned upstream by intake.
  datatype HouseholdEmployee = HouseholdEmployee(
    cashWages: Dollars,
    fitWithheld: Dollars,
    isSpouse: bool,
    isChildUnder21: bool,
    isParent: bool,
    parentExceptionApplies: bool,       // specific-instructions::b02 (truncated item 2)
    isUnder18AnyTimeIn2025: bool,
    under18ExceptionApplies: bool,      // specific-instructions::b02 (principal occ. / non-student)
    isFutaExemptService: bool,          // usc-26-2025::sec::s3306::c-20, c-21
    futaExcludedRemuneration: Dollars,  // usc-26-2025::sec::s3306::b-10..b-19
    predecessorFutaWages: Dollars       // usc-26-2025::sec::s3306::b-1, b-1-p2
  )

  // Per-state row for Schedule H Part II Section B (Line 17) and Worksheet 2.
  datatype StateFutaEntry = StateFutaEntry(
    stateCode: string,
    stateTaxableWages: Dollars,                // col (b)
    experienceRateBp: BasisPoints,             // col (d)
    contributionsPaidTimely: Dollars,          // col (h) paid by April 15, 2026
    futaTaxableWagesForCreditReduction: Dollars // Worksheet 2 col "FUTA Taxable Wages"
  )

  // irs-1040sh-inst-2025::sec::line-27::b01
  datatype ReturnDestination =
    | Form1040_Schedule2_Line9   // 1040, 1040-SR, 1040-NR
    | Form1040SS_PartI_Line4     // 1040-SS
    | Form1041_ScheduleG_Line7   // 1041
    | Standalone_PartIV          // Not required to file any of the above

  datatype Facts = Facts(
    employees: seq<HouseholdEmployee>,
    quarterMaxCashWages2024: Dollars,
    quarterMaxCashWages2025: Dollars,
    stateDisabilityFicaWithheld: Dollars,       // state-disability-payments::b01
    paidContributionsToOnlyOneState: bool,      // Line 10 (before credit reduction check)
    paidAllStateContribByDueDate: bool,         // Line 11 (April 15, 2026 for CY filers)
    allFutaWagesTaxableByState: bool,           // Line 12
    stateFutaEntries: seq<StateFutaEntry>,      // Line 17 & Worksheet 2
    lateStateContributionsPaid: Dollars,        // Worksheet 1 line 4
    destination: ReturnDestination,             // Line 27
    hasSec31WageWithholdingCredit: bool,        // usc-26-2025::sec::s3510::b-2-A
    wouldIncurSec6654PenaltyOtherwise: bool     // usc-26-2025::sec::s3510::b-2-B
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    mustFileScheduleH: bool,
    lineA_FicaTrigger: bool,
    lineB_FitTrigger: bool,
    lineC_FutaTrigger: bool,
    line1_SsWages: Dollars,
    line2_SsTax: Dollars,
    line3_MedicareWages: Dollars,
    line4_MedicareTax: Dollars,
    line5_AddlMedicareWages: Dollars,
    line6_AddlMedicareTax: Dollars,
    line7_FitWithheld: Dollars,
    line8_TotalPartITax: Dollars,
    line9_FutaTrigger: bool,
    useSectionA: bool,
    line15_SectionAFutaWages: Dollars,
    line16_SectionAFutaTax: Dollars,
    line19_SectionBStateCreditBase: Dollars,
    line20_SectionBFutaWages: Dollars,
    line21_SectionBGrossFuta: Dollars,
    line22_SectionBMaxCredit: Dollars,
    ws1_Line8_LateAdjustedCredit: Dollars,
    ws2_Line4_CreditReduction: Dollars,
    line23_SectionBAllowableCredit: Dollars,
    line24_SectionBFutaTax: Dollars,
    line25_PartIIIPartITax: Dollars,
    line26_TotalHouseholdTax: Dollars,
    reportedTaxToParentForm: Dollars
  )

  predicate ValidEmployee(e: HouseholdEmployee) {
    e.cashWages >= 0 &&
    e.fitWithheld >= 0 &&
    e.futaExcludedRemuneration >= 0 &&
    e.predecessorFutaWages >= 0
  }

  predicate ValidStateEntry(s: StateFutaEntry) {
    s.stateTaxableWages >= 0 &&
    0 <= s.experienceRateBp <= 10000 &&
    s.contributionsPaidTimely >= 0 &&
    s.futaTaxableWagesForCreditReduction >= 0
  }

  predicate ValidFacts(f: Facts) {
    f.quarterMaxCashWages2024 >= 0 &&
    f.quarterMaxCashWages2025 >= 0 &&
    f.stateDisabilityFicaWithheld >= 0 &&
    f.lateStateContributionsPaid >= 0 &&
    (forall i :: 0 <= i < |f.employees| ==> ValidEmployee(f.employees[i])) &&
    (forall i :: 0 <= i < |f.stateFutaEntries| ==> ValidStateEntry(f.stateFutaEntries[i]))
  }

  // ===========================================================================
  // 4. Clause-Atomic Predicates & Functions
  // ===========================================================================

  // --- 4a. FICA Eligibility & Part I (Lines A, B, 1–8) ---

  // irs-1040sh-inst-2025::sec::specific-instructions::b02
  predicate Clause_LineA_IsFicaEligibleEmployee(e: HouseholdEmployee) {
    !e.isSpouse &&
    !e.isChildUnder21 &&
    (!e.isParent || e.parentExceptionApplies) &&
    (!e.isUnder18AnyTimeIn2025 || e.under18ExceptionApplies)
  }

  // irs-1040sh-face-2025::sec::face-header::b01
  // irs-1040sh-inst-2025::sec::part-i::b03 ($2,800 test taxes ALL wages incl. first $2,800)
  predicate Clause_LineA_MeetsFicaThreshold(e: HouseholdEmployee, threshold: Dollars) {
    Clause_LineA_IsFicaEligibleEmployee(e) && e.cashWages >= threshold
  }

  // irs-1040sh-face-2025::sec::face-header::b01
  function Clause_LineA_FicaTrigger(emps: seq<HouseholdEmployee>, threshold: Dollars): bool {
    if |emps| == 0 then false
    else Clause_LineA_MeetsFicaThreshold(emps[0], threshold) ||
         Clause_LineA_FicaTrigger(emps[1..], threshold)
  }

  // irs-1040sh-face-2025::sec::face-header::b01
  function Clause_LineB_FitTrigger(emps: seq<HouseholdEmployee>): bool {
    if |emps| == 0 then false
    else emps[0].fitWithheld > 0 || Clause_LineB_FitTrigger(emps[1..])
  }

  // irs-1040sh-inst-2025::sec::line-1::b01 (capped at $176,100 per employee)
  function Clause_Line1_EmployeeSsWages(e: HouseholdEmployee, threshold: Dollars): Dollars {
    if Clause_LineA_MeetsFicaThreshold(e, threshold) then
      Min(Pos(e.cashWages), SS_WAGE_BASE_TY2025)
    else
      0
  }

  // irs-1040sh-inst-2025::sec::line-1::b01
  function Clause_Line1_TotalSsWages(emps: seq<HouseholdEmployee>, threshold: Dollars): Dollars {
    if |emps| == 0 then 0
    else Clause_Line1_EmployeeSsWages(emps[0], threshold) +
         Clause_Line1_TotalSsWages(emps[1..], threshold)
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::line-2::b01
  // irs-1040sh-inst-2025::sec::part-i::b01
  function Clause_Line2_SsTax(ssWages: Dollars, mode: FicaRoundingMode): Dollars {
    match mode
      case CombinedRate => RoundRatio(Pos(ssWages) * SS_COMBINED_RATE_BP, 10000)
      case DoubleHalfShare => 2 * RoundRatio(Pos(ssWages) * SS_SHARE_RATE_BP, 10000)
  }

  // irs-1040sh-inst-2025::sec::line-3::b01 (no wage base cap for Medicare)
  function Clause_Line3_EmployeeMedicareWages(e: HouseholdEmployee, threshold: Dollars): Dollars {
    if Clause_LineA_MeetsFicaThreshold(e, threshold) then
      Pos(e.cashWages)
    else
      0
  }

  // irs-1040sh-inst-2025::sec::line-3::b01
  function Clause_Line3_TotalMedicareWages(emps: seq<HouseholdEmployee>, threshold: Dollars): Dollars {
    if |emps| == 0 then 0
    else Clause_Line3_EmployeeMedicareWages(emps[0], threshold) +
         Clause_Line3_TotalMedicareWages(emps[1..], threshold)
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::line-4::b01
  // irs-1040sh-inst-2025::sec::part-i::b01
  function Clause_Line4_MedicareTax(medicareWages: Dollars, mode: FicaRoundingMode): Dollars {
    match mode
      case CombinedRate => RoundRatio(Pos(medicareWages) * MEDICARE_COMBINED_RATE_BP, 10000)
      case DoubleHalfShare => 2 * RoundRatio(Pos(medicareWages) * MEDICARE_SHARE_RATE_BP, 10000)
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::part-i::b02 (0.9% withholding over $200,000 per employee; employee only)
  function Clause_Line5_EmployeeAddlMedicareWages(e: HouseholdEmployee, threshold: Dollars): Dollars {
    if Clause_LineA_MeetsFicaThreshold(e, threshold) then
      Pos(e.cashWages - ADDL_MEDICARE_THRESHOLD)
    else
      0
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  function Clause_Line5_TotalAddlMedicareWages(emps: seq<HouseholdEmployee>, threshold: Dollars): Dollars {
    if |emps| == 0 then 0
    else Clause_Line5_EmployeeAddlMedicareWages(emps[0], threshold) +
         Clause_Line5_TotalAddlMedicareWages(emps[1..], threshold)
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::part-i::b02
  function Clause_Line6_AddlMedicareTax(addlMedicareWages: Dollars): Dollars {
    RoundRatio(Pos(addlMedicareWages) * ADDL_MEDICARE_RATE_BP, 10000)
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::part-i::b01 (voluntary FIT withholding on Form W-4)
  function Clause_Line7_TotalFitWithheld(emps: seq<HouseholdEmployee>): Dollars {
    if |emps| == 0 then 0
    else Pos(emps[0].fitWithheld) + Clause_Line7_TotalFitWithheld(emps[1..])
  }

  // irs-1040sh-face-2025::sec::face-part-i::b01
  // irs-1040sh-inst-2025::sec::line-8::b01
  // irs-1040sh-inst-2025::sec::state-disability-payments::b01
  function Clause_Line8_TotalPartITax(
    line2: Dollars,
    line4: Dollars,
    line6: Dollars,
    line7: Dollars,
    stateDisabilityFicaWithheld: Dollars
  ): Dollars {
    Pos(line2 + line4 + line6 + line7 - Pos(stateDisabilityFicaWithheld))
  }

  // --- 4b. FUTA Eligibility, Trigger & Part II (Lines C, 9–24, W1, W2) ---

  // irs-1040sh-face-2025::sec::face-header::b02
  // irs-1040sh-inst-2025::sec::line-15::b01
  // usc-26-2025::sec::s3306::c-20
  // usc-26-2025::sec::s3306::c-21
  // Note: No under-18 exclusion applies to FUTA!
  predicate Clause_3306_IsFutaEligibleEmployee(e: HouseholdEmployee) {
    !e.isSpouse &&
    !e.isChildUnder21 &&
    !e.isParent &&
    !e.isFutaExemptService
  }

  // usc-26-2025::sec::s3306::c-2
  // irs-1040sh-face-2025::sec::face-header::b01
  // irs-1040sh-face-2025::sec::face-header::b02
  // irs-1040sh-inst-2025::sec::line-9::b02
  // irs-1040sh-inst-2025::sec::part-ii::b01
  function Clause_3306_c2_FutaQuarterlyTrigger(
    maxQuarter2024: Dollars,
    maxQuarter2025: Dollars
  ): bool {
    maxQuarter2024 >= FUTA_QUARTERLY_THRESHOLD ||
    maxQuarter2025 >= FUTA_QUARTERLY_THRESHOLD
  }

  // irs-1040sh-face-2025::sec::face-header::b01
  // irs-1040sh-face-2025::sec::face-header::b02
  function Clause_Header_MustFileScheduleH(
    lineA: bool,
    lineB: bool,
    lineC: bool
  ): bool {
    lineA || lineB || lineC
  }

  // usc-26-2025::sec::s3306::b-1
  // usc-26-2025::sec::s3306::b-1-p2 (successor employer counts predecessor wages)
  // usc-26-2025::sec::s3306::b-10..b-19 (exclusions subtracted before $7,000 cap)
  // irs-1040sh-inst-2025::sec::line-15::b01
  function Clause_3306_b1_EmployeeFutaWages(e: HouseholdEmployee): Dollars {
    if Clause_3306_IsFutaEligibleEmployee(e) then
      var netWages := Pos(e.cashWages - Pos(e.futaExcludedRemuneration));
      var remainingCap := Pos(FUTA_WAGE_BASE - Pos(e.predecessorFutaWages));
      Min(netWages, remainingCap)
    else
      0
  }

  // irs-1040sh-inst-2025::sec::line-15::b01
  // irs-1040sh-inst-2025::sec::line-20::b01
  function Clause_Line15_TotalFutaWages(emps: seq<HouseholdEmployee>): Dollars {
    if |emps| == 0 then 0
    else Clause_3306_b1_EmployeeFutaWages(emps[0]) +
         Clause_Line15_TotalFutaWages(emps[1..])
  }

  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b04
  // Exact 2025 Schedule H Worksheet 2 credit reduction table:
  // CA = 0.012 (120 bp), VI = 0.045 (450 bp), NY = 0.000 (0 bp), all others = 0.000.
  function Clause_WS2_CreditReductionRateBp(stateCode: string): BasisPoints {
    if stateCode == "CA" then CREDIT_REDUCTION_CA_BP
    else if stateCode == "VI" then CREDIT_REDUCTION_VI_BP
    else 0
  }

  function Clause_WS2_AnyCreditReductionState(entries: seq<StateFutaEntry>): bool {
    if |entries| == 0 then false
    else Clause_WS2_CreditReductionRateBp(entries[0].stateCode) > 0 ||
         Clause_WS2_AnyCreditReductionState(entries[1..])
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b01
  // irs-1040sh-inst-2025::sec::lines-10-through-12::b01
  function Clause_PartII_UseSectionA(f: Facts): bool {
    f.paidContributionsToOnlyOneState &&
    !Clause_WS2_AnyCreditReductionState(f.stateFutaEntries) &&
    f.paidAllStateContribByDueDate &&
    f.allFutaWagesTaxableByState
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b01
  // irs-1040sh-inst-2025::sec::line-16::b01
  function Clause_Line16_SectionAFutaTax(futaWages: Dollars): Dollars {
    RoundRatio(Pos(futaWages) * FUTA_NET_RATE_BP, 10000)
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b02 (Line 17 col (e) = col (b) * 0.054)
  function Clause_Line17_ColE(s: StateFutaEntry): Dollars {
    RoundRatio(Pos(s.stateTaxableWages) * FUTA_MAX_CREDIT_RATE_BP, 10000)
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b02 (Line 17 col (f) = col (b) * col (d))
  function Clause_Line17_ColF(s: StateFutaEntry): Dollars {
    RoundRatio(Pos(s.stateTaxableWages) * Pos(s.experienceRateBp), 10000)
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b02 (Line 17 col (g) = max(0, col (e) - col (f)))
  function Clause_Line17_ColG(s: StateFutaEntry): Dollars {
    Pos(Clause_Line17_ColE(s) - Clause_Line17_ColF(s))
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b02
  // irs-1040sh-inst-2025::sec::line-19::b01 (sum of col (g) and col (h))
  function Clause_Line19_TotalStateCreditBase(entries: seq<StateFutaEntry>): Dollars {
    if |entries| == 0 then 0
    else Clause_Line17_ColG(entries[0]) +
         Pos(entries[0].contributionsPaidTimely) +
         Clause_Line19_TotalStateCreditBase(entries[1..])
  }

  // irs-1040sh-inst-2025::sec::line-21::b01 (Line 20 * 6.0%)
  function Clause_Line21_GrossFutaTax(futaWages: Dollars): Dollars {
    RoundRatio(Pos(futaWages) * FUTA_GROSS_RATE_BP, 10000)
  }

  // irs-1040sh-inst-2025::sec::line-22::b01 (Line 20 * 5.4%)
  function Clause_Line22_MaxStateCredit(futaWages: Dollars): Dollars {
    RoundRatio(Pos(futaWages) * FUTA_MAX_CREDIT_RATE_BP, 10000)
  }

  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b01
  // Returns Worksheet 1 Line 8 (late-contribution adjusted credit before WS2).
  function Clause_WS1_Line8_LateAdjustedCredit(
    line22: Dollars,
    line19: Dollars,
    lateContributionsPaid: Dollars
  ): Dollars {
    var ws1_3 := Pos(Pos(line22) - Pos(line19));
    var ws1_5 := Min(ws1_3, Pos(lateContributionsPaid));
    var ws1_6 := RoundRatio(ws1_5 * LATE_STATE_CONTRIB_CREDIT_PCT, 100);
    var ws1_7 := Pos(line19) + ws1_6;
    Min(Pos(line22), ws1_7)
  }

  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b03
  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b04
  function Clause_WS2_RowCreditReduction(s: StateFutaEntry): Dollars {
    var rateBp := Clause_WS2_CreditReductionRateBp(s.stateCode);
    if rateBp > 0 then
      RoundRatio(Pos(s.futaTaxableWagesForCreditReduction) * rateBp, 10000)
    else
      0
  }

  function Clause_WS2_Line4_TotalCreditReduction(entries: seq<StateFutaEntry>): Dollars {
    if |entries| == 0 then 0
    else Clause_WS2_RowCreditReduction(entries[0]) +
         Clause_WS2_Line4_TotalCreditReduction(entries[1..])
  }

  // irs-1040sh-inst-2025::sec::line-23::b01
  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b02
  // irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b04
  function Clause_Line23_AllowableStateCredit(
    ws1Line8: Dollars,
    ws2Line4: Dollars
  ): Dollars {
    Pos(Pos(ws1Line8) - Pos(ws2Line4))
  }

  // irs-1040sh-face-2025::sec::face-part-ii::b02 (Line 24 = Line 21 - Line 23)
  function Clause_Line24_SectionBFutaTax(
    line21: Dollars,
    line23: Dollars
  ): Dollars {
    Pos(Pos(line21) - Pos(line23))
  }

  // --- 4c. Part III (Lines 25–27) & § 3510 Estimated Tax Exception ---

  // irs-1040sh-face-2025::sec::face-part-iii::b01
  // irs-1040sh-inst-2025::sec::line-25::b01
  function Clause_Line25_PartIIIPartITax(lineCOnly: bool, line8: Dollars): Dollars {
    if lineCOnly then 0 else Pos(line8)
  }

  // irs-1040sh-face-2025::sec::face-part-iii::b01
  // irs-1040sh-inst-2025::sec::line-26::b01
  function Clause_Line26_TotalHouseholdTax(
    futaTax: Dollars,
    line25: Dollars
  ): Dollars {
    Pos(futaTax) + Pos(line25)
  }

  // irs-1040sh-inst-2025::sec::line-9::b02
  // irs-1040sh-inst-2025::sec::line-27::b01
  function Clause_Line27_ReportedTax(
    mustFile: bool,
    futaApplies: bool,
    line8: Dollars,
    line26: Dollars
  ): Dollars {
    if !mustFile then 0
    else if futaApplies then line26
    else line8
  }

  // usc-26-2025::sec::s3510::b (domestic service taxes treated as ch. 2 for § 6654
  // unless employer has no § 31 withholding credit AND no § 6654 penalty otherwise)
  predicate Clause_3510_b2_ExemptFromEstimatedTaxPenalty(f: Facts) {
    !f.hasSec31WageWithholdingCredit && !f.wouldIncurSec6654PenaltyOtherwise
  }

  // Canonical expected return computed directly from clause functions.
  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    var lineA := Clause_LineA_FicaTrigger(f.employees, p.ficaThreshold);
    var lineB := Clause_LineB_FitTrigger(f.employees);
    var lineC := Clause_3306_c2_FutaQuarterlyTrigger(
                   f.quarterMaxCashWages2024, f.quarterMaxCashWages2025);
    var mustFile := Clause_Header_MustFileScheduleH(lineA, lineB, lineC);
    var lineCOnly := !lineA && !lineB && lineC;

    var line1 := if lineA then Clause_Line1_TotalSsWages(f.employees, p.ficaThreshold) else 0;
    var line2 := if lineA then Clause_Line2_SsTax(line1, p.ficaRounding) else 0;
    var line3 := if lineA then Clause_Line3_TotalMedicareWages(f.employees, p.ficaThreshold) else 0;
    var line4 := if lineA then Clause_Line4_MedicareTax(line3, p.ficaRounding) else 0;
    var line5 := if lineA then Clause_Line5_TotalAddlMedicareWages(f.employees, p.ficaThreshold) else 0;
    var line6 := if lineA then Clause_Line6_AddlMedicareTax(line5) else 0;
    var line7 := if (lineA || lineB) then Clause_Line7_TotalFitWithheld(f.employees) else 0;
    var line8 := if (lineA || lineB) then
                   Clause_Line8_TotalPartITax(line2, line4, line6, line7, f.stateDisabilityFicaWithheld)
                 else 0;

    var line9 := lineC;
    var useSecA := line9 && Clause_PartII_UseSectionA(f);
    var allFutaWages := if line9 then Clause_Line15_TotalFutaWages(f.employees) else 0;

    var line15 := if (line9 && useSecA) then allFutaWages else 0;
    var line16 := if (line9 && useSecA) then Clause_Line16_SectionAFutaTax(line15) else 0;

    var useSecB := line9 && !useSecA;
    var line19 := if useSecB then Clause_Line19_TotalStateCreditBase(f.stateFutaEntries) else 0;
    var line20 := if useSecB then allFutaWages else 0;
    var line21 := if useSecB then Clause_Line21_GrossFutaTax(line20) else 0;
    var line22 := if useSecB then Clause_Line22_MaxStateCredit(line20) else 0;
    var ws1_8 := if useSecB then
                   Clause_WS1_Line8_LateAdjustedCredit(line22, line19, f.lateStateContributionsPaid)
                 else 0;
    var ws2_4 := if useSecB then Clause_WS2_Line4_TotalCreditReduction(f.stateFutaEntries) else 0;
    var line23 := if useSecB then Clause_Line23_AllowableStateCredit(ws1_8, ws2_4) else 0;
    var line24 := if useSecB then Clause_Line24_SectionBFutaTax(line21, line23) else 0;

    var futaTax := if useSecA then line16 else if useSecB then line24 else 0;
    var line25 := if line9 then Clause_Line25_PartIIIPartITax(lineCOnly, line8) else 0;
    var line26 := if line9 then Clause_Line26_TotalHouseholdTax(futaTax, line25) else 0;
    var reported := Clause_Line27_ReportedTax(mustFile, line9, line8, line26);

    ReturnSnapshot(
      mustFileScheduleH := mustFile,
      lineA_FicaTrigger := lineA,
      lineB_FitTrigger := lineB,
      lineC_FutaTrigger := lineC,
      line1_SsWages := line1,
      line2_SsTax := line2,
      line3_MedicareWages := line3,
      line4_MedicareTax := line4,
      line5_AddlMedicareWages := line5,
      line6_AddlMedicareTax := line6,
      line7_FitWithheld := line7,
      line8_TotalPartITax := line8,
      line9_FutaTrigger := line9,
      useSectionA := useSecA,
      line15_SectionAFutaWages := line15,
      line16_SectionAFutaTax := line16,
      line19_SectionBStateCreditBase := line19,
      line20_SectionBFutaWages := line20,
      line21_SectionBGrossFuta := line21,
      line22_SectionBMaxCredit := line22,
      ws1_Line8_LateAdjustedCredit := ws1_8,
      ws2_Line4_CreditReduction := ws2_4,
      line23_SectionBAllowableCredit := line23,
      line24_SectionBFutaTax := line24,
      line25_PartIIIPartITax := line25,
      line26_TotalHouseholdTax := line26,
      reportedTaxToParentForm := reported
    )
  }

  // ===========================================================================
  // 5. Declarative Compliance Predicate
  // ===========================================================================

  predicate ReturnObeys_HouseholdTax(f: Facts, p: Policy, r: ReturnSnapshot) {
    var e := ExpectedReturn(f, p);
    r.mustFileScheduleH == e.mustFileScheduleH &&
    r.lineA_FicaTrigger == e.lineA_FicaTrigger &&
    r.lineB_FitTrigger == e.lineB_FitTrigger &&
    r.lineC_FutaTrigger == e.lineC_FutaTrigger &&
    r.line1_SsWages == e.line1_SsWages &&
    r.line2_SsTax == e.line2_SsTax &&
    r.line3_MedicareWages == e.line3_MedicareWages &&
    r.line4_MedicareTax == e.line4_MedicareTax &&
    r.line5_AddlMedicareWages == e.line5_AddlMedicareWages &&
    r.line6_AddlMedicareTax == e.line6_AddlMedicareTax &&
    r.line7_FitWithheld == e.line7_FitWithheld &&
    r.line8_TotalPartITax == e.line8_TotalPartITax &&
    r.line9_FutaTrigger == e.line9_FutaTrigger &&
    r.useSectionA == e.useSectionA &&
    r.line15_SectionAFutaWages == e.line15_SectionAFutaWages &&
    r.line16_SectionAFutaTax == e.line16_SectionAFutaTax &&
    r.line19_SectionBStateCreditBase == e.line19_SectionBStateCreditBase &&
    r.line20_SectionBFutaWages == e.line20_SectionBFutaWages &&
    r.line21_SectionBGrossFuta == e.line21_SectionBGrossFuta &&
    r.line22_SectionBMaxCredit == e.line22_SectionBMaxCredit &&
    r.ws1_Line8_LateAdjustedCredit == e.ws1_Line8_LateAdjustedCredit &&
    r.ws2_Line4_CreditReduction == e.ws2_Line4_CreditReduction &&
    r.line23_SectionBAllowableCredit == e.line23_SectionBAllowableCredit &&
    r.line24_SectionBFutaTax == e.line24_SectionBFutaTax &&
    r.line25_PartIIIPartITax == e.line25_PartIIIPartITax &&
    r.line26_TotalHouseholdTax == e.line26_TotalHouseholdTax &&
    r.reportedTaxToParentForm == e.reportedTaxToParentForm
  }

  // ===========================================================================
  // 6. Runtime Checker (with Typed Helpers & Proven Soundness)
  // ===========================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC_3121_3510_HouseholdTax", clause, reason, expected, actual)]
  }

  function CheckBoolEq(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation>
    ensures |CheckBoolEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC_3121_3510_HouseholdTax", clause, reason,
                          if expected then 1 else 0, if actual then 1 else 0)]
  }

  function Check_HouseholdTax(
    f: Facts,
    p: Policy,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_HouseholdTax(f, p, r)| == 0 ==> ReturnObeys_HouseholdTax(f, p, r)
  {
    var e := ExpectedReturn(f, p);
    CheckBoolEq("ScheduleH.Header.MustFile", "Filing trigger mismatch (Lines A/B/C)", e.mustFileScheduleH, r.mustFileScheduleH) +
    CheckBoolEq("ScheduleH.LineA", "Per-employee FICA threshold trigger mismatch", e.lineA_FicaTrigger, r.lineA_FicaTrigger) +
    CheckBoolEq("ScheduleH.LineB", "Federal income tax withholding trigger mismatch", e.lineB_FitTrigger, r.lineB_FitTrigger) +
    CheckBoolEq("ScheduleH.LineC", "Quarterly FUTA threshold trigger mismatch (s3306(c)(2))", e.lineC_FutaTrigger, r.lineC_FutaTrigger) +
    CheckEq("ScheduleH.Line1", "Social security taxable wages mismatch (capped at $176,100)", e.line1_SsWages, r.line1_SsWages) +
    CheckEq("ScheduleH.Line2", "Social security tax mismatch (12.4% of Line 1)", e.line2_SsTax, r.line2_SsTax) +
    CheckEq("ScheduleH.Line3", "Medicare taxable wages mismatch (uncapped)", e.line3_MedicareWages, r.line3_MedicareWages) +
    CheckEq("ScheduleH.Line4", "Medicare tax mismatch (2.9% of Line 3)", e.line4_MedicareTax, r.line4_MedicareTax) +
    CheckEq("ScheduleH.Line5", "Additional Medicare Tax withholding wages mismatch (over $200,000)", e.line5_AddlMedicareWages, r.line5_AddlMedicareWages) +
    CheckEq("ScheduleH.Line6", "Additional Medicare Tax withholding mismatch (0.9% of Line 5)", e.line6_AddlMedicareTax, r.line6_AddlMedicareTax) +
    CheckEq("ScheduleH.Line7", "Federal income tax withheld mismatch", e.line7_FitWithheld, r.line7_FitWithheld) +
    CheckEq("ScheduleH.Line8", "Total Part I tax mismatch (net of state disability FICA withheld)", e.line8_TotalPartITax, r.line8_TotalPartITax) +
    CheckBoolEq("ScheduleH.Line9", "Part II FUTA trigger mismatch", e.line9_FutaTrigger, r.line9_FutaTrigger) +
    CheckBoolEq("ScheduleH.PartII.SectionA", "Section A vs Section B routing mismatch (Lines 10-12)", e.useSectionA, r.useSectionA) +
    CheckEq("ScheduleH.Line15", "Section A FUTA taxable wages mismatch ($7,000 cap)", e.line15_SectionAFutaWages, r.line15_SectionAFutaWages) +
    CheckEq("ScheduleH.Line16", "Section A FUTA tax mismatch (0.6% of Line 15)", e.line16_SectionAFutaTax, r.line16_SectionAFutaTax) +
    CheckEq("ScheduleH.Line19", "Section B state credit base mismatch (col g + col h)", e.line19_SectionBStateCreditBase, r.line19_SectionBStateCreditBase) +
    CheckEq("ScheduleH.Line20", "Section B FUTA taxable wages mismatch ($7,000 cap)", e.line20_SectionBFutaWages, r.line20_SectionBFutaWages) +
    CheckEq("ScheduleH.Line21", "Section B gross FUTA tax mismatch (6.0% of Line 20)", e.line21_SectionBGrossFuta, r.line21_SectionBGrossFuta) +
    CheckEq("ScheduleH.Line22", "Section B max state credit mismatch (5.4% of Line 20)", e.line22_SectionBMaxCredit, r.line22_SectionBMaxCredit) +
    CheckEq("ScheduleH.WS1.Line8", "Worksheet 1 late-contribution adjusted credit mismatch", e.ws1_Line8_LateAdjustedCredit, r.ws1_Line8_LateAdjustedCredit) +
    CheckEq("ScheduleH.WS2.Line4", "Worksheet 2 credit reduction mismatch", e.ws2_Line4_CreditReduction, r.ws2_Line4_CreditReduction) +
    CheckEq("ScheduleH.Line23", "Section B allowable state credit mismatch", e.line23_SectionBAllowableCredit, r.line23_SectionBAllowableCredit) +
    CheckEq("ScheduleH.Line24", "Section B FUTA tax mismatch (Line 21 - Line 23)", e.line24_SectionBFutaTax, r.line24_SectionBFutaTax) +
    CheckEq("ScheduleH.Line25", "Part III carry-in from Line 8 mismatch", e.line25_PartIIIPartITax, r.line25_PartIIIPartITax) +
    CheckEq("ScheduleH.Line26", "Total household employment taxes mismatch", e.line26_TotalHouseholdTax, r.line26_TotalHouseholdTax) +
    CheckEq("ScheduleH.Line27.Reported", "Amount flowing to Schedule 2 / parent return mismatch", e.reportedTaxToParentForm, r.reportedTaxToParentForm)
  }

  function Check_HouseholdTax_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_HouseholdTax_Default(f, r)| == 0 ==> ReturnObeys_HouseholdTax(f, DEFAULT_POLICY, r)
  {
    Check_HouseholdTax(f, DEFAULT_POLICY, r)
  }

  // ===========================================================================
  // 7. Machine-Checked Z3 Theorems
  // ===========================================================================

  // 7.1 Completeness (soundness is already proven on Check_HouseholdTax)
  lemma HouseholdTaxCheckerComplete(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_HouseholdTax(f, p, r)
    ensures |Check_HouseholdTax(f, p, r)| == 0
  {}

  // 7.2 Uniqueness (no loophole: at most one compliant return snapshot per Facts/Policy)
  lemma HouseholdTaxReturnUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_HouseholdTax(f, p, r1)
    requires ReturnObeys_HouseholdTax(f, p, r2)
    ensures r1 == r2
  {}

  // 7.3 Non-negativity of all computed tax & wage lines
  lemma TotalSsWagesNonNeg(emps: seq<HouseholdEmployee>, threshold: Dollars)
    ensures Clause_Line1_TotalSsWages(emps, threshold) >= 0
  {
    if |emps| > 0 { TotalSsWagesNonNeg(emps[1..], threshold); }
  }

  lemma TotalMedicareWagesNonNeg(emps: seq<HouseholdEmployee>, threshold: Dollars)
    ensures Clause_Line3_TotalMedicareWages(emps, threshold) >= 0
  {
    if |emps| > 0 { TotalMedicareWagesNonNeg(emps[1..], threshold); }
  }

  lemma TotalAddlMedicareWagesNonNeg(emps: seq<HouseholdEmployee>, threshold: Dollars)
    ensures Clause_Line5_TotalAddlMedicareWages(emps, threshold) >= 0
  {
    if |emps| > 0 { TotalAddlMedicareWagesNonNeg(emps[1..], threshold); }
  }

  lemma TotalFitWithheldNonNeg(emps: seq<HouseholdEmployee>)
    ensures Clause_Line7_TotalFitWithheld(emps) >= 0
  {
    if |emps| > 0 { TotalFitWithheldNonNeg(emps[1..]); }
  }

  lemma TotalFutaWagesNonNeg(emps: seq<HouseholdEmployee>)
    ensures Clause_Line15_TotalFutaWages(emps) >= 0
  {
    if |emps| > 0 { TotalFutaWagesNonNeg(emps[1..]); }
  }

  lemma Line19NonNeg(entries: seq<StateFutaEntry>)
    ensures Clause_Line19_TotalStateCreditBase(entries) >= 0
  {
    if |entries| > 0 { Line19NonNeg(entries[1..]); }
  }

  lemma WS2Line4NonNeg(entries: seq<StateFutaEntry>)
    ensures Clause_WS2_Line4_TotalCreditReduction(entries) >= 0
  {
    if |entries| > 0 {
      var r := Clause_WS2_CreditReductionRateBp(entries[0].stateCode);
      if r > 0 {
        RoundRatioNonNeg(Pos(entries[0].futaTaxableWagesForCreditReduction) * r, 10000);
      }
      WS2Line4NonNeg(entries[1..]);
    }
  }

  lemma HouseholdTaxAllNonNegative(f: Facts, p: Policy)
    ensures var e := ExpectedReturn(f, p);
      e.line1_SsWages >= 0 &&
      e.line2_SsTax >= 0 &&
      e.line3_MedicareWages >= 0 &&
      e.line4_MedicareTax >= 0 &&
      e.line5_AddlMedicareWages >= 0 &&
      e.line6_AddlMedicareTax >= 0 &&
      e.line7_FitWithheld >= 0 &&
      e.line8_TotalPartITax >= 0 &&
      e.line15_SectionAFutaWages >= 0 &&
      e.line16_SectionAFutaTax >= 0 &&
      e.line19_SectionBStateCreditBase >= 0 &&
      e.line20_SectionBFutaWages >= 0 &&
      e.line21_SectionBGrossFuta >= 0 &&
      e.line22_SectionBMaxCredit >= 0 &&
      e.ws1_Line8_LateAdjustedCredit >= 0 &&
      e.ws2_Line4_CreditReduction >= 0 &&
      e.line23_SectionBAllowableCredit >= 0 &&
      e.line24_SectionBFutaTax >= 0 &&
      e.line25_PartIIIPartITax >= 0 &&
      e.line26_TotalHouseholdTax >= 0 &&
      e.reportedTaxToParentForm >= 0
  {
    var e := ExpectedReturn(f, p);
    TotalSsWagesNonNeg(f.employees, p.ficaThreshold);
    TotalMedicareWagesNonNeg(f.employees, p.ficaThreshold);
    TotalAddlMedicareWagesNonNeg(f.employees, p.ficaThreshold);
    TotalFitWithheldNonNeg(f.employees);
    TotalFutaWagesNonNeg(f.employees);
    Line19NonNeg(f.stateFutaEntries);
    WS2Line4NonNeg(f.stateFutaEntries);
    RoundRatioNonNeg(Pos(e.line1_SsWages) * SS_COMBINED_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line1_SsWages) * SS_SHARE_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line3_MedicareWages) * MEDICARE_COMBINED_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line3_MedicareWages) * MEDICARE_SHARE_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line5_AddlMedicareWages) * ADDL_MEDICARE_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line15_SectionAFutaWages) * FUTA_NET_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line20_SectionBFutaWages) * FUTA_GROSS_RATE_BP, 10000);
    RoundRatioNonNeg(Pos(e.line20_SectionBFutaWages) * FUTA_MAX_CREDIT_RATE_BP, 10000);
    var ws1_3 := Pos(Pos(e.line22_SectionBMaxCredit) - Pos(e.line19_SectionBStateCreditBase));
    var ws1_5 := Min(ws1_3, Pos(f.lateStateContributionsPaid));
    RoundRatioNonNeg(ws1_5 * LATE_STATE_CONTRIB_CREDIT_PCT, 100);
  }

  // 7.4 Below-threshold zero FICA & zero FUTA theorems
  lemma BelowThresholdZeroFica(f: Facts, p: Policy)
    requires forall i :: 0 <= i < |f.employees| ==>
      !Clause_LineA_IsFicaEligibleEmployee(f.employees[i]) ||
      f.employees[i].cashWages < p.ficaThreshold
    ensures var e := ExpectedReturn(f, p);
      !e.lineA_FicaTrigger &&
      e.line1_SsWages == 0 &&
      e.line2_SsTax == 0 &&
      e.line3_MedicareWages == 0 &&
      e.line4_MedicareTax == 0 &&
      e.line5_AddlMedicareWages == 0 &&
      e.line6_AddlMedicareTax == 0
  {
    ZeroFicaTriggerHelper(f.employees, p.ficaThreshold);
  }

  lemma ZeroFicaTriggerHelper(emps: seq<HouseholdEmployee>, threshold: Dollars)
    requires forall i :: 0 <= i < |emps| ==>
      !Clause_LineA_IsFicaEligibleEmployee(emps[i]) || emps[i].cashWages < threshold
    ensures !Clause_LineA_FicaTrigger(emps, threshold)
  {
    if |emps| > 0 {
      ZeroFicaTriggerHelper(emps[1..], threshold);
    }
  }

  lemma BelowThresholdZeroFuta(f: Facts, p: Policy)
    requires f.quarterMaxCashWages2024 < FUTA_QUARTERLY_THRESHOLD
    requires f.quarterMaxCashWages2025 < FUTA_QUARTERLY_THRESHOLD
    ensures var e := ExpectedReturn(f, p);
      !e.lineC_FutaTrigger &&
      !e.line9_FutaTrigger &&
      !e.useSectionA &&
      e.line15_SectionAFutaWages == 0 &&
      e.line16_SectionAFutaTax == 0 &&
      e.line20_SectionBFutaWages == 0 &&
      e.line21_SectionBGrossFuta == 0 &&
      e.line24_SectionBFutaTax == 0 &&
      e.reportedTaxToParentForm == (if e.mustFileScheduleH then e.line8_TotalPartITax else 0)
  {}

  lemma NoTriggersZeroScheduleH(f: Facts, p: Policy)
    requires !Clause_LineA_FicaTrigger(f.employees, p.ficaThreshold)
    requires !Clause_LineB_FitTrigger(f.employees)
    requires f.quarterMaxCashWages2024 < FUTA_QUARTERLY_THRESHOLD
    requires f.quarterMaxCashWages2025 < FUTA_QUARTERLY_THRESHOLD
    ensures var e := ExpectedReturn(f, p);
      !e.mustFileScheduleH &&
      e.line8_TotalPartITax == 0 &&
      e.line26_TotalHouseholdTax == 0 &&
      e.reportedTaxToParentForm == 0
  {}

  // 7.5 Wage-base cap bounds (Social Security $176,100 & FUTA $7,000)
  lemma SocialSecurityWageBaseBounded(e: HouseholdEmployee, threshold: Dollars)
    ensures 0 <= Clause_Line1_EmployeeSsWages(e, threshold) <= SS_WAGE_BASE_TY2025
  {}

  lemma SocialSecurityWageBaseSumBounded(emps: seq<HouseholdEmployee>, threshold: Dollars)
    ensures 0 <= Clause_Line1_TotalSsWages(emps, threshold) <= |emps| * SS_WAGE_BASE_TY2025
  {
    if |emps| > 0 {
      SocialSecurityWageBaseBounded(emps[0], threshold);
      SocialSecurityWageBaseSumBounded(emps[1..], threshold);
    }
  }

  lemma FutaWageBaseBounded(e: HouseholdEmployee)
    ensures 0 <= Clause_3306_b1_EmployeeFutaWages(e) <= FUTA_WAGE_BASE
  {}

  lemma FutaWageBaseSumBounded(emps: seq<HouseholdEmployee>)
    ensures 0 <= Clause_Line15_TotalFutaWages(emps) <= |emps| * FUTA_WAGE_BASE
  {
    if |emps| > 0 {
      FutaWageBaseBounded(emps[0]);
      FutaWageBaseSumBounded(emps[1..]);
    }
  }

  // § 3306(b)(1) successor employer cap: if predecessor paid >= $7,000, successor pays $0 FUTA.
  lemma SuccessorPredecessorFutaZeroWhenCapped(e: HouseholdEmployee)
    requires e.predecessorFutaWages >= FUTA_WAGE_BASE
    ensures Clause_3306_b1_EmployeeFutaWages(e) == 0
  {}

  // 7.6 Medicare uncapped & Additional Medicare Tax withholding bounds
  lemma MedicareUncappedAboveSsBase(e: HouseholdEmployee, threshold: Dollars)
    requires Clause_LineA_IsFicaEligibleEmployee(e)
    requires threshold <= SS_WAGE_BASE_TY2025
    requires e.cashWages > SS_WAGE_BASE_TY2025
    ensures Clause_Line3_EmployeeMedicareWages(e, threshold) == e.cashWages
    ensures Clause_Line1_EmployeeSsWages(e, threshold) == SS_WAGE_BASE_TY2025
    ensures Clause_Line3_EmployeeMedicareWages(e, threshold) >
            Clause_Line1_EmployeeSsWages(e, threshold)
  {}

  lemma AddlMedicareImpliesMedicareOver200k(e: HouseholdEmployee, threshold: Dollars)
    requires Clause_Line5_EmployeeAddlMedicareWages(e, threshold) > 0
    ensures Clause_Line3_EmployeeMedicareWages(e, threshold) > ADDL_MEDICARE_THRESHOLD
  {}

  // 7.7 Family / Age Exclusions & FICA vs FUTA Asymmetry
  lemma FamilyExclusionsZeroFica(e: HouseholdEmployee, threshold: Dollars)
    requires e.isSpouse || e.isChildUnder21 ||
             (e.isParent && !e.parentExceptionApplies) ||
             (e.isUnder18AnyTimeIn2025 && !e.under18ExceptionApplies)
    ensures Clause_Line1_EmployeeSsWages(e, threshold) == 0
    ensures Clause_Line3_EmployeeMedicareWages(e, threshold) == 0
    ensures Clause_Line5_EmployeeAddlMedicareWages(e, threshold) == 0
  {}

  // Unlike FICA, under-18 household employees are NOT excluded from FUTA.
  lemma Under18ExcludedFromFicaButSubjectToFuta(e: HouseholdEmployee)
    requires e.isUnder18AnyTimeIn2025 && !e.under18ExceptionApplies
    requires !e.isSpouse && !e.isChildUnder21 && !e.isParent && !e.isFutaExemptService
    requires e.cashWages - Pos(e.futaExcludedRemuneration) > 0
    requires e.predecessorFutaWages < FUTA_WAGE_BASE
    ensures Clause_Line1_EmployeeSsWages(e, FICA_THRESHOLD_TY2025) == 0
    ensures Clause_3306_b1_EmployeeFutaWages(e) > 0
  {}

  // 7.8 FUTA Section B Credit Cap & Credit Reduction Table Theorems
  lemma FutaSectionBFloorAndCeiling(line20: Dollars, line19: Dollars, latePaid: Dollars, ws2_4: Dollars)
    requires line20 >= 0 && line19 >= 0 && latePaid >= 0 && ws2_4 >= 0
    ensures var line21 := Clause_Line21_GrossFutaTax(line20);
            var line22 := Clause_Line22_MaxStateCredit(line20);
            var ws1_8 := Clause_WS1_Line8_LateAdjustedCredit(line22, line19, latePaid);
            var line23 := Clause_Line23_AllowableStateCredit(ws1_8, ws2_4);
            var line24 := Clause_Line24_SectionBFutaTax(line21, line23);
            line23 <= line22 &&
            line21 - line22 <= line24 <= line21
  {
    var line21 := Clause_Line21_GrossFutaTax(line20);
    var line22 := Clause_Line22_MaxStateCredit(line20);
    RoundRatioMonotone(line20 * FUTA_MAX_CREDIT_RATE_BP, line20 * FUTA_GROSS_RATE_BP, 10000);
    assert line22 <= line21;
  }

  // Exact 2025 Worksheet 2 rates: CA = 1.2%, VI = 4.5%, NY = 0.0%
  lemma CreditReductionRatesTY2025()
    ensures Clause_WS2_CreditReductionRateBp("CA") == 120
    ensures Clause_WS2_CreditReductionRateBp("VI") == 450
    ensures Clause_WS2_CreditReductionRateBp("NY") == 0
  {}

  // Concrete CA credit reduction theorem: $7,000 CA wages adds $84 (total FUTA $126 = 1.8%).
  lemma CaliforniaCreditReductionAt7000()
    ensures var ca := StateFutaEntry("CA", 7000, 540, 378, 7000);
            var entries := [ca];
            var line19 := Clause_Line19_TotalStateCreditBase(entries);
            var line21 := Clause_Line21_GrossFutaTax(7000);
            var line22 := Clause_Line22_MaxStateCredit(7000);
            var ws1_8 := Clause_WS1_Line8_LateAdjustedCredit(line22, line19, 0);
            var ws2_4 := Clause_WS2_Line4_TotalCreditReduction(entries);
            var line23 := Clause_Line23_AllowableStateCredit(ws1_8, ws2_4);
            var line24 := Clause_Line24_SectionBFutaTax(line21, line23);
            Clause_WS2_AnyCreditReductionState(entries) &&
            ws2_4 == 84 &&
            line24 == 126 &&
            Clause_Line16_SectionAFutaTax(7000) == 42 &&
            line24 - Clause_Line16_SectionAFutaTax(7000) == 84
  {}

  // Late contributions receive at most 90% credit (Worksheet 1).
  lemma LateContributionsReduceCredit(line22: Dollars, line19: Dollars, latePaid: Dollars)
    requires line22 >= line19 >= 0 && latePaid >= 0
    ensures var lateCredit := Clause_WS1_Line8_LateAdjustedCredit(line22, line19, latePaid);
            var timelyCredit := Min(line22, line19 + latePaid);
            lateCredit <= timelyCredit
  {
    var ws1_3 := line22 - line19;
    var ws1_5 := Min(ws1_3, latePaid);
    var ws1_6 := RoundRatio(ws1_5 * LATE_STATE_CONTRIB_CREDIT_PCT, 100);
    assert ws1_5 >= 0;
    assert ws1_6 <= ws1_5;
  }

  // 7.9 Monotonicity of FUTA Wages and Section A Tax
  lemma EmployeeFutaWagesMonotone(w1: Dollars, w2: Dollars, excl: Dollars, pred: Dollars)
    requires 0 <= w1 <= w2 && excl >= 0 && pred >= 0
    ensures var e1 := HouseholdEmployee(w1, 0, false, false, false, false, false, false, false, excl, pred);
            var e2 := HouseholdEmployee(w2, 0, false, false, false, false, false, false, false, excl, pred);
            Clause_3306_b1_EmployeeFutaWages(e1) <= Clause_3306_b1_EmployeeFutaWages(e2)
  {}

  lemma SectionAFutaTaxMonotone(w1: Dollars, w2: Dollars)
    requires 0 <= w1 <= w2
    ensures Clause_Line16_SectionAFutaTax(w1) <= Clause_Line16_SectionAFutaTax(w2)
  {
    RoundRatioMonotone(w1 * FUTA_NET_RATE_BP, w2 * FUTA_NET_RATE_BP, 10000);
  }

  // 7.10 Divergence & Boundary Proofs for Active RuleChoices

  // ACTIVE_FICA_THRESHOLD_RULE: diverges at $2,000 (TY 2025 $2,800 => $0 vs 1995 $1,000 => $306).
  lemma FicaThresholdRulesDivergeAt2000()
    ensures var e := HouseholdEmployee(2000, 0, false, false, false, false, false, false, false, 0, 0);
            var ssChosen := Clause_Line1_EmployeeSsWages(e, ACTIVE_FICA_THRESHOLD_RULE.chosen);
            var ssRejected := Clause_Line1_EmployeeSsWages(e, ACTIVE_FICA_THRESHOLD_RULE.rejected);
            ssChosen == 0 && ssRejected == 2000 &&
            Clause_Line2_SsTax(ssChosen, CombinedRate) == 0 &&
            Clause_Line2_SsTax(ssRejected, CombinedRate) == 248 &&
            Clause_Line4_MedicareTax(Clause_Line3_EmployeeMedicareWages(e, ACTIVE_FICA_THRESHOLD_RULE.rejected), CombinedRate) == 58
  {}

  // Boundary proof: both threshold readings agree for all wages < $1,000 or >= $2,800.
  lemma FicaThresholdRulesAgreeOutsideZone(e: HouseholdEmployee)
    requires e.cashWages < FICA_THRESHOLD_STATUTORY_BASE_1995 ||
             e.cashWages >= FICA_THRESHOLD_TY2025
    ensures Clause_Line1_EmployeeSsWages(e, ACTIVE_FICA_THRESHOLD_RULE.chosen) ==
            Clause_Line1_EmployeeSsWages(e, ACTIVE_FICA_THRESHOLD_RULE.rejected)
    ensures Clause_Line3_EmployeeMedicareWages(e, ACTIVE_FICA_THRESHOLD_RULE.chosen) ==
            Clause_Line3_EmployeeMedicareWages(e, ACTIVE_FICA_THRESHOLD_RULE.rejected)
  {}

  // ACTIVE_FICA_ROUNDING_RULE: diverges at $2,815 ($349 combined vs $350 doubled half-share).
  lemma FicaRoundingRulesDivergeAt2815()
    ensures Clause_Line2_SsTax(2815, ACTIVE_FICA_ROUNDING_RULE.chosen) == 349 &&
            Clause_Line2_SsTax(2815, ACTIVE_FICA_ROUNDING_RULE.rejected) == 350 &&
            Clause_Line2_SsTax(2815, ACTIVE_FICA_ROUNDING_RULE.chosen) !=
            Clause_Line2_SsTax(2815, ACTIVE_FICA_ROUNDING_RULE.rejected)
  {}

  // Boundary proof: both rounding modes agree identically on every $500 multiple.
  lemma FicaRoundingRulesAgreeOn500Multiples(w: Dollars)
    requires w >= 0 && w % 500 == 0
    ensures Clause_Line2_SsTax(w, CombinedRate) == Clause_Line2_SsTax(w, DoubleHalfShare)
  {
    var k := w / 500;
    assert w == 500 * k;
    assert w * SS_SHARE_RATE_BP == 310000 * k;
    assert w * SS_COMBINED_RATE_BP == 620000 * k;
    assert RoundRatio(310000 * k, 10000) == 31 * k;
    assert RoundRatio(620000 * k, 10000) == 62 * k;
  }

  // 7.11 § 3510(b)(2) Estimated Tax Penalty Exception & Conflict Record Integrity
  lemma EstimatedTaxExceptionRequiresBothConditions(f: Facts)
    ensures Clause_3510_b2_ExemptFromEstimatedTaxPenalty(f) <==>
      (!f.hasSec31WageWithholdingCredit && !f.wouldIncurSec6654PenaltyOtherwise)
  {}

  lemma ConflictRecordsUniqueAndNonEmpty()
    ensures var cs := ConflictRecords();
      |cs| == 3 &&
      (forall i :: 0 <= i < |cs| ==> |cs[i].id| > 0 && |cs[i].chosenSource| > 0) &&
      (forall i, j :: 0 <= i < j < |cs| ==> cs[i].id != cs[j].id)
  {}
}
