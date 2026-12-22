/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * IRC § 24 — Child Tax Credit, Credit for Other Dependents & Additional CTC
 * Tax Year 2025 (including OBBBA amendments and Schedule 8812 face figures)
 *
 * Blind translation from official statutory packet:
 *   formal/dafny/packets/IRC_024_ChildTaxCredit.md
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_024_ChildTaxCredit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsections (a), (b) and (d): the credit as first enacted.
  const CREDIT_a := StatuteNumber(1000, "an amount equal to $1,000", IrsSourceIds.USC_s24__a)
  const REDUCTION_b1 := StatuteNumber(50, "reduced (but not below zero) by $50", IrsSourceIds.USC_s24__b)
  const REDUCTION_STEP_b1 := StatuteNumber(1000, "for each $1,000 (or fraction thereof)", IrsSourceIds.USC_s24__b)
  const THRESHOLD_JOINT_b2A := StatuteNumber(110000, "$110,000 in the case of a joint return", IrsSourceIds.USC_s24__b)
  const THRESHOLD_NOT_MARRIED_b2B := StatuteNumber(75000, "$75,000 in the case of an individual who is not married", IrsSourceIds.USC_s24__b)
  const THRESHOLD_SEPARATE_b2C := StatuteNumber(55000, "$55,000 in the case of a married individual filing a separate return", IrsSourceIds.USC_s24__b)
  const EARNED_INCOME_RATE_d1Bi := StatuteNumber(15, "15 percent of so much of the taxpayer’s earned income", IrsSourceIds.USC_s24__d_1_B)
  const EARNED_INCOME_FLOOR_d1Bi := StatuteNumber(3000, "as exceeds $3,000", IrsSourceIds.USC_s24__d_1_B)
  const CHILDREN_FOR_SS_TAX_d1Bii := StatuteNumber(3, "3 or more qualifying children", IrsSourceIds.USC_s24__d_1_B)

  // Subsection (h): what replaces them in taxable years beginning after 2017.
  const LAST_YEAR_BEFORE_h1 := StatuteNumber(2017, "beginning after December 31, 2017", IrsSourceIds.USC_s24__h_1)
  const CREDIT_h2 := StatuteNumber(2200, "substituting “$2,200” for", IrsSourceIds.USC_s24__h_2)
  const THRESHOLD_JOINT_h3 := StatuteNumber(400000, "$400,000 in the case of a joint return", IrsSourceIds.USC_s24__h_3)
  const THRESHOLD_OTHER_h3 := StatuteNumber(200000, "$200,000 in any other case", IrsSourceIds.USC_s24__h_3)
  const OTHER_DEPENDENT_h4 := StatuteNumber(500, "increased by $500 for each dependent", IrsSourceIds.USC_s24__h_4)
  const REFUNDABLE_MAX_h5 := StatuteNumber(1400, "shall not exceed $1,400", IrsSourceIds.USC_s24__h_5)
  const EARNED_INCOME_FLOOR_h6 := StatuteNumber(2500, "substituting “$2,500” for", IrsSourceIds.USC_s24__h_6)

  // Subsection (i): inflation. The statute prints the rule; the IRS prints the 2025 result.
  const LAST_YEAR_BEFORE_i1 := StatuteNumber(2024, "beginning after 2024", IrsSourceIds.USC_s24__i)
  const ROUNDING_i3 := StatuteNumber(100, "multiple of $100", IrsSourceIds.USC_s24__i)
  const REFUNDABLE_MAX_2025 := StatuteNumber(1700, "maximum amount of ACTC for each qualifying child is $1,700", IrsSourceIds.CORPUS_irs_1040s8_inst_2025__what_s_new__b02)

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    agi: Dollars,                   // Form 1040 line 11a
    excludedSec911: Dollars,        // Form 2555 foreign earned income/housing exclusion
    excludedSec931: Dollars,        // Form 4563 American Samoa exclusion
    excludedSec933: Dollars,        // Puerto Rico excluded income
    qualifyingChildren: int,        // Under age 17 with required SSN (§ 24(c), (h)(7))
    otherDependents: int,           // Other dependents incl. children lacking SSN (§ 24(h)(4))
    taxLiabilityLimit: Dollars,     // § 26(a) tax liability limit (Schedule 8812 line 12)
    earnedIncome: Dollars,          // Earned income incl. § 112 combat pay election (§ 24(d)(1)(B))
    socialSecurityTaxes: Dollars,   // § 24(d)(2) social security taxes
    earnedIncomeCredit: Dollars,    // § 32 earned income credit
    electsSec911: bool,             // True if filing Form 2555 / electing § 911 exclusion
    bonaFidePRResident: bool,       // Bona fide resident of Puerto Rico (§ 24(k)(2)(B))
    hasValidTaxpayerTIN: bool,      // Taxpayer TIN (SSN or ITIN) issued on/before due date (§ 24(e)(2))
    hasValidTaxpayerSSN: bool,      // Taxpayer (or 1 spouse if MFJ) valid SSN before due date (§ 24(h)(7)(A)(i))
    isFullTaxYearOrDeath: bool,     // 12-month taxable year or closed by death (§ 24(f))
    inDisallowancePeriod: bool,     // Prior fraud (10y) or reckless (2y) disallowance (§ 24(g)(1))
    mirrorCodeEligible: bool        // Credit allowable in mirror-code possession (§ 24(k)(1)(B))
  )

  predicate ValidFacts(f: Facts) {
    && f.qualifyingChildren >= 0
    && f.otherDependents >= 0
    && f.excludedSec911 >= 0
    && f.excludedSec931 >= 0
    && f.excludedSec933 >= 0
    && f.taxLiabilityLimit >= 0
    && f.earnedIncome >= 0
    && f.socialSecurityTaxes >= 0
    && f.earnedIncomeCredit >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    magi: Dollars,
    initialChildCredit: Dollars,
    initialOtherDependentCredit: Dollars,
    initialTotalCredit: Dollars,
    phaseoutThreshold: Dollars,
    phaseoutReduction: Dollars,
    creditAfterPhaseout: Dollars,
    nonrefundableCredit: Dollars,
    additionalChildTaxCredit: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // § 24(h)(1): "In the case of a taxable year beginning after December 31, 2017, this
  // section shall be applied as provided in paragraphs (2) through (7)."
  function Clause_24_h_1_Applies(taxYear: int): bool {
    taxYear > LAST_YEAR_BEFORE_h1.value
  }

  // § 24(h)(2): "Subsection (a) shall be applied by substituting '$2,200' for '$1,000'."
  function Clause_24_h_2_CreditAmount(taxYear: int): Dollars {
    if Clause_24_h_1_Applies(taxYear) then CREDIT_h2.value else CREDIT_a.value
  }

  // § 24(h)(6): "Subsection (d)(1)(B)(i) shall be applied by substituting '$2,500' for '$3,000'."
  function Clause_24_h_6_EarnedIncomeFloor(taxYear: int): Dollars {
    if Clause_24_h_1_Applies(taxYear) then EARNED_INCOME_FLOOR_h6.value else EARNED_INCOME_FLOOR_d1Bi.value
  }

  // § 24(h)(5), with § 24(i)(1): "In the case of a taxable year beginning after 2024, the
  // $1,400 amount in subsection (h)(5) shall be increased by" the cost-of-living adjustment.
  function Clause_24_i_1_RefundableMaximum(taxYear: int): Dollars {
    if taxYear > LAST_YEAR_BEFORE_i1.value then REFUNDABLE_MAX_2025.value else REFUNDABLE_MAX_h5.value
  }

  // IrsSourceIds.USC_s24__e, USC_s24__f, USC_s24__g, USC_s24__k_1_B
  // General taxpayer eligibility for § 24 (including the $500 ODC under § 24(h)(4),
  // which requires a timely TIN such as an ITIN or SSN under § 24(e)(2), NOT an SSN).
  function Clause_24_GeneralEligibility(f: Facts): bool {
    (f.hasValidTaxpayerTIN || f.hasValidTaxpayerSSN)
      && f.isFullTaxYearOrDeath
      && !f.inDisallowancePeriod
      && !f.mirrorCodeEligible
  }

  // IrsSourceIds.USC_s24__h_7
  // § 24(h)(7)(A) SSN requirement applies ONLY "with respect to any qualifying child"
  // ($2,200 CTC and $1,700 ACTC). Taxpayers with an ITIN (no SSN) are barred from
  // CTC/ACTC but may still claim the $500 ODC under § 24(h)(4).
  function Clause_24_h_7_CtcEligibility(f: Facts): bool {
    Clause_24_GeneralEligibility(f) && f.hasValidTaxpayerSSN
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (lines 1–3)
  // Modified AGI = AGI + excluded income under §§ 911, 931, and 933.
  function Clause_24_b_1_MAGI(f: Facts): Dollars {
    f.agi + Pos(f.excludedSec911) + Pos(f.excludedSec931) + Pos(f.excludedSec933)
  }

  // IrsSourceIds.USC_s24__a, USC_s24__c, USC_s24__h_2, USC_s24__h_7
  // Initial CTC = $2,200 × qualifying children under age 17 with required SSN
  // when taxpayer (or 1 spouse if MFJ) also has a valid SSN per § 24(h)(7)(A)(i).
  function Clause_24_h_2_ChildCredit(f: Facts): Dollars {
    if Clause_24_h_7_CtcEligibility(f)
    then Pos(f.qualifyingChildren) * Clause_24_h_2_CreditAmount(TAX_YEAR)
    else 0
  }

  // IrsSourceIds.USC_s24__h_4, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 7)
  // Initial ODC = $500 × other dependents. Does NOT require taxpayer SSN (§ 24(h)(7)(A)
  // covers only qualifying children). Under § 24(h)(4)(C), any qualifying child
  // disallowed CTC solely by reason of § 24(h)(7) (e.g., taxpayer has ITIN, not SSN)
  // is treated as a dependent eligible for the $500 ODC.
  function Clause_24_h_4_OtherDependentCredit(f: Facts): Dollars {
    if !Clause_24_GeneralEligibility(f) then
      0
    else if f.hasValidTaxpayerSSN then
      Pos(f.otherDependents) * OTHER_DEPENDENT_h4.value
    else
      (Pos(f.otherDependents) + Pos(f.qualifyingChildren)) * OTHER_DEPENDENT_h4.value
  }

  // IrsSourceIds.USC_s24__h_4, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 8)
  function Clause_24_InitialTotalCredit(f: Facts): Dollars {
    Clause_24_h_2_ChildCredit(f) + Clause_24_h_4_OtherDependentCredit(f)
  }

  // IrsSourceIds.USC_s24__b, USC_s24__h_3, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 9)
  // § 24(h)(3): "In lieu of the amount determined under subsection (b)(2), the threshold amount
  // shall be $400,000 in the case of a joint return ($200,000 in any other case)."
  function Clause_24_h_3_PhaseoutThreshold(f: Facts): Dollars {
    if Clause_24_h_1_Applies(TAX_YEAR) then
      if f.filingStatus == MFJ then THRESHOLD_JOINT_h3.value else THRESHOLD_OTHER_h3.value
    else
      match f.filingStatus
      case MFJ => THRESHOLD_JOINT_b2A.value
      case MFS => THRESHOLD_SEPARATE_b2C.value
      case _ => THRESHOLD_NOT_MARRIED_b2B.value
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 10)
  function Clause_24_b_1_PhaseoutExcess(f: Facts): Dollars {
    Pos(Clause_24_b_1_MAGI(f) - Clause_24_h_3_PhaseoutThreshold(f))
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (lines 10–11)
  // Reduction = $50 for each $1,000 (or fraction thereof) of MAGI over threshold.
  function Clause_24_b_1_PhaseoutReduction(f: Facts): Dollars {
    CeilDiv(Clause_24_b_1_PhaseoutExcess(f), REDUCTION_STEP_b1.value) * REDUCTION_b1.value
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 12)
  // Credit after AGI phaseout, floored at $0.
  function Clause_24_b_1_CreditAfterPhaseout(f: Facts): Dollars {
    Pos(Clause_24_InitialTotalCredit(f) - Clause_24_b_1_PhaseoutReduction(f))
  }

  // IrsSourceIds.USC_s24__d_1_A, CORPUS_irs_1040s8_inst_2025__limits_on_the_ctc_and_odc__b01
  // Nonrefundable CTC/ODC limited to § 26(a) tax liability limit.
  function Clause_24_d_1_A_NonrefundableCredit(f: Facts): Dollars {
    Min(Clause_24_b_1_CreditAfterPhaseout(f), Pos(f.taxLiabilityLimit))
  }

  // IrsSourceIds.USC_s24__d_3, CORPUS_irs_1040s8_face_2025__face_part_i__b03
  // Taxpayers electing § 911 exclusion (Form 2555) cannot claim ACTC.
  function Clause_24_d_3_ActcDisqualified(f: Facts): bool {
    f.electsSec911 || f.excludedSec911 > 0
  }

  // IrsSourceIds.USC_s24__h_5, USC_s24__i, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 16b)
  // Maximum refundable ACTC = $1,700 × qualifying children (ODC excluded; requires taxpayer SSN).
  function Clause_24_h_5_ActcMaxPerChildCap(f: Facts): Dollars {
    if Clause_24_h_7_CtcEligibility(f)
    then Pos(f.qualifyingChildren) * Clause_24_i_1_RefundableMaximum(TAX_YEAR)
    else 0
  }

  // IrsSourceIds.USC_s24__d_1_A, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 16a)
  // Unused credit after nonrefundable CTC/ODC.
  function Clause_24_d_1_A_RemainingCredit(f: Facts): Dollars {
    Pos(Clause_24_b_1_CreditAfterPhaseout(f) - Clause_24_d_1_A_NonrefundableCredit(f))
  }

  // IrsSourceIds.USC_s24__d_1_A, USC_s24__h_5, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 17)
  function Clause_24_d_1_A_TentativeActc(f: Facts): Dollars {
    Min(Clause_24_d_1_A_RemainingCredit(f), Clause_24_h_5_ActcMaxPerChildCap(f))
  }

  // IrsSourceIds.USC_s24__d_1_B, USC_s24__h_6, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 19)
  // Earned income in excess of $2,500.
  function Clause_24_h_6_ActcEarnedIncomeExcess(f: Facts): Dollars {
    Pos(Pos(f.earnedIncome) - Clause_24_h_6_EarnedIncomeFloor(TAX_YEAR))
  }

  // IrsSourceIds.USC_s24__d_1_B, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 20)
  // 15% of earned income over $2,500, rounded half-up to whole dollars.
  function Clause_24_d_1_B_i_EarnedIncomeFormula(f: Facts): Dollars {
    RoundRatio(
      EARNED_INCOME_RATE_d1Bi.value * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      PERCENT
    )
  }

  // IrsSourceIds.USC_s24__d_1_B, USC_s24__k_2, CORPUS_irs_1040s8_face_2025__face_part_i__b03
  // Alternative SS-tax method applies to 3+ qualifying children or bona fide PR residents.
  function Clause_24_d_1_B_ii_EligibleForSSTaxAlt(f: Facts): bool {
    Pos(f.qualifyingChildren) >= CHILDREN_FOR_SS_TAX_d1Bii.value || f.bonaFidePRResident
  }

  // IrsSourceIds.USC_s24__d_1_B, USC_s24__d_2, USC_s24__k_2
  // Excess of social security taxes over § 32 earned income credit (when eligible).
  function Clause_24_d_1_B_ii_SSTaxFormula(f: Facts): Dollars {
    if Clause_24_d_1_B_ii_EligibleForSSTaxAlt(f)
    then Pos(Pos(f.socialSecurityTaxes) - Pos(f.earnedIncomeCredit))
    else 0
  }

  // IrsSourceIds.USC_s24__d_1_B
  function Clause_24_d_1_B_ActcFormulaCap(f: Facts): Dollars {
    Max(
      Clause_24_d_1_B_i_EarnedIncomeFormula(f),
      Clause_24_d_1_B_ii_SSTaxFormula(f)
    )
  }

  // IrsSourceIds.USC_s24__d_1, USC_s24__d_3, USC_s24__h_5, USC_s24__h_7
  // Final Additional Child Tax Credit (refundable portion; requires taxpayer SSN).
  function Clause_24_d_1_ACTC(f: Facts): Dollars {
    if !Clause_24_h_7_CtcEligibility(f) || Clause_24_d_3_ActcDisqualified(f)
    then 0
    else Min(Clause_24_d_1_A_TentativeActc(f), Clause_24_d_1_B_ActcFormulaCap(f))
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_024(f: Facts, r: ReturnSnapshot) {
    && r.magi == Clause_24_b_1_MAGI(f)
    && r.initialChildCredit == Clause_24_h_2_ChildCredit(f)
    && r.initialOtherDependentCredit == Clause_24_h_4_OtherDependentCredit(f)
    && r.initialTotalCredit == Clause_24_InitialTotalCredit(f)
    && r.phaseoutThreshold == Clause_24_h_3_PhaseoutThreshold(f)
    && r.phaseoutReduction == Clause_24_b_1_PhaseoutReduction(f)
    && r.creditAfterPhaseout == Clause_24_b_1_CreditAfterPhaseout(f)
    && r.nonrefundableCredit == Clause_24_d_1_A_NonrefundableCredit(f)
    && r.additionalChildTaxCredit == Clause_24_d_1_ACTC(f)
  }

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_024", clause, reason, expected, actual)]
  }

  function Check_IRC_024(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_024(f, r)| == 0 ==> ReturnObeys_IRC_024(f, r)
  {
    CheckField("24(b)(1)", "MAGI mismatch", Clause_24_b_1_MAGI(f), r.magi)
    + CheckField("24(h)(2)", "Initial CTC mismatch", Clause_24_h_2_ChildCredit(f), r.initialChildCredit)
    + CheckField("24(h)(4)", "Initial ODC mismatch", Clause_24_h_4_OtherDependentCredit(f), r.initialOtherDependentCredit)
    + CheckField("24(h)(4)/total", "Initial total credit mismatch", Clause_24_InitialTotalCredit(f), r.initialTotalCredit)
    + CheckField("24(h)(3)", "Phaseout threshold mismatch", Clause_24_h_3_PhaseoutThreshold(f), r.phaseoutThreshold)
    + CheckField("24(b)(1)/red", "Phaseout reduction mismatch", Clause_24_b_1_PhaseoutReduction(f), r.phaseoutReduction)
    + CheckField("24(b)(1)/after", "Credit after phaseout mismatch", Clause_24_b_1_CreditAfterPhaseout(f), r.creditAfterPhaseout)
    + CheckField("24(d)(1)(A)", "Nonrefundable CTC/ODC mismatch", Clause_24_d_1_A_NonrefundableCredit(f), r.nonrefundableCredit)
    + CheckField("24(d)(1)", "Additional CTC mismatch", Clause_24_d_1_ACTC(f), r.additionalChildTaxCredit)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_24_h_1_Applies", [IrsSourceIds.USC_s24__h_1]),
      ClauseCitation("Clause_24_h_2_CreditAmount", [IrsSourceIds.USC_s24__a, IrsSourceIds.USC_s24__h_2]),
      ClauseCitation("Clause_24_h_6_EarnedIncomeFloor", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.USC_s24__h_6]),
      ClauseCitation("Clause_24_i_1_RefundableMaximum", [
        IrsSourceIds.USC_s24__h_5,
        IrsSourceIds.USC_s24__i,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__what_s_new__b02
      ]),
      ClauseCitation("Clause_24_GeneralEligibility", [
        IrsSourceIds.USC_s24__e,
        IrsSourceIds.USC_s24__f,
        IrsSourceIds.USC_s24__g,
        IrsSourceIds.USC_s24__k_1_B
      ]),
      ClauseCitation("Clause_24_h_7_CtcEligibility", [
        IrsSourceIds.USC_s24__h_7
      ]),
      ClauseCitation("Clause_24_b_1_MAGI", [
        IrsSourceIds.USC_s24__b,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_h_2_ChildCredit", [
        IrsSourceIds.USC_s24__a,
        IrsSourceIds.USC_s24__c,
        IrsSourceIds.USC_s24__h_1,
        IrsSourceIds.USC_s24__h_2,
        IrsSourceIds.USC_s24__h_7,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_h_4_OtherDependentCredit", [
        IrsSourceIds.USC_s24__h_4,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_InitialTotalCredit", [
        IrsSourceIds.USC_s24__h_4,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_h_3_PhaseoutThreshold", [
        IrsSourceIds.USC_s24__b,
        IrsSourceIds.USC_s24__h_3,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_b_1_PhaseoutReduction", [
        IrsSourceIds.USC_s24__b,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_b_1_CreditAfterPhaseout", [
        IrsSourceIds.USC_s24__b,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_24_d_1_A_NonrefundableCredit", [
        IrsSourceIds.USC_s24__d_1_A,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__limits_on_the_ctc_and_odc__b01
      ]),
      ClauseCitation("Clause_24_d_3_ActcDisqualified", [
        IrsSourceIds.USC_s24__d_3,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_24_h_5_ActcMaxPerChildCap", [
        IrsSourceIds.USC_s24__h_5,
        IrsSourceIds.USC_s24__i,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__what_s_new__b02
      ]),
      ClauseCitation("Clause_24_h_6_ActcEarnedIncomeExcess", [
        IrsSourceIds.USC_s24__d_1_B,
        IrsSourceIds.USC_s24__h_6,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_24_d_1_B_i_EarnedIncomeFormula", [
        IrsSourceIds.USC_s24__d_1_B,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_24_d_1_B_ii_EligibleForSSTaxAlt", [
        IrsSourceIds.USC_s24__d_1_B,
        IrsSourceIds.USC_s24__k_2,
        IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_24_d_1_B_ii_SSTaxFormula", [
        IrsSourceIds.USC_s24__d_1_B,
        IrsSourceIds.USC_s24__d_2,
        IrsSourceIds.USC_s24__k_2
      ]),
      ClauseCitation("Clause_24_d_1_ACTC", [
        IrsSourceIds.USC_s24__d_1,
        IrsSourceIds.USC_s24__d_1_cont,
        IrsSourceIds.USC_s24__d_3,
        IrsSourceIds.USC_s24__h_5,
        IrsSourceIds.USC_s24__h_7
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_024_ChildTaxCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s24],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_1, "Advance child tax credit reconciliation (§ 7527A) applied only to TY 2021 monthly payments."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_A, "Excess advance CTC recapture applied only to TY 2021 § 7527A advance payments."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_i, "Safe harbor for TY 2021 excess advance CTC payments is inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_ii, "Safe harbor phaseout for TY 2021 advance CTC payments is inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_iii, "Applicable income thresholds for TY 2021 advance CTC safe harbor are inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_iv, "Safe harbor dollar amount for TY 2021 advance CTC is inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_1_A, "Treasury payments to mirror-code U.S. possessions are intergovernmental transfers, not Form 1040 rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_1_C, "Mirror-code tax system definition supports possession transfers outside individual Form 1040 computation."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_3_A, "Treasury payments to American Samoa are intergovernmental transfers outside Form 1040 computation."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_3_B, "American Samoa distribution plan approval is an intergovernmental requirement outside Form 1040."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_3_C, "American Samoa coordination rule applies to territorial residents rather than standard Form 1040."),
        OutOfScopeBlock(IrsSourceIds.USC_s24__k_4, "31 U.S.C. § 1324 appropriation treatment of territorial payments is outside Form 1040 computation.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Helper: non-negativity of formula cap.
  lemma Lemma_FormulaCapNonNeg(f: Facts)
    ensures Clause_24_d_1_B_ActcFormulaCap(f) >= 0
  {
    RoundRatioNonNeg(
      EARNED_INCOME_RATE_d1Bi.value * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      PERCENT
    );
  }

  // Theorem 1: Nonrefundable CTC/ODC + ACTC never exceeds initial credit before phaseout.
  lemma Theorem_TotalCreditBoundedByInitial(f: Facts)
    ensures
      Clause_24_d_1_A_NonrefundableCredit(f) + Clause_24_d_1_ACTC(f)
        <= Clause_24_InitialTotalCredit(f)
  {
    Lemma_FormulaCapNonNeg(f);
    assert Clause_24_b_1_PhaseoutReduction(f) >= 0;
    assert Clause_24_b_1_CreditAfterPhaseout(f) <= Clause_24_InitialTotalCredit(f);
    assert Clause_24_d_1_A_NonrefundableCredit(f) <= Clause_24_b_1_CreditAfterPhaseout(f);
    assert Clause_24_d_1_ACTC(f) <= Clause_24_d_1_A_RemainingCredit(f);
  }

  // Theorem 2: Zero qualifying children and zero other dependents yields $0 credit.
  lemma Theorem_ZeroDependentsZeroCredit(f: Facts)
    requires f.qualifyingChildren == 0 && f.otherDependents == 0
    ensures Clause_24_InitialTotalCredit(f) == 0
    ensures Clause_24_b_1_CreditAfterPhaseout(f) == 0
    ensures Clause_24_d_1_A_NonrefundableCredit(f) == 0
    ensures Clause_24_d_1_ACTC(f) == 0
  {
    Lemma_FormulaCapNonNeg(f);
  }

  // Theorem 3: ACTC is always non-negative and at most $1,700 per qualifying child.
  lemma Theorem_ActcBounds(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_24_d_1_ACTC(f)
    ensures Clause_24_d_1_ACTC(f) <= Clause_24_i_1_RefundableMaximum(TAX_YEAR) * f.qualifyingChildren
  {
    Lemma_FormulaCapNonNeg(f);
  }

  // Theorem 4: Uniqueness — any two compliant return snapshots for the same facts are identical.
  lemma Theorem_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_024(f, r1)
    requires ReturnObeys_IRC_024(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: § 24(h)(4) & § 24(h)(7)(A) ITIN taxpayer rule — a taxpayer with a timely
  // TIN (e.g., ITIN) but without an SSN receives $0 CTC and $0 ACTC, yet STILL receives
  // the $500 ODC for other dependents (and for qualifying children reclassified under § 24(h)(4)(C)).
  lemma Theorem_ItinTaxpayerGetsOdcNotCtc(f: Facts)
    requires ValidFacts(f)
    requires f.hasValidTaxpayerTIN && !f.hasValidTaxpayerSSN
    requires f.isFullTaxYearOrDeath && !f.inDisallowancePeriod && !f.mirrorCodeEligible
    ensures Clause_24_GeneralEligibility(f)
    ensures !Clause_24_h_7_CtcEligibility(f)
    ensures Clause_24_h_2_ChildCredit(f) == 0
    ensures Clause_24_d_1_ACTC(f) == 0
    ensures Clause_24_h_4_OtherDependentCredit(f) == (f.otherDependents + f.qualifyingChildren) * OTHER_DEPENDENT_h4.value
  {}

  // § 24(i)(1) and (3): the published 2025 maximum is an increase of the $1,400, and the
  // increase is a multiple of $100.
  lemma Theorem_PublishedMaximumFollowsInflationRule()
    ensures REFUNDABLE_MAX_2025.value >= REFUNDABLE_MAX_h5.value
    ensures (REFUNDABLE_MAX_2025.value - REFUNDABLE_MAX_h5.value) % ROUNDING_i3.value == 0
  {}
}
