include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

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
  import IrsSourceIds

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
    IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01 + "; " + IrsSourceIds.CORPUS_irs_1040sh_inst_2025__what_s_new__b01,
    IrsSourceIds.USC_s3121__x,
    "IRC s3121(x) delegates annual indexing of the $1,000 (1995) base under Social Security Act s215(a)(1)(B)(ii) rounded down to a multiple of $100; TY 2025 indexed threshold is $2,800 (SSA factor omitted from packet)."
  )

  // Form mechanics: Schedule H Lines 2 & 4 multiply wages by combined 12.4% / 2.9%,
  // whereas instructions state 6.2% / 1.45% each for employer and employee.
  // Independent whole-dollar rounding can diverge by $1.
  const ACTIVE_FICA_ROUNDING_RULE: RuleChoice<FicaRoundingMode> := RuleChoice(
    "3510-SCH-H-FICA-ROUNDING",
    CombinedRate,
    DoubleHalfShare,
    IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01 + "; " + IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_2__b01 + "; " + IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_4__b01,
    IrsSourceIds.CORPUS_irs_1040sh_inst_2025__what_s_new__b01 + "; " + IrsSourceIds.CORPUS_irs_1040sh_inst_2025__part_i__b01,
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
    IrsSourceIds.USC_s3306__c_2 + "; " + IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01 + "; " + IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_9__b02,
    IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_9__b01,
    "Line 9 instruction phrasing 'if the total for any quarter ... is not $1,000 or more' is ambiguous; s3306(c)(2), face line C, and line 9 continuation unambiguously trigger FUTA if at least one calendar quarter in 2024 or 2025 reached $1,000."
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
    ficaRounding: FicaRoundingMode,
    futaQuarterlyReading: QuarterlyTriggerReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_FICA_THRESHOLD_RULE.chosen,
    ACTIVE_FICA_ROUNDING_RULE.chosen,
    ACTIVE_FUTA_QUARTERLY_READING.chosen
  )

  // Per-employee facts. Legal/factual status booleans are owned upstream by intake.
  datatype HouseholdEmployee = HouseholdEmployee(
    cashWages: Dollars,
    fitWithheld: Dollars,
    isSpouse: bool,
    isChildUnder21: bool,
    isParent: bool,
    parentExceptionApplies: bool,       // § 3121(b)(3)(B)(i)-(iii) surviving/divorced/disabled parent exception
    isUnder18AnyTimeIn2025: bool,
    under18ExceptionApplies: bool,      // § 3121(b)(21) principal occupation / non-student exception
    isFutaExemptService: bool,          // § 3306(c)(20) camp student, § 3306(c)(21) inmate, etc.
    futaExcludedRemuneration: Dollars,  // § 3306(b)(10)-(19) excluded remuneration
    predecessorFutaWages: Dollars       // § 3306(b)(1) successor employer predecessor wages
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
    destination: ReturnDestination,             // Line 27 / Part IV routing
    hasSec31WageWithholdingCredit: bool,        // § 3510(b)(2)(A)
    wouldIncurSec6654PenaltyOtherwise: bool     // § 3510(b)(2)(B)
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
    reportedTaxToParentForm: Dollars,
    requiresStandalonePartIV: bool,
    exemptFromEstimatedTaxPenalty: bool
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

  // § 3306(c)(5) family-member FUTA exemption (spouse, child under 21, parent),
  // plus § 3306(c)(20)-(21) other FUTA-exempt services.
  // Note: No under-18 exclusion applies to FUTA!
  predicate Clause_3306_IsFutaEligibleEmployee(e: HouseholdEmployee) {
    !e.isSpouse &&
    !e.isChildUnder21 &&
    !e.isParent &&
    !e.isFutaExemptService
  }

  // § 3306(c)(2) & § 3306(a)(3): FUTA quarterly $1,000 threshold trigger
  function Clause_3306_c2_FutaQuarterlyTrigger(
    maxQuarter2024: Dollars,
    maxQuarter2025: Dollars,
    reading: QuarterlyTriggerReading := ACTIVE_FUTA_QUARTERLY_READING.chosen
  ): bool {
    match reading
      case AnyQuarterAtLeast1000 =>
        maxQuarter2024 >= FUTA_QUARTERLY_THRESHOLD ||
        maxQuarter2025 >= FUTA_QUARTERLY_THRESHOLD
      case AllQuartersAtLeast1000 =>
        maxQuarter2024 >= FUTA_QUARTERLY_THRESHOLD &&
        maxQuarter2025 >= FUTA_QUARTERLY_THRESHOLD
  }

  // Schedule H Header: Must file if Line A, B, or C is Yes
  function Clause_Header_MustFileScheduleH(
    lineA: bool,
    lineB: bool,
    lineC: bool
  ): bool {
    lineA || lineB || lineC
  }

  // § 3306(b)(1) ($7,000 wage base + successor employer predecessor wages)
  // and § 3306(b)(10)-(19) (excluded remuneration subtracted before $7,000 cap)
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

  // Schedule H Line 27 / Part IV: standalone filing required only if mustFile and not filing 1040/1040-SS/1041
  function Clause_Line27_RequiresStandalonePartIV(mustFile: bool, dest: ReturnDestination): bool {
    mustFile && dest == Standalone_PartIV
  }

  // § 3510(b)(2) (domestic service taxes treated as ch. 2 for § 6654
  // unless employer has no § 31 withholding credit AND no § 6654 penalty otherwise)
  predicate Clause_3510_b2_ExemptFromEstimatedTaxPenalty(f: Facts) {
    !f.hasSec31WageWithholdingCredit && !f.wouldIncurSec6654PenaltyOtherwise
  }

  // Canonical expected return computed directly from clause functions.
  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    var lineA := Clause_LineA_FicaTrigger(f.employees, p.ficaThreshold);
    var lineB := Clause_LineB_FitTrigger(f.employees);
    var lineC := Clause_3306_c2_FutaQuarterlyTrigger(
                   f.quarterMaxCashWages2024, f.quarterMaxCashWages2025, p.futaQuarterlyReading);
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
    var standalone := Clause_Line27_RequiresStandalonePartIV(mustFile, f.destination);
    var estExempt := Clause_3510_b2_ExemptFromEstimatedTaxPenalty(f);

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
      reportedTaxToParentForm := reported,
      requiresStandalonePartIV := standalone,
      exemptFromEstimatedTaxPenalty := estExempt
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
    r.reportedTaxToParentForm == e.reportedTaxToParentForm &&
    r.requiresStandalonePartIV == e.requiresStandalonePartIV &&
    r.exemptFromEstimatedTaxPenalty == e.exemptFromEstimatedTaxPenalty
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
    CheckEq("ScheduleH.Line27.Reported", "Amount flowing to Schedule 2 / parent return mismatch", e.reportedTaxToParentForm, r.reportedTaxToParentForm) +
    CheckBoolEq("ScheduleH.Line27.StandalonePartIV", "Standalone Schedule H Part IV filing requirement mismatch", e.requiresStandalonePartIV, r.requiresStandalonePartIV) +
    CheckBoolEq("IRC3510.b.2.EstimatedTaxExempt", "§ 3510(b)(2) estimated tax penalty exemption mismatch", e.exemptFromEstimatedTaxPenalty, r.exemptFromEstimatedTaxPenalty)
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

  // 7.11 § 3510(b)(2) Estimated Tax Penalty Exception, Quarterly Reading Divergence & Conflict Record Integrity
  lemma EstimatedTaxExceptionRequiresBothConditions(f: Facts)
    ensures Clause_3510_b2_ExemptFromEstimatedTaxPenalty(f) <==>
      (!f.hasSec31WageWithholdingCredit && !f.wouldIncurSec6654PenaltyOtherwise)
  {}

  lemma FutaQuarterlyReadingDivergesWhenOnlyOneYearMeets1000()
    ensures Clause_3306_c2_FutaQuarterlyTrigger(0, 1000, AnyQuarterAtLeast1000) == true
    ensures Clause_3306_c2_FutaQuarterlyTrigger(0, 1000, AllQuartersAtLeast1000) == false
  {}

  lemma ConflictRecordsUniqueAndNonEmpty()
    ensures var cs := ConflictRecords();
      |cs| == 3 &&
      (forall i :: 0 <= i < |cs| ==> |cs[i].id| > 0 && |cs[i].chosenSource| > 0) &&
      (forall i, j :: 0 <= i < j < |cs| ==> cs[i].id != cs[j].id)
  {}

  // ===========================================================================
  // 8. Statutory Subdivision Coverage Manifest (§§ 3121, 3306, 3510)
  // ===========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_LineA_IsFicaEligibleEmployee", [
        IrsSourceIds.USC_s3121__b_3_A, IrsSourceIds.USC_s3121__b_3_B,
        IrsSourceIds.USC_s3121__b_3_B_i, IrsSourceIds.USC_s3121__b_3_B_ii, IrsSourceIds.USC_s3121__b_3_B_iii,
        IrsSourceIds.USC_s3121__b_21,
        IrsSourceIds.CORPUS_irs_1040sh_inst_2025__specific_instructions__b02
      ]),
      ClauseCitation("Clause_LineA_MeetsFicaThreshold", [
        IrsSourceIds.USC_s3121__a_7, IrsSourceIds.USC_s3121__i_1, IrsSourceIds.USC_s3121__x,
        IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01,
        IrsSourceIds.CORPUS_irs_1040sh_inst_2025__part_i__b03
      ]),
      ClauseCitation("Clause_LineA_FicaTrigger", [IrsSourceIds.USC_s3121__x, IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01]),
      ClauseCitation("Clause_LineB_FitTrigger", [IrsSourceIds.USC_s3510__c, IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01]),
      ClauseCitation("Clause_Line1_EmployeeSsWages", [IrsSourceIds.USC_s3121__a, IrsSourceIds.USC_s3121__a_1, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_1__b01]),
      ClauseCitation("Clause_Line1_TotalSsWages", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_1__b01]),
      ClauseCitation("Clause_Line2_SsTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_2__b01]),
      ClauseCitation("Clause_Line3_EmployeeMedicareWages", [IrsSourceIds.USC_s3121__a, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_3__b01]),
      ClauseCitation("Clause_Line3_TotalMedicareWages", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_3__b01]),
      ClauseCitation("Clause_Line4_MedicareTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_4__b01]),
      ClauseCitation("Clause_Line5_EmployeeAddlMedicareWages", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__part_i__b02]),
      ClauseCitation("Clause_Line5_TotalAddlMedicareWages", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_Line6_AddlMedicareTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__part_i__b02]),
      ClauseCitation("Clause_Line7_TotalFitWithheld", [IrsSourceIds.USC_s3510__c, IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_Line8_TotalPartITax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_8__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__state_disability_payments__b01]),
      ClauseCitation("Clause_3306_IsFutaEligibleEmployee", [
        IrsSourceIds.USC_s3306__c_5, IrsSourceIds.USC_s3306__c_20, IrsSourceIds.USC_s3306__c_21,
        IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b02,
        IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_15__b01
      ]),
      ClauseCitation("Clause_3306_c2_FutaQuarterlyTrigger", [
        IrsSourceIds.USC_s3306__a_3, IrsSourceIds.USC_s3306__a_4, IrsSourceIds.USC_s3306__c_2,
        IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01,
        IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_9__b02
      ]),
      ClauseCitation("Clause_Header_MustFileScheduleH", [IrsSourceIds.USC_s3510__a, IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_header__b01]),
      ClauseCitation("Clause_3306_b1_EmployeeFutaWages", [
        IrsSourceIds.USC_s3306__b, IrsSourceIds.USC_s3306__b_1, IrsSourceIds.USC_s3306__b_1_p2,
        IrsSourceIds.USC_s3306__b_10, IrsSourceIds.USC_s3306__b_11, IrsSourceIds.USC_s3306__b_12,
        IrsSourceIds.USC_s3306__b_13, IrsSourceIds.USC_s3306__b_14, IrsSourceIds.USC_s3306__b_15,
        IrsSourceIds.USC_s3306__b_16, IrsSourceIds.USC_s3306__b_17, IrsSourceIds.USC_s3306__b_18,
        IrsSourceIds.USC_s3306__b_19,
        IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_15__b01
      ]),
      ClauseCitation("Clause_Line15_TotalFutaWages", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_15__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_20__b01]),
      ClauseCitation("Clause_WS2_CreditReductionRateBp", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b04]),
      ClauseCitation("Clause_WS2_AnyCreditReductionState", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b04]),
      ClauseCitation("Clause_PartII_UseSectionA", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__lines_10_through_12__b01]),
      ClauseCitation("Clause_Line16_SectionAFutaTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_16__b01]),
      ClauseCitation("Clause_Line17_ColE", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_Line17_ColF", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_Line17_ColG", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_Line19_TotalStateCreditBase", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b02, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_19__b01]),
      ClauseCitation("Clause_Line21_GrossFutaTax", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_21__b01]),
      ClauseCitation("Clause_Line22_MaxStateCredit", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_22__b01]),
      ClauseCitation("Clause_WS1_Line8_LateAdjustedCredit", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b01]),
      ClauseCitation("Clause_WS2_RowCreditReduction", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b03, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b04]),
      ClauseCitation("Clause_WS2_Line4_TotalCreditReduction", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b04]),
      ClauseCitation("Clause_Line23_AllowableStateCredit", [IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_23__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__worksheet_1_credit_for_late_contributions__b02]),
      ClauseCitation("Clause_Line24_SectionBFutaTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_Line25_PartIIIPartITax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_25__b01]),
      ClauseCitation("Clause_Line26_TotalHouseholdTax", [IrsSourceIds.CORPUS_irs_1040sh_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_26__b01]),
      ClauseCitation("Clause_Line27_ReportedTax", [IrsSourceIds.USC_s3510__a, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_27__b01]),
      ClauseCitation("Clause_Line27_RequiresStandalonePartIV", [IrsSourceIds.USC_s3510__a, IrsSourceIds.CORPUS_irs_1040sh_inst_2025__line_27__b01]),
      ClauseCitation("Clause_3510_b2_ExemptFromEstimatedTaxPenalty", [IrsSourceIds.USC_s3510__b])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      // IRC § 3510 out-of-scope subdivisions
      OutOfScopeBlock(IrsSourceIds.USC_s3510__d, "Exception for employers liable for non-domestic employment taxes is a filing-channel election (Form 941 vs Schedule H) outside Schedule H arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s3510__e, "General Treasury regulatory authority under § 3510(e) contains no self-executing Schedule H formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s3510__f, "Federal-state collection agreements for state unemployment taxes are administrative agency arrangements outside Schedule H."),
      // IRC § 3121 out-of-scope subdivisions (general FICA definitions outside household Schedule H)
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_1_p2, "Successor-employer FICA wage base carryover is a general business payroll rule outside individual household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_2, "Employer health/disability/life plan exclusions are general FICA wage exclusions determined upstream of cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_3, "IRC § 3121(a)(3) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_4, "Sickness or accident disability payments after 6 months are excluded upstream before cash wage intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5, "Retirement plan wage exclusion heading applies to qualified employer plans outside Schedule H cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_A, "Section 401(a) trust payment exclusion is a general payroll fringe-benefit rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_B, "Section 403(a) annuity plan exclusion is a general payroll fringe-benefit rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_C, "SEP (§ 408(k)) contribution exclusion is a general payroll fringe-benefit rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_D, "Section 403(b) annuity exclusion is a tax-exempt employer payroll rule outside household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_E, "Exempt governmental deferred compensation exclusion applies to government employers, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_F, "Supplemental pension benefit exclusion is a corporate pension payroll rule outside household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_G, "Section 125 cafeteria plan exclusion is an employer benefit-plan rule outside Schedule H cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_H, "SIMPLE IRA (§ 408(p)) employer contribution exclusion is a payroll benefit rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_5_I, "Section 457(e)(11) length-of-service award exclusion applies to volunteer organizations, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_6, "Employer-paid employee FICA on domestic service is included in cash wages upstream per Schedule H instructions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_8, "Agricultural labor non-cash wage and cash threshold rules apply to Form 943 farm employers, not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_9, "IRC § 3121(a)(9) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_10, "Home-worker remuneration threshold applies to industrial home workers, not domestic household employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_11, "Qualified moving expense reimbursement exclusion is a general payroll rule outside household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_12, "Tip remuneration thresholds apply to tipped hospitality workers, not household employees on Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_13, "Death/disability retirement plan termination payments are general payroll exclusions outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_14, "Survivor/estate payments after calendar year of death are general payroll exclusions outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_15, "Disabled former employee payments under SS disability are general payroll exclusions outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_16, "Tax-exempt organization $100 threshold applies to § 501(a) organizations, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_17, "IRC § 3121(a)(17) was repealed by P.L. 113-295 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_18, "Educational/dependent care assistance exclusions are general fringe-benefit rules outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_19, "Section 119 meals and lodging non-cash exclusion is excluded upstream because Schedule H taxes cash wages only."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_20, "Section 132 qualified fringe-benefit exclusions are excluded upstream before household cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_21, "Indian tribe fishing-rights remuneration exclusion applies to tribal fisheries, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_22, "Statutory stock option (ISO/ESPP) wage exclusion applies to corporate equity plans, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_23, "Qualified military/benefit exclusions under § 134/§ 139B apply to specialized non-household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__a_cont, "Chapter 24 income tax withholding decoupling rule is a general statutory construction rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b, "General employment territorial definition is determined upstream when classifying household employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_1, "Foreign H-2A agricultural worker exclusion applies to farm employers, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_2, "Student domestic service in college clubs/fraternities is non-private-home service outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_4, "Foreign vessel/aircraft crew exclusion applies to maritime/aviation employers, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5, "Federal government employee FICA coverage rules apply to federal agencies, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_A, "Pre-1984 federal employment coverage exclusion applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B, "Continuous federal employment transition heading applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i, "Continuous federal service lookback rules apply only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i_I, "Federal military-service return transition rule applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i_II, "Federal international-organization transfer rule applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i_III, "Federal temporary legislative/judicial transfer rule applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i_IV, "Federal Indian-tribe transfer transition rule applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_i_V, "Federal reemployment rights transition rule applies only to federal civil service employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_B_ii, "Civil Service Retirement System annuitant exclusion applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_C, "President and Vice President FICA coverage applies only to federal executive officers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_D, "Executive Schedule federal appointee FICA coverage applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_E, "Federal judicial officer FICA coverage applies only to the federal judiciary."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_F, "Members of Congress FICA coverage applies only to the federal legislature."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_G, "Legislative branch federal employee FICA coverage heading applies only to Congress."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_G_cont, "Legislative branch CSRS continuity definition applies only to federal legislative employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_G_i, "Legislative branch non-CSRS employee coverage applies only to Congress."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_G_ii, "Legislative branch post-1983 lump-sum refund rule applies only to Congress."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_G_iii, "Legislative branch cessation of CSRS coverage rule applies only to Congress."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_H, "FERS election federal employee coverage rule applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_5_cont, "Federal employment continuation proviso applies only to federal government employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_6, "Federal instrumentality and military/inmate service exclusion applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7, "State and local government employment exclusion applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_A, "State/local covered transportation service applies only to municipal transit agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_B, "Guam and American Samoa government employment applies only to territorial governments."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_C, "District of Columbia government employment applies only to DC public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_D, "Guam temporary resident government employment applies only to territorial agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_E, "Section 218 Social Security Act agreement coverage applies only to state/local governments."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F, "State/local employee without public retirement system coverage applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_cont, "State/local retirement system continuation definition applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_i, "State/local unemployment relief worker exclusion applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_ii, "State/local hospital patient or inmate exclusion applies only to public institutions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_iii, "State/local emergency temporary worker exclusion applies only to public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_iv, "State/local election worker threshold exclusion applies only to public election authorities."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_7_F_v, "State/local fee-basis public official exclusion applies only to public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_8, "Minister and religious order service exclusion applies to religious organizations, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_9, "Railroad Retirement Act employee exclusion applies to railroad employers, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_10, "Student/school and § 501(c)(3) hospital student exclusion applies to educational/medical institutions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_11, "Foreign government employee exclusion applies to foreign embassies/governments, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_12, "Foreign government instrumentality exclusion applies to foreign public entities, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_13, "Student nurse and medical intern exclusion applies to hospitals, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_14, "Under-18 newspaper delivery exclusion applies to publishers/distributors, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_15, "International organization employee exclusion applies to international agencies, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_16, "Share-farming arrangement exclusion applies to agricultural landowners, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_17, "IRC § 3121(b)(17) was repealed by P.L. 113-295 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_18, "Guam temporary Philippine resident exclusion applies to Guam labor contracts, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_19, "Nonresident alien F/J/M/Q visa student/exchange exclusion is determined upstream during employee intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_20, "Fishing boat crew share-of-catch exclusion applies to commercial fishing vessels, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_20_A, "Fishing boat no-cash-remuneration condition applies only to commercial fishing crews."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_20_B, "Fishing boat catch-share condition applies only to commercial fishing crews."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_20_C, "Fishing boat catch-dependence condition applies only to commercial fishing crews."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_20_cont, "Fishing boat under-10 crew size limit applies only to commercial fishing vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_22, "Indian tribal council member exclusion applies only to tribal governments."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__b_cont, "Fishing boat crew-size averaging rule applies only to § 3121(b)(20) commercial fishing."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__c, "Half-or-more pay-period included/excluded service rule is a payroll classification rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d, "Statutory employee definition heading is determined upstream before populating HouseholdEmployee."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_1, "Corporate officer employee status applies to corporations, not individual household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_2, "Common-law employee classification is determined upstream by Cade/Canon intake before Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3, "Statutory non-common-law employee categories apply to commercial trades, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3_A, "Agent-driver and commission-driver statutory employee category is outside household employment."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3_B, "Full-time life insurance salesman statutory employee category is outside household employment."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3_C, "Industrial home-worker statutory employee category is outside household employment."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3_D, "Traveling or city salesman statutory employee category is outside household employment."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_3_cont, "Substantially-all-personal-services proviso applies only to § 3121(d)(3) statutory employees."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__d_4, "Section 218 state/local agreement employee status applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__e, "Geographic definitions of State, United States, and citizen are foundational FICA definitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__f, "American vessel and aircraft definition applies only to maritime and aviation employment."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g, "Agricultural labor definition heading applies to farm employers (Form 943), not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_1, "Farm cultivation and livestock labor definition applies to Form 943 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_2, "Farm operation and maintenance labor definition applies to Form 943 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_3, "Agricultural commodity production/harvesting definition applies to Form 943 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_4_A, "Farm operator processing and packing labor definition applies to Form 943 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_4_B, "Farm cooperative group processing labor definition applies to Form 943 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_4_C, "Commercial canning/freezing exclusion applies to agricultural labor under § 3121(g)(4)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_5, "Domestic service on a farm operated for profit is classified upstream as household service under § 3510(c)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__g_cont, "Definition of farm applies only to § 3121(g) agricultural labor."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__h, "American employer definition applies to extraterritorial business employment, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__i_2, "Uniformed services basic pay wage rule applies to military payroll, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__i_3, "Peace Corps volunteer wage computation applies to federal Peace Corps payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__i_4, "Religious order member wage computation applies to electing religious orders under § 3121(r)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__i_5, "Retired federal justices and judges wage computation applies to federal judicial payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j, "Covered transportation service heading applies only to municipal transit systems."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_1, "Existing municipal transit system FICA coverage applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2, "Municipal transit system without general retirement system applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_A, "Transit acquisition from private ownership condition applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_B, "Transit general retirement system condition applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_C, "Transit employee transfer condition applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_D, "Transit prior covered service condition applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_cont, "Transit post-1950 acquisition proviso applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_2_cont2, "Transit employee coverage operative clause applies only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_3, "Post-1950 acquired municipal transit systems apply only to public transit employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_4, "Definitions for municipal transit systems apply only within § 3121(j)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_4_A, "General retirement system definition applies only to § 3121(j) public transit systems."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_4_B, "Acquired transit system definition applies only to § 3121(j) public transit systems."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__j_4_C, "Political subdivision instrumentality definition applies only to § 3121(j) public transit systems."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__k, "IRC § 3121(k) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_1, "Foreign affiliate FICA coverage agreements apply only to multinational American employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_1_A, "Foreign affiliate agreement payment term applies only to § 3121(l) corporate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_1_B, "Foreign affiliate agreement compliance term applies only to § 3121(l) corporate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_1_p2, "Foreign affiliate agreement citizen/resident scope applies only to § 3121(l) corporate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_2, "Foreign affiliate agreement effective period applies only to § 3121(l) corporate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_3, "Foreign affiliate agreement non-termination rule applies only to § 3121(l) corporate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_4, "Trust fund deposit accounting applies only to § 3121(l) foreign affiliate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_5, "Overpayment/underpayment adjustments apply only to § 3121(l) foreign affiliate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_6, "Foreign affiliate definition applies only to § 3121(l) multinational employer agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_7, "Separate entity treatment applies only to § 3121(l) multinational employer agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__l_8, "Regulatory authority under § 3121(l)(8) applies only to foreign affiliate agreements."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__m, "Uniformed services employment rule applies only to U.S. military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n, "Member of a uniformed service definition heading applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_1, "Retired military member inclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_2, "Fleet Reserve member inclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_3, "Military academy cadet/midshipman inclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_4, "ROTC member inclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_5, "En-route inductee inclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__n_cont, "Coast Guard Reserve temporary member exclusion applies only to military payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__o, "Agricultural crew leader employer attribution applies to farm labor, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__p, "Peace Corps volunteer service definition applies only to federal Peace Corps payroll."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__q, "Tipped-employee employer/employee FICA timing rule applies to commercial tipped industries."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_1, "Religious order coverage election applies only to religious orders, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_1_A, "Religious order irrevocable election condition applies only to religious orders."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_1_B, "Religious order member-wide coverage condition applies only to religious orders."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_1_C, "Religious order duty-service condition applies only to religious orders."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_1_D, "Religious order member wage computation condition applies only to religious orders."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_2, "Religious order member definition applies only within § 3121(r)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_3_A, "Religious order election effective date applies only within § 3121(r)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_3_B, "Religious order retroactive election period applies only within § 3121(r)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__r_4, "IRC § 3121(r)(4) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__s, "Common paymaster rule for related corporations applies only to corporate groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__t, "IRC § 3121(t) was repealed by P.L. 100-203 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_1, "Hospital insurance tax on federal employment applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2, "Hospital insurance tax on state/local employment applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_A, "State/local Medicare coverage general rule applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B, "State/local Medicare coverage exceptions heading applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_cont, "State/local terms definition for Medicare coverage applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_i, "Section 218 agreement Medicare coverage exception applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii, "State/local excluded service list for Medicare applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_I, "State/local unemployment relief worker Medicare exclusion applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_II, "State/local patient/inmate Medicare exclusion applies only to public institutions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_III, "State/local emergency worker Medicare exclusion applies only to public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_IV, "State/local student-trainee Medicare exclusion applies only to public hospitals."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_V, "State/local election worker Medicare exclusion applies only to public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_B_ii_VI, "State/local fee-basis official Medicare exclusion applies only to public agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_C, "Pre-April 1986 continuous state/local employment Medicare exception applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_2_D, "State/local agency instrumentality rule applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__u_3, "Medicare qualified government employment definition applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__v_1, "Cash-or-deferred 401(k)/403(b) FICA inclusion applies to commercial retirement plans, not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__v_2, "Nonqualified deferred compensation FICA timing rule applies to executive plans, not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__v_3, "Exempt governmental deferred compensation definition applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__w_1, "Church/QCCO FICA exemption election applies only to churches, not household employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__w_2, "Church exemption election timing applies only to § 3121(w) church elections."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__w_3, "Church and QCCO definitions apply only within § 3121(w)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__y, "International organization transferred federal employee rule applies only to federal transfers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__z_1, "Foreign contractor under U.S. government contract FICA rule applies to defense/federal contractors."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__z_2, "Domestically controlled group definition applies only to § 3121(z) federal contractors."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__z_3, "Common parent joint liability applies only to § 3121(z) federal contractors."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__z_4, "Totalization agreement double-taxation relief applies only to § 3121(z) foreign contractors."),
      OutOfScopeBlock(IrsSourceIds.USC_s3121__z_5, "Cross-reference in § 3121(z)(5) contains no Schedule H household employment formula."),
      // IRC § 3306 out-of-scope subdivisions (non-household FUTA provisions)
      OutOfScopeBlock(IrsSourceIds.USC_s3306__a, "FUTA employer definition heading is specialized to household employers via § 3306(a)(3)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__a_1, "General commercial employer $1,500/20-week FUTA trigger applies to Form 940, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__a_2, "Agricultural employer $20,000/10-worker FUTA trigger applies to Form 940 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_2, "Employer health/disability/life plan FUTA exclusions are determined upstream of cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_3, "IRC § 3306(b)(3) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_4, "Sickness or accident disability payments after 6 months are excluded via futaExcludedRemuneration."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5, "Retirement plan FUTA exclusion heading applies to employer benefit plans outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_A, "Section 401(a) trust FUTA exclusion is a general benefit-plan rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_B, "Section 403(a) annuity FUTA exclusion is a general benefit-plan rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_C, "SEP (§ 408(k)) FUTA exclusion is a general benefit-plan rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_D, "Section 403(b) annuity FUTA exclusion is a tax-exempt employer rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_E, "Exempt governmental deferred compensation FUTA exclusion applies only to public employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_F, "Supplemental pension benefit FUTA exclusion applies to corporate pension plans."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_G, "Section 125 cafeteria plan FUTA exclusion is an employer benefit-plan rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_5_H, "SIMPLE IRA (§ 408(p)) FUTA exclusion is a commercial payroll benefit rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_6, "Employer payment of employee FICA without deduction is handled upstream before Schedule H cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_7, "Non-cash remuneration exclusion for non-business service is satisfied because Schedule H tracks cash wages."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_8, "IRC § 3306(b)(8) was repealed by P.L. 98-21 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_9, "Qualified moving expense reimbursement FUTA exclusion is reflected via futaExcludedRemuneration."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_20, "Qualified military/benefit FUTA exclusions are reflected via futaExcludedRemuneration."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__b_cont, "Chapter 24 withholding decoupling rule is a general statutory construction rule outside Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c, "General FUTA employment territorial definition is applied upstream during employee intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_1, "Agricultural labor FUTA rules apply to Form 940 farm employers, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_3, "Casual non-business non-domestic service exclusion does not govern domestic household service."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_4, "Foreign vessel/aircraft crew FUTA exclusion applies to maritime/aviation employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_6, "Federal government employee FUTA exclusion applies only to federal agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_7, "State/local government employee FUTA exclusion applies only to public-sector employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_8, "Section 501(c)(3) charity employee FUTA exclusion applies only to tax-exempt organizations."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_9, "Railroad Unemployment Insurance Act exclusion applies only to railroad employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_10_A, "Tax-exempt organization $50/quarter FUTA exclusion applies only to § 501(a) organizations."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_10_B, "Enrolled student at school/college FUTA exclusion applies only to educational institutions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_10_C, "Work-study student FUTA exclusion applies only to educational institution programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_10_D, "Hospital patient employee FUTA exclusion applies only to hospitals."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_11, "Foreign government employee FUTA exclusion applies only to foreign governments."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_12, "Foreign government instrumentality FUTA exclusion applies only to foreign public entities."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_13, "Student nurse and intern FUTA exclusion applies only to hospitals."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_14, "Commission-only insurance agent FUTA exclusion applies only to insurance agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_15, "Under-18 newspaper delivery FUTA exclusion applies only to publishers/distributors."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_16, "International organization FUTA exclusion applies only to international agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_17, "Small fishing vessel crew FUTA exclusion applies only to commercial fishing vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_18, "Fishing boat crew share-of-catch FUTA exclusion applies only to commercial fishing vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__c_19, "Nonresident alien F/J/M/Q visa student/exchange FUTA exclusion is flagged via isFutaExemptService."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__d, "Half-or-more pay-period FUTA included/excluded service rule is a payroll classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__e, "State agency definition is a foundational unemployment administration definition."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f, "Unemployment fund definition heading governs state trust fund administration, not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_1, "State unemployment fund employee-payment withdrawal rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_2, "State unemployment fund SSA § 903 withdrawal rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_3, "State unemployment fund health-insurance deduction rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_4, "State unemployment fund overpayment-offset rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_5, "State unemployment fund short-time compensation withdrawal rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__f_6, "State unemployment fund self-employment assistance withdrawal rule governs state UI agencies."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__g, "Contributions definition is applied upstream when reporting timely/late state UI payments."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__h, "Compensation (UI benefit) definition governs state benefit payments, not employer FUTA tax."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__i, "FUTA employee cross-reference to § 3121(d) is resolved upstream during employee intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__j, "Geographic definitions of State, United States, and American employer are foundational definitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__k, "Agricultural labor FUTA cross-reference applies only to Form 940 farm employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__l, "IRC § 3306(l) was repealed in 1954 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__m, "American vessel and aircraft definition applies only to maritime/aviation employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__n, "U.S. general-agent vessel FUTA rule applies only to Maritime Administration vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__n_1, "U.S. owned/bareboat chartered vessel condition applies only to § 3306(n) vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__n_2, "Maritime Administration general-agent condition applies only to § 3306(n) vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__n_cont, "General-agent employer attribution clause applies only to § 3306(n) vessels."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__o_1, "Agricultural crew leader FUTA attribution applies only to farm labor."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__o_2, "Other agricultural crew leader FUTA attribution applies only to farm labor."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__o_3, "Agricultural crew leader definition applies only within § 3306(o)."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__p, "Common paymaster FUTA rule applies only to related corporate groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__q, "Full-time student definition applies only to § 3306(c)(20) organized-camp exemption."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__r_1, "Cash-or-deferred 401(k)/403(b) FUTA inclusion applies to commercial retirement plans."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__r_2, "Nonqualified deferred compensation FUTA timing rule applies to corporate executive plans."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__s, "Tipped-employee FUTA inclusion applies to commercial tipped industries, not household Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t, "Self-employment assistance program definition governs state UI programs, not Schedule H."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_1, "Self-employment assistance eligibility rule governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_2, "Self-employment assistance allowance payment rule governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_3, "Self-employment assistance activity condition governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_4, "Self-employment assistance 5% cap governs state UI program administration."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_5, "Self-employment assistance cost-neutrality rule governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__t_6, "Self-employment assistance Secretary of Labor requirements govern state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__u, "Indian tribe FUTA definition applies only to tribal government employers."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v, "Short-time compensation program definition governs state UI work-sharing programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_1, "Short-time compensation voluntary participation condition governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_2, "Short-time compensation hours-reduction condition governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_3, "Short-time compensation 10%-60% workweek reduction band governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_4, "Short-time compensation pro-rata benefit formula governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_5, "Short-time compensation work-availability rule governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_6, "Short-time compensation job-training permission governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_7, "Short-time compensation fringe-benefit certification governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_8, "Short-time compensation written-plan requirement governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_9, "Short-time compensation statutory-consistency requirement governs state UI programs."),
      OutOfScopeBlock(IrsSourceIds.USC_s3306__v_10, "Short-time compensation Secretary of Labor approval governs state UI programs.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_3121_3510_HouseholdTax",
      [IrsSourceIds.SEC_USC_s3121, IrsSourceIds.SEC_USC_s3306, IrsSourceIds.SEC_USC_s3510],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
