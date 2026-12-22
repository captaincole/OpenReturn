/*
 * IRC § 25B — Retirement Savings Contributions Credit (Saver's Credit)
 * Form 8880, Tax Year 2025
 *
 * Blind formalization strictly from:
 *   - 26 U.S.C. § 25B (`usc-26-2025::sec::s25b::*`)
 *   - 2025 IRS Form 8880 (`irs-8880-form-2025::sec::*`)
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_025B_SaversCredit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // 2025 Statutory Constants
  // ---------------------------------------------------------------------------

  // § 25B(a); Form 8880 line 6
  const PER_INDIVIDUAL_CONTRIB_CAP: Dollars := 2000

  // Form 8880 lines 8-9 — 2025 AGI thresholds (inflation-adjusted per § 25B(b)(3))
  // MFJ: § 25B(b)(1); 2025 top threshold $79,000 in `irs-8880-form-2025::sec::face-page-1::b01`
  const MFJ_TIER_50_MAX: Dollars := 47500
  const MFJ_TIER_20_MAX: Dollars := 51000
  const MFJ_TIER_10_MAX: Dollars := 79000

  // HOH: § 25B(b)(2)(A) (75% of MFJ); $35,625 in `face-page-1::b02`, $59,250 in `face-page-1::b01`
  const HOH_TIER_50_MAX: Dollars := 35625
  const HOH_TIER_20_MAX: Dollars := 38250
  const HOH_TIER_10_MAX: Dollars := 59250

  // Single/MFS/QSS: § 25B(b)(2)(B) (50% of MFJ); $25,500 in `face-page-1::b02`, $39,500 in `face-page-1::b01`
  const SINGLE_TIER_50_MAX: Dollars := 23750
  const SINGLE_TIER_20_MAX: Dollars := 25500
  const SINGLE_TIER_10_MAX: Dollars := 39500

  // ---------------------------------------------------------------------------
  // Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype IndividualFacts = IndividualFacts(
    ageAtYearEnd: int,                  // § 25B(c)(1): must be >= 18
    isFullTimeStudent: bool,            // § 25B(c)(2)(B): student under § 152(f)(2)
    isClaimedAsDependent: bool,         // § 25B(c)(2)(A): dependent of another taxpayer
    iraAndAbleContribs: Dollars,        // Form 8880 line 1 (non-negative, excl. rollovers)
    planElectiveDeferrals: Dollars,     // Form 8880 line 2 (non-negative, excl. § 414(h)(2))
    testingPeriodDistributions: Dollars // Form 8880 line 4 (attributable, non-excepted)
  )

  predicate ValidIndividualFacts(p: IndividualFacts) {
    p.ageAtYearEnd >= 0 &&
    p.iraAndAbleContribs >= 0 &&
    p.planElectiveDeferrals >= 0 &&
    p.testingPeriodDistributions >= 0
  }

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    agiForm1040Line11a: Dollars,        // Form 8880 line 8 base
    foreignExclusionsAddback: Dollars,  // § 25B(e): §§ 911, 931, 933 addback
    primary: IndividualFacts,
    spouse: IndividualFacts,            // Evaluated only when filingStatus == MFJ
    form1040Line18Tax: Dollars,         // Credit Limit Worksheet line 1
    priorCreditsSched3: Dollars         // Credit Limit Worksheet line 2 (lines 1-3, 6d, 6l)
  )

  predicate ValidFacts(f: Facts) {
    f.agiForm1040Line11a >= 0 &&
    f.foreignExclusionsAddback >= 0 &&
    ValidIndividualFacts(f.primary) &&
    ValidIndividualFacts(f.spouse) &&
    f.form1040Line18Tax >= 0 &&
    f.priorCreditsSched3 >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    modifiedAgi: Dollars,               // Form 8880 line 8
    primaryGrossContribs: Dollars,      // Form 8880 line 3(a)
    spouseGrossContribs: Dollars,       // Form 8880 line 3(b)
    primaryQualifiedContribs: Dollars,  // Form 8880 line 6(a) (0 if ineligible)
    spouseQualifiedContribs: Dollars,   // Form 8880 line 6(b) (0 if ineligible or non-MFJ)
    totalQualifiedContribs: Dollars,    // Form 8880 line 7
    applicablePercent: int,             // Form 8880 line 9 as integer pct in {0,10,20,50}
    tentativeCredit: Dollars,           // Form 8880 line 10
    taxLiabilityLimit: Dollars,         // Form 8880 line 11
    saversCredit: Dollars               // Form 8880 line 12 (Schedule 3, line 4)
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s25b::c
  // Attained age 18 as of the close of the taxable year (Form 8880: not born after Jan 1, 2008).
  predicate Clause_25B_c_1_Age18OrOlder(p: IndividualFacts) {
    p.ageAtYearEnd >= 18
  }

  // block_id: usc-26-2025::sec::s25b::c
  // Not a dependent (§ 151 deduction allowed to another taxpayer / Form 8880 claimed as dependent).
  predicate Clause_25B_c_2_A_NotDependent(p: IndividualFacts) {
    !p.isClaimedAsDependent
  }

  // block_id: usc-26-2025::sec::s25b::c, irs-8880-form-2025::sec::who-can-take-this-credit::b02
  // Not a full-time student (as defined in § 152(f)(2)).
  predicate Clause_25B_c_2_B_NotStudent(p: IndividualFacts) {
    !p.isFullTimeStudent
  }

  // block_id: usc-26-2025::sec::s25b::c
  predicate Clause_25B_c_IsEligible(p: IndividualFacts) {
    Clause_25B_c_1_Age18OrOlder(p) &&
    Clause_25B_c_2_A_NotDependent(p) &&
    Clause_25B_c_2_B_NotStudent(p)
  }

  // block_id: usc-26-2025::sec::s25b::e, irs-8880-form-2025::sec::face-page-1::b03
  // AGI determined without regard to §§ 911, 931, and 933.
  function Clause_25B_e_ModifiedAgi(f: Facts): Dollars {
    f.agiForm1040Line11a + f.foreignExclusionsAddback
  }

  // block_id: usc-26-2025::sec::s25b::b-1, irs-8880-form-2025::sec::face-page-1::b02
  function Clause_25B_b_1_MfjPercent(magi: Dollars): int {
    if magi <= MFJ_TIER_50_MAX then 50
    else if magi <= MFJ_TIER_20_MAX then 20
    else if magi <= MFJ_TIER_10_MAX then 10
    else 0
  }

  // block_id: usc-26-2025::sec::s25b::b-2, irs-8880-form-2025::sec::face-page-1::b02
  function Clause_25B_b_2_A_HohPercent(magi: Dollars): int {
    if magi <= HOH_TIER_50_MAX then 50
    else if magi <= HOH_TIER_20_MAX then 20
    else if magi <= HOH_TIER_10_MAX then 10
    else 0
  }

  // block_id: usc-26-2025::sec::s25b::b-2, irs-8880-form-2025::sec::face-page-1::b02
  function Clause_25B_b_2_B_OtherPercent(magi: Dollars): int {
    if magi <= SINGLE_TIER_50_MAX then 50
    else if magi <= SINGLE_TIER_20_MAX then 20
    else if magi <= SINGLE_TIER_10_MAX then 10
    else 0
  }

  // block_id: usc-26-2025::sec::s25b::b-1, usc-26-2025::sec::s25b::b-2
  function Clause_25B_b_ApplicablePercent(status: FilingStatus, magi: Dollars): int {
    match status {
      case MFJ => Clause_25B_b_1_MfjPercent(magi)
      case HOH => Clause_25B_b_2_A_HohPercent(magi)
      case Single => Clause_25B_b_2_B_OtherPercent(magi)
      case MFS => Clause_25B_b_2_B_OtherPercent(magi)
      case QSS => Clause_25B_b_2_B_OtherPercent(magi)
    }
  }

  // block_id: usc-26-2025::sec::s25b::d-1, irs-8880-form-2025::sec::face-page-1::b01
  // Form 8880 line 3: sum of line 1 (IRA + ABLE) and line 2 (elective deferrals / voluntary contribs).
  function Clause_25B_d_1_GrossContribs(p: IndividualFacts): Dollars {
    p.iraAndAbleContribs + p.planElectiveDeferrals
  }

  // block_id: usc-26-2025::sec::s25b::d-2-A, irs-8880-form-2025::sec::face-page-1::b02
  // Form 8880 line 5: reduce by testing-period distributions, floored at $0.
  function Clause_25B_d_2_NetContribs(p: IndividualFacts): Dollars {
    Pos(Clause_25B_d_1_GrossContribs(p) - p.testingPeriodDistributions)
  }

  // block_id: usc-26-2025::sec::s25b::a, usc-26-2025::sec::s25b::c, irs-8880-form-2025::sec::face-page-1::b02
  // Form 8880 line 6: cap eligible individual's net contributions at $2,000; $0 if ineligible.
  function Clause_25B_a_IndividualQualified(p: IndividualFacts): Dollars {
    if Clause_25B_c_IsEligible(p) then
      Min(Clause_25B_d_2_NetContribs(p), PER_INDIVIDUAL_CONTRIB_CAP)
    else
      0
  }

  // block_id: irs-8880-form-2025::sec::specific-instructions::b01
  // Column (b) is completed only on a joint return (MFJ).
  function Clause_25B_SpouseGross(f: Facts): Dollars {
    if f.filingStatus == MFJ then Clause_25B_d_1_GrossContribs(f.spouse) else 0
  }

  // block_id: irs-8880-form-2025::sec::specific-instructions::b01
  function Clause_25B_SpouseQualified(f: Facts): Dollars {
    if f.filingStatus == MFJ then Clause_25B_a_IndividualQualified(f.spouse) else 0
  }

  // block_id: irs-8880-form-2025::sec::line-7::b01
  function Clause_25B_TotalQualified(f: Facts): Dollars {
    Clause_25B_a_IndividualQualified(f.primary) + Clause_25B_SpouseQualified(f)
  }

  // block_id: usc-26-2025::sec::s25b::a, irs-8880-form-2025::sec::face-page-1::b02
  // Form 8880 line 10: applicable percentage × line 7.
  function Clause_25B_a_TentativeCredit(rate: int, totalQualified: Dollars): Dollars {
    RoundRatio(rate * totalQualified, 100)
  }

  // block_id: irs-8880-form-2025::sec::credit-limit-worksheet::b01
  // Form 8880 line 11: Form 1040 line 18 minus Schedule 3 lines 1-3, 6d, 6l, floored at $0.
  function Clause_25B_TaxLiabilityLimit(f: Facts): Dollars {
    Pos(f.form1040Line18Tax - f.priorCreditsSched3)
  }

  // block_id: irs-8880-form-2025::sec::face-page-1::b02
  // Form 8880 line 12: smaller of line 10 or line 11.
  function Clause_25B_FinalCredit(tentative: Dollars, limit: Dollars): Dollars {
    Min(limit, tentative)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_025B(f: Facts, r: ReturnSnapshot) {
    var magi := Clause_25B_e_ModifiedAgi(f);
    var pGross := Clause_25B_d_1_GrossContribs(f.primary);
    var sGross := Clause_25B_SpouseGross(f);
    var pQual := Clause_25B_a_IndividualQualified(f.primary);
    var sQual := Clause_25B_SpouseQualified(f);
    var totalQual := Clause_25B_TotalQualified(f);
    var rate := Clause_25B_b_ApplicablePercent(f.filingStatus, magi);
    var tentative := Clause_25B_a_TentativeCredit(rate, totalQual);
    var limit := Clause_25B_TaxLiabilityLimit(f);
    var credit := Clause_25B_FinalCredit(tentative, limit);

    r.modifiedAgi == magi &&
    r.primaryGrossContribs == pGross &&
    r.spouseGrossContribs == sGross &&
    r.primaryQualifiedContribs == pQual &&
    r.spouseQualifiedContribs == sQual &&
    r.totalQualifiedContribs == totalQual &&
    r.applicablePercent == rate &&
    r.tentativeCredit == tentative &&
    r.taxLiabilityLimit == limit &&
    r.saversCredit == credit
  }

  // ---------------------------------------------------------------------------
  // Runtime Return Checker (Proven Sound)
  // ---------------------------------------------------------------------------

  function Check_IRC_025B(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_025B(f, r)| == 0 ==> ReturnObeys_IRC_025B(f, r)
  {
    var magi := Clause_25B_e_ModifiedAgi(f);
    var pGross := Clause_25B_d_1_GrossContribs(f.primary);
    var sGross := Clause_25B_SpouseGross(f);
    var pQual := Clause_25B_a_IndividualQualified(f.primary);
    var sQual := Clause_25B_SpouseQualified(f);
    var totalQual := Clause_25B_TotalQualified(f);
    var rate := Clause_25B_b_ApplicablePercent(f.filingStatus, magi);
    var tentative := Clause_25B_a_TentativeCredit(rate, totalQual);
    var limit := Clause_25B_TaxLiabilityLimit(f);
    var credit := Clause_25B_FinalCredit(tentative, limit);

    (if r.modifiedAgi != magi then
      [ClauseViolation("IRC § 25B", "25B(e)", "Modified AGI mismatch (Form 8880 line 8)", magi, r.modifiedAgi)]
     else []) +
    (if r.primaryGrossContribs != pGross then
      [ClauseViolation("IRC § 25B", "25B(d)(1)", "Primary gross contributions mismatch (line 3a)", pGross, r.primaryGrossContribs)]
     else []) +
    (if r.spouseGrossContribs != sGross then
      [ClauseViolation("IRC § 25B", "25B(d)(1)", "Spouse gross contributions mismatch (line 3b)", sGross, r.spouseGrossContribs)]
     else []) +
    (if r.primaryQualifiedContribs != pQual then
      [ClauseViolation("IRC § 25B", "25B(a)/(c)", "Primary qualified contributions mismatch (line 6a)", pQual, r.primaryQualifiedContribs)]
     else []) +
    (if r.spouseQualifiedContribs != sQual then
      [ClauseViolation("IRC § 25B", "25B(a)/(c)", "Spouse qualified contributions mismatch (line 6b)", sQual, r.spouseQualifiedContribs)]
     else []) +
    (if r.totalQualifiedContribs != totalQual then
      [ClauseViolation("IRC § 25B", "Form8880-L7", "Total qualified contributions mismatch (line 7)", totalQual, r.totalQualifiedContribs)]
     else []) +
    (if r.applicablePercent != rate then
      [ClauseViolation("IRC § 25B", "25B(b)", "Applicable percentage mismatch (line 9)", rate, r.applicablePercent)]
     else []) +
    (if r.tentativeCredit != tentative then
      [ClauseViolation("IRC § 25B", "25B(a)", "Tentative credit mismatch (line 10)", tentative, r.tentativeCredit)]
     else []) +
    (if r.taxLiabilityLimit != limit then
      [ClauseViolation("IRC § 25B", "Form8880-L11", "Tax liability limit mismatch (line 11)", limit, r.taxLiabilityLimit)]
     else []) +
    (if r.saversCredit != credit then
      [ClauseViolation("IRC § 25B", "Form8880-L12", "Saver's credit mismatch (line 12)", credit, r.saversCredit)]
     else [])
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_25B_c_1_Age18OrOlder", [IrsSourceIds.USC_s25b__c]),
      ClauseCitation("Clause_25B_c_2_A_NotDependent", [IrsSourceIds.USC_s25b__c]),
      ClauseCitation("Clause_25B_c_2_B_NotStudent", [
        IrsSourceIds.USC_s25b__c,
        IrsSourceIds.CORPUS_irs_8880_form_2025__who_can_take_this_credit__b02
      ]),
      ClauseCitation("Clause_25B_c_IsEligible", [IrsSourceIds.USC_s25b__c]),
      ClauseCitation("Clause_25B_e_ModifiedAgi", [
        IrsSourceIds.USC_s25b__e,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b03
      ]),
      ClauseCitation("Clause_25B_b_1_MfjPercent", [
        IrsSourceIds.USC_s25b__b,
        IrsSourceIds.USC_s25b__b_1,
        IrsSourceIds.USC_s25b__b_3,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b01,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_b_2_A_HohPercent", [
        IrsSourceIds.USC_s25b__b_2,
        IrsSourceIds.USC_s25b__b_3,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_b_2_B_OtherPercent", [
        IrsSourceIds.USC_s25b__b_2,
        IrsSourceIds.USC_s25b__b_3,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_b_ApplicablePercent", [
        IrsSourceIds.USC_s25b__b_1,
        IrsSourceIds.USC_s25b__b_2
      ]),
      ClauseCitation("Clause_25B_d_1_GrossContribs", [
        IrsSourceIds.USC_s25b__d,
        IrsSourceIds.USC_s25b__d_1,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b01
      ]),
      ClauseCitation("Clause_25B_d_2_NetContribs", [
        IrsSourceIds.USC_s25b__d_2_A,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_a_IndividualQualified", [
        IrsSourceIds.USC_s25b__a,
        IrsSourceIds.USC_s25b__c,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_SpouseGross", [
        IrsSourceIds.CORPUS_irs_8880_form_2025__specific_instructions__b01
      ]),
      ClauseCitation("Clause_25B_SpouseQualified", [
        IrsSourceIds.CORPUS_irs_8880_form_2025__specific_instructions__b01
      ]),
      ClauseCitation("Clause_25B_TotalQualified", [
        IrsSourceIds.CORPUS_irs_8880_form_2025__line_7__b01
      ]),
      ClauseCitation("Clause_25B_a_TentativeCredit", [
        IrsSourceIds.USC_s25b__a,
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_25B_TaxLiabilityLimit", [
        IrsSourceIds.CORPUS_irs_8880_form_2025__credit_limit_worksheet__b01
      ]),
      ClauseCitation("Clause_25B_FinalCredit", [
        IrsSourceIds.CORPUS_irs_8880_form_2025__face_page_1__b02
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_025B_SaversCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s25b],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s25b__d_2_B, "Testing-period window (2 prior years through filing due date) is applied upstream when aggregating testingPeriodDistributions."),
        OutOfScopeBlock(IrsSourceIds.USC_s25b__d_2_C, "Excepted distributions (rollovers, corrective distributions, § 72(p) loans) are excluded upstream from testingPeriodDistributions."),
        OutOfScopeBlock(IrsSourceIds.USC_s25b__d_2_D, "Spouse distribution attribution on joint returns is applied upstream when populating Form 8880 line 4 columns."),
        OutOfScopeBlock(IrsSourceIds.USC_s25b__f, "Section 72 investment-in-the-contract basis rule does not affect the Saver's Credit dollar calculation.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Statutory Theorems
  // ---------------------------------------------------------------------------

  // Lemma 1: An ineligible individual (under 18, student, or dependent) contributes $0.
  lemma IneligibleIndividualZero(p: IndividualFacts)
    requires p.ageAtYearEnd < 18 || p.isFullTimeStudent || p.isClaimedAsDependent
    ensures Clause_25B_a_IndividualQualified(p) == 0
  {}

  // Lemma 2: Statutory credit bounds: [0, $1,000] non-MFJ and [0, $2,000] MFJ.
  lemma SaversCreditBounds(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_025B(f, r)
    ensures 0 <= r.saversCredit
    ensures f.filingStatus == MFJ ==> r.saversCredit <= 2000
    ensures f.filingStatus != MFJ ==> r.saversCredit <= 1000
  {
    var maxTotal := if f.filingStatus == MFJ then 4000 else 2000;
    assert 0 <= r.primaryQualifiedContribs <= 2000;
    assert 0 <= r.spouseQualifiedContribs <= (if f.filingStatus == MFJ then 2000 else 0);
    assert 0 <= r.totalQualifiedContribs <= maxTotal;
    assert 0 <= r.applicablePercent <= 50;
    assert 0 <= r.applicablePercent * r.totalQualifiedContribs <= 50 * maxTotal;
    RoundRatioNonNeg(r.applicablePercent * r.totalQualifiedContribs, 100);
    RoundRatioMonotone(r.applicablePercent * r.totalQualifiedContribs, 50 * maxTotal, 100);
    assert RoundRatio(50 * maxTotal, 100) == (if f.filingStatus == MFJ then 2000 else 1000);
    assert 0 <= r.taxLiabilityLimit;
  }

  // Lemma 3: AGI above the top statutory threshold yields $0 credit.
  lemma AgiAboveTopThresholdZeroCredit(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_025B(f, r)
    requires (f.filingStatus == MFJ && r.modifiedAgi > MFJ_TIER_10_MAX) ||
             (f.filingStatus == HOH && r.modifiedAgi > HOH_TIER_10_MAX) ||
             ((f.filingStatus == Single || f.filingStatus == MFS || f.filingStatus == QSS) &&
              r.modifiedAgi > SINGLE_TIER_10_MAX)
    ensures r.applicablePercent == 0
    ensures r.tentativeCredit == 0
    ensures r.saversCredit == 0
  {
    assert r.taxLiabilityLimit >= 0;
  }

  // Lemma 4: Uniqueness — any two compliant returns for the same facts are identical.
  lemma SaversCreditUnique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_025B(f, r1)
    requires ReturnObeys_IRC_025B(f, r2)
    ensures r1 == r2
  {}
}
