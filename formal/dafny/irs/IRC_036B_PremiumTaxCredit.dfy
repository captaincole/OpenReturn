/*
 * IRC § 36B — Premium Tax Credit & Excess APTC Repayment (Form 8962, Tax Year 2025)
 *
 * Blind clause-atomic formalization derived solely from the official statutory
 * packet (`packets/IRC_036B_PremiumTaxCredit.md`). All amounts use exact
 * integer arithmetic (`TaxCore.Dollars` / `BasisPoints`) with zero floats.
 *
 * Packet notes on missing 2025 constants (parameterized in `Policy`):
 *   - Form 8962 Table 1-1 (48 contiguous states & DC) IS verbatim in the packet.
 *   - Tables 1-2 (Alaska) and 1-3 (Hawaii) are referenced in line-4::b01 but
 *     not excerpted verbatim; `Standard2025Policy()` supplies 2024 HHS FPLs.
 *   - Table 2 (applicable figure) rows 151%–399% are truncated in the packet;
 *     values are derived from the verbatim IRA table in § 36B(b)(3)(A)(iii).
 *   - Table 5 (repayment caps) dollar amounts are referenced in line-28::b01
 *     but not excerpted verbatim; `Standard2025Policy()` supplies 2025 caps.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_036B_PremiumTaxCredit {
  import opened TaxCore
  import IrsSourceIds

  datatype PovertyRegion =
    | Contiguous48
    | Alaska
    | Hawaii

  datatype Policy = Policy(
    // Form 8962 Table 1-2 (Alaska, not verbatim in packet)
    akFplBase1: Dollars,
    akFplPerAdd: Dollars,
    // Form 8962 Table 1-3 (Hawaii, not verbatim in packet)
    hiFplBase1: Dollars,
    hiFplPerAdd: Dollars,
    // Form 8962 Table 5 (2025 repayment caps, not verbatim in packet)
    capUnder200Single: Dollars,
    capUnder200Other: Dollars,
    cap200To299Single: Dollars,
    cap200To299Other: Dollars,
    cap300To399Single: Dollars,
    cap300To399Other: Dollars
  )

  predicate ValidPolicy(p: Policy) {
    p.akFplBase1 > 0 && p.akFplPerAdd >= 0 &&
    p.hiFplBase1 > 0 && p.hiFplPerAdd >= 0 &&
    p.capUnder200Single >= 0 && p.capUnder200Other >= 0 &&
    p.cap200To299Single >= 0 && p.cap200To299Other >= 0 &&
    p.cap300To399Single >= 0 && p.cap300To399Other >= 0
  }

  function Standard2025Policy(): Policy {
    Policy(
      akFplBase1 := 18810,
      akFplPerAdd := 6730,
      hiFplBase1 := 17310,
      hiFplPerAdd := 6190,
      capUnder200Single := 375,
      capUnder200Other := 750,
      cap200To299Single := 975,
      cap200To299Other := 1950,
      cap300To399Single := 1625,
      cap300To399Other := 3250
    )
  }

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    mfsExceptionApplies: bool,
    isClaimedDependent: bool,
    familySize: int,
    region: PovertyRegion,
    taxpayerMagi: Dollars,
    dependentsMagi: Dollars,
    coverageMonths: int,
    annualEnrollmentPremium: Dollars,
    annualSlcspPremium: Dollars,
    advancePtc: Dollars,
    isLawfullyPresent: bool,
    // < 100% FPL exceptions effective for TY 2025:
    // (1) 26 CFR § 1.36B-2(b)(5) (pre-2026 § 36B(c)(1)(B)): lawfully present alien ineligible for Medicaid
    lawfullyPresentMedicaidIneligible: bool,
    // (2) 26 CFR § 1.36B-2(b)(6): Marketplace estimated household income >= 100% FPL & APTC paid
    marketplaceEstimatedAtLeast100Fpl: bool,
    intentionalOrRecklessDisregard: bool
  )

  predicate ValidFacts(f: Facts) {
    f.familySize >= 1 &&
    f.taxpayerMagi >= 0 &&
    f.dependentsMagi >= 0 &&
    0 <= f.coverageMonths <= 12 &&
    f.annualEnrollmentPremium >= 0 &&
    f.annualSlcspPremium >= 0 &&
    f.advancePtc >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    householdIncome: Dollars,
    federalPovertyLine: Dollars,
    fplPct: int,
    applicableFigureBps: BasisPoints,
    annualContribution: Dollars,
    monthlyContribution: Dollars,
    totalPtc: Dollars,
    netPtc: Dollars,
    excessAptc: Dollars,
    repaymentCapApplies: bool,
    repaymentCap: Dollars,
    excessAptcRepayment: Dollars
  )

  // ---------------------------------------------------------------------------
  // Part I — Household Income, FPL, FPL %, Applicable Figure & Contribution
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s36b::d-2, irs-8962-face-2025::sec::face-part-i::b01
  function Clause_36B_d_2_HouseholdIncome(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_36B_d_2_HouseholdIncome(f) >= 0
  {
    f.taxpayerMagi + f.dependentsMagi
  }

  // block_id: irs-8962-inst-2025::sec::table-1-1-federal-poverty-line-for-the-48::b01
  function Clause_36B_d_3_FplContiguous48(familySize: int): Dollars
    requires familySize >= 1
    ensures Clause_36B_d_3_FplContiguous48(familySize) > 0
  {
    15060 + 5380 * (familySize - 1)
  }

  // block_id: usc-26-2025::sec::s36b::d-3, irs-8962-inst-2025::sec::line-4::b01
  function Clause_36B_d_3_FederalPovertyLine(familySize: int, region: PovertyRegion, p: Policy): Dollars
    requires familySize >= 1 && ValidPolicy(p)
    ensures Clause_36B_d_3_FederalPovertyLine(familySize, region, p) > 0
  {
    match region
    case Contiguous48 => Clause_36B_d_3_FplContiguous48(familySize)
    case Alaska => p.akFplBase1 + p.akFplPerAdd * (familySize - 1)
    case Hawaii => p.hiFplBase1 + p.hiFplPerAdd * (familySize - 1)
  }

  // Form 8962 line 5 truncates household income / FPL to a whole percent,
  // capped at 401 when household income exceeds 400% of FPL (line 5 instructions).
  // block_id: irs-8962-face-2025::sec::face-part-i::b01
  function Clause_36B_f8962_5_FplPercent(householdIncome: Dollars, fpl: Dollars): int
    requires householdIncome >= 0 && fpl > 0
    ensures 0 <= Clause_36B_f8962_5_FplPercent(householdIncome, fpl) <= 401
  {
    if householdIncome > 4 * fpl then 401 else FloorDiv(householdIncome * 100, fpl)
  }

  // IRA 2021-2025 temporary applicable percentage table (in basis points, 10000 = 100%).
  // block_id: usc-26-2025::sec::s36b::b-3-A-iii, irs-8962-inst-2025::sec::table-2-applicable-figuretip::b01
  function Clause_36B_b_3_A_iii_ApplicableFigureBps(fplPct: int): BasisPoints
    ensures 0 <= Clause_36B_b_3_A_iii_ApplicableFigureBps(fplPct) <= 850
  {
    if fplPct <= 150 then 0
    else if fplPct < 200 then RoundRatio((fplPct - 150) * 200, 50)
    else if fplPct < 250 then 200 + RoundRatio((fplPct - 200) * 200, 50)
    else if fplPct < 300 then 400 + RoundRatio((fplPct - 250) * 200, 50)
    else if fplPct < 400 then 600 + RoundRatio((fplPct - 300) * 250, 100)
    else 850
  }

  // block_id: usc-26-2025::sec::s36b::b-2, irs-8962-face-2025::sec::face-part-i::b01
  function Clause_36B_f8962_8a_AnnualContribution(householdIncome: Dollars, applicableFigureBps: BasisPoints): Dollars
    requires householdIncome >= 0 && applicableFigureBps >= 0
    ensures Clause_36B_f8962_8a_AnnualContribution(householdIncome, applicableFigureBps) >= 0
  {
    RoundRatio(householdIncome * applicableFigureBps, 10000)
  }

  // block_id: usc-26-2025::sec::s36b::b-2, irs-8962-face-2025::sec::face-part-i::b01
  function Clause_36B_f8962_8b_MonthlyContribution(annualContribution: Dollars): Dollars
    requires annualContribution >= 0
    ensures Clause_36B_f8962_8b_MonthlyContribution(annualContribution) >= 0
  {
    RoundRatio(annualContribution, 12)
  }

  // ---------------------------------------------------------------------------
  // Eligibility & Part II — Total Premium Tax Credit
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s36b::c-1
  predicate Clause_36B_c_1_JointReturnRuleSatisfied(f: Facts) {
    f.filingStatus != MFS || f.mfsExceptionApplies
  }

  // IrsSourceIds.CFR_s1_36b_2__b_5 (TY 2025; pre-2026 § 36B(c)(1)(B) repealed for TY 2026+ by Pub. L. 119-21)
  // Lawfully present alien with household income < 100% FPL ineligible for Medicaid due to immigration status.
  predicate Clause_36B_c_1_B_LawfullyPresentUnder100Fpl(f: Facts) {
    f.isLawfullyPresent && f.lawfullyPresentMedicaidIneligible
  }

  // IrsSourceIds.CFR_s1_36b_2__b_6_i, b_6_ii, b_6_iii, b_6_iv
  // Marketplace estimated household income >= 100% FPL at enrollment, APTC was authorized and paid
  // for at least one month, and taxpayer did not act with intentional or reckless disregard of the facts.
  predicate Clause_36B_reg_b6_EstimatedIncomeSafeHarbor(f: Facts) {
    f.marketplaceEstimatedAtLeast100Fpl &&
    f.advancePtc > 0 &&
    !f.intentionalOrRecklessDisregard
  }

  // IrsSourceIds.USC_s36b__c_1, CFR_s1_36b_2__b_5, CFR_s1_36b_2__b_6_i
  // Household income floor: >= 100% FPL, OR either TY 2025 < 100% FPL exception applies.
  // (§ 36B(c)(1)(E) removes the 400% upper cap for TY 2021-2025.)
  predicate Clause_36B_c_1_IncomeFloorMet(f: Facts, fplPct: int) {
    fplPct >= 100 ||
    Clause_36B_c_1_B_LawfullyPresentUnder100Fpl(f) ||
    Clause_36B_reg_b6_EstimatedIncomeSafeHarbor(f)
  }

  // IrsSourceIds.USC_s36b__c_1, USC_s36b__e_1, USC_s36b__e_2
  predicate Clause_36B_c_1_IsApplicableTaxpayer(f: Facts, fplPct: int) {
    !f.isClaimedDependent &&
    Clause_36B_c_1_JointReturnRuleSatisfied(f) &&
    f.isLawfullyPresent &&
    Clause_36B_c_1_IncomeFloorMet(f, fplPct)
  }

  // IrsSourceIds.USC_s36b__b_2
  function Clause_36B_b_2_MonthlyPtc(
    monthlyEnrollment: Dollars,
    monthlySlcsp: Dollars,
    monthlyContribution: Dollars
  ): Dollars
    requires monthlyEnrollment >= 0 && monthlySlcsp >= 0 && monthlyContribution >= 0
    ensures 0 <= Clause_36B_b_2_MonthlyPtc(monthlyEnrollment, monthlySlcsp, monthlyContribution) <= monthlyEnrollment
  {
    Min(monthlyEnrollment, Pos(monthlySlcsp - monthlyContribution))
  }

  // IrsSourceIds.USC_s36b__b_1, USC_s36b__b_2
  function Clause_36B_b_1_TotalPtc(
    f: Facts,
    fplPct: int,
    annualContribution: Dollars,
    monthlyContribution: Dollars
  ): Dollars
    requires ValidFacts(f) && annualContribution >= 0 && monthlyContribution >= 0
    ensures 0 <= Clause_36B_b_1_TotalPtc(f, fplPct, annualContribution, monthlyContribution) <= f.annualEnrollmentPremium
  {
    if !Clause_36B_c_1_IsApplicableTaxpayer(f, fplPct) || f.coverageMonths == 0 then
      0
    else
      var effectiveContribution :=
        if f.coverageMonths == 12 then annualContribution
        else monthlyContribution * f.coverageMonths;
      Clause_36B_b_2_MonthlyPtc(f.annualEnrollmentPremium, f.annualSlcspPremium, effectiveContribution)
  }

  // ---------------------------------------------------------------------------
  // Part III — Net PTC, Excess APTC & Table 5 Repayment Limitation
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s36b::f-1
  function Clause_36B_f_1_NetPtc(totalPtc: Dollars, advancePtc: Dollars): Dollars
    ensures Clause_36B_f_1_NetPtc(totalPtc, advancePtc) >= 0
  {
    Pos(totalPtc - advancePtc)
  }

  // block_id: usc-26-2025::sec::s36b::f-2, irs-8962-face-2025::sec::face-part-iii::b01
  function Clause_36B_f_2_ExcessAptc(totalPtc: Dollars, advancePtc: Dollars): Dollars
    ensures Clause_36B_f_2_ExcessAptc(totalPtc, advancePtc) >= 0
  {
    Pos(advancePtc - totalPtc)
  }

  // block_id: irs-8962-inst-2025::sec::line-28::b01, irs-8962-inst-2025::sec::terms-you-may-need-to-know::b18
  function Clause_36B_f8962_28_CapApplies(f: Facts, fplPct: int): bool {
    f.isLawfullyPresent && fplPct < 400
  }

  // block_id: irs-8962-inst-2025::sec::line-28::b01
  function Clause_36B_f8962_28_RepaymentCap(f: Facts, fplPct: int, p: Policy): Dollars
    requires ValidPolicy(p)
    ensures Clause_36B_f8962_28_RepaymentCap(f, fplPct, p) >= 0
  {
    if !Clause_36B_f8962_28_CapApplies(f, fplPct) then 0
    else if fplPct < 200 then
      if f.filingStatus == Single then p.capUnder200Single else p.capUnder200Other
    else if fplPct < 300 then
      if f.filingStatus == Single then p.cap200To299Single else p.cap200To299Other
    else
      if f.filingStatus == Single then p.cap300To399Single else p.cap300To399Other
  }

  // block_id: irs-8962-face-2025::sec::face-part-iii::b01, irs-8962-inst-2025::sec::line-28::b01
  function Clause_36B_f8962_29_ExcessAptcRepayment(
    excessAptc: Dollars,
    capApplies: bool,
    repaymentCap: Dollars
  ): Dollars
    requires excessAptc >= 0 && repaymentCap >= 0
    ensures Clause_36B_f8962_29_ExcessAptcRepayment(excessAptc, capApplies, repaymentCap) >= 0
    ensures capApplies ==> Clause_36B_f8962_29_ExcessAptcRepayment(excessAptc, capApplies, repaymentCap) <= repaymentCap
  {
    if capApplies then Min(excessAptc, repaymentCap) else excessAptc
  }

  // ---------------------------------------------------------------------------
  // Canonical Computation, Declarative Spec & Runtime Checker
  // ---------------------------------------------------------------------------

  function Expected_IRC_036B(f: Facts, p: Policy): ReturnSnapshot
    requires ValidFacts(f) && ValidPolicy(p)
  {
    var hi := Clause_36B_d_2_HouseholdIncome(f);
    var fpl := Clause_36B_d_3_FederalPovertyLine(f.familySize, f.region, p);
    var pct := Clause_36B_f8962_5_FplPercent(hi, fpl);
    var eligible := Clause_36B_c_1_IsApplicableTaxpayer(f, pct);
    var fig := if eligible then Clause_36B_b_3_A_iii_ApplicableFigureBps(pct) else 0;
    var annC := if eligible then Clause_36B_f8962_8a_AnnualContribution(hi, fig) else 0;
    var monC := if eligible then Clause_36B_f8962_8b_MonthlyContribution(annC) else 0;
    var total := Clause_36B_b_1_TotalPtc(f, pct, annC, monC);
    var net := Clause_36B_f_1_NetPtc(total, f.advancePtc);
    var excess := Clause_36B_f_2_ExcessAptc(total, f.advancePtc);
    var capApplies := Clause_36B_f8962_28_CapApplies(f, pct);
    var cap := Clause_36B_f8962_28_RepaymentCap(f, pct, p);
    var repay := Clause_36B_f8962_29_ExcessAptcRepayment(excess, capApplies, cap);
    ReturnSnapshot(
      householdIncome := hi,
      federalPovertyLine := fpl,
      fplPct := pct,
      applicableFigureBps := fig,
      annualContribution := annC,
      monthlyContribution := monC,
      totalPtc := total,
      netPtc := net,
      excessAptc := excess,
      repaymentCapApplies := capApplies,
      repaymentCap := cap,
      excessAptcRepayment := repay
    )
  }

  predicate ReturnObeys_IRC_036B(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
  {
    var e := Expected_IRC_036B(f, p);
    r.householdIncome == e.householdIncome &&
    r.federalPovertyLine == e.federalPovertyLine &&
    r.fplPct == e.fplPct &&
    r.applicableFigureBps == e.applicableFigureBps &&
    r.annualContribution == e.annualContribution &&
    r.monthlyContribution == e.monthlyContribution &&
    r.totalPtc == e.totalPtc &&
    r.netPtc == e.netPtc &&
    r.excessAptc == e.excessAptc &&
    r.repaymentCapApplies == e.repaymentCapApplies &&
    r.repaymentCap == e.repaymentCap &&
    r.excessAptcRepayment == e.excessAptcRepayment
  }

  function Check_IRC_036B(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f) && ValidPolicy(p)
    ensures |Check_IRC_036B(f, p, r)| == 0 ==> ReturnObeys_IRC_036B(f, p, r)
  {
    var e := Expected_IRC_036B(f, p);
    var v1 := if r.householdIncome != e.householdIncome
              then [ClauseViolation("IRC_036B", "d-2", "Household income mismatch", e.householdIncome, r.householdIncome)]
              else [];
    var v2 := if r.federalPovertyLine != e.federalPovertyLine
              then [ClauseViolation("IRC_036B", "d-3", "Federal poverty line mismatch", e.federalPovertyLine, r.federalPovertyLine)]
              else [];
    var v3 := if r.fplPct != e.fplPct
              then [ClauseViolation("IRC_036B", "f8962-line-5", "FPL percentage (truncated) mismatch", e.fplPct, r.fplPct)]
              else [];
    var v4 := if r.applicableFigureBps != e.applicableFigureBps
              then [ClauseViolation("IRC_036B", "b-3-A-iii", "Applicable figure (bps) mismatch", e.applicableFigureBps, r.applicableFigureBps)]
              else [];
    var v5 := if r.annualContribution != e.annualContribution
              then [ClauseViolation("IRC_036B", "f8962-line-8a", "Annual contribution mismatch", e.annualContribution, r.annualContribution)]
              else [];
    var v6 := if r.monthlyContribution != e.monthlyContribution
              then [ClauseViolation("IRC_036B", "f8962-line-8b", "Monthly contribution mismatch", e.monthlyContribution, r.monthlyContribution)]
              else [];
    var v7 := if r.totalPtc != e.totalPtc
              then [ClauseViolation("IRC_036B", "b-1", "Total PTC mismatch", e.totalPtc, r.totalPtc)]
              else [];
    var v8 := if r.netPtc != e.netPtc
              then [ClauseViolation("IRC_036B", "f-1", "Net PTC mismatch", e.netPtc, r.netPtc)]
              else [];
    var v9 := if r.excessAptc != e.excessAptc
              then [ClauseViolation("IRC_036B", "f-2", "Excess APTC mismatch", e.excessAptc, r.excessAptc)]
              else [];
    var v10 := if r.repaymentCapApplies != e.repaymentCapApplies
               then [ClauseViolation("IRC_036B", "f8962-line-28-flag", "Repayment cap applicability mismatch", if e.repaymentCapApplies then 1 else 0, if r.repaymentCapApplies then 1 else 0)]
               else [];
    var v11 := if r.repaymentCap != e.repaymentCap
               then [ClauseViolation("IRC_036B", "f8962-line-28", "Repayment cap mismatch", e.repaymentCap, r.repaymentCap)]
               else [];
    var v12 := if r.excessAptcRepayment != e.excessAptcRepayment
               then [ClauseViolation("IRC_036B", "f8962-line-29", "Excess APTC repayment mismatch", e.excessAptcRepayment, r.excessAptcRepayment)]
               else [];
    v1 + v2 + v3 + v4 + v5 + v6 + v7 + v8 + v9 + v10 + v11 + v12
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_36B_d_2_HouseholdIncome", [
        IrsSourceIds.USC_s36b__d,
        IrsSourceIds.USC_s36b__d_1,
        IrsSourceIds.USC_s36b__d_2,
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_36B_d_3_FplContiguous48", [
        IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_1_federal_poverty_line_for_the_48__b01
      ]),
      ClauseCitation("Clause_36B_d_3_FederalPovertyLine", [
        IrsSourceIds.USC_s36b__d_3,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__line_4__b01,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_2_federal_poverty_line_for_alaska__b01,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_3_federal_poverty_line_for_hawaii__b01
      ]),
      ClauseCitation("Clause_36B_f8962_5_FplPercent", [
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_36B_b_3_A_iii_ApplicableFigureBps", [
        IrsSourceIds.USC_s36b__b_3,
        IrsSourceIds.USC_s36b__b_3_A_iii,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__table_2_applicable_figuretip__b01
      ]),
      ClauseCitation("Clause_36B_f8962_8a_AnnualContribution", [
        IrsSourceIds.USC_s36b__b_2,
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_36B_f8962_8b_MonthlyContribution", [
        IrsSourceIds.USC_s36b__b_2,
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_36B_c_1_JointReturnRuleSatisfied", [
        IrsSourceIds.USC_s36b__c,
        IrsSourceIds.USC_s36b__c_1
      ]),
      ClauseCitation("Clause_36B_c_1_B_LawfullyPresentUnder100Fpl", [
        IrsSourceIds.CFR_s1_36b_2__b_5
      ]),
      ClauseCitation("Clause_36B_reg_b6_EstimatedIncomeSafeHarbor", [
        IrsSourceIds.CFR_s1_36b_2__b_6_i,
        IrsSourceIds.CFR_s1_36b_2__b_6_ii,
        IrsSourceIds.CFR_s1_36b_2__b_6_iii,
        IrsSourceIds.CFR_s1_36b_2__b_6_iv
      ]),
      ClauseCitation("Clause_36B_c_1_IncomeFloorMet", [
        IrsSourceIds.USC_s36b__c_1,
        IrsSourceIds.CFR_s1_36b_2__b_5,
        IrsSourceIds.CFR_s1_36b_2__b_6_i
      ]),
      ClauseCitation("Clause_36B_c_1_IsApplicableTaxpayer", [
        IrsSourceIds.USC_s36b__a,
        IrsSourceIds.USC_s36b__c_1,
        IrsSourceIds.USC_s36b__e_1,
        IrsSourceIds.USC_s36b__e_2
      ]),
      ClauseCitation("Clause_36B_b_2_MonthlyPtc", [
        IrsSourceIds.USC_s36b__b,
        IrsSourceIds.USC_s36b__b_2
      ]),
      ClauseCitation("Clause_36B_b_1_TotalPtc", [
        IrsSourceIds.USC_s36b__a,
        IrsSourceIds.USC_s36b__b_1,
        IrsSourceIds.USC_s36b__b_2
      ]),
      ClauseCitation("Clause_36B_f_1_NetPtc", [
        IrsSourceIds.USC_s36b__f_1
      ]),
      ClauseCitation("Clause_36B_f_2_ExcessAptc", [
        IrsSourceIds.USC_s36b__f_2,
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_36B_f8962_28_CapApplies", [
        IrsSourceIds.USC_s36b__f_2,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__terms_you_may_need_to_know__b18
      ]),
      ClauseCitation("Clause_36B_f8962_28_RepaymentCap", [
        IrsSourceIds.USC_s36b__f_2,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01
      ]),
      ClauseCitation("Clause_36B_f8962_29_ExcessAptcRepayment", [
        IrsSourceIds.USC_s36b__f_2,
        IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_036B_PremiumTaxCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s36b],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_i, "Permanent pre-IRA applicable percentage table is superseded for TY 2021-2025 by § 36B(b)(3)(A)(iii)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_I, "Annual applicable percentage indexing is superseded for TY 2021-2025 by § 36B(b)(3)(A)(iii)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_II, "Additional post-2018 percentage indexing is superseded for TY 2021-2025 by § 36B(b)(3)(A)(iii)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_III, "Indexing failsafe clause is superseded for TY 2021-2025 by § 36B(b)(3)(A)(iii)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B, "Applicable SLCSP plan selection is reported upstream by the Exchange on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_cont, "Joint-return single-spouse coverage SLCSP rule is reported upstream on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_i, "Same-Exchange SLCSP requirement is determined upstream by the Marketplace on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_ii, "Self-only vs family SLCSP tier is determined upstream by the Marketplace on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_C, "Adjusted monthly SLCSP premium (age/rating area) is reported upstream on Form 1095-A column B."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_D, "Exclusion of non-essential health benefits from QHP premium is handled upstream on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_E, "Stand-alone pediatric dental plan allocation is handled upstream when reporting Form 1095-A premiums."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2, "Coverage month definition heading; month-by-month eligibility is determined upstream in coverageMonths."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_A, "Exchange enrollment and premium-payment coverage-month tests are determined upstream in coverageMonths."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_B, "Minimum essential coverage (Medicare/Medicaid/employer) disqualification is determined upstream per month."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C, "Employer-sponsored MEC special rule heading; affordability/MV tests are evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_cont, "Family-member employer coverage affordability rule is evaluated upstream before counting coverageMonths."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_i, "Employer plan affordability test (indexed percentage of household income) is evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_ii, "Employer plan 60% minimum value test is evaluated upstream before counting coverageMonths."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_iii, "Actual enrollment in employer plan disqualifies coverage month upstream before Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_iv, "Annual indexing of the employer-plan affordability threshold is evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_i, "ACA qualified health plan definition is established upstream by Marketplace Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_ii, "Exchange pre-enrollment verification process is an administrative Marketplace rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_iii, "Special enrollment period exception is an administrative Exchange enrollment rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_B, "Grandfathered health plan exclusion is determined upstream by Marketplace QHP status."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_A, "QSEHRA affordable coverage month disallowance is determined upstream before Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_B, "QSEHRA reduction of monthly PTC is an upstream employer-HRA adjustment outside base Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_C, "QSEHRA affordability formula is an upstream employer-HRA determination outside base Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_D, "QSEHRA statutory cross-reference to § 9831(d)(2) is an upstream employer-HRA definition."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_E, "Partial-year QSEHRA proration is an upstream employer-HRA determination outside base Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_F, "QSEHRA affordability percentage indexing is an upstream employer-HRA parameter."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__e_1_A, "Mixed-status household premium exclusion is an upstream Form 1095-A allocation (Pub. 974)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__e_1_B, "Mixed-status household modified family-size FPL allocation (Pub. 974) is outside base Form 8962."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__e_3, "HHS/Treasury secretarial authority for mixed-status households imposes no standalone rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__f_3, "Exchange Form 1095-A information reporting obligation applies to Marketplaces, not taxpayers."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_1, "TY 2021 ARPA unemployment-compensation 133% FPL rule is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_2, "TY 2021 ARPA unemployment compensation definition is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_3, "TY 2021 ARPA unemployment evidence rule is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_4, "TY 2021 ARPA joint-return clarification for unemployment rule is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__h, "General regulatory delegation (including shared-policy allocation rules) imposes no standalone formula.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Statutory Theorems
  // ---------------------------------------------------------------------------

  // (1) Net PTC and excess APTC repayment are both >= 0 and never both positive.
  lemma Lemma_36B_NetAndRepaymentDisjointAndNonNeg(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p) && ReturnObeys_IRC_036B(f, p, r)
    ensures r.netPtc >= 0 && r.excessAptcRepayment >= 0
    ensures !(r.netPtc > 0 && r.excessAptcRepayment > 0)
  {}

  // (2) Total PTC is non-negative and never exceeds annual enrollment premium.
  lemma Lemma_36B_TotalPtcBoundedByEnrollment(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p) && ReturnObeys_IRC_036B(f, p, r)
    ensures 0 <= r.totalPtc <= f.annualEnrollmentPremium
  {}

  // (3) Excess APTC repayment never exceeds Table 5 cap when lawfully present and < 400% FPL.
  lemma Lemma_36B_RepaymentBoundedByCap(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p) && ReturnObeys_IRC_036B(f, p, r)
    requires f.isLawfullyPresent && r.fplPct < 400
    ensures r.repaymentCapApplies && r.excessAptcRepayment <= r.repaymentCap
  {}

  // (4) Uniqueness: any two returns obeying IRC § 36B for the same facts & policy are identical.
  lemma Lemma_36B_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_IRC_036B(f, p, r1) && ReturnObeys_IRC_036B(f, p, r2)
    ensures r1 == r2
  {}

  // (5) Monotonicity: for a fixed applicable figure, annual contribution is non-decreasing in household income.
  lemma Lemma_36B_ContributionMonotone(hi1: Dollars, hi2: Dollars, bps: BasisPoints)
    requires 0 <= hi1 <= hi2 && bps >= 0
    ensures Clause_36B_f8962_8a_AnnualContribution(hi1, bps) <= Clause_36B_f8962_8a_AnnualContribution(hi2, bps)
  {
    RoundRatioMonotone(hi1 * bps, hi2 * bps, 10000);
  }

  // (6) TY 2025 < 100% FPL exceptions: both 26 CFR § 1.36B-2(b)(5) (lawfully present alien
  // ineligible for Medicaid) and § 1.36B-2(b)(6) (Marketplace estimated >= 100% FPL with APTC
  // and no intentional/reckless disregard) preserve applicable-taxpayer status below 100% FPL
  // at 0% applicable figure, while intentional/reckless disregard blocks the (b)(6) safe harbor.
  lemma Lemma_36B_Under100FplExceptionsAllowed(f: Facts, fplPct: int)
    requires !f.isClaimedDependent && Clause_36B_c_1_JointReturnRuleSatisfied(f) && f.isLawfullyPresent
    requires 0 <= fplPct < 100
    ensures f.lawfullyPresentMedicaidIneligible ==>
            Clause_36B_c_1_IsApplicableTaxpayer(f, fplPct) && Clause_36B_b_3_A_iii_ApplicableFigureBps(fplPct) == 0
    ensures (f.marketplaceEstimatedAtLeast100Fpl && f.advancePtc > 0 && !f.intentionalOrRecklessDisregard) ==>
            Clause_36B_c_1_IsApplicableTaxpayer(f, fplPct) && Clause_36B_b_3_A_iii_ApplicableFigureBps(fplPct) == 0
    ensures (!f.lawfullyPresentMedicaidIneligible && f.intentionalOrRecklessDisregard) ==>
            !Clause_36B_c_1_IsApplicableTaxpayer(f, fplPct)
  {}
}
