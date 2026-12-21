/*
 * California R&TC §§ 17551, 17561 — Passive Activity Loss & Credit Limitations
 * (FTB Form 3801 & FTB Form 3801-CR, Tax Year 2025)
 *
 * Strictly blind Pass-1 clause-atomic formalization from:
 *   formal/dafny/packets/ca/CA_RTC_17561_PassiveLoss.md
 *
 * Key California non-conformity captured:
 *   - R&TC § 17561(a): Federal IRC § 469(c)(7) (Real Estate Professional
 *     exception) does NOT apply in California. Rental real estate activities
 *     of a federal RE Pro remain passive for California purposes.
 *   - R&TC § 17561(b): Modified list of CA passive activity credits.
 *   - R&TC § 17561(c): Modified IRC § 469(g)(1)(A) entire-interest disposition
 *     nonpassive excess loss rule.
 *   - R&TC § 17561(d)(1)–(2): Low-income housing credit (§ 17058) exempt from
 *     the $25,000 dollar limitation for tax years beginning on/after Jan 1, 2020.
 *   - R&TC § 17561(f): Publicly traded partnerships (PTPs) ring-fenced
 *     separately from Form 3801 Parts IV/V.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17561_PassiveLoss {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Statutory Constants (TY 2025 — unindexed under IRC § 469 / R&TC § 17561)
  // =========================================================================

  const SPECIAL_ALLOWANCE_MAX: Dollars := 25000
  const SPECIAL_ALLOWANCE_MFS_APART_MAX: Dollars := 12500
  const PHASEOUT_CEILING_DEFAULT: Dollars := 150000
  const PHASEOUT_CEILING_MFS_APART: Dollars := 75000
  const CA_IRC_179_MAX_2025: Dollars := 25000  // ca-3801-inst-2025::sec::expense-treatment-for-small-business-irc-section-179-b-1::b01
  const DAYS_IN_YEAR_365: int := 365

  // =========================================================================
  // 2. Domain Types
  // =========================================================================

  datatype EntityType =
    | Individual
    | Trust
    | Estate
    | SCorp

  datatype ResidencyStatus =
    | FullYearResident
    | FullYearNonresident
    | PartYearResident

  datatype FederalSchedule =
    | SchedC
    | SchedE
    | SchedF

  datatype ActivityKind =
    | RentalRealEstateActive     // Form 3801 Part IV (Line 1)
    | RentalRealEstateNonActive  // Form 3801 Part V (Line 2)
    | OtherPassive               // Form 3801 Part V (Line 2)
    | NonPassive                 // Nonpassive for CA (still included on Side 2 Adjustment Worksheet)

  datatype PassiveCreditKind =
    | Research17052_12           // § 17561(b)(1)
    | TargetedJobs17053_7        // § 17561(b)(2)
    | ClinicalTesting17057       // § 17561(b)(3) (former § 17057)
    | LowIncomeHousing17058      // § 17561(b)(4)
    | OtherPassiveCredit

  datatype MfsAllowanceCapRule =
    | Cap12500Irc469i5           // $12,500 cap for MFS living apart (IRC § 469(i)(5) / Form 3801-CR Line 12)
    | Cap25000LiteralForm3801    // Literal Form 3801 Line 8 text omitting the MFS-apart parenthetical

  datatype SCorpAllowanceRule =
    | AllowSCorp25k              // Literal FTB 3801 S-Corp instructions ("as if an individual... $25,000")
    | DenySCorp25k               // Federal IRC § 469(i)(1) natural-person-only reading

  datatype Line11CapRule =
    | ActualDeductibleCapped     // Min(totalGrossLoss, line9 + line10) — enforces loss conservation
    | LiteralLine9Plus10         // Uncapped sum on Form 3801 Line 11 face

  datatype Policy = Policy(
    mfsCapRule: MfsAllowanceCapRule,
    scorpAllowanceRule: SCorpAllowanceRule,
    line11CapRule: Line11CapRule
  )

  datatype Activity = Activity(
    name: string,
    schedule: FederalSchedule,
    caKind: ActivityKind,
    isFederalReProRental: bool,        // Federal § 469(c)(7) RE Pro rental real estate
    isPubliclyTradedPartnership: bool, // § 17561(f) PTP ring-fencing
    caCurrentNetIncomeLoss: Dollars,   // Signed CA net income (+) or loss (-) before PAL rules
    caPriorYearUnallowedLoss: Dollars, // >= 0 magnitude: CA-specific prior-year carryforward
    federalPostPalAmount: Dollars      // Signed federal net income (+) or loss (-) after federal PAL rules
  )

  datatype DispositionFacts = DispositionFacts(
    hasEntireInterestDisposition: bool,
    allGainOrLossRecognized: bool,
    activityLossAfter469b: Dollars,    // >= 0 magnitude (§ 17561(c)(1)(A))
    lossRealizedOnDisposition: Dollars,// >= 0 magnitude (§ 17561(c)(1)(B))
    otherPassiveNetIncome: Dollars     // Signed net income/gain from all other passive activities (§ 17561(c)(2))
  )

  datatype Form3801CRFacts = Form3801CRFacts(
    rentalActiveCurrentCredits: Dollars,     // Line 1a (>= 0)
    rentalActivePriorCredits: Dollars,       // Line 1b (>= 0)
    lihcPre1990CurrentCredits: Dollars,      // Line 2a (>= 0)
    lihcPre1990PriorCredits: Dollars,        // Line 2b (>= 0)
    lihcPost1989CurrentCredits: Dollars,     // Line 3a (>= 0)
    lihcPost1989PriorCredits: Dollars,       // Line 3b (>= 0)
    otherCurrentCredits: Dollars,            // Line 4a (>= 0)
    otherPriorCredits: Dollars,              // Line 4b (>= 0)
    taxAttributableNetPassiveIncome: Dollars,// Line 6 (>= 0; external Form 540 tax-diff input)
    taxAttributableLine14: Dollars           // Line 15 (>= 0; external Form 540 tax-diff input)
  )

  datatype Facts = Facts(
    taxYear: int,
    entityType: EntityType,
    filingStatus: FilingStatus,
    residencyStatus: ResidencyStatus,
    mfsLivedApartAllYear: bool,
    isMilitaryDomiciledOutsideCA: bool,
    militaryPay: Dollars,                        // >= 0 magnitude
    federalModifiedAgi: Dollars,                 // Signed input from federal Form 8582
    estateActiveParticipationPriorToDeath: bool,
    estateWithinTwoYearsOfDeath: bool,
    estateSurvivingSpouseAllowanceUsed: Dollars, // >= 0 magnitude
    activities: seq<Activity>,
    disposition: DispositionFacts,
    credits: Form3801CRFacts
  )

  datatype ScheduleAdjustment = ScheduleAdjustment(
    colC_CaPostPal: Dollars,       // Total California net income (loss) after CA PAL rules
    colD_FedPostPal: Dollars,      // Total Federal net income (loss) after federal PAL rules
    colE_Adjustment: Dollars,      // colC - colD
    schedCA_ColB_Sub: Dollars,     // Positive subtraction magnitude (when colE < 0)
    schedCA_ColC_Add: Dollars      // Positive addition magnitude (when colE > 0)
  )

  datatype Form3801CRSnapshot = Form3801CRSnapshot(
    line1c: Dollars,
    line2c: Dollars,
    line3c: Dollars,
    line4c: Dollars,
    line5: Dollars,
    line7: Dollars,
    line8: Dollars,
    line9: Dollars,
    line10: Dollars,
    line11: Dollars,
    line12: Dollars,
    line13: Dollars,
    line14: Dollars,
    line16: Dollars,
    line17_formSum: Dollars,
    actualCreditsAllowed: Dollars,
    suspendedCredits: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line1a: Dollars,
    line1b: Dollars,
    line1c: Dollars,
    line1d: Dollars,
    line2a: Dollars,
    line2b: Dollars,
    line2c: Dollars,
    line2d: Dollars,
    line3: Dollars,
    line4: Dollars,
    line5: Dollars,
    line6: Dollars,
    line7: Dollars,
    line8: Dollars,
    line9: Dollars,
    line10: Dollars,
    line11_formSum: Dollars,
    totalGrossPassiveLoss: Dollars,
    actualAllowedLoss: Dollars,
    suspendedLoss: Dollars,
    dispositionNonPassiveExcess: Dollars,
    schedC: ScheduleAdjustment,
    schedE: ScheduleAdjustment,
    schedF: ScheduleAdjustment,
    form100S_line7_add: Dollars,
    form100S_line12_sub: Dollars,
    form3801CR: Form3801CRSnapshot
  )

  // =========================================================================
  // 3. Conflict & Ambiguity Annotations (Single Source of Truth)
  // =========================================================================

  const ACTIVE_MFS_CAP_RULE: RuleChoice<MfsAllowanceCapRule> := RuleChoice(
    "CA3801-MFS-CAP",
    Cap12500Irc469i5,
    Cap25000LiteralForm3801,
    CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01,
    CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01,
    "Form 3801 Line 8 prints only '$25,000' without the MFS-living-apart '$12,500' cap, while Form 3801-CR Line 12 and conformed federal IRC § 469(i)(5) cap MFS living apart at $12,500 (half of $25,000, matching the halved $75,000 ceiling on Line 5)."
  )

  const ACTIVE_SCORP_ALLOWANCE_RULE: RuleChoice<SCorpAllowanceRule> := RuleChoice(
    "CA3801-SCORP-ALLOWANCE",
    AllowSCorp25k,
    DenySCorp25k,
    CaSourceIds.CORPUS_ca_3801_inst_2025__s_corporations__b01,
    CaSourceIds.CORPUS_ca_3801_inst_2025__s_corporations__b01,
    "FTB 3801 S-Corp instructions explicitly state PAL rules apply 'as if the S corporation were an individual... except for the $25,000 special allowance for losses from active participation in rental real estate activities'; cross-referenced IRC § 469(i) applies to natural persons. Following verbatim CA instruction text pending CPA review."
  )

  const ACTIVE_LINE11_CAP_RULE: RuleChoice<Line11CapRule> := RuleChoice(
    "CA3801-LINE11-CAP",
    ActualDeductibleCapped,
    LiteralLine9Plus10,
    CaSourceIds.CORPUS_ca_3801_inst_2025__part_i__b01,
    CaSourceIds.CORPUS_ca_3801_face_2025__face_part_iii__b01,
    "When net passive income is non-negative (line 3 >= 0), Form 3801 Line 11 (line 9 + line 10) exceeds total passive losses. Deductible loss is capped at total passive losses so allowed + suspended == totalGrossPassiveLoss."
  )

  const LIHC_17561_D_OVERRIDE: RuleOverride := RuleOverride(
    "CA3801CR-LIHC-17561D",
    CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01,
    CaSourceIds.CA_RTC_s17561__d,
    "taxYear >= 2020 && creditKind == LowIncomeHousing17058",
    "R&TC § 17561(d)(1)-(2) provides that for taxable years beginning on or after Jan 1, 2020, the $25,000 dollar limitation of IRC § 469(i)(2) does not apply to the CA low-income housing credit under § 17058. Form 3801-CR keeps LIHC on Lines 2c/3c separate from Line 1c without citing this statutory exemption on its face."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_MFS_CAP_RULE.chosen,
    ACTIVE_SCORP_ALLOWANCE_RULE.chosen,
    ACTIVE_LINE11_CAP_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_MFS_CAP_RULE.id,
        "CA_RTC_17561_PassiveLoss",
        "choice",
        "Cap12500Irc469i5 ($12,500 cap for MFS living apart)",
        "Cap25000LiteralForm3801 ($25,000 unqualified cap on Form 3801 Line 8 face)",
        ACTIVE_MFS_CAP_RULE.chosenSource,
        ACTIVE_MFS_CAP_RULE.rejectedSource,
        "filingStatus == MFS && mfsLivedApartAllYear && federalModifiedAgi < 50000",
        ACTIVE_MFS_CAP_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SCORP_ALLOWANCE_RULE.id,
        "CA_RTC_17561_PassiveLoss",
        "choice",
        "AllowSCorp25k (verbatim FTB 3801 S-Corp instructions)",
        "DenySCorp25k (IRC § 469(i) natural-person limitation)",
        ACTIVE_SCORP_ALLOWANCE_RULE.chosenSource,
        ACTIVE_SCORP_ALLOWANCE_RULE.rejectedSource,
        "entityType == SCorp && has active-participation rental real estate loss",
        ACTIVE_SCORP_ALLOWANCE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE11_CAP_RULE.id,
        "CA_RTC_17561_PassiveLoss",
        "form_mechanics",
        "ActualDeductibleCapped (Min(totalGrossLoss, line9 + line10))",
        "LiteralLine9Plus10 (line9 + line10 uncapped)",
        ACTIVE_LINE11_CAP_RULE.chosenSource,
        ACTIVE_LINE11_CAP_RULE.rejectedSource,
        "line3 > 0 (net passive income overall)",
        ACTIVE_LINE11_CAP_RULE.reason
      ),
      RuleConflictRecord(
        LIHC_17561_D_OVERRIDE.id,
        "CA_RTC_17561_PassiveLoss",
        "effective_date",
        "LIHC § 17058 exempt from $25,000 cap (TY 2020+)",
        "Form 3801-CR face omits explicit § 17561(d) post-2019 note",
        LIHC_17561_D_OVERRIDE.overrideSource,
        LIHC_17561_D_OVERRIDE.baseSource,
        LIHC_17561_D_OVERRIDE.whenDesc,
        LIHC_17561_D_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 4. Fact Well-Formedness Helpers
  // =========================================================================

  predicate ValidActivity(a: Activity) {
    a.caPriorYearUnallowedLoss >= 0
  }

  predicate ValidActivities(acts: seq<Activity>) {
    forall i :: 0 <= i < |acts| ==> ValidActivity(acts[i])
  }

  predicate ValidFacts(f: Facts) {
    f.militaryPay >= 0 &&
    f.estateSurvivingSpouseAllowanceUsed >= 0 &&
    ValidActivities(f.activities) &&
    f.disposition.activityLossAfter469b >= 0 &&
    f.disposition.lossRealizedOnDisposition >= 0 &&
    f.credits.rentalActiveCurrentCredits >= 0 &&
    f.credits.rentalActivePriorCredits >= 0 &&
    f.credits.lihcPre1990CurrentCredits >= 0 &&
    f.credits.lihcPre1990PriorCredits >= 0 &&
    f.credits.lihcPost1989CurrentCredits >= 0 &&
    f.credits.lihcPost1989PriorCredits >= 0 &&
    f.credits.otherCurrentCredits >= 0 &&
    f.credits.otherPriorCredits >= 0 &&
    f.credits.taxAttributableNetPassiveIncome >= 0 &&
    f.credits.taxAttributableLine14 >= 0
  }

  // =========================================================================
  // 5. Clause-Atomic Functions & Predicates
  // =========================================================================

  // --- R&TC § 17561(a): California does NOT conform to IRC § 469(c)(7) ---

  // Block: ca-rtc-2025::sec::s17561::a
  predicate Clause_17561_a_ActivityIsPassiveForCA(a: Activity) {
    a.caKind == RentalRealEstateActive ||
    a.caKind == RentalRealEstateNonActive ||
    a.caKind == OtherPassive
  }

  // Block: ca-rtc-2025::sec::s17561::a
  predicate Clause_17561_a_NoFederalReProRecharacterization(a: Activity) {
    a.isFederalReProRental ==>
      (a.caKind == RentalRealEstateActive || a.caKind == RentalRealEstateNonActive)
  }

  // Block: ca-rtc-2025::sec::s17561::a
  predicate Clause_17561_a_AllActivitiesObeyNonConformity(acts: seq<Activity>) {
    forall i :: 0 <= i < |acts| ==> Clause_17561_a_NoFederalReProRecharacterization(acts[i])
  }

  // --- R&TC § 17561(f): Publicly Traded Partnerships (PTP) ring-fencing ---

  // Block: ca-rtc-2025::sec::s17561::f
  predicate Clause_17561_f_IsPtpActivity(a: Activity) {
    a.isPubliclyTradedPartnership
  }

  // Block: ca-rtc-2025::sec::s17561::f
  predicate Clause_17561_f_IsNonPtpPassiveFor3801(a: Activity) {
    !Clause_17561_f_IsPtpActivity(a) && Clause_17561_a_ActivityIsPassiveForCA(a)
  }

  // --- Part-Year Resident Non-CA Source Activity Proration ---

  // Block: ca-3801-inst-2025::sec::completing-the-form-the-second-time-part-year-residents::b01
  function Clause_3801_PartYearProration(amount: Dollars, caResidentDays: int): Dollars
    requires 0 <= caResidentDays <= DAYS_IN_YEAR_365
  {
    RoundRatio(amount * caResidentDays, DAYS_IN_YEAR_365)
  }

  // --- Part IV / Part V Aggregation (non-PTP activities entering Form 3801 Side 1) ---

  // Block: ca-3801-face-2025::sec::face-part-iv::b01
  predicate IsPartIVActivity(a: Activity) {
    Clause_17561_f_IsNonPtpPassiveFor3801(a) && a.caKind == RentalRealEstateActive
  }

  // Block: ca-3801-face-2025::sec::face-part-v::b01
  predicate IsPartVActivity(a: Activity) {
    Clause_17561_f_IsNonPtpPassiveFor3801(a) &&
    (a.caKind == RentalRealEstateNonActive || a.caKind == OtherPassive)
  }

  // Block: ca-3801-face-2025::sec::face-part-iv::b01
  function Clause_3801_PartIV_Income_1a(acts: seq<Activity>): Dollars
    ensures Clause_3801_PartIV_Income_1a(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartIVActivity(a) && a.caCurrentNetIncomeLoss > 0
                     then a.caCurrentNetIncomeLoss else 0;
      contrib + Clause_3801_PartIV_Income_1a(acts[1..])
  }

  // Block: ca-3801-face-2025::sec::face-part-iv::b01
  function Clause_3801_PartIV_Loss_1b(acts: seq<Activity>): Dollars
    ensures Clause_3801_PartIV_Loss_1b(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartIVActivity(a) && a.caCurrentNetIncomeLoss < 0
                     then -a.caCurrentNetIncomeLoss else 0;
      contrib + Clause_3801_PartIV_Loss_1b(acts[1..])
  }

  // Block: ca-3801-face-2025::sec::face-part-iv::b01
  function Clause_3801_PartIV_PriorUnallowed_1c(acts: seq<Activity>): Dollars
    requires ValidActivities(acts)
    ensures Clause_3801_PartIV_PriorUnallowed_1c(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartIVActivity(a) then a.caPriorYearUnallowedLoss else 0;
      contrib + Clause_3801_PartIV_PriorUnallowed_1c(acts[1..])
  }

  // Block: ca-3801-face-2025::sec::face-part-v::b01
  function Clause_3801_PartV_Income_2a(acts: seq<Activity>): Dollars
    ensures Clause_3801_PartV_Income_2a(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartVActivity(a) && a.caCurrentNetIncomeLoss > 0
                     then a.caCurrentNetIncomeLoss else 0;
      contrib + Clause_3801_PartV_Income_2a(acts[1..])
  }

  // Block: ca-3801-face-2025::sec::face-part-v::b01
  function Clause_3801_PartV_Loss_2b(acts: seq<Activity>): Dollars
    ensures Clause_3801_PartV_Loss_2b(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartVActivity(a) && a.caCurrentNetIncomeLoss < 0
                     then -a.caCurrentNetIncomeLoss else 0;
      contrib + Clause_3801_PartV_Loss_2b(acts[1..])
  }

  // Block: ca-3801-face-2025::sec::face-part-v::b01
  function Clause_3801_PartV_PriorUnallowed_2c(acts: seq<Activity>): Dollars
    requires ValidActivities(acts)
    ensures Clause_3801_PartV_PriorUnallowed_2c(acts) >= 0
  {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if IsPartVActivity(a) then a.caPriorYearUnallowedLoss else 0;
      contrib + Clause_3801_PartV_PriorUnallowed_2c(acts[1..])
  }

  // Nonpassive CA amounts (included on Side 2 Adjustment Worksheets)
  // Block: ca-3801-inst-2025::sec::step-4::b01
  function Clause_3801_TotalNonPassiveCA(acts: seq<Activity>): Dollars {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if a.caKind == NonPassive then a.caCurrentNetIncomeLoss else 0;
      contrib + Clause_3801_TotalNonPassiveCA(acts[1..])
  }

  // Sum of federal post-PAL amounts for a given federal schedule (C, E, or F)
  // Block: ca-3801-face-2025::sec::face-part-iii::b03, b04
  function Clause_3801_ScheduleFederalTotal(acts: seq<Activity>, sched: FederalSchedule): Dollars {
    if |acts| == 0 then 0
    else
      var a := acts[0];
      var contrib := if a.schedule == sched then a.federalPostPalAmount else 0;
      contrib + Clause_3801_ScheduleFederalTotal(acts[1..], sched)
  }

  // --- Form 3801 Part I: 2025 Passive Activity Loss ---

  // Block: ca-3801-face-2025::sec::face-header::b01
  function Clause_3801_Line1d(l1a: Dollars, l1b: Dollars, l1c: Dollars): Dollars {
    l1a - l1b - l1c
  }

  // Block: ca-3801-face-2025::sec::face-header::b01
  function Clause_3801_Line2d(l2a: Dollars, l2b: Dollars, l2c: Dollars): Dollars {
    l2a - l2b - l2c
  }

  // Block: ca-3801-face-2025::sec::face-header::b01
  function Clause_3801_Line3(l1d: Dollars, l2d: Dollars): Dollars {
    l1d + l2d
  }

  // Block: ca-3801-face-2025::sec::face-header::b01
  predicate Clause_3801_ProceedToPartII(l1d: Dollars, l3: Dollars) {
    l1d < 0 && l3 < 0
  }

  // Total passive loss magnitude across Parts IV and V (current year + CA prior year)
  // Block: ca-3801-face-2025::sec::face-header::b01
  function Clause_3801_TotalGrossPassiveLoss(l1b: Dollars, l1c: Dollars, l2b: Dollars, l2c: Dollars): Dollars {
    l1b + l1c + l2b + l2c
  }

  // --- Form 3801 Part II: Special Allowance for Rental Real Estate with Active Participation ---

  // Block: ca-3801-face-2025::sec::face-part-ii::b01
  function Clause_3801_Line4(l1d: Dollars, l3: Dollars): Dollars
    ensures Clause_3801_Line4(l1d, l3) >= 0
  {
    if Clause_3801_ProceedToPartII(l1d, l3) then Min(-l1d, -l3) else 0
  }

  // Block: ca-3801-inst-2025::sec::part-ii::b01
  predicate Clause_3801_IsMfsLivedApart(f: Facts) {
    f.filingStatus == MFS && f.mfsLivedApartAllYear
  }

  // Block: ca-3801-inst-2025::sec::part-ii::b01
  predicate Clause_3801_IsMfsLivedTogether(f: Facts) {
    f.filingStatus == MFS && !f.mfsLivedApartAllYear
  }

  // Block: ca-3801-inst-2025::sec::part-ii::b01, ca-3801-inst-2025::sec::s-corporations::b01
  predicate Clause_3801_EligibleForSpecialAllowance(f: Facts, pol: Policy) {
    match f.entityType
      case Individual => !Clause_3801_IsMfsLivedTogether(f)
      case Trust => false
      case Estate => f.estateActiveParticipationPriorToDeath && f.estateWithinTwoYearsOfDeath
      case SCorp => pol.scorpAllowanceRule == AllowSCorp25k
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01, ca-3801-inst-2025::sec::part-ii::b01
  function Clause_3801_Line5_PhaseoutCeiling(f: Facts): Dollars {
    if Clause_3801_IsMfsLivedApart(f) then PHASEOUT_CEILING_MFS_APART
    else PHASEOUT_CEILING_DEFAULT
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01, ca-3801-inst-2025::sec::part-ii::b01
  function Clause_3801_Line6_Magi(f: Facts): Dollars
    ensures Clause_3801_Line6_Magi(f) >= 0
  {
    var adjusted := if f.isMilitaryDomiciledOutsideCA
                    then f.federalModifiedAgi - f.militaryPay
                    else f.federalModifiedAgi;
    Pos(adjusted)
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01
  function Clause_3801_Line7_ExcessCeiling(l5: Dollars, l6: Dollars): Dollars
    ensures Clause_3801_Line7_ExcessCeiling(l5, l6) >= 0
  {
    Pos(l5 - l6)
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01, ca-3801cr-face-2025::sec::face-part-ii::b01
  function Clause_3801_BaseAllowanceCap(f: Facts, pol: Policy): Dollars
    ensures Clause_3801_BaseAllowanceCap(f, pol) >= 0
  {
    if Clause_3801_IsMfsLivedApart(f) && pol.mfsCapRule == Cap12500Irc469i5
    then SPECIAL_ALLOWANCE_MFS_APART_MAX
    else SPECIAL_ALLOWANCE_MAX
  }

  // Block: ca-3801-inst-2025::sec::part-ii::b01 (estate reduction by surviving spouse/RDP allowance used)
  function Clause_3801_EffectiveAllowanceCap(f: Facts, pol: Policy): Dollars
    ensures Clause_3801_EffectiveAllowanceCap(f, pol) >= 0
  {
    var base := Clause_3801_BaseAllowanceCap(f, pol);
    if f.entityType == Estate
    then Pos(base - f.estateSurvivingSpouseAllowanceUsed)
    else base
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01
  function Clause_3801_Line8_PhaseoutAllowance(l7: Dollars, effCap: Dollars): Dollars
    requires l7 >= 0 && effCap >= 0
    ensures 0 <= Clause_3801_Line8_PhaseoutAllowance(l7, effCap) <= effCap
  {
    RoundRatioNonNeg(l7, 2);
    Min(effCap, RoundRatio(l7, 2))
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01, ca-3801-inst-2025::sec::part-ii::b01
  function Clause_3801_Line8_WithPolicy(f: Facts, pol: Policy): Dollars
    ensures Clause_3801_Line8_WithPolicy(f, pol) >= 0
  {
    var l5 := Clause_3801_Line5_PhaseoutCeiling(f);
    var l6 := Clause_3801_Line6_Magi(f);
    var l7 := Clause_3801_Line7_ExcessCeiling(l5, l6);
    var effCap := Clause_3801_EffectiveAllowanceCap(f, pol);
    if !Clause_3801_EligibleForSpecialAllowance(f, pol) || l6 >= l5
    then 0
    else Clause_3801_Line8_PhaseoutAllowance(l7, effCap)
  }

  // Block: ca-3801-face-2025::sec::face-part-ii::b01
  function Clause_3801_Line9_SpecialAllowance(f: Facts, pol: Policy, l1d: Dollars, l3: Dollars): Dollars
    ensures Clause_3801_Line9_SpecialAllowance(f, pol, l1d, l3) >= 0
  {
    if !Clause_3801_ProceedToPartII(l1d, l3) || !Clause_3801_EligibleForSpecialAllowance(f, pol)
    then 0
    else
      var l4 := Clause_3801_Line4(l1d, l3);
      var l8 := Clause_3801_Line8_WithPolicy(f, pol);
      Min(l4, l8)
  }

  // --- Form 3801 Part III: Total Losses Allowed ---

  // Block: ca-3801-face-2025::sec::face-part-iii::b01
  function Clause_3801_Line10_TotalIncome(l1a: Dollars, l2a: Dollars): Dollars {
    l1a + l2a
  }

  // Block: ca-3801-face-2025::sec::face-part-iii::b01
  function Clause_3801_Line11_FormSum(l9: Dollars, l10: Dollars): Dollars {
    l9 + l10
  }

  // Block: ca-3801-face-2025::sec::face-part-iii::b01, ca-3801-inst-2025::sec::part-i::b01
  function Clause_3801_ActualAllowedLoss(
    totalGrossLoss: Dollars,
    l9: Dollars,
    l10: Dollars,
    pol: Policy
  ): Dollars {
    var formSum := Clause_3801_Line11_FormSum(l9, l10);
    if pol.line11CapRule == ActualDeductibleCapped
    then Min(totalGrossLoss, formSum)
    else formSum
  }

  // Block: ca-3801-face-2025::sec::face-part-iii::b01
  function Clause_3801_SuspendedLoss(totalGrossLoss: Dollars, allowedLoss: Dollars): Dollars {
    totalGrossLoss - allowedLoss
  }

  // --- R&TC § 17561(c): Entire-Interest Disposition Excess Loss (modified § 469(g)(1)(A)) ---

  // Block: ca-rtc-2025::sec::s17561::c
  function Clause_17561_c_TotalDisposedLoss(
    activityLossAfter469b: Dollars,
    lossRealizedOnDisposition: Dollars
  ): Dollars {
    activityLossAfter469b + lossRealizedOnDisposition
  }

  // Block: ca-rtc-2025::sec::s17561::c
  function Clause_17561_c_NonPassiveExcess(d: DispositionFacts): Dollars
    requires d.activityLossAfter469b >= 0 && d.lossRealizedOnDisposition >= 0
    ensures Clause_17561_c_NonPassiveExcess(d) >= 0
  {
    if !d.hasEntireInterestDisposition || !d.allGainOrLossRecognized then 0
    else
      var totalDisposed := Clause_17561_c_TotalDisposedLoss(
        d.activityLossAfter469b, d.lossRealizedOnDisposition
      );
      Pos(totalDisposed - Pos(d.otherPassiveNetIncome))
  }

  // --- California Adjustment Worksheets & Schedule CA (540/540NR) / Form 100S ---

  // Block: ca-3801-face-2025::sec::face-part-iii::b03, b04, ca-3801-inst-2025::sec::individuals::b01
  function Clause_3801_SchedAdjustment_ColE(colC: Dollars, colD: Dollars): Dollars {
    colC - colD
  }

  // Block: ca-3801-inst-2025::sec::individuals::b01
  function Clause_3801_SchedCA_Addition_ColC(colE: Dollars): Dollars
    ensures Clause_3801_SchedCA_Addition_ColC(colE) >= 0
  {
    if colE > 0 then colE else 0
  }

  // Block: ca-3801-inst-2025::sec::individuals::b01
  function Clause_3801_SchedCA_Subtraction_ColB(colE: Dollars): Dollars
    ensures Clause_3801_SchedCA_Subtraction_ColB(colE) >= 0
  {
    if colE < 0 then -colE else 0
  }

  // Block: ca-3801-inst-2025::sec::s-corporations-2::b01
  function Clause_3801_Form100S_Line7_Addition(netE: Dollars): Dollars
    ensures Clause_3801_Form100S_Line7_Addition(netE) >= 0
  {
    if netE > 0 then netE else 0
  }

  // Block: ca-3801-inst-2025::sec::s-corporations-2::b01
  function Clause_3801_Form100S_Line12_Subtraction(netE: Dollars): Dollars
    ensures Clause_3801_Form100S_Line12_Subtraction(netE) >= 0
  {
    if netE < 0 then -netE else 0
  }

  predicate ScheduleAdjustmentObeys(
    adj: ScheduleAdjustment,
    expectedColD: Dollars
  ) {
    var colE := Clause_3801_SchedAdjustment_ColE(adj.colC_CaPostPal, expectedColD);
    adj.colD_FedPostPal == expectedColD &&
    adj.colE_Adjustment == colE &&
    adj.schedCA_ColC_Add == Clause_3801_SchedCA_Addition_ColC(colE) &&
    adj.schedCA_ColB_Sub == Clause_3801_SchedCA_Subtraction_ColB(colE)
  }

  // --- R&TC § 17561(b), (d) & Form 3801-CR: Passive Activity Credits ---

  // Block: ca-rtc-2025::sec::s17561::b
  predicate Clause_17561_b_IsQualifyingCaPassiveCredit(kind: PassiveCreditKind) {
    kind == Research17052_12 ||
    kind == TargetedJobs17053_7 ||
    kind == ClinicalTesting17057 ||
    kind == LowIncomeHousing17058
  }

  // Block: ca-rtc-2025::sec::s17561::d
  predicate Clause_17561_d_LihcExemptFromDollarCap(taxYear: int, kind: PassiveCreditKind) {
    taxYear >= 2020 && kind == LowIncomeHousing17058
  }

  // Block: ca-3801cr-face-2025::sec::face-header::b01, b02
  function Clause_3801CR_Line1c(c: Form3801CRFacts): Dollars {
    c.rentalActiveCurrentCredits + c.rentalActivePriorCredits
  }

  function Clause_3801CR_Line2c(c: Form3801CRFacts): Dollars {
    c.lihcPre1990CurrentCredits + c.lihcPre1990PriorCredits
  }

  function Clause_3801CR_Line3c(c: Form3801CRFacts): Dollars {
    c.lihcPost1989CurrentCredits + c.lihcPost1989PriorCredits
  }

  function Clause_3801CR_Line4c(c: Form3801CRFacts): Dollars {
    c.otherCurrentCredits + c.otherPriorCredits
  }

  function Clause_3801CR_Line5(c: Form3801CRFacts): Dollars {
    Clause_3801CR_Line1c(c) + Clause_3801CR_Line2c(c) +
    Clause_3801CR_Line3c(c) + Clause_3801CR_Line4c(c)
  }

  function Clause_3801CR_Line7(l5: Dollars, l6: Dollars): Dollars {
    Pos(l5 - l6)
  }

  // Block: ca-3801cr-face-2025::sec::face-part-ii::b01
  function Clause_3801CR_Line8(l1c: Dollars, l7: Dollars): Dollars {
    Min(l1c, l7)
  }

  function Clause_3801CR_Line9_Ceiling(f: Facts, pol: Policy): Dollars {
    if !Clause_3801_EligibleForSpecialAllowance(f, pol) then 0
    else Clause_3801_Line5_PhaseoutCeiling(f)
  }

  function Clause_3801CR_Line12_Cap(f: Facts): Dollars
    ensures Clause_3801CR_Line12_Cap(f) >= 0
  {
    var base := if Clause_3801_IsMfsLivedApart(f)
                then SPECIAL_ALLOWANCE_MFS_APART_MAX
                else SPECIAL_ALLOWANCE_MAX;
    if f.entityType == Estate
    then Pos(base - f.estateSurvivingSpouseAllowanceUsed)
    else base
  }

  function Clause_3801CR_Line12(f: Facts, pol: Policy, l11: Dollars): Dollars
    requires l11 >= 0
    ensures Clause_3801CR_Line12(f, pol, l11) >= 0
  {
    if !Clause_3801_EligibleForSpecialAllowance(f, pol) then 0
    else
      RoundRatioNonNeg(l11, 2);
      Min(Clause_3801CR_Line12_Cap(f), RoundRatio(l11, 2))
  }

  function Clause_3801CR_Line14(l12: Dollars, l13: Dollars): Dollars {
    Pos(l12 - l13)
  }

  function Clause_3801CR_Line16(
    f: Facts,
    pol: Policy,
    l1c: Dollars,
    l8: Dollars,
    l9: Dollars,
    l10: Dollars,
    l15: Dollars
  ): Dollars {
    if l1c <= 0 || !Clause_3801_EligibleForSpecialAllowance(f, pol) || l10 >= l9
    then 0
    else Min(l8, l15)
  }

  // Block: ca-3801cr-face-2025::sec::face-part-iii::b01
  function Clause_3801CR_Line17_FormSum(l6: Dollars, l16: Dollars): Dollars {
    l6 + l16
  }

  function Clause_3801CR_ActualCreditsAllowed(l5: Dollars, l6: Dollars, l16: Dollars): Dollars {
    Min(l5, l6 + l16)
  }

  function Clause_3801CR_SuspendedCredits(l5: Dollars, allowed: Dollars): Dollars {
    l5 - allowed
  }

  // =========================================================================
  // 6. Declarative Correctness Predicate
  // =========================================================================

  predicate ReturnObeys_CA_RTC_17561(f: Facts, pol: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    var l1a := Clause_3801_PartIV_Income_1a(f.activities);
    var l1b := Clause_3801_PartIV_Loss_1b(f.activities);
    var l1c := Clause_3801_PartIV_PriorUnallowed_1c(f.activities);
    var l1d := Clause_3801_Line1d(l1a, l1b, l1c);

    var l2a := Clause_3801_PartV_Income_2a(f.activities);
    var l2b := Clause_3801_PartV_Loss_2b(f.activities);
    var l2c := Clause_3801_PartV_PriorUnallowed_2c(f.activities);
    var l2d := Clause_3801_Line2d(l2a, l2b, l2c);

    var l3 := Clause_3801_Line3(l1d, l2d);
    var l4 := Clause_3801_Line4(l1d, l3);
    var l5 := Clause_3801_Line5_PhaseoutCeiling(f);
    var l6 := Clause_3801_Line6_Magi(f);
    var l7 := Clause_3801_Line7_ExcessCeiling(l5, l6);
    var l8 := Clause_3801_Line8_WithPolicy(f, pol);
    var l9 := Clause_3801_Line9_SpecialAllowance(f, pol, l1d, l3);

    var l10 := Clause_3801_Line10_TotalIncome(l1a, l2a);
    var l11 := Clause_3801_Line11_FormSum(l9, l10);
    var totalLoss := Clause_3801_TotalGrossPassiveLoss(l1b, l1c, l2b, l2c);
    var allowed := Clause_3801_ActualAllowedLoss(totalLoss, l9, l10, pol);
    var suspended := Clause_3801_SuspendedLoss(totalLoss, allowed);
    var dispExcess := Clause_17561_c_NonPassiveExcess(f.disposition);

    var expFedC := Clause_3801_ScheduleFederalTotal(f.activities, SchedC);
    var expFedE := Clause_3801_ScheduleFederalTotal(f.activities, SchedE);
    var expFedF := Clause_3801_ScheduleFederalTotal(f.activities, SchedF);
    var nonPassiveTotal := Clause_3801_TotalNonPassiveCA(f.activities);
    var expectedTotalCaPostPal := l10 - allowed + nonPassiveTotal;
    var netE := r.schedC.colE_Adjustment + r.schedE.colE_Adjustment + r.schedF.colE_Adjustment;

    var exp100sL7 := if f.entityType == SCorp then Clause_3801_Form100S_Line7_Addition(netE) else 0;
    var exp100sL12 := if f.entityType == SCorp then Clause_3801_Form100S_Line12_Subtraction(netE) else 0;

    // Form 3801-CR
    var cr1c := Clause_3801CR_Line1c(f.credits);
    var cr2c := Clause_3801CR_Line2c(f.credits);
    var cr3c := Clause_3801CR_Line3c(f.credits);
    var cr4c := Clause_3801CR_Line4c(f.credits);
    var cr5 := Clause_3801CR_Line5(f.credits);
    var cr6 := f.credits.taxAttributableNetPassiveIncome;
    var cr7 := Clause_3801CR_Line7(cr5, cr6);
    var cr8 := Clause_3801CR_Line8(cr1c, cr7);
    var cr9 := Clause_3801CR_Line9_Ceiling(f, pol);
    var cr10 := l6;
    var cr11 := Pos(cr9 - cr10);
    var cr12 := Clause_3801CR_Line12(f, pol, cr11);
    var cr13 := l9;
    var cr14 := Clause_3801CR_Line14(cr12, cr13);
    var cr15 := f.credits.taxAttributableLine14;
    var cr16 := Clause_3801CR_Line16(f, pol, cr1c, cr8, cr9, cr10, cr15);
    var cr17 := Clause_3801CR_Line17_FormSum(cr6, cr16);
    var crAllowed := Clause_3801CR_ActualCreditsAllowed(cr5, cr6, cr16);
    var crSuspended := Clause_3801CR_SuspendedCredits(cr5, crAllowed);

    // 1. R&TC § 17561(a) non-conformity: federal RE Pro rentals remain passive for CA
    Clause_17561_a_AllActivitiesObeyNonConformity(f.activities) &&
    // 2. Form 3801 Part I–III lines
    r.line1a == l1a &&
    r.line1b == l1b &&
    r.line1c == l1c &&
    r.line1d == l1d &&
    r.line2a == l2a &&
    r.line2b == l2b &&
    r.line2c == l2c &&
    r.line2d == l2d &&
    r.line3 == l3 &&
    r.line4 == l4 &&
    r.line5 == l5 &&
    r.line6 == l6 &&
    r.line7 == l7 &&
    r.line8 == l8 &&
    r.line9 == l9 &&
    r.line10 == l10 &&
    r.line11_formSum == l11 &&
    r.totalGrossPassiveLoss == totalLoss &&
    r.actualAllowedLoss == allowed &&
    r.suspendedLoss == suspended &&
    // 3. R&TC § 17561(c) entire-interest disposition excess loss
    r.dispositionNonPassiveExcess == dispExcess &&
    // 4. California Adjustment Worksheets (Schedules C, E, F) & Schedule CA (540/540NR)
    ScheduleAdjustmentObeys(r.schedC, expFedC) &&
    ScheduleAdjustmentObeys(r.schedE, expFedE) &&
    ScheduleAdjustmentObeys(r.schedF, expFedF) &&
    (r.schedC.colC_CaPostPal + r.schedE.colC_CaPostPal + r.schedF.colC_CaPostPal == expectedTotalCaPostPal) &&
    // 5. S-Corporation Form 100S lines 7 & 12
    r.form100S_line7_add == exp100sL7 &&
    r.form100S_line12_sub == exp100sL12 &&
    // 6. Form 3801-CR passive activity credits & R&TC § 17561(b)/(d) LIHC exemption gate
    ((cr2c + cr3c == 0) ||
      (Clause_17561_b_IsQualifyingCaPassiveCredit(LowIncomeHousing17058) &&
       Clause_17561_d_LihcExemptFromDollarCap(f.taxYear, LowIncomeHousing17058))) &&
    r.form3801CR.line1c == cr1c &&
    r.form3801CR.line2c == cr2c &&
    r.form3801CR.line3c == cr3c &&
    r.form3801CR.line4c == cr4c &&
    r.form3801CR.line5 == cr5 &&
    r.form3801CR.line7 == cr7 &&
    r.form3801CR.line8 == cr8 &&
    r.form3801CR.line9 == cr9 &&
    r.form3801CR.line10 == cr10 &&
    r.form3801CR.line11 == cr11 &&
    r.form3801CR.line12 == cr12 &&
    r.form3801CR.line13 == cr13 &&
    r.form3801CR.line14 == cr14 &&
    r.form3801CR.line16 == cr16 &&
    r.form3801CR.line17_formSum == cr17 &&
    r.form3801CR.actualCreditsAllowed == crAllowed &&
    r.form3801CR.suspendedCredits == crSuspended
  }

  // =========================================================================
  // 7. Runtime Checker (with typed helper functions)
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckCond(
    statute: string,
    clause: string,
    reason: string,
    cond: bool
  ): seq<ClauseViolation>
    ensures |CheckCond(statute, clause, reason, cond)| == 0 <==> cond
  {
    if cond then []
    else [ClauseViolation(statute, clause, reason, 1, 0)]
  }

  function CheckActivitiesRePro(acts: seq<Activity>): seq<ClauseViolation>
    ensures |CheckActivitiesRePro(acts)| == 0 <==> Clause_17561_a_AllActivitiesObeyNonConformity(acts)
  {
    if |acts| == 0 then []
    else
      CheckCond(
        "CA RTC § 17561(a)",
        "s17561::a",
        "Federal RE Pro rental real estate cannot be classified as NonPassive for California",
        Clause_17561_a_NoFederalReProRecharacterization(acts[0])
      ) + CheckActivitiesRePro(acts[1..])
  }

  function CheckScheduleAdj(
    schedLabel: string,
    adj: ScheduleAdjustment,
    expectedColD: Dollars
  ): seq<ClauseViolation>
    ensures |CheckScheduleAdj(schedLabel, adj, expectedColD)| == 0 <==> ScheduleAdjustmentObeys(adj, expectedColD)
  {
    var colE := Clause_3801_SchedAdjustment_ColE(adj.colC_CaPostPal, expectedColD);
    CheckEq("CA FTB 3801", schedLabel + "::colD", "Federal post-PAL total mismatch", expectedColD, adj.colD_FedPostPal) +
    CheckEq("CA FTB 3801", schedLabel + "::colE", "CA adjustment (colC - colD) mismatch", colE, adj.colE_Adjustment) +
    CheckEq("CA FTB 3801", schedLabel + "::schedCA_ColC", "Schedule CA addition (Col C) mismatch", Clause_3801_SchedCA_Addition_ColC(colE), adj.schedCA_ColC_Add) +
    CheckEq("CA FTB 3801", schedLabel + "::schedCA_ColB", "Schedule CA subtraction (Col B) mismatch", Clause_3801_SchedCA_Subtraction_ColB(colE), adj.schedCA_ColB_Sub)
  }

  function Check_CA_RTC_17561(f: Facts, pol: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_RTC_17561(f, pol, r)| == 0 ==> ReturnObeys_CA_RTC_17561(f, pol, r)
  {
    var l1a := Clause_3801_PartIV_Income_1a(f.activities);
    var l1b := Clause_3801_PartIV_Loss_1b(f.activities);
    var l1c := Clause_3801_PartIV_PriorUnallowed_1c(f.activities);
    var l1d := Clause_3801_Line1d(l1a, l1b, l1c);

    var l2a := Clause_3801_PartV_Income_2a(f.activities);
    var l2b := Clause_3801_PartV_Loss_2b(f.activities);
    var l2c := Clause_3801_PartV_PriorUnallowed_2c(f.activities);
    var l2d := Clause_3801_Line2d(l2a, l2b, l2c);

    var l3 := Clause_3801_Line3(l1d, l2d);
    var l4 := Clause_3801_Line4(l1d, l3);
    var l5 := Clause_3801_Line5_PhaseoutCeiling(f);
    var l6 := Clause_3801_Line6_Magi(f);
    var l7 := Clause_3801_Line7_ExcessCeiling(l5, l6);
    var l8 := Clause_3801_Line8_WithPolicy(f, pol);
    var l9 := Clause_3801_Line9_SpecialAllowance(f, pol, l1d, l3);

    var l10 := Clause_3801_Line10_TotalIncome(l1a, l2a);
    var l11 := Clause_3801_Line11_FormSum(l9, l10);
    var totalLoss := Clause_3801_TotalGrossPassiveLoss(l1b, l1c, l2b, l2c);
    var allowed := Clause_3801_ActualAllowedLoss(totalLoss, l9, l10, pol);
    var suspended := Clause_3801_SuspendedLoss(totalLoss, allowed);
    var dispExcess := Clause_17561_c_NonPassiveExcess(f.disposition);

    var expFedC := Clause_3801_ScheduleFederalTotal(f.activities, SchedC);
    var expFedE := Clause_3801_ScheduleFederalTotal(f.activities, SchedE);
    var expFedF := Clause_3801_ScheduleFederalTotal(f.activities, SchedF);
    var nonPassiveTotal := Clause_3801_TotalNonPassiveCA(f.activities);
    var expectedTotalCaPostPal := l10 - allowed + nonPassiveTotal;
    var netE := r.schedC.colE_Adjustment + r.schedE.colE_Adjustment + r.schedF.colE_Adjustment;

    var exp100sL7 := if f.entityType == SCorp then Clause_3801_Form100S_Line7_Addition(netE) else 0;
    var exp100sL12 := if f.entityType == SCorp then Clause_3801_Form100S_Line12_Subtraction(netE) else 0;

    var cr1c := Clause_3801CR_Line1c(f.credits);
    var cr2c := Clause_3801CR_Line2c(f.credits);
    var cr3c := Clause_3801CR_Line3c(f.credits);
    var cr4c := Clause_3801CR_Line4c(f.credits);
    var cr5 := Clause_3801CR_Line5(f.credits);
    var cr6 := f.credits.taxAttributableNetPassiveIncome;
    var cr7 := Clause_3801CR_Line7(cr5, cr6);
    var cr8 := Clause_3801CR_Line8(cr1c, cr7);
    var cr9 := Clause_3801CR_Line9_Ceiling(f, pol);
    var cr10 := l6;
    var cr11 := Pos(cr9 - cr10);
    var cr12 := Clause_3801CR_Line12(f, pol, cr11);
    var cr13 := l9;
    var cr14 := Clause_3801CR_Line14(cr12, cr13);
    var cr15 := f.credits.taxAttributableLine14;
    var cr16 := Clause_3801CR_Line16(f, pol, cr1c, cr8, cr9, cr10, cr15);
    var cr17 := Clause_3801CR_Line17_FormSum(cr6, cr16);
    var crAllowed := Clause_3801CR_ActualCreditsAllowed(cr5, cr6, cr16);
    var crSuspended := Clause_3801CR_SuspendedCredits(cr5, crAllowed);

    CheckActivitiesRePro(f.activities) +
    CheckEq("CA FTB 3801", "line1a", "Part IV net income mismatch", l1a, r.line1a) +
    CheckEq("CA FTB 3801", "line1b", "Part IV net loss mismatch", l1b, r.line1b) +
    CheckEq("CA FTB 3801", "line1c", "Part IV prior year unallowed loss mismatch", l1c, r.line1c) +
    CheckEq("CA FTB 3801", "line1d", "Line 1d combination mismatch", l1d, r.line1d) +
    CheckEq("CA FTB 3801", "line2a", "Part V net income mismatch", l2a, r.line2a) +
    CheckEq("CA FTB 3801", "line2b", "Part V net loss mismatch", l2b, r.line2b) +
    CheckEq("CA FTB 3801", "line2c", "Part V prior year unallowed loss mismatch", l2c, r.line2c) +
    CheckEq("CA FTB 3801", "line2d", "Line 2d combination mismatch", l2d, r.line2d) +
    CheckEq("CA FTB 3801", "line3", "Line 3 combined passive income/loss mismatch", l3, r.line3) +
    CheckEq("CA FTB 3801", "line4", "Line 4 smaller loss mismatch", l4, r.line4) +
    CheckEq("CA FTB 3801", "line5", "Line 5 MAGI phaseout ceiling mismatch", l5, r.line5) +
    CheckEq("CA FTB 3801", "line6", "Line 6 federal MAGI mismatch", l6, r.line6) +
    CheckEq("CA FTB 3801", "line7", "Line 7 ceiling minus MAGI mismatch", l7, r.line7) +
    CheckEq("CA FTB 3801", "line8", "Line 8 50% phaseout allowance mismatch", l8, r.line8) +
    CheckEq("CA FTB 3801", "line9", "Line 9 special allowance mismatch", l9, r.line9) +
    CheckEq("CA FTB 3801", "line10", "Line 10 total passive income mismatch", l10, r.line10) +
    CheckEq("CA FTB 3801", "line11", "Line 11 form sum mismatch", l11, r.line11_formSum) +
    CheckEq("CA FTB 3801", "totalGrossPassiveLoss", "Total gross passive loss mismatch", totalLoss, r.totalGrossPassiveLoss) +
    CheckEq("CA FTB 3801", "actualAllowedLoss", "Actual allowed passive loss mismatch", allowed, r.actualAllowedLoss) +
    CheckEq("CA FTB 3801", "suspendedLoss", "Suspended CA passive loss carryforward mismatch", suspended, r.suspendedLoss) +
    CheckEq("CA RTC § 17561(c)", "s17561::c", "Entire-interest disposition nonpassive excess mismatch", dispExcess, r.dispositionNonPassiveExcess) +
    CheckScheduleAdj("SchedC", r.schedC, expFedC) +
    CheckScheduleAdj("SchedE", r.schedE, expFedE) +
    CheckScheduleAdj("SchedF", r.schedF, expFedF) +
    CheckEq("CA FTB 3801", "schedCA::colC_tieout", "Total post-PAL CA income/loss across Sch C/E/F must reconcile", expectedTotalCaPostPal, r.schedC.colC_CaPostPal + r.schedE.colC_CaPostPal + r.schedF.colC_CaPostPal) +
    CheckEq("CA Form 100S", "line7", "S-Corp Form 100S line 7 addition mismatch", exp100sL7, r.form100S_line7_add) +
    CheckEq("CA Form 100S", "line12", "S-Corp Form 100S line 12 subtraction mismatch", exp100sL12, r.form100S_line12_sub) +
    CheckCond("CA RTC § 17561(b)/(d)", CaSourceIds.CA_RTC_s17561__d + ";" + LIHC_17561_D_OVERRIDE.id,
      "LIHC § 17058 exemption from $25,000 cap requires TY 2020+ and qualifying CA passive credit",
      (cr2c + cr3c == 0) ||
        (Clause_17561_b_IsQualifyingCaPassiveCredit(LowIncomeHousing17058) &&
         Clause_17561_d_LihcExemptFromDollarCap(f.taxYear, LowIncomeHousing17058))) +
    CheckEq("CA FTB 3801-CR", "line1c", "3801-CR line 1c mismatch", cr1c, r.form3801CR.line1c) +
    CheckEq("CA FTB 3801-CR", "line2c", "3801-CR line 2c mismatch", cr2c, r.form3801CR.line2c) +
    CheckEq("CA FTB 3801-CR", "line3c", "3801-CR line 3c mismatch", cr3c, r.form3801CR.line3c) +
    CheckEq("CA FTB 3801-CR", "line4c", "3801-CR line 4c mismatch", cr4c, r.form3801CR.line4c) +
    CheckEq("CA FTB 3801-CR", "line5", "3801-CR line 5 total credits mismatch", cr5, r.form3801CR.line5) +
    CheckEq("CA FTB 3801-CR", "line7", "3801-CR line 7 mismatch", cr7, r.form3801CR.line7) +
    CheckEq("CA FTB 3801-CR", "line8", "3801-CR line 8 mismatch", cr8, r.form3801CR.line8) +
    CheckEq("CA FTB 3801-CR", "line9", "3801-CR line 9 mismatch", cr9, r.form3801CR.line9) +
    CheckEq("CA FTB 3801-CR", "line10", "3801-CR line 10 mismatch", cr10, r.form3801CR.line10) +
    CheckEq("CA FTB 3801-CR", "line11", "3801-CR line 11 mismatch", cr11, r.form3801CR.line11) +
    CheckEq("CA FTB 3801-CR", "line12", "3801-CR line 12 mismatch", cr12, r.form3801CR.line12) +
    CheckEq("CA FTB 3801-CR", "line13", "3801-CR line 13 mismatch", cr13, r.form3801CR.line13) +
    CheckEq("CA FTB 3801-CR", "line14", "3801-CR line 14 mismatch", cr14, r.form3801CR.line14) +
    CheckEq("CA FTB 3801-CR", "line16", "3801-CR line 16 mismatch", cr16, r.form3801CR.line16) +
    CheckEq("CA FTB 3801-CR", "line17", "3801-CR line 17 form sum mismatch", cr17, r.form3801CR.line17_formSum) +
    CheckEq("CA FTB 3801-CR", "actualCreditsAllowed", "3801-CR allowed credits mismatch", crAllowed, r.form3801CR.actualCreditsAllowed) +
    CheckEq("CA FTB 3801-CR", "suspendedCredits", "3801-CR suspended credits mismatch", crSuspended, r.form3801CR.suspendedCredits)
  }

  function Check_CA_RTC_17561_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_RTC_17561_Default(f, r)| == 0 ==> ReturnObeys_CA_RTC_17561(f, DEFAULT_POLICY, r)
  {
    Check_CA_RTC_17561(f, DEFAULT_POLICY, r)
  }

  // Part-year / nonresident CA-source non-CA activity proration check
  // (ca-3801-inst-2025::sec::completing-the-form-the-second-time-part-year-residents::b01)
  function Check_3801_PartYearProration(
    f: Facts,
    nonCaSourceAmount: Dollars,
    caResidentDays: int,
    reportedCaPortion: Dollars
  ): seq<ClauseViolation>
    requires 0 <= caResidentDays <= DAYS_IN_YEAR_365
  {
    var expected := match f.residencyStatus
      case FullYearResident => nonCaSourceAmount
      case FullYearNonresident => 0
      case PartYearResident => Clause_3801_PartYearProration(nonCaSourceAmount, caResidentDays);
    CheckEq(
      "CA FTB 3801",
      CaSourceIds.CORPUS_ca_3801_inst_2025__completing_the_form_the_second_time_part_year_residents__b01,
      "Part-year / nonresident non-CA-source passive activity proration mismatch",
      expected,
      reportedCaPortion
    )
  }

  // =========================================================================
  // 8. Machine-Checked Z3 Theorems & Lemmas
  // =========================================================================

  // Theorem 1: Checker soundness (no false negatives)
  lemma CheckSoundness_CA_RTC_17561(f: Facts, pol: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires |Check_CA_RTC_17561(f, pol, r)| == 0
    ensures ReturnObeys_CA_RTC_17561(f, pol, r)
  {}

  // Theorem 2: Uniqueness (no loophole — all Form 3801 & 3801-CR outputs uniquely determined)
  lemma ReturnUniqueness_CA_RTC_17561(f: Facts, pol: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_CA_RTC_17561(f, pol, r1)
    requires ReturnObeys_CA_RTC_17561(f, pol, r2)
    ensures r1.line1d == r2.line1d
    ensures r1.line2d == r2.line2d
    ensures r1.line3 == r2.line3
    ensures r1.line9 == r2.line9
    ensures r1.line10 == r2.line10
    ensures r1.line11_formSum == r2.line11_formSum
    ensures r1.actualAllowedLoss == r2.actualAllowedLoss
    ensures r1.suspendedLoss == r2.suspendedLoss
    ensures r1.dispositionNonPassiveExcess == r2.dispositionNonPassiveExcess
    ensures r1.form3801CR == r2.form3801CR
    ensures (r1.schedC.colE_Adjustment + r1.schedE.colE_Adjustment + r1.schedF.colE_Adjustment) ==
            (r2.schedC.colE_Adjustment + r2.schedE.colE_Adjustment + r2.schedF.colE_Adjustment)
    ensures r1.form100S_line7_add == r2.form100S_line7_add
    ensures r1.form100S_line12_sub == r2.form100S_line12_sub
  {}

  // Theorem 3: Loss conservation & statutory bounds
  lemma LossConservation_CA_RTC_17561(f: Facts, pol: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires pol.line11CapRule == ActualDeductibleCapped
    requires ReturnObeys_CA_RTC_17561(f, pol, r)
    ensures r.actualAllowedLoss + r.suspendedLoss == r.totalGrossPassiveLoss
    ensures 0 <= r.actualAllowedLoss <= r.totalGrossPassiveLoss
    ensures 0 <= r.suspendedLoss <= r.totalGrossPassiveLoss
    ensures 0 <= r.line9 <= Clause_3801_EffectiveAllowanceCap(f, pol)
  {
    var totalLoss := r.totalGrossPassiveLoss;
    var l10 := r.line10;
    var l9 := r.line9;
    assert r.actualAllowedLoss == Min(totalLoss, l9 + l10);
    assert r.actualAllowedLoss >= 0;
    assert r.actualAllowedLoss <= totalLoss;
    assert r.suspendedLoss == totalLoss - r.actualAllowedLoss;
  }

  // Theorem 4: R&TC § 17561(a) — Federal Real Estate Professional Non-Conformity!
  // A federal RE Pro with a Schedule E rental real estate loss L > 0 (allowed in full
  // federally) and federal MAGI >= $150,000 has CA allowed loss = 0, CA suspended loss = L,
  // and Schedule CA (540) Column C addition = +L!
  lemma ReProNonConformity_CA_RTC_17561(
    rentalLoss: Dollars,
    magi: Dollars,
    f: Facts,
    r: ReturnSnapshot
  )
    requires rentalLoss > 0
    requires magi >= PHASEOUT_CEILING_DEFAULT
    requires f.entityType == Individual
    requires !f.isMilitaryDomiciledOutsideCA
    requires f.federalModifiedAgi == magi
    requires f.activities == [
      Activity(
        "RE Pro Rental Property",
        SchedE,
        RentalRealEstateActive,
        true,          // isFederalReProRental == true
        false,         // not PTP
        -rentalLoss,   // CA current-year net loss
        0,             // no prior CA carryforward
        -rentalLoss    // Federal post-PAL allowed the full loss under § 469(c)(7)!
      )
    ]
    requires ValidFacts(f)
    requires ReturnObeys_CA_RTC_17561(f, DEFAULT_POLICY, r)
    requires r.schedC.colC_CaPostPal == 0 && r.schedF.colC_CaPostPal == 0
    ensures r.line1d == -rentalLoss
    ensures r.line3 == -rentalLoss
    ensures r.line9 == 0
    ensures r.actualAllowedLoss == 0
    ensures r.suspendedLoss == rentalLoss
    ensures r.schedE.colE_Adjustment == rentalLoss
    ensures r.schedE.schedCA_ColC_Add == rentalLoss
    ensures r.schedE.schedCA_ColB_Sub == 0
  {
    assert f.activities[1..] == [];
    assert Clause_3801_PartIV_Income_1a(f.activities) == 0;
    assert Clause_3801_PartIV_Loss_1b(f.activities) == rentalLoss;
    assert Clause_3801_PartIV_PriorUnallowed_1c(f.activities) == 0;
    assert Clause_3801_PartV_Income_2a(f.activities) == 0;
    assert Clause_3801_PartV_Loss_2b(f.activities) == 0;
    assert Clause_3801_PartV_PriorUnallowed_2c(f.activities) == 0;
    assert Clause_3801_TotalNonPassiveCA(f.activities) == 0;
    assert Clause_3801_ScheduleFederalTotal(f.activities, SchedC) == 0;
    assert Clause_3801_ScheduleFederalTotal(f.activities, SchedE) == -rentalLoss;
    assert Clause_3801_ScheduleFederalTotal(f.activities, SchedF) == 0;
    assert r.line6 == magi;
    assert r.line5 <= PHASEOUT_CEILING_DEFAULT <= magi;
    assert r.line8 == 0;
    assert r.line9 == 0;
    assert r.actualAllowedLoss == 0;
    assert r.suspendedLoss == rentalLoss;
    assert r.schedE.colC_CaPostPal == 0;
    assert r.schedE.colD_FedPostPal == -rentalLoss;
  }

  // Theorem 5: Divergence witness for ACTIVE_MFS_CAP_RULE (MFS lived apart, MAGI = $40,000)
  lemma MfsCapDivergenceAt40k(f: Facts)
    requires f.entityType == Individual
    requires f.filingStatus == MFS
    requires f.mfsLivedApartAllYear
    requires !f.isMilitaryDomiciledOutsideCA
    requires f.federalModifiedAgi == 40000
    ensures Clause_3801_Line8_WithPolicy(f, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped)) == 12500
    ensures Clause_3801_Line8_WithPolicy(f, Policy(Cap25000LiteralForm3801, AllowSCorp25k, ActualDeductibleCapped)) == 17500
    ensures Clause_3801_Line8_WithPolicy(f, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped)) !=
            Clause_3801_Line8_WithPolicy(f, Policy(Cap25000LiteralForm3801, AllowSCorp25k, ActualDeductibleCapped))
  {}

  // Theorem 6: Conflict-zone boundary proof for ACTIVE_MFS_CAP_RULE
  lemma MfsCapBoundaryAgreement(f: Facts)
    requires f.entityType != Estate || f.filingStatus != MFS
    requires !Clause_3801_IsMfsLivedApart(f) || Clause_3801_Line6_Magi(f) >= 50000
    ensures Clause_3801_Line8_WithPolicy(f, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped)) ==
            Clause_3801_Line8_WithPolicy(f, Policy(Cap25000LiteralForm3801, AllowSCorp25k, ActualDeductibleCapped))
  {
    if Clause_3801_IsMfsLivedApart(f) {
      var l5 := Clause_3801_Line5_PhaseoutCeiling(f);
      var l6 := Clause_3801_Line6_Magi(f);
      var l7 := Clause_3801_Line7_ExcessCeiling(l5, l6);
      assert l7 <= 25000;
      RoundRatioMonotone(l7, 25000, 2);
      assert RoundRatio(l7, 2) <= 12500;
    }
  }

  // Theorem 7: Divergence & boundary proofs for ACTIVE_SCORP_ALLOWANCE_RULE
  lemma SCorpAllowanceDivergence(f: Facts)
    requires f.entityType == SCorp
    requires f.filingStatus != MFS
    requires !f.isMilitaryDomiciledOutsideCA
    requires f.federalModifiedAgi == 0
    ensures Clause_3801_Line9_SpecialAllowance(f, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped), -25000, -25000) == 25000
    ensures Clause_3801_Line9_SpecialAllowance(f, Policy(Cap12500Irc469i5, DenySCorp25k, ActualDeductibleCapped), -25000, -25000) == 0
  {}

  lemma SCorpAllowanceBoundaryAgreement(f: Facts, l1d: Dollars, l3: Dollars)
    requires f.entityType != SCorp
    ensures Clause_3801_Line9_SpecialAllowance(f, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped), l1d, l3) ==
            Clause_3801_Line9_SpecialAllowance(f, Policy(Cap12500Irc469i5, DenySCorp25k, ActualDeductibleCapped), l1d, l3)
  {}

  // Theorem 8: Line 11 Cap boundary & divergence proofs
  lemma Line11CapBoundaryAgreement(l1b: Dollars, l1c: Dollars, l2b: Dollars, l2c: Dollars, l9: Dollars, l10: Dollars)
    requires l1b >= 0 && l1c >= 0 && l2b >= 0 && l2c >= 0
    requires l9 >= 0 && l10 >= 0
    requires l10 + l9 <= l1b + l1c + l2b + l2c
    ensures Clause_3801_ActualAllowedLoss(l1b + l1c + l2b + l2c, l9, l10, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped)) ==
            Clause_3801_ActualAllowedLoss(l1b + l1c + l2b + l2c, l9, l10, Policy(Cap12500Irc469i5, AllowSCorp25k, LiteralLine9Plus10))
  {}

  lemma Line11CapDivergenceOnNetIncome()
    ensures Clause_3801_ActualAllowedLoss(10000, 0, 15000, Policy(Cap12500Irc469i5, AllowSCorp25k, ActualDeductibleCapped)) == 10000
    ensures Clause_3801_ActualAllowedLoss(10000, 0, 15000, Policy(Cap12500Irc469i5, AllowSCorp25k, LiteralLine9Plus10)) == 15000
  {}

  // Theorem 9: Monotonicity — higher federal MAGI weakly decreases the special allowance (no notch!)
  lemma SpecialAllowanceMonotoneInMagi(f1: Facts, f2: Facts, pol: Policy, l1d: Dollars, l3: Dollars)
    requires f1.entityType == f2.entityType
    requires f1.filingStatus == f2.filingStatus
    requires f1.mfsLivedApartAllYear == f2.mfsLivedApartAllYear
    requires f1.isMilitaryDomiciledOutsideCA == f2.isMilitaryDomiciledOutsideCA
    requires f1.militaryPay == f2.militaryPay
    requires f1.estateActiveParticipationPriorToDeath == f2.estateActiveParticipationPriorToDeath
    requires f1.estateWithinTwoYearsOfDeath == f2.estateWithinTwoYearsOfDeath
    requires f1.estateSurvivingSpouseAllowanceUsed == f2.estateSurvivingSpouseAllowanceUsed
    requires f1.federalModifiedAgi <= f2.federalModifiedAgi
    ensures Clause_3801_Line9_SpecialAllowance(f1, pol, l1d, l3) >=
            Clause_3801_Line9_SpecialAllowance(f2, pol, l1d, l3)
  {
    var l6_1 := Clause_3801_Line6_Magi(f1);
    var l6_2 := Clause_3801_Line6_Magi(f2);
    assert l6_1 <= l6_2;
    var l5 := Clause_3801_Line5_PhaseoutCeiling(f1);
    var l7_1 := Clause_3801_Line7_ExcessCeiling(l5, l6_1);
    var l7_2 := Clause_3801_Line7_ExcessCeiling(l5, l6_2);
    assert l7_1 >= l7_2;
    RoundRatioMonotone(l7_2, l7_1, 2);
  }

  // Theorem 10: Entire-interest disposition nonpassive excess is bounded by disposed activity's own loss
  lemma DispositionExcessBounded(d: DispositionFacts)
    requires d.activityLossAfter469b >= 0 && d.lossRealizedOnDisposition >= 0
    ensures 0 <= Clause_17561_c_NonPassiveExcess(d) <=
            d.activityLossAfter469b + d.lossRealizedOnDisposition
    ensures (d.hasEntireInterestDisposition && d.allGainOrLossRecognized && d.otherPassiveNetIncome <= 0) ==>
            Clause_17561_c_NonPassiveExcess(d) == d.activityLossAfter469b + d.lossRealizedOnDisposition
  {}

  // Theorem 11: Form 3801-CR credit conservation & R&TC § 17561(d) LIHC effective date
  lemma CreditConservation_3801CR(f: Facts, pol: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_CA_RTC_17561(f, pol, r)
    ensures r.form3801CR.actualCreditsAllowed + r.form3801CR.suspendedCredits == r.form3801CR.line5
    ensures 0 <= r.form3801CR.actualCreditsAllowed <= r.form3801CR.line5
    ensures 0 <= r.form3801CR.suspendedCredits <= r.form3801CR.line5
  {}

  lemma Lihc17561dEffectiveDate(taxYear: int)
    ensures taxYear >= 2020 ==> Clause_17561_d_LihcExemptFromDollarCap(taxYear, LowIncomeHousing17058)
    ensures taxYear < 2020 ==> !Clause_17561_d_LihcExemptFromDollarCap(taxYear, LowIncomeHousing17058)
    ensures !Clause_17561_d_LihcExemptFromDollarCap(taxYear, Research17052_12)
  {}

  // Theorem 12: Schedule CA Column B (subtraction) and Column C (addition) are mutually exclusive
  lemma ScheduleCAMutualExclusion(adj: ScheduleAdjustment, expectedColD: Dollars)
    requires ScheduleAdjustmentObeys(adj, expectedColD)
    ensures !(adj.schedCA_ColC_Add > 0 && adj.schedCA_ColB_Sub > 0)
    ensures adj.schedCA_ColC_Add - adj.schedCA_ColB_Sub == adj.colE_Adjustment
  {}

  // =========================================================================
  // 9. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17561_a_ActivityIsPassiveForCA", [CaSourceIds.CA_RTC_s17561__a]),
      ClauseCitation("Clause_17561_a_NoFederalReProRecharacterization", [CaSourceIds.CA_RTC_s17561__a]),
      ClauseCitation("Clause_17561_a_AllActivitiesObeyNonConformity", [CaSourceIds.CA_RTC_s17561__a]),
      ClauseCitation("Clause_17561_b_IsQualifyingCaPassiveCredit", [CaSourceIds.CA_RTC_s17561__b]),
      ClauseCitation("Clause_17561_c_NonPassiveExcess", [CaSourceIds.CA_RTC_s17561__c]),
      ClauseCitation("Clause_17561_d_LihcExemptFromDollarCap", [CaSourceIds.CA_RTC_s17561__d]),
      ClauseCitation("Clause_17561_f_IsPtpActivity", [CaSourceIds.CA_RTC_s17561__f]),
      ClauseCitation("Clause_17561_f_IsNonPtpPassiveFor3801", [CaSourceIds.CA_RTC_s17561__f]),
      ClauseCitation("Clause_3801_PartYearProration", [CaSourceIds.CORPUS_ca_3801_inst_2025__completing_the_form_the_second_time_part_year_residents__b01]),
      ClauseCitation("Clause_3801_PartIV_Income_1a", [CaSourceIds.CORPUS_ca_3801_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_3801_PartV_Income_2a", [CaSourceIds.CORPUS_ca_3801_face_2025__face_part_v__b01]),
      ClauseCitation("Clause_3801_TotalNonPassiveCA", [CaSourceIds.CORPUS_ca_3801_inst_2025__step_4__b01]),
      ClauseCitation("Clause_3801_Line3", [CaSourceIds.CORPUS_ca_3801_face_2025__face_header__b01]),
      ClauseCitation("Clause_3801_Line9_SpecialAllowance", [
        CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b01
      ]),
      ClauseCitation("Clause_3801_ActualAllowedLoss", [
        CaSourceIds.CORPUS_ca_3801_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3801_inst_2025__part_i__b01
      ]),
      ClauseCitation("Clause_3801_SchedCA_Addition_ColC", [
        CaSourceIds.CORPUS_ca_3801_face_2025__face_part_iii__b03,
        CaSourceIds.CORPUS_ca_3801_inst_2025__individuals__b01
      ]),
      ClauseCitation("Clause_3801_Form100S_Line7_Addition", [CaSourceIds.CORPUS_ca_3801_inst_2025__s_corporations_2__b01]),
      ClauseCitation("Clause_3801CR_Line5", [CaSourceIds.CORPUS_ca_3801cr_face_2025__face_header__b01]),
      ClauseCitation("Clause_3801CR_Line12", [CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3801CR_Line17_FormSum", [CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_iii__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17561_PassiveLoss",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17561],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(
          CaSourceIds.CA_RTC_s17561__e,
          "Tax Reform Act of 1986 (P.L. 99-514) § 502 historical low-income housing transitional relief; inapplicable to TY 2025 returns."
        )
      ]
    )
  }
}
