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
  // 2025 Statutory & IRS Form Constants
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s24::h-2`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const CTC_PER_CHILD_2025: Dollars := 2200

  // `usc-26-2025::sec::s24::h-4`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const ODC_PER_DEPENDENT_2025: Dollars := 500

  // `irs-1040s8-face-2025::sec::face-part-i::b03`; `irs-1040s8-inst-2025::sec::what-s-new::b02`
  // (Inflation-adjusted for TY 2025 from $1,400 in `usc-26-2025::sec::s24::h-5` via `s24::i`.)
  const ACTC_MAX_PER_CHILD_2025: Dollars := 1700

  // `usc-26-2025::sec::s24::h-3`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const PHASEOUT_THRESHOLD_MFJ_2025: Dollars := 400000
  const PHASEOUT_THRESHOLD_OTHER_2025: Dollars := 200000

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const PHASEOUT_UNIT_DOLLARS: Dollars := 1000
  const PHASEOUT_RATE_PER_UNIT: Dollars := 50

  // `usc-26-2025::sec::s24::h-6`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  const ACTC_EARNED_INCOME_THRESHOLD_2025: Dollars := 2500

  // `usc-26-2025::sec::s24::d-1-B`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  const ACTC_EARNED_INCOME_NUM: int := 15
  const ACTC_EARNED_INCOME_DEN: int := 100

  // `usc-26-2025::sec::s24::d-1-B`
  const ACTC_SS_ALT_MIN_CHILDREN: int := 3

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
    then Pos(f.qualifyingChildren) * CTC_PER_CHILD_2025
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
      Pos(f.otherDependents) * ODC_PER_DEPENDENT_2025
    else
      (Pos(f.otherDependents) + Pos(f.qualifyingChildren)) * ODC_PER_DEPENDENT_2025
  }

  // IrsSourceIds.USC_s24__h_4, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 8)
  function Clause_24_InitialTotalCredit(f: Facts): Dollars {
    Clause_24_h_2_ChildCredit(f) + Clause_24_h_4_OtherDependentCredit(f)
  }

  // IrsSourceIds.USC_s24__b, USC_s24__h_3, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 9)
  // Threshold amount: $400,000 for MFJ, $200,000 for all other filing statuses.
  function Clause_24_h_3_PhaseoutThreshold(f: Facts): Dollars {
    if f.filingStatus == MFJ
    then PHASEOUT_THRESHOLD_MFJ_2025
    else PHASEOUT_THRESHOLD_OTHER_2025
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (line 10)
  function Clause_24_b_1_PhaseoutExcess(f: Facts): Dollars {
    Pos(Clause_24_b_1_MAGI(f) - Clause_24_h_3_PhaseoutThreshold(f))
  }

  // IrsSourceIds.USC_s24__b, CORPUS_irs_1040s8_face_2025__face_part_i__b01 (lines 10–11)
  // Reduction = $50 for each $1,000 (or fraction thereof) of MAGI over threshold.
  function Clause_24_b_1_PhaseoutReduction(f: Facts): Dollars {
    CeilDiv(Clause_24_b_1_PhaseoutExcess(f), PHASEOUT_UNIT_DOLLARS) * PHASEOUT_RATE_PER_UNIT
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
    then Pos(f.qualifyingChildren) * ACTC_MAX_PER_CHILD_2025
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
    Pos(Pos(f.earnedIncome) - ACTC_EARNED_INCOME_THRESHOLD_2025)
  }

  // IrsSourceIds.USC_s24__d_1_B, CORPUS_irs_1040s8_face_2025__face_part_i__b03 (line 20)
  // 15% of earned income over $2,500, rounded half-up to whole dollars.
  function Clause_24_d_1_B_i_EarnedIncomeFormula(f: Facts): Dollars {
    RoundRatio(
      ACTC_EARNED_INCOME_NUM * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      ACTC_EARNED_INCOME_DEN
    )
  }

  // IrsSourceIds.USC_s24__d_1_B, USC_s24__k_2, CORPUS_irs_1040s8_face_2025__face_part_i__b03
  // Alternative SS-tax method applies to 3+ qualifying children or bona fide PR residents.
  function Clause_24_d_1_B_ii_EligibleForSSTaxAlt(f: Facts): bool {
    Pos(f.qualifyingChildren) >= ACTC_SS_ALT_MIN_CHILDREN || f.bonaFidePRResident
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
      ACTC_EARNED_INCOME_NUM * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      ACTC_EARNED_INCOME_DEN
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
    ensures Clause_24_d_1_ACTC(f) <= ACTC_MAX_PER_CHILD_2025 * f.qualifyingChildren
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
    ensures Clause_24_h_4_OtherDependentCredit(f) == (f.otherDependents + f.qualifyingChildren) * ODC_PER_DEPENDENT_2025
  {}
}
