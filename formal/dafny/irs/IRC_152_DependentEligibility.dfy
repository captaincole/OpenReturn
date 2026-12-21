/*
 * Strictly blind Pass-1 Dafny 4.11 Statute-Up Return Checker:
 *   IRC §§ 152, 2(b), 2(a) (with § 7703(b)) —
 *   Dependent Eligibility, Qualifying Child Tie-Breaker, Head of Household,
 *   and Qualifying Surviving Spouse (TY 2025).
 *
 * Blind sources used:
 *   - formal/dafny/packets/IRC_152_DependentEligibility.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Exact integer arithmetic only (no `real`, no `assume`, no `{:verify false}`, no `expect`).
 *
 * NOTE on packet omissions (documented in final report & comments below):
 *   - Verbatim `usc-26-2025` text for §§ 152(e), 152(f), 151(d), 2(a), 2(b), 7703(b), 22(e)(3)
 *     is NOT in the packet; those rules are grounded in the packet's 2025 IRS Form 1040
 *     Instructions (`irs-1040-inst-2025::*`).
 *   - `Rev. Proc. 2024-40` and Pub 501 are NOT in the packet; the TY 2025 $5,200 gross income
 *     limit is cited directly to `irs-1040-inst-2025::sec::is-your-qualifying-relative::b01`
 *     and `irs-1040-inst-2025::sec::qualifying-surviving::b01`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_152_DependentEligibility {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Constants (TY 2025)
  // ---------------------------------------------------------------------------

  const TAX_YEAR: int := 2025

  // `irs-1040-inst-2025::sec::is-your-qualifying-relative::b01`
  // `irs-1040-inst-2025::sec::qualifying-surviving::b01`
  const QR_GROSS_INCOME_LIMIT_2025: Dollars := 5200

  // `usc-26-2025::sec::s152::c-3`
  const QC_AGE_LIMIT: int := 19
  const QC_STUDENT_AGE_LIMIT: int := 24

  // ---------------------------------------------------------------------------
  // Conflict & Ambiguity Policy (in-code single source of truth)
  // ---------------------------------------------------------------------------

  /*
   * Conflict 1: `152-B2-JOINT-REFUND-QR`
   *   `usc-26-2025::sec::s152::b-2` states the joint-return bar for ALL dependents
   *   with NO refund-only parenthetical, whereas `usc-26-2025::sec::s152::c-1`(E)
   *   explicitly adds "(other than only for a claim of refund)" for Qualifying Children.
   *   Meanwhile, `irs-1040-inst-2025::sec::definitions-and-special-rules::b08` applies
   *   the refund-only exception to BOTH Qualifying Child (Step 2, Q3) and
   *   Qualifying Relative (Step 4, Q4).
   */
  datatype JointReturnRefundScope =
    | ApplyToBothQCAndQR
    | ApplyToQCOnly

  const ACTIVE_JOINT_RETURN_REFUND_RULE: RuleChoice<JointReturnRefundScope> := RuleChoice(
    "152-B2-JOINT-REFUND-QR",
    ApplyToBothQCAndQR,
    ApplyToQCOnly,
    IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules__b08,
    IrsSourceIds.USC_s152__b_2,
    "Form 1040 instructions extend the refund-only joint-return exception to both Qualifying Children and Qualifying Relatives (following IRS administrative rule treating a refund-only joint filing as not a joint return under section 6013). Literal section 152(b)(2) omits the parenthetical that section 152(c)(1)(E) includes. Flagged as partial_conflict for CPA visibility."
  )

  /*
   * Conflict 2: `152-C3A-YOUNGER-THAN-MFJ`
   *   `usc-26-2025::sec::s152::c-3`(A) states the individual must be "younger than the
   *   taxpayer claiming such individual as a qualifying child" (singular).
   *   `irs-1040-inst-2025::sec::who-qualifies-as-your::b02` reads this as
   *   "younger than you (or your spouse if filing jointly)".
   */
  datatype YoungerThanScope =
    | YoungerThanEitherSpouseIfMFJ
    | YoungerThanPrimaryTaxpayerOnly

  const ACTIVE_YOUNGER_THAN_RULE: RuleChoice<YoungerThanScope> := RuleChoice(
    "152-C3A-YOUNGER-THAN-MFJ",
    YoungerThanEitherSpouseIfMFJ,
    YoungerThanPrimaryTaxpayerOnly,
    IrsSourceIds.CORPUS_irs_1040_inst_2025__who_qualifies_as_your__b02,
    IrsSourceIds.USC_s152__c_3,
    "On a joint return both spouses are jointly the taxpayer, so IRS Form 1040 instructions allow a child to be younger than either spouse when filing MFJ. Literal singular wording of section 152(c)(3)(A) refers only to 'the taxpayer claiming'. Flagged as partial_conflict for CPA visibility."
  )

  datatype Policy = Policy(
    jointReturnRefundScope: JointReturnRefundScope,
    youngerThanScope: YoungerThanScope
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_JOINT_RETURN_REFUND_RULE.chosen,
    ACTIVE_YOUNGER_THAN_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_JOINT_RETURN_REFUND_RULE.id,
        "IRC_152_DependentEligibility",
        "partial_conflict",
        "ApplyToBothQCAndQR",
        "ApplyToQCOnly",
        ACTIVE_JOINT_RETURN_REFUND_RULE.chosenSource,
        ACTIVE_JOINT_RETURN_REFUND_RULE.rejectedSource,
        "Married Qualifying Relative filing a joint return solely to claim a refund",
        ACTIVE_JOINT_RETURN_REFUND_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_YOUNGER_THAN_RULE.id,
        "IRC_152_DependentEligibility",
        "partial_conflict",
        "YoungerThanEitherSpouseIfMFJ",
        "YoungerThanPrimaryTaxpayerOnly",
        ACTIVE_YOUNGER_THAN_RULE.chosenSource,
        ACTIVE_YOUNGER_THAN_RULE.rejectedSource,
        "MFJ return where individual is older than primary taxpayer but younger than spouse (and not disabled)",
        ACTIVE_YOUNGER_THAN_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Domain Types
  // ---------------------------------------------------------------------------

  datatype DependentKind =
    | NotDependent
    | QualifyingChild
    | QualifyingRelative

  datatype RelationshipToTaxpayer =
    | Child                 // biological or adopted child (§ 152(c)(2)(A), § 152(d)(2)(A))
    | Stepchild             // (§ 152(c)(2)(A), § 152(d)(2)(A))
    | FosterChild           // eligible foster child placed by agency/court (Form 1040 inst)
    | ChildDescendant       // grandchild, great-grandchild (§ 152(c)(2)(A), § 152(d)(2)(A))
    | SiblingOrHalfSibling  // brother, sister, half-brother, half-sister (§ 152(c)(2)(B), § 152(d)(2)(B))
    | Stepsibling           // stepbrother, stepsister (§ 152(c)(2)(B), § 152(d)(2)(B))
    | SiblingDescendant     // niece, nephew, descendant of sibling (§ 152(c)(2)(B); son/daughter § 152(d)(2)(E))
    | Parent                // father, mother (§ 152(d)(2)(C))
    | AncestorOfParent      // grandparent, etc. (§ 152(d)(2)(C))
    | Stepparent            // stepfather, stepmother (§ 152(d)(2)(D))
    | UncleOrAunt           // brother/sister of father/mother (§ 152(d)(2)(F))
    | InLaw                 // son/daughter/father/mother/brother/sister-in-law (§ 152(d)(2)(G))
    | HouseholdMemberOther  // full-year member of household, non-spouse (§ 152(d)(2)(H))
    | UnrelatedNonHousehold

  datatype CitizenshipStatus =
    | USCitizenOrNational
    | USResidentAlien
    | ResidentCanadaOrMexico
    | NonresidentOtherCountry

  datatype SupportFacts = SupportFacts(
    totalSupport: Dollars,
    individualOwnSupport: Dollars,
    taxpayerDirectSupport: Dollars,
    taxpayerAlimonyIncluded: Dollars,       // excluded under § 152(d)(5)(A)(i)
    parentSpouseSupportForChild: Dollars,   // included under § 152(d)(5)(A)(ii)
    maxSinglePersonSupport: Dollars,        // for § 152(d)(3)(A)
    eligibleGroupCount: int,                // for § 152(d)(3)(B)
    eligibleGroupSupport: Dollars,          // for § 152(d)(3)(B)
    allOtherOver10PctSignedWaiver: bool,    // Form 2120 declarations, § 152(d)(3)(D)
    usesMultipleSupportAgreement: bool
  )

  datatype DivorcedReleaseFacts = DivorcedReleaseFacts(
    parentsDivorcedOrSeparatedOrApart6Mo: bool,
    parentsProvideOverHalfSupport: bool,
    inCustodyOfParentsOverHalfYear: bool,
    isCustodialParent: bool,
    isNoncustodialParent: bool,
    writtenReleaseSignedForm8332: bool,
    noncustodialAttachesRelease: bool
  )

  datatype CandidateDependentFacts = CandidateDependentFacts(
    taxYear: int,
    filingStatus: FilingStatus,
    taxpayerAge: int,
    spouseAge: int,
    taxpayerCanBeClaimedAsDependent: bool,
    taxpayerIsUSCitizenOrNational: bool,
    relationship: RelationshipToTaxpayer,
    isAdoptedChild: bool,
    isSiblingChildNotFurtherDescendant: bool, // § 152(d)(2)(E): son/daughter of sibling only (not grandniece)
    relationshipViolatesLocalLaw: bool,
    wasSpouseDuringYear: bool,
    citizenship: CitizenshipStatus,
    livedWithTaxpayerAllYear: bool,
    isMemberOfHousehold: bool,
    nightsWithTaxpayer: int,
    totalDaysInRelevantPeriod: int,
    individualAgeEndOfYear: int,
    isFullTimeStudent5Months: bool,
    isPermanentlyAndTotallyDisabled: bool,
    filedJointReturn: bool,
    jointReturnRefundOnly: bool,
    rawGrossIncome: Dollars,
    shelteredWorkshopIncome: Dollars,
    shelteredWorkshopQualified: bool,
    isQCOfAnotherTaxpayer: bool,
    taxpayerId: int,                        // Filing taxpayer's ID matched against § 152(c)(4) tieClaimants
    support: SupportFacts,
    release: DivorcedReleaseFacts
  )

  /*
   * § 152(c)(4) tie-breaker claimant.
   * Per `irs-1040-inst-2025::sec::definitions-and-special-rules::b10`,
   * `isBiologicalOrAdoptiveParent` excludes stepparents and foster parents unless adopted.
   */
  datatype QCClaimant = QCClaimant(
    taxpayerId: int,
    isBiologicalOrAdoptiveParent: bool,
    isActuallyClaiming: bool,
    parentsFilingJointlyTogether: bool,
    nightsChildResided: int,
    agi: Dollars
  )

  datatype TieBreakOutcome =
    | NoEligibleClaimant
    | UniqueWinner(taxpayerId: int)
    | JointParentsWinner(parentId1: int, parentId2: int)
    | UnresolvedExactTie

  datatype HOHFacts = HOHFacts(
    taxYear: int,
    isUnmarriedOrLegallySeparated: bool,
    filingSeparateReturn: bool,
    livedApartFromSpouseLast6Months: bool,
    paidCostOfKeepingUpHome: Dollars,
    totalCostOfKeepingUpHome: Dollars,
    taxpayerLivedInHomeOverHalfYear: bool,
    // Test 1: Qualifying Parent (parent does NOT have to live with taxpayer!)
    hasQualifyingParent: bool,
    parentMainHomeAllYear: bool,
    parentIsDependent: bool,
    parentClaimedViaMultipleSupport: bool,
    paidOverHalfCostOfParentHome: bool,
    // Test 2: Qualifying Person living in taxpayer's home > 1/2 year
    hasHomeQualifyingPerson: bool,
    personLivedInHomeOverHalfYear: bool,
    personIsDependent: bool,
    personClaimedViaDivorcedReleaseNoncustodial: bool,
    personIsHouseholdMemberOnlyQR: bool,
    personClaimedViaMultipleSupport: bool,
    personIsUnmarriedQC: bool,
    personIsMarriedQCBarredOnlyByTaxpayerDependent: bool,
    personIsReleasedQCOfCustodialParent: bool,
    // § 7703(b) "considered unmarried" child test
    personIsChildStepchildOrFosterChild: bool,
    personCanBeClaimedOrReleasedUnder152e: bool
  )

  datatype QSSFacts = QSSFacts(
    taxYear: int,
    spouseDeathYear: int,
    remarriedBeforeEndOfYear: bool,
    couldHaveFiledJointlyInDeathYear: bool,
    paidCostOfKeepingUpHome: Dollars,
    totalCostOfKeepingUpHome: Dollars,
    hasChildOrStepchildNotFoster: bool,
    childLivedInHomeAllYear: bool,
    childIsDependent: bool,
    childFailedDepOnlyDueToGrossIncomeOver5200: bool,
    childFailedDepOnlyDueToJointReturn: bool,
    childFailedDepOnlyDueToTaxpayerDependent: bool
  )

  datatype Facts = Facts(
    candidate: CandidateDependentFacts,
    tieClaimants: seq<QCClaimant>,
    hoh: HOHFacts,
    qss: QSSFacts
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    dependentKind: DependentKind,
    tieOutcome: TieBreakOutcome,
    qualifiesForHOH: bool,
    qualifiesForQSS: bool
  )

  // ---------------------------------------------------------------------------
  // § 152(b) General Exceptions / Bars
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s152::b-1`
  predicate Clause_152_b1_TaxpayerNotDependentOfAnother(f: CandidateDependentFacts) {
    !f.taxpayerCanBeClaimedAsDependent
  }

  // `usc-26-2025::sec::s152::b-2`
  // `irs-1040-inst-2025::sec::definitions-and-special-rules::b08`
  predicate Clause_152_b2_JointReturnBarForQR(f: CandidateDependentFacts, p: Policy) {
    if !f.filedJointReturn then true
    else
      match p.jointReturnRefundScope {
        case ApplyToBothQCAndQR => f.jointReturnRefundOnly
        case ApplyToQCOnly => false
      }
  }

  // `usc-26-2025::sec::s152::c-1` (clause (E))
  predicate Clause_152_c1E_JointReturnBarForQC(f: CandidateDependentFacts) {
    !f.filedJointReturn || f.jointReturnRefundOnly
  }

  // `usc-26-2025::sec::s152::b-3` (subparagraph (A))
  predicate Clause_152_b3A_CitizenshipOrResidency(f: CandidateDependentFacts) {
    match f.citizenship {
      case USCitizenOrNational => true
      case USResidentAlien => true
      case ResidentCanadaOrMexico => true
      case NonresidentOtherCountry => false
    }
  }

  // `usc-26-2025::sec::s152::b-3` (subparagraph (B))
  predicate Clause_152_b3B_AdoptedChildException(f: CandidateDependentFacts) {
    f.isAdoptedChild &&
    f.livedWithTaxpayerAllYear &&
    f.isMemberOfHousehold &&
    f.taxpayerIsUSCitizenOrNational
  }

  // `usc-26-2025::sec::s152::b-3`
  predicate Clause_152_b3_MeetsCitizenshipTest(f: CandidateDependentFacts) {
    Clause_152_b3A_CitizenshipOrResidency(f) ||
    Clause_152_b3B_AdoptedChildException(f)
  }

  // ---------------------------------------------------------------------------
  // § 152(e) Divorced / Separated Parents (Form 8332 Custodial Release)
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::definitions-and-special-rules::b01`
  // (Verbatim § 152(e) text not in packet; grounded in Form 1040 instructions.)
  predicate Clause_152_e_ReleaseConditionsMet(r: DivorcedReleaseFacts, s: SupportFacts) {
    r.parentsDivorcedOrSeparatedOrApart6Mo &&
    r.parentsProvideOverHalfSupport &&
    !s.usesMultipleSupportAgreement &&
    r.inCustodyOfParentsOverHalfYear &&
    r.writtenReleaseSignedForm8332
  }

  predicate Clause_152_e_NoncustodialReceivesClaim(r: DivorcedReleaseFacts, s: SupportFacts) {
    Clause_152_e_ReleaseConditionsMet(r, s) &&
    r.isNoncustodialParent &&
    !r.isCustodialParent &&
    r.noncustodialAttachesRelease
  }

  predicate Clause_152_e_CustodialBarredByRelease(r: DivorcedReleaseFacts, s: SupportFacts) {
    Clause_152_e_ReleaseConditionsMet(r, s) &&
    r.isCustodialParent &&
    !r.isNoncustodialParent
  }

  // ---------------------------------------------------------------------------
  // § 152(c) Qualifying Child
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s152::c-2`
  // `irs-1040-inst-2025::sec::who-qualifies-as-your::b02`
  predicate Clause_152_c2_QCRelationship(rel: RelationshipToTaxpayer) {
    match rel {
      case Child => true
      case Stepchild => true
      case FosterChild => true
      case ChildDescendant => true
      case SiblingOrHalfSibling => true
      case Stepsibling => true
      case SiblingDescendant => true
      case _ => false
    }
  }

  // `usc-26-2025::sec::s152::c-1` (clause (B))
  // Exact integer inequality: nights > totalDays / 2  <==>  2 * nights > totalDays.
  predicate Clause_152_c1B_AbodeOverHalfYear(nights: int, totalDays: int) {
    totalDays > 0 && nights >= 0 && 2 * nights > totalDays
  }

  // `usc-26-2025::sec::s152::c-3` (subparagraph (A))
  // `irs-1040-inst-2025::sec::who-qualifies-as-your::b02`
  predicate Clause_152_c3A_YoungerThanTaxpayer(f: CandidateDependentFacts, p: Policy) {
    match p.youngerThanScope {
      case YoungerThanEitherSpouseIfMFJ =>
        if f.filingStatus == MFJ then
          f.individualAgeEndOfYear < Max(f.taxpayerAge, f.spouseAge)
        else
          f.individualAgeEndOfYear < f.taxpayerAge
      case YoungerThanPrimaryTaxpayerOnly =>
        f.individualAgeEndOfYear < f.taxpayerAge
    }
  }

  // `usc-26-2025::sec::s152::c-3` (subparagraph (A)(i) and (ii))
  predicate Clause_152_c3A_AgeLimit(age: int, isFullTimeStudent5Months: bool) {
    age >= 0 && (age < QC_AGE_LIMIT || (isFullTimeStudent5Months && age < QC_STUDENT_AGE_LIMIT))
  }

  // `usc-26-2025::sec::s152::c-3` (subparagraph (B))
  predicate Clause_152_c3B_DisabledRule(isPermanentlyAndTotallyDisabled: bool) {
    isPermanentlyAndTotallyDisabled
  }

  // `usc-26-2025::sec::s152::c-3`
  predicate Clause_152_c3_MeetsAgeTest(f: CandidateDependentFacts, p: Policy) {
    Clause_152_c3B_DisabledRule(f.isPermanentlyAndTotallyDisabled) ||
    (Clause_152_c3A_YoungerThanTaxpayer(f, p) &&
     Clause_152_c3A_AgeLimit(f.individualAgeEndOfYear, f.isFullTimeStudent5Months))
  }

  // `usc-26-2025::sec::s152::c-1` (clause (D))
  // Child has NOT provided over 1/2 of own support: 2 * own <= total.
  predicate Clause_152_c1D_ChildNotOverHalfOwnSupport(s: SupportFacts) {
    s.totalSupport >= 0 && s.individualOwnSupport >= 0 &&
    2 * s.individualOwnSupport <= s.totalSupport
  }

  // `usc-26-2025::sec::s152::c-1` (with § 152(e) noncustodial substitution for abode/support)
  predicate Clause_152_c1_AbodeOrRelease(f: CandidateDependentFacts) {
    if Clause_152_e_NoncustodialReceivesClaim(f.release, f.support) then true
    else Clause_152_c1B_AbodeOverHalfYear(f.nightsWithTaxpayer, f.totalDaysInRelevantPeriod)
  }

  predicate Clause_152_c1_MeetsAllQCTests(f: CandidateDependentFacts, p: Policy) {
    Clause_152_c2_QCRelationship(f.relationship) &&
    Clause_152_c1_AbodeOrRelease(f) &&
    Clause_152_c3_MeetsAgeTest(f, p) &&
    Clause_152_c1D_ChildNotOverHalfOwnSupport(f.support) &&
    Clause_152_c1E_JointReturnBarForQC(f)
  }

  // `usc-26-2025::sec::s152::a`, `s152::b-1`, `s152::b-3`, `s152::c`, `s152::c-4`, `s152::e`
  predicate Clause_152_c_IsQualifyingChildDependent(
    f: CandidateDependentFacts,
    tieClaimants: seq<QCClaimant>,
    p: Policy
  ) {
    Clause_152_b1_TaxpayerNotDependentOfAnother(f) &&
    Clause_152_b3_MeetsCitizenshipTest(f) &&
    Clause_152_c1_MeetsAllQCTests(f, p) &&
    !Clause_152_e_CustodialBarredByRelease(f.release, f.support) &&
    Clause_152_c4_TaxpayerWinsTieBreaker(f.taxpayerId, tieClaimants)
  }

  // ---------------------------------------------------------------------------
  // § 152(c)(4) Tie-Breaker Rules (Deterministic Resolution)
  // ---------------------------------------------------------------------------

  function FilterParents(cs: seq<QCClaimant>): seq<QCClaimant> {
    if |cs| == 0 then []
    else if cs[0].isBiologicalOrAdoptiveParent then [cs[0]] + FilterParents(cs[1..])
    else FilterParents(cs[1..])
  }

  function FilterClaimingParents(cs: seq<QCClaimant>): seq<QCClaimant> {
    if |cs| == 0 then []
    else if cs[0].isBiologicalOrAdoptiveParent && cs[0].isActuallyClaiming then
      [cs[0]] + FilterClaimingParents(cs[1..])
    else
      FilterClaimingParents(cs[1..])
  }

  function FilterNonParents(cs: seq<QCClaimant>): seq<QCClaimant> {
    if |cs| == 0 then []
    else if !cs[0].isBiologicalOrAdoptiveParent then [cs[0]] + FilterNonParents(cs[1..])
    else FilterNonParents(cs[1..])
  }

  function FilterNonParentsAboveAGI(cs: seq<QCClaimant>, floorAgi: Dollars): seq<QCClaimant> {
    if |cs| == 0 then []
    else if !cs[0].isBiologicalOrAdoptiveParent && cs[0].agi > floorAgi then
      [cs[0]] + FilterNonParentsAboveAGI(cs[1..], floorAgi)
    else
      FilterNonParentsAboveAGI(cs[1..], floorAgi)
  }

  function MaxAGI(cs: seq<QCClaimant>): Dollars
    requires |cs| > 0
  {
    if |cs| == 1 then cs[0].agi
    else Max(cs[0].agi, MaxAGI(cs[1..]))
  }

  function MaxNights(cs: seq<QCClaimant>): int
    requires |cs| > 0
  {
    if |cs| == 1 then cs[0].nightsChildResided
    else Max(cs[0].nightsChildResided, MaxNights(cs[1..]))
  }

  function FilterByNights(cs: seq<QCClaimant>, targetNights: int): seq<QCClaimant> {
    if |cs| == 0 then []
    else if cs[0].nightsChildResided == targetNights then [cs[0]] + FilterByNights(cs[1..], targetNights)
    else FilterByNights(cs[1..], targetNights)
  }

  function FilterByAGI(cs: seq<QCClaimant>, targetAgi: Dollars): seq<QCClaimant> {
    if |cs| == 0 then []
    else if cs[0].agi == targetAgi then [cs[0]] + FilterByAGI(cs[1..], targetAgi)
    else FilterByAGI(cs[1..], targetAgi)
  }

  function PickHighestAGI(cs: seq<QCClaimant>): TieBreakOutcome {
    if |cs| == 0 then NoEligibleClaimant
    else
      var bestAgi := MaxAGI(cs);
      var winners := FilterByAGI(cs, bestAgi);
      if |winners| == 1 then UniqueWinner(winners[0].taxpayerId)
      else UnresolvedExactTie
  }

  // `usc-26-2025::sec::s152::c-4-B`
  // `irs-1040-inst-2025::sec::definitions-and-special-rules::b11`
  function Clause_152_c4B_ResolveClaimingParents(claimingParents: seq<QCClaimant>): TieBreakOutcome
    requires |claimingParents| >= 2
  {
    if |claimingParents| == 2 &&
       claimingParents[0].parentsFilingJointlyTogether &&
       claimingParents[1].parentsFilingJointlyTogether then
      JointParentsWinner(claimingParents[0].taxpayerId, claimingParents[1].taxpayerId)
    else
      var bestNights := MaxNights(claimingParents);
      var nightLeaders := FilterByNights(claimingParents, bestNights);
      if |nightLeaders| == 1 then UniqueWinner(nightLeaders[0].taxpayerId)
      else PickHighestAGI(nightLeaders)
  }

  // `usc-26-2025::sec::s152::c-4-A`
  // `usc-26-2025::sec::s152::c-4-B`
  // `usc-26-2025::sec::s152::c-4-C`
  function Clause_152_c4_ResolveQCTieBreaker(claimants: seq<QCClaimant>): TieBreakOutcome {
    if |claimants| == 0 then NoEligibleClaimant
    else
      var allParents := FilterParents(claimants);
      var claimingParents := FilterClaimingParents(claimants);
      if |claimingParents| == 1 then
        // § 152(c)(4)(A)(i): Single claiming parent beats all non-parents
        UniqueWinner(claimingParents[0].taxpayerId)
      else if |claimingParents| >= 2 then
        // § 152(c)(4)(B): Multiple claiming parents (joint or longer abode -> higher AGI)
        Clause_152_c4B_ResolveClaimingParents(claimingParents)
      else if |allParents| > 0 then
        // § 152(c)(4)(C): Parent(s) can claim, none claiming -> non-parent only if AGI > max parent AGI
        var maxParentAgi := MaxAGI(allParents);
        var eligibleNonParents := FilterNonParentsAboveAGI(claimants, maxParentAgi);
        PickHighestAGI(eligibleNonParents)
      else
        // § 152(c)(4)(A)(ii): No parent can claim -> highest AGI among all claimants
        PickHighestAGI(FilterNonParents(claimants))
  }

  // `usc-26-2025::sec::s152::c-4-A`, `c-4-B`, `c-4-C`
  // True iff no competing claimants exist OR the filing taxpayer wins the § 152(c)(4) tie-breaker.
  predicate Clause_152_c4_TaxpayerWinsTieBreaker(taxpayerId: int, claimants: seq<QCClaimant>) {
    if |claimants| == 0 then true
    else
      match Clause_152_c4_ResolveQCTieBreaker(claimants) {
        case UniqueWinner(winnerId) => winnerId == taxpayerId
        case JointParentsWinner(id1, id2) => taxpayerId == id1 || taxpayerId == id2
        case NoEligibleClaimant => false
        case UnresolvedExactTie => false
      }
  }

  // ---------------------------------------------------------------------------
  // § 152(d) Qualifying Relative
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s152::d-2`
  // `irs-1040-inst-2025::sec::is-your-qualifying-relative::b01`
  predicate Clause_152_d2_QRRelationship(f: CandidateDependentFacts) {
    match f.relationship {
      case Child => true
      case Stepchild => true
      case FosterChild => true
      case ChildDescendant => true
      case SiblingOrHalfSibling => true
      case Stepsibling => true
      case SiblingDescendant => f.isSiblingChildNotFurtherDescendant
      case Parent => true
      case AncestorOfParent => true
      case Stepparent => true
      case UncleOrAunt => true
      case InLaw => true
      case HouseholdMemberOther =>
        !f.wasSpouseDuringYear &&
        f.livedWithTaxpayerAllYear &&
        f.isMemberOfHousehold &&
        !f.relationshipViolatesLocalLaw
      case UnrelatedNonHousehold => false
    }
  }

  // `usc-26-2025::sec::s152::d-4`
  function Clause_152_d4_EffectiveGrossIncome(f: CandidateDependentFacts): Dollars {
    if f.isPermanentlyAndTotallyDisabled && f.shelteredWorkshopQualified then
      Pos(f.rawGrossIncome - Pos(f.shelteredWorkshopIncome))
    else
      f.rawGrossIncome
  }

  // `usc-26-2025::sec::s152::d-1` (subparagraph (B))
  // `irs-1040-inst-2025::sec::is-your-qualifying-relative::b01` ($5,200 for TY 2025)
  predicate Clause_152_d1B_GrossIncomeUnderLimit(f: CandidateDependentFacts) {
    Clause_152_d4_EffectiveGrossIncome(f) < QR_GROSS_INCOME_LIMIT_2025
  }

  // `usc-26-2025::sec::s152::d-5` (subparagraphs (A)(i) and (A)(ii))
  function Clause_152_d5_EffectiveTaxpayerSupport(f: CandidateDependentFacts): Dollars {
    var netDirect := Pos(f.support.taxpayerDirectSupport - Pos(f.support.taxpayerAlimonyIncluded));
    var spouseAdd := if f.relationship == Child || f.relationship == Stepchild
                     then Pos(f.support.parentSpouseSupportForChild)
                     else 0;
    netDirect + spouseAdd
  }

  // `usc-26-2025::sec::s152::d-1` (subparagraph (C))
  predicate Clause_152_d1C_DirectOverHalfSupport(f: CandidateDependentFacts) {
    f.support.totalSupport >= 0 &&
    2 * Clause_152_d5_EffectiveTaxpayerSupport(f) > f.support.totalSupport
  }

  // `usc-26-2025::sec::s152::d-3`
  predicate Clause_152_d3_MultipleSupportAgreement(f: CandidateDependentFacts) {
    var s := f.support;
    var tpSupport := Clause_152_d5_EffectiveTaxpayerSupport(f);
    s.usesMultipleSupportAgreement &&
    s.totalSupport > 0 &&
    2 * s.maxSinglePersonSupport <= s.totalSupport &&       // (A) no one person > 1/2
    s.eligibleGroupCount >= 2 &&                            // (B) 2 or more eligible persons
    2 * s.eligibleGroupSupport > s.totalSupport &&          // (B) group combined > 1/2
    10 * tpSupport > s.totalSupport &&                      // (C) taxpayer contributed > 10%
    s.allOtherOver10PctSignedWaiver                         // (D) written declarations filed
  }

  // `usc-26-2025::sec::s152::d-1` (subparagraph (C)) & `s152::d-3` & `s152::e`
  predicate Clause_152_d1C_MeetsSupportTest(f: CandidateDependentFacts) {
    Clause_152_d1C_DirectOverHalfSupport(f) ||
    Clause_152_d3_MultipleSupportAgreement(f) ||
    Clause_152_e_NoncustodialReceivesClaim(f.release, f.support)
  }

  // `usc-26-2025::sec::s152::d-1` (subparagraph (D))
  // Must NOT be a qualifying child of the taxpayer OR of any other taxpayer.
  predicate Clause_152_d1D_NotQCOfSelfOrOther(f: CandidateDependentFacts, p: Policy) {
    !Clause_152_c1_MeetsAllQCTests(f, p) &&
    !f.isQCOfAnotherTaxpayer
  }

  // `usc-26-2025::sec::s152::a`, `s152::b-1`, `s152::b-2`, `s152::b-3`, `s152::d`, `s152::e`
  predicate Clause_152_d_IsQualifyingRelativeDependent(f: CandidateDependentFacts, p: Policy) {
    Clause_152_b1_TaxpayerNotDependentOfAnother(f) &&
    Clause_152_b2_JointReturnBarForQR(f, p) &&
    Clause_152_b3_MeetsCitizenshipTest(f) &&
    Clause_152_d2_QRRelationship(f) &&
    Clause_152_d1B_GrossIncomeUnderLimit(f) &&
    Clause_152_d1C_MeetsSupportTest(f) &&
    Clause_152_d1D_NotQCOfSelfOrOther(f, p) &&
    !Clause_152_e_CustodialBarredByRelease(f.release, f.support)
  }

  // ---------------------------------------------------------------------------
  // § 152(a) Combined Dependent Classification
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s152::a`
  function ExpectedDependentKind(
    f: CandidateDependentFacts,
    tieClaimants: seq<QCClaimant>,
    p: Policy
  ): DependentKind {
    if Clause_152_c_IsQualifyingChildDependent(f, tieClaimants, p) then QualifyingChild
    else if Clause_152_d_IsQualifyingRelativeDependent(f, p) then QualifyingRelative
    else NotDependent
  }

  // ---------------------------------------------------------------------------
  // § 2(b) Head of Household & § 7703(b) Considered Unmarried
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::head-of-household::b02`
  // Exact integer check: paid > total / 2  <==>  2 * paid > total.
  predicate Clause_2_b_PaidOverHalfHomeCost(paid: Dollars, total: Dollars) {
    total > 0 && paid >= 0 && 2 * paid > total
  }

  // `irs-1040-inst-2025::sec::head-of-household::b05`
  // (§ 7703(b) verbatim text not in packet; grounded in Form 1040 instructions.)
  predicate Clause_7703_b_ConsideredUnmarried(h: HOHFacts) {
    h.livedApartFromSpouseLast6Months &&
    h.filingSeparateReturn &&
    Clause_2_b_PaidOverHalfHomeCost(h.paidCostOfKeepingUpHome, h.totalCostOfKeepingUpHome) &&
    h.personIsChildStepchildOrFosterChild &&
    h.personLivedInHomeOverHalfYear &&
    h.personCanBeClaimedOrReleasedUnder152e
  }

  // `irs-1040-inst-2025::sec::head-of-household::b02` (Test 1 — Parent)
  // NOTE: Parent does NOT have to live with taxpayer!
  predicate Clause_2_b_HOHTest1_Parent(h: HOHFacts) {
    h.hasQualifyingParent &&
    h.paidOverHalfCostOfParentHome &&
    h.parentMainHomeAllYear &&
    h.parentIsDependent &&
    !h.parentClaimedViaMultipleSupport
  }

  // `irs-1040-inst-2025::sec::head-of-household::b02` & `b03` (Test 2)
  predicate Clause_2_b_HOHTest2_QualifyingPerson(h: HOHFacts) {
    var eligibleDep :=
      h.personIsDependent &&
      !h.personClaimedViaDivorcedReleaseNoncustodial &&  // Test 2 item 1(a)
      !h.personIsHouseholdMemberOnlyQR &&                // Test 2 item 1(b)
      !h.personClaimedViaMultipleSupport;                // Test 2 item 1(c)
    h.hasHomeQualifyingPerson &&
    h.taxpayerLivedInHomeOverHalfYear &&
    h.personLivedInHomeOverHalfYear &&
    Clause_2_b_PaidOverHalfHomeCost(h.paidCostOfKeepingUpHome, h.totalCostOfKeepingUpHome) &&
    (eligibleDep ||
     h.personIsUnmarriedQC ||                            // Test 2 item 2
     h.personIsMarriedQCBarredOnlyByTaxpayerDependent || // Test 2 item 3
     h.personIsReleasedQCOfCustodialParent)              // Test 2 item 4
  }

  // `irs-1040-inst-2025::sec::head-of-household::b02`, `b03`, `b05`
  // (§ 2(b) verbatim text not in packet; grounded in Form 1040 instructions.)
  predicate Clause_2_b_QualifiesForHOH(h: HOHFacts) {
    (h.isUnmarriedOrLegallySeparated || Clause_7703_b_ConsideredUnmarried(h)) &&
    (Clause_2_b_HOHTest1_Parent(h) || Clause_2_b_HOHTest2_QualifyingPerson(h))
  }

  // ---------------------------------------------------------------------------
  // § 2(a) Qualifying Surviving Spouse
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::qualifying-surviving::b01`
  predicate Clause_2_a_SpouseDeathWindow(taxYear: int, spouseDeathYear: int, remarried: bool) {
    (spouseDeathYear == taxYear - 2 || spouseDeathYear == taxYear - 1) &&
    !remarried
  }

  // `irs-1040-inst-2025::sec::qualifying-surviving::b01` (item 2)
  predicate Clause_2_a_QSSChildRequirement(q: QSSFacts) {
    q.hasChildOrStepchildNotFoster &&
    (q.childIsDependent ||
     q.childFailedDepOnlyDueToGrossIncomeOver5200 ||
     q.childFailedDepOnlyDueToJointReturn ||
     q.childFailedDepOnlyDueToTaxpayerDependent)
  }

  // `irs-1040-inst-2025::sec::qualifying-surviving::b01` & `b02`
  // (§ 2(a) verbatim text not in packet; grounded in Form 1040 instructions.)
  predicate Clause_2_a_QualifiesForQSS(q: QSSFacts) {
    Clause_2_a_SpouseDeathWindow(q.taxYear, q.spouseDeathYear, q.remarriedBeforeEndOfYear) &&
    Clause_2_a_QSSChildRequirement(q) &&
    q.childLivedInHomeAllYear &&
    Clause_2_b_PaidOverHalfHomeCost(q.paidCostOfKeepingUpHome, q.totalCostOfKeepingUpHome) &&
    q.couldHaveFiledJointlyInDeathYear
  }

  // ---------------------------------------------------------------------------
  // Declarative Spec & Runtime Return Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_DependentEligibility(f: Facts, r: ReturnSnapshot, p: Policy) {
    r.dependentKind == ExpectedDependentKind(f.candidate, f.tieClaimants, p) &&
    r.tieOutcome == Clause_152_c4_ResolveQCTieBreaker(f.tieClaimants) &&
    r.qualifiesForHOH == Clause_2_b_QualifiesForHOH(f.hoh) &&
    r.qualifiesForQSS == Clause_2_a_QualifiesForQSS(f.qss)
  }

  predicate ReturnObeys_DependentEligibility_Default(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_DependentEligibility(f, r, DEFAULT_POLICY)
  }

  function DependentKindCode(k: DependentKind): int {
    match k {
      case NotDependent => 0
      case QualifyingChild => 1
      case QualifyingRelative => 2
    }
  }

  function TieOutcomeCode(t: TieBreakOutcome): int {
    match t {
      case NoEligibleClaimant => 0
      case UniqueWinner(id) => 100000 + id
      case JointParentsWinner(id1, id2) => 200000 + id1 * 100 + id2
      case UnresolvedExactTie => -1
    }
  }

  function CheckCond(cond: bool, statute: string, clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation> {
    if cond then [] else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckEqBool(expected: bool, actual: bool, statute: string, clause: string, reason: string): seq<ClauseViolation> {
    CheckCond(expected == actual, statute, clause, reason, if expected then 1 else 0, if actual then 1 else 0)
  }

  function Check_DependentEligibility(f: Facts, r: ReturnSnapshot, p: Policy): seq<ClauseViolation>
    ensures |Check_DependentEligibility(f, r, p)| == 0 <==> ReturnObeys_DependentEligibility(f, r, p)
  {
    var expDep := ExpectedDependentKind(f.candidate, f.tieClaimants, p);
    var expTie := Clause_152_c4_ResolveQCTieBreaker(f.tieClaimants);
    var expHOH := Clause_2_b_QualifiesForHOH(f.hoh);
    var expQSS := Clause_2_a_QualifiesForQSS(f.qss);

    CheckCond(
      r.dependentKind == expDep,
      "IRC § 152",
      "s152::a",
      "Dependent classification (NotDependent/QC/QR) does not match IRC § 152 eligibility tests.",
      DependentKindCode(expDep),
      DependentKindCode(r.dependentKind)
    ) +
    CheckCond(
      r.tieOutcome == expTie,
      "IRC § 152(c)(4)",
      "s152::c-4",
      "Qualifying child tie-breaker winner does not match IRC § 152(c)(4) priority rules.",
      TieOutcomeCode(expTie),
      TieOutcomeCode(r.tieOutcome)
    ) +
    CheckEqBool(
      expHOH,
      r.qualifiesForHOH,
      "IRC § 2(b)",
      "head-of-household::b02",
      "Head of Household eligibility does not match § 2(b) / § 7703(b) requirements."
    ) +
    CheckEqBool(
      expQSS,
      r.qualifiesForQSS,
      "IRC § 2(a)",
      "qualifying-surviving::b01",
      "Qualifying Surviving Spouse eligibility does not match § 2(a) requirements."
    )
  }

  function Check_DependentEligibility_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_DependentEligibility_Default(f, r)| == 0 <==> ReturnObeys_DependentEligibility_Default(f, r)
  {
    Check_DependentEligibility(f, r, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Lemmas
  // ---------------------------------------------------------------------------

  // 1. Uniqueness (no loophole): at most one compliant ReturnSnapshot exists.
  lemma DependentEligibility_Unique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_DependentEligibility(f, r1, p)
    requires ReturnObeys_DependentEligibility(f, r2, p)
    ensures r1 == r2
  {}

  // 2. Mutual exclusivity: nobody can be both a Qualifying Child and Qualifying Relative of same taxpayer.
  lemma QCAndQRMutuallyExclusive(f: CandidateDependentFacts, cs: seq<QCClaimant>, p: Policy)
    ensures !(Clause_152_c_IsQualifyingChildDependent(f, cs, p) &&
              Clause_152_d_IsQualifyingRelativeDependent(f, p))
  {}

  // 3. § 152(b)(1): a taxpayer who can be claimed as a dependent can have NO dependents.
  lemma DependentOfAnotherHasNoDependents(f: CandidateDependentFacts, cs: seq<QCClaimant>, p: Policy)
    requires f.taxpayerCanBeClaimedAsDependent
    ensures ExpectedDependentKind(f, cs, p) == NotDependent
  {}

  // 3b. § 152(c)(4) tie-breaker wiring: a taxpayer who loses a non-empty tie-breaker
  // cannot claim the child as a Qualifying Child.
  lemma TieBreakerLoserCannotBeQC(f: CandidateDependentFacts, cs: seq<QCClaimant>, p: Policy)
    requires |cs| > 0
    requires !Clause_152_c4_TaxpayerWinsTieBreaker(f.taxpayerId, cs)
    ensures ExpectedDependentKind(f, cs, p) != QualifyingChild
  {}

  // 4. § 152(c)(4) tie-breaker determinism & single-parent priority over higher-AGI non-parent.
  lemma QCTieBreakerDeterministic(cs: seq<QCClaimant>, o1: TieBreakOutcome, o2: TieBreakOutcome)
    requires o1 == Clause_152_c4_ResolveQCTieBreaker(cs) && o2 == Clause_152_c4_ResolveQCTieBreaker(cs)
    ensures o1 == o2
  {}

  lemma QCTieBreakerSingleParentBeatsNonParent()
    ensures Clause_152_c4_ResolveQCTieBreaker([
      QCClaimant(1, true, true, false, 185, 30000),
      QCClaimant(2, false, true, false, 365, 250000)
    ]) == UniqueWinner(1)
  {}

  // 5. § 152(c)(4)(C): when no parent claims, non-parent wins ONLY if AGI > highest parent AGI.
  lemma QCTieBreakerNoParentClaimsRequiresHigherAGI()
    ensures Clause_152_c4_ResolveQCTieBreaker([
      QCClaimant(1, true, false, false, 200, 90000),
      QCClaimant(2, false, true, false, 365, 80000)
    ]) == NoEligibleClaimant
    ensures Clause_152_c4_ResolveQCTieBreaker([
      QCClaimant(1, true, false, false, 200, 90000),
      QCClaimant(2, false, true, false, 365, 95000)
    ]) == UniqueWinner(2)
  {}

  // 6. § 152(c)(4)(B)(i)-(ii): claiming parents not filing jointly -> longer abode, then higher AGI.
  lemma QCTieBreakerParentAbodeThenAGI()
    ensures Clause_152_c4_ResolveQCTieBreaker([
      QCClaimant(1, true, true, false, 200, 40000),
      QCClaimant(2, true, true, false, 165, 250000)
    ]) == UniqueWinner(1)
    ensures Clause_152_c4_ResolveQCTieBreaker([
      QCClaimant(1, true, true, false, 183, 120000),
      QCClaimant(2, true, true, false, 183, 150000)
    ]) == UniqueWinner(2)
  {}

  // 7. Divergence witness for Conflict 1 (`152-B2-JOINT-REFUND-QR`).
  lemma JointReturnRefundOnlyDivergesForQR()
    ensures exists f: CandidateDependentFacts ::
      ExpectedDependentKind(f, [], Policy(ApplyToBothQCAndQR, YoungerThanEitherSpouseIfMFJ)) == QualifyingRelative &&
      ExpectedDependentKind(f, [], Policy(ApplyToQCOnly, YoungerThanEitherSpouseIfMFJ)) == NotDependent
  {
    var sample := CandidateDependentFacts(
      2025, Single, 45, 0, false, true,
      Parent, false, false, false, false,
      USCitizenOrNational, false, false, 0, 365,
      70, false, false,
      true, true, // married, filed joint return ONLY for refund
      2000, 0, false,
      false, 1,
      SupportFacts(10000, 0, 6000, 0, 0, 6000, 1, 6000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    );
    assert ExpectedDependentKind(sample, [], Policy(ApplyToBothQCAndQR, YoungerThanEitherSpouseIfMFJ)) == QualifyingRelative;
    assert ExpectedDependentKind(sample, [], Policy(ApplyToQCOnly, YoungerThanEitherSpouseIfMFJ)) == NotDependent;
  }

  // 8. Boundary proof for Conflict 1: both readings agree outside refund-only joint QR case.
  lemma JointReturnRuleAgreesOutsideRefundOnlyQR(f: CandidateDependentFacts, cs: seq<QCClaimant>, ys: YoungerThanScope)
    requires !(f.filedJointReturn && f.jointReturnRefundOnly)
    ensures ExpectedDependentKind(f, cs, Policy(ApplyToBothQCAndQR, ys)) ==
            ExpectedDependentKind(f, cs, Policy(ApplyToQCOnly, ys))
  {}

  // 9. Divergence witness for Conflict 2 (`152-C3A-YOUNGER-THAN-MFJ`).
  lemma YoungerThanMFJDivergesAtPrimary20Spouse25Child22()
    ensures exists f: CandidateDependentFacts ::
      ExpectedDependentKind(f, [], Policy(ApplyToBothQCAndQR, YoungerThanEitherSpouseIfMFJ)) == QualifyingChild &&
      ExpectedDependentKind(f, [], Policy(ApplyToBothQCAndQR, YoungerThanPrimaryTaxpayerOnly)) == NotDependent
  {
    var sample := CandidateDependentFacts(
      2025, MFJ, 20, 25, false, true,
      Stepchild, false, false, false, false,
      USCitizenOrNational, true, true, 365, 365,
      22, true, false, // full-time student age 22: older than 20, younger than 25
      false, false,
      8000, 0, false,  // >= $5,200 so not a QR either
      false, 1,
      SupportFacts(20000, 5000, 15000, 0, 0, 15000, 1, 15000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    );
    assert ExpectedDependentKind(sample, [], Policy(ApplyToBothQCAndQR, YoungerThanEitherSpouseIfMFJ)) == QualifyingChild;
    assert ExpectedDependentKind(sample, [], Policy(ApplyToBothQCAndQR, YoungerThanPrimaryTaxpayerOnly)) == NotDependent;
  }

  // 10. Boundary proof for Conflict 2: both readings agree when not MFJ or primary is oldest spouse.
  lemma YoungerThanRuleAgreesOutsideMFJ(f: CandidateDependentFacts, cs: seq<QCClaimant>, js: JointReturnRefundScope)
    requires f.filingStatus != MFJ || f.taxpayerAge >= f.spouseAge
    ensures ExpectedDependentKind(f, cs, Policy(js, YoungerThanEitherSpouseIfMFJ)) ==
            ExpectedDependentKind(f, cs, Policy(js, YoungerThanPrimaryTaxpayerOnly))
  {}

  // 11. HOH Test 1: parent does NOT have to live with taxpayer, unless claimed via multiple support.
  lemma HOHParentDoesNotNeedToLiveWithTaxpayer()
    ensures Clause_2_b_QualifiesForHOH(HOHFacts(
      2025, true, false, false,
      0, 0, false, // taxpayer does not live in parent's home
      true, true, true, false, true,
      false, false, false, false, false, false, false, false, false, false, false
    ))
    ensures !Clause_2_b_QualifiesForHOH(HOHFacts(
      2025, true, false, false,
      0, 0, false,
      true, true, true, true, true, // multiple support agreement bars HOH!
      false, false, false, false, false, false, false, false, false, false, false
    ))
  {}

  // 12. HOH § 152(e) asymmetry: noncustodial parent via Form 8332 barred; custodial parent allowed.
  lemma HOHDivorcedReleaseAsymmetry()
    ensures !Clause_2_b_QualifiesForHOH(HOHFacts(
      2025, true, false, false,
      15000, 24000, true,
      false, false, false, false, false,
      true, true, true,
      true, // claimed solely via § 152(e) noncustodial release
      false, false, false, false, false, false, false
    ))
    ensures Clause_2_b_QualifiesForHOH(HOHFacts(
      2025, true, false, false,
      15000, 24000, true,
      false, false, false, false, false,
      true, true, false,
      false, false, false, false, false,
      true, // custodial parent who released QC under § 152(e)
      true, true
    ))
  {}

  // 13. QSS: rejects year-of-death (must file MFJ) and rejects foster-child-only; accepts 2023/2024 death with stepchild.
  lemma QSSDeathWindowAndFosterRule()
    ensures !Clause_2_a_QualifiesForQSS(QSSFacts(
      2025, 2025, false, true, 16000, 24000, true, true, true, false, false, false
    ))
    ensures !Clause_2_a_QualifiesForQSS(QSSFacts(
      2025, 2024, false, true, 16000, 24000, false, true, true, false, false, false
    ))
    ensures Clause_2_a_QualifiesForQSS(QSSFacts(
      2025, 2023, false, true, 16000, 24000, true, true, false, true, false, false
    ))
  {}

  // 14. Disabled child bypasses age limit & younger-than; sheltered workshop excluded from $5,200 test.
  lemma DisabledBypassAndShelteredWorkshop()
    ensures Clause_152_c3_MeetsAgeTest(CandidateDependentFacts(
      2025, Single, 35, 0, false, true,
      SiblingOrHalfSibling, false, false, false, false,
      USCitizenOrNational, true, true, 365, 365,
      40, false, true, // older than taxpayer and >= 24, but disabled!
      false, false, 0, 0, false, false, 1,
      SupportFacts(10000, 0, 10000, 0, 0, 10000, 1, 10000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    ), DEFAULT_POLICY)
    ensures Clause_152_d1B_GrossIncomeUnderLimit(CandidateDependentFacts(
      2025, Single, 55, 0, false, true,
      Child, false, false, false, false,
      USCitizenOrNational, true, true, 365, 365,
      30, false, true,
      false, false,
      12000, 8000, true, // 12000 - 8000 = 4000 < 5200
      false, 1,
      SupportFacts(20000, 0, 15000, 0, 0, 15000, 1, 15000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    ))
  {}

  // 15. § 152(d)(5) support: alimony excluded, remarried parent's spouse support added.
  lemma SupportAlimonyExcludedAndRemarriageAdded()
    ensures Clause_152_d5_EffectiveTaxpayerSupport(CandidateDependentFacts(
      2025, MFJ, 40, 42, false, true,
      Child, false, false, false, false,
      USCitizenOrNational, true, true, 365, 365,
      26, false, false,
      false, false, 0, 0, false, false, 1,
      SupportFacts(20000, 0, 7000, 3000, 7000, 11000, 1, 11000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    )) == 11000
  {}

  // 16. § 152(b)(3)(B) adopted child citizenship exception.
  lemma AdoptedChildForeignCitizenshipException()
    ensures Clause_152_b3_MeetsCitizenshipTest(CandidateDependentFacts(
      2025, Single, 40, 0, false, true,
      Child, true, false, false, false,
      NonresidentOtherCountry, true, true, 365, 365,
      5, false, false,
      false, false, 0, 0, false, false, 1,
      SupportFacts(15000, 0, 15000, 0, 0, 15000, 1, 15000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    ))
    ensures !Clause_152_b3_MeetsCitizenshipTest(CandidateDependentFacts(
      2025, Single, 40, 0, false, true,
      Child, false, false, false, false,
      NonresidentOtherCountry, true, true, 365, 365,
      5, false, false,
      false, false, 0, 0, false, false, 1,
      SupportFacts(15000, 0, 15000, 0, 0, 15000, 1, 15000, true, false),
      DivorcedReleaseFacts(false, false, false, false, false, false, false)
    ))
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_152_b1_TaxpayerNotDependentOfAnother", [IrsSourceIds.USC_s152__b, IrsSourceIds.USC_s152__b_1]),
      ClauseCitation("Clause_152_b2_JointReturnBarForQR", [IrsSourceIds.USC_s152__b_2, IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules__b08]),
      ClauseCitation("Clause_152_c1E_JointReturnBarForQC", [IrsSourceIds.USC_s152__c_1]),
      ClauseCitation("Clause_152_b3A_CitizenshipOrResidency", [IrsSourceIds.USC_s152__b_3]),
      ClauseCitation("Clause_152_b3B_AdoptedChildException", [IrsSourceIds.USC_s152__b_3]),
      ClauseCitation("Clause_152_b3_MeetsCitizenshipTest", [IrsSourceIds.USC_s152__b_3]),
      ClauseCitation("Clause_152_e_ReleaseConditionsMet", [IrsSourceIds.USC_s152__e_1, IrsSourceIds.USC_s152__e_2, IrsSourceIds.USC_s152__e_4, IrsSourceIds.USC_s152__e_5, IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules__b01]),
      ClauseCitation("Clause_152_e_NoncustodialReceivesClaim", [IrsSourceIds.USC_s152__e_1, IrsSourceIds.USC_s152__e_2]),
      ClauseCitation("Clause_152_e_CustodialBarredByRelease", [IrsSourceIds.USC_s152__e_1, IrsSourceIds.USC_s152__e_2]),
      ClauseCitation("Clause_152_c2_QCRelationship", [IrsSourceIds.USC_s152__c_2, IrsSourceIds.USC_s152__f_1, IrsSourceIds.USC_s152__f_4, IrsSourceIds.CORPUS_irs_1040_inst_2025__who_qualifies_as_your__b02]),
      ClauseCitation("Clause_152_c1B_AbodeOverHalfYear", [IrsSourceIds.USC_s152__c_1]),
      ClauseCitation("Clause_152_c3A_YoungerThanTaxpayer", [IrsSourceIds.USC_s152__c_3, IrsSourceIds.CORPUS_irs_1040_inst_2025__who_qualifies_as_your__b02]),
      ClauseCitation("Clause_152_c3A_AgeLimit", [IrsSourceIds.USC_s152__c_3, IrsSourceIds.USC_s152__f_2]),
      ClauseCitation("Clause_152_c3B_DisabledRule", [IrsSourceIds.USC_s152__c_3]),
      ClauseCitation("Clause_152_c3_MeetsAgeTest", [IrsSourceIds.USC_s152__c_3]),
      ClauseCitation("Clause_152_c1D_ChildNotOverHalfOwnSupport", [IrsSourceIds.USC_s152__c_1]),
      ClauseCitation("Clause_152_c1_AbodeOrRelease", [IrsSourceIds.USC_s152__c_1, IrsSourceIds.USC_s152__e_1]),
      ClauseCitation("Clause_152_c1_MeetsAllQCTests", [IrsSourceIds.USC_s152__c, IrsSourceIds.USC_s152__c_1]),
      ClauseCitation("Clause_152_c_IsQualifyingChildDependent", [IrsSourceIds.USC_s152__a, IrsSourceIds.USC_s152__c]),
      ClauseCitation("Clause_152_c4B_ResolveClaimingParents", [IrsSourceIds.USC_s152__c_4_B, IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules__b11]),
      ClauseCitation("Clause_152_c4_ResolveQCTieBreaker", [IrsSourceIds.USC_s152__c_4_A, IrsSourceIds.USC_s152__c_4_B, IrsSourceIds.USC_s152__c_4_C, IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules__b10]),
      ClauseCitation("Clause_152_c4_TaxpayerWinsTieBreaker", [IrsSourceIds.USC_s152__c_4_A, IrsSourceIds.USC_s152__c_4_B, IrsSourceIds.USC_s152__c_4_C]),
      ClauseCitation("Clause_152_d2_QRRelationship", [IrsSourceIds.USC_s152__d_2, IrsSourceIds.USC_s152__f_3, IrsSourceIds.CORPUS_irs_1040_inst_2025__is_your_qualifying_relative__b01]),
      ClauseCitation("Clause_152_d4_EffectiveGrossIncome", [IrsSourceIds.USC_s152__d_4]),
      ClauseCitation("Clause_152_d1B_GrossIncomeUnderLimit", [IrsSourceIds.USC_s152__d_1, IrsSourceIds.CORPUS_irs_1040_inst_2025__is_your_qualifying_relative__b01]),
      ClauseCitation("Clause_152_d5_EffectiveTaxpayerSupport", [IrsSourceIds.USC_s152__d_5, IrsSourceIds.USC_s152__e_6]),
      ClauseCitation("Clause_152_d1C_DirectOverHalfSupport", [IrsSourceIds.USC_s152__d_1]),
      ClauseCitation("Clause_152_d3_MultipleSupportAgreement", [IrsSourceIds.USC_s152__d_3]),
      ClauseCitation("Clause_152_d1C_MeetsSupportTest", [IrsSourceIds.USC_s152__d_1, IrsSourceIds.USC_s152__d_3, IrsSourceIds.USC_s152__e_1]),
      ClauseCitation("Clause_152_d1D_NotQCOfSelfOrOther", [IrsSourceIds.USC_s152__d_1]),
      ClauseCitation("Clause_152_d_IsQualifyingRelativeDependent", [IrsSourceIds.USC_s152__a, IrsSourceIds.USC_s152__d]),
      ClauseCitation("Clause_2_b_PaidOverHalfHomeCost", [IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b02]),
      ClauseCitation("Clause_7703_b_ConsideredUnmarried", [IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b05]),
      ClauseCitation("Clause_2_b_HOHTest1_Parent", [IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b02]),
      ClauseCitation("Clause_2_b_HOHTest2_QualifyingPerson", [IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b02]),
      ClauseCitation("Clause_2_b_QualifiesForHOH", [IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b02, IrsSourceIds.CORPUS_irs_1040_inst_2025__head_of_household__b05]),
      ClauseCitation("Clause_2_a_SpouseDeathWindow", [IrsSourceIds.CORPUS_irs_1040_inst_2025__qualifying_surviving__b01]),
      ClauseCitation("Clause_2_a_QSSChildRequirement", [IrsSourceIds.CORPUS_irs_1040_inst_2025__qualifying_surviving__b01]),
      ClauseCitation("Clause_2_a_QualifiesForQSS", [IrsSourceIds.CORPUS_irs_1040_inst_2025__qualifying_surviving__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_152_DependentEligibility",
      [IrsSourceIds.SEC_USC_s152],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s152__e_3_A, "Pre-1985 divorce decree exception for Form 8332 release is obsolete for modern Tax Year 2025 dependents."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__e_3_B, "Definition of qualified pre-1985 instrument applies only to obsolete § 152(e)(3)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f, "Introductory definitional heading for § 152(f) child/student/household definitions."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_5, "Special student scholarship exclusion from support computation is reflected upstream in SupportFacts."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_6_A, "Missing/kidnapped child continuation rule is a rare factual exception outside standard intake."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_6_B, "Purposes of missing-child status apply only to out-of-scope § 152(f)(6)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_6_C, "Comparable missing-child treatment for qualifying relatives applies only to out-of-scope § 152(f)(6)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_6_D, "Termination of missing-child treatment applies only to out-of-scope § 152(f)(6)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s152__f_7, "Cross-reference to §§ 105, 132, 213 medical/fringe-benefit dual-parent rules is handled in those modules.")
      ]
    )
  }
}
