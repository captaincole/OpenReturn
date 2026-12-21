/*
 * Blind Pass-1 Dafny 4.11 Statute-Up Return Checker:
 * IRC §§ 72(t), 4973, 4974 — Additional Taxes on Qualified Plans & IRAs
 * (IRS Form 5329 Parts I, III, IV, VII, IX — Tax Year 2025)
 *
 * Strictly blind translation from:
 *   - formal/dafny/packets/IRC_072t_4973_RetirementPenalties.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Scope note: Models Form 5329 core parts I (§ 72(t)), III (§ 4973(b)),
 * IV (§ 4973(a) Roth IRA), VII (§ 4973(g) HSA), and IX (§ 4974 RMD shortfall).
 * Out-of-scope Form 5329 parts: Part II (ESA/QTP/ABLE distributions),
 * Part V (Coverdell ESA excess), Part VI (Archer MSA excess), Part VIII (ABLE excess).
 *
 * Zero floating-point arithmetic (`real`), zero `assume`, zero `{:verify false}`,
 * zero `expect`. All currency uses exact mathematical integers (`Dollars`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_072t_4973_RetirementPenalties {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // Statutory Constants (TY 2025)
  // =========================================================================

  const BPS_DENOM: BasisPoints := 10000

  // usc-26-2025::sec::s72::t-1
  const EARLY_DIST_RATE_BPS: BasisPoints := 1000          // 10%
  // irs-5329-face-2025::sec::face-part-i::b01; irs-5329-inst-2025::sec::line-4::b01
  const SIMPLE_EARLY_DIST_RATE_BPS: BasisPoints := 2500   // 25% (§ 72(t)(6))
  // usc-26-2025::sec::s4973::a-cont
  const EXCESS_CONTRIB_RATE_BPS: BasisPoints := 600       // 6%
  // usc-26-2025::sec::s4974::a
  const RMD_SHORTFALL_RATE_BPS: BasisPoints := 2500       // 25%
  // usc-26-2025::sec::s4974::e
  const RMD_CORRECTED_RATE_BPS: BasisPoints := 1000       // 10% (SECURE 2.0)

  // Key § 72(t)(2) exception caps verbatim in packet
  // irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b02 (code 05)
  const MEDICAL_AGI_FLOOR_BPS: BasisPoints := 750         // 7.5%
  // irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b02 (code 09)
  const FIRST_HOME_CAP_2025: Dollars := 10000
  // usc-26-2025::sec::s72::t-2-H-ii
  const BIRTH_ADOPTION_CAP_2025: Dollars := 5000
  // usc-26-2025::sec::s72::t-2-I-iii
  const EMERGENCY_EXPENSE_CAP_2025: Dollars := 1000
  // usc-26-2025::sec::s72::t-2-K-ii (2024 base; 2025 COLA omitted from packet)
  const DOMESTIC_ABUSE_BASE_CAP_2024: Dollars := 10000
  // usc-26-2025::sec::s72::t-2-K-ii
  const DOMESTIC_ABUSE_BALANCE_PCT_BPS: BasisPoints := 5000 // 50%
  // usc-26-2025::sec::s72::t-11-B
  const DISASTER_RECOVERY_CAP_2025: Dollars := 22000
  // usc-26-2025::sec::s72::t-2-G-iii (> 179 days == >= 180 days)
  const MIN_RESERVIST_DAYS: int := 180
  // usc-26-2025::sec::s72::t-2-A; usc-26-2025::sec::s72::t-10-A
  const STANDARD_SEPARATION_AGE: int := 55
  const PUBLIC_SAFETY_AGE: int := 50
  const PUBLIC_SAFETY_YEARS_SERVICE: int := 25

  // 2025 IRA contribution limits (per irs-5329-inst-2025::sec::line-10::b01)
  const IRA_LIMIT_UNDER_50_2025: Dollars := 7000
  const IRA_LIMIT_50_PLUS_2025: Dollars := 8000

  // =========================================================================
  // Conflict & Ambiguity Annotations (Single Source of Truth per CONFLICTS.md)
  // =========================================================================

  datatype PriorExcessCarryRule =
    | CarryUnconditionalPerStatute    // § 4973(b)(2): carry prior excess regardless of prior-year tax
    | CarryOnlyIfPriorTaxPosPerForm   // Form 5329 line 9 inst: carry only if prior Form 5329 line 17/25/49 > 0

  const ACTIVE_PRIOR_EXCESS_CARRY_RULE: RuleChoice<PriorExcessCarryRule> := RuleChoice(
    "5329-PRIOR-EXCESS-CARRY",
    CarryUnconditionalPerStatute,
    CarryOnlyIfPriorTaxPosPerForm,
    IrsSourceIds.USC_s4973__b_2,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_9__b01,
    "Literal § 4973(b)(2) carries forward 'the amount determined under this subsection for the preceding taxable year' without conditioning on prior-year tax > 0, whereas Form 5329 line 9 instructions state 'Enter the amount from line 16 of your 2024 Form 5329 only if the amount on line 17 of your 2024 Form 5329 is more than zero.' None of the 4 override tests clearly applies; statute governs by default."
  )

  const SIMPLE_IRA_2YR_OVERRIDE: RuleOverride := RuleOverride(
    "5329-SIMPLE-RATE-SOURCE",
    IrsSourceIds.USC_s72__t_1,
    IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01,
    "Early distribution from a SIMPLE IRA received within 2 years from first participation (Form 1099-R code S)",
    "§ 72(t)(1) specifies 10%, while § 72(t)(6) (reflected in 2025 Form 5329 Part I Caution and line 4 instructions) raises the rate to 25% for SIMPLE IRA distributions within the initial 2-year period."
  )

  function ModuleConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_PRIOR_EXCESS_CARRY_RULE.id,
        "IRC_072t_4973_RetirementPenalties",
        "choice",
        "CarryUnconditionalPerStatute",
        "CarryOnlyIfPriorTaxPosPerForm",
        ACTIVE_PRIOR_EXCESS_CARRY_RULE.chosenSource,
        ACTIVE_PRIOR_EXCESS_CARRY_RULE.rejectedSource,
        "Prior-year excess > 0 AND prior-year tax == 0 (e.g., year-end account value was $0)",
        ACTIVE_PRIOR_EXCESS_CARRY_RULE.reason
      ),
      RuleConflictRecord(
        SIMPLE_IRA_2YR_OVERRIDE.id,
        "IRC_072t_4973_RetirementPenalties",
        "partial_override",
        "25% SIMPLE IRA 2-year rate",
        "10% general § 72(t)(1) rate",
        SIMPLE_IRA_2YR_OVERRIDE.overrideSource,
        SIMPLE_IRA_2YR_OVERRIDE.baseSource,
        SIMPLE_IRA_2YR_OVERRIDE.whenDesc,
        SIMPLE_IRA_2YR_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    priorExcessCarryRule: PriorExcessCarryRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    priorExcessCarryRule := ACTIVE_PRIOR_EXCESS_CARRY_RULE.chosen
  )

  // =========================================================================
  // Typed Input Facts & Return Snapshot
  // =========================================================================

  datatype EarlyDistExceptions = EarlyDistExceptions(
    // § 72(t)(2)(A)(v) & (t)(10): separation from service at age 55+ (50+ or 25 yrs public safety)
    age55SeparationClaimed: Dollars,
    ageAtSeparation: int,
    isPublicSafetyOrFirefighter: bool,
    yearsOfService: int,
    // § 72(t)(2)(B): unreimbursed medical expenses exceeding 7.5% of AGI
    medicalClaimed: Dollars,
    unreimbursedMedical: Dollars,
    agi: Dollars,
    // § 72(t)(2)(F) & (t)(8)(B): qualified first-time homebuyer ($10,000 lifetime cap)
    firstHomeClaimed: Dollars,
    firstHomeQualifyingExpenses: Dollars,
    // § 72(t)(2)(G): qualified reservist active duty >= 180 days
    reservistClaimed: Dollars,
    reservistActiveDutyDays: int,
    // § 72(t)(2)(H): qualified birth or adoption ($5,000 cap)
    birthAdoptionClaimed: Dollars,
    // § 72(t)(2)(I): emergency personal expense (Min($1,000, Pos(vested - $1,000)))
    emergencyExpenseClaimed: Dollars,
    emergencyVestedBalance: Dollars,
    // § 72(t)(2)(K): domestic abuse victim (Min(inflationCap, 50% vested))
    domesticAbuseClaimed: Dollars,
    domesticAbuseVestedBalance: Dollars,
    domesticAbuseInflationCap: Dollars,
    // § 72(t)(2)(M) & (t)(11)(B): qualified disaster recovery ($22,000 cap)
    disasterRecoveryClaimed: Dollars,
    // Other uncapped § 72(t)(2) exceptions (death, disability, SEPP, QDRO, higher ed, IRS levy, etc.)
    otherUncappedExceptionsClaimed: Dollars
  )

  datatype EarlyDistFacts = EarlyDistFacts(
    earlyDistIncludible: Dollars,      // Line 1: early distributions includible in income
    exceptions: EarlyDistExceptions,   // Line 2: itemized § 72(t)(2) / (11) exception claims
    simpleIraWithin2Years: Dollars     // Portion of taxable Line 3 from SIMPLE IRA within 2 yrs (code S)
  )

  datatype ExcessAccountFacts = ExcessAccountFacts(
    priorYearExcess: Dollars,          // 2024 Form 5329 line 16 / 24 / 48
    priorYearTax: Dollars,             // 2024 Form 5329 line 17 / 25 / 49
    unusedContributionRoom: Dollars,   // Line 10 / 19 / 43 (max allowable minus actual contrib)
    distributionsOffset: Dollars,      // Line 11 / 20 / 44
    priorExcessReturned: Dollars,      // Line 12 (§ 408(d)(5)) — Traditional IRAs only
    currentYearExcess: Dollars,        // Line 15 / 23 / 47 (net of timely § 408(d)(4) / § 223(f)(3) return)
    yearEndValue: Dollars              // Dec 31, 2025 value (incl. 2025 contributions made in 2026)
  )

  datatype RmdFacts = RmdFacts(
    rmdRequiredTimelyCorrected: Dollars,     // Line 52a
    rmdDistributedTimelyCorrected: Dollars,  // Line 53a
    waiverApprovedTimelyCorrected: bool,     // Reasonable-cause waiver approved (10% bucket)
    rmdRequiredOther: Dollars,               // Line 52b
    rmdDistributedOther: Dollars,            // Line 53b
    waiverApprovedOther: bool                // Reasonable-cause waiver approved (25% bucket)
  )

  datatype Facts = Facts(
    partI: EarlyDistFacts,
    partIII_TradIra: ExcessAccountFacts,
    partIV_RothIra: ExcessAccountFacts,
    partVII_Hsa: ExcessAccountFacts,
    partIX_Rmd: RmdFacts
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I — Early Distributions (§ 72(t))
    line1_earlyDistIncludible: Dollars,
    line2_exceptionAmount: Dollars,
    line3_amountSubjectToTax: Dollars,
    line4_earlyDistTax: Dollars,

    // Part III — Excess Contributions to Traditional IRAs (§ 4973(a), (b))
    line9_tradPriorExcess: Dollars,
    line10_tradUnusedRoom: Dollars,
    line13_tradTotalOffset: Dollars,
    line14_tradPriorRemaining: Dollars,
    line15_tradCurrentExcess: Dollars,
    line16_tradTotalExcess: Dollars,
    line17_tradExcessTax: Dollars,

    // Part IV — Excess Contributions to Roth IRAs (§ 4973(a))
    line18_rothPriorExcess: Dollars,
    line19_rothUnusedRoom: Dollars,
    line21_rothTotalOffset: Dollars,
    line22_rothPriorRemaining: Dollars,
    line23_rothCurrentExcess: Dollars,
    line24_rothTotalExcess: Dollars,
    line25_rothExcessTax: Dollars,

    // Part VII — Excess Contributions to HSAs (§ 4973(a), (g))
    line42_hsaPriorExcess: Dollars,
    line43_hsaUnusedRoom: Dollars,
    line45_hsaTotalOffset: Dollars,
    line46_hsaPriorRemaining: Dollars,
    line47_hsaCurrentExcess: Dollars,
    line48_hsaTotalExcess: Dollars,
    line49_hsaExcessTax: Dollars,

    // Part IX — Excess Accumulation / RMD Shortfall (§ 4974)
    line54a_rmdTaxTimelyCorrected: Dollars,
    line54b_rmdTaxOther: Dollars,
    line55_totalRmdTax: Dollars,

    // Combined Additional Tax (Parts I, III, IV, VII, IX -> Schedule 2, line 8)
    totalAdditionalTax: Dollars
  )

  // =========================================================================
  // Part I — Clause-Atomic Functions (§ 72(t) Early Distributions)
  // =========================================================================

  // usc-26-2025::sec::s72::t-1; irs-5329-face-2025::sec::face-part-i::b01
  function Clause_72t_1_Line1_Includible(f: Facts): Dollars {
    Pos(f.partI.earlyDistIncludible)
  }

  // usc-26-2025::sec::s72::t-2; irs-5329-face-2025::sec::face-part-i::b01
  // Itemized § 72(t)(2) / (11) exceptions individually capped against statutory limits.
  function Clause_72t_2_AllowedItemizedExceptions(ex: EarlyDistExceptions): Dollars {
    (if Clause_72t_2A_Age55SeparationQualifies(ex.ageAtSeparation, ex.isPublicSafetyOrFirefighter, ex.yearsOfService)
     then Pos(ex.age55SeparationClaimed) else 0)
    + Min(Pos(ex.medicalClaimed), Clause_72t_2B_MedicalExceptionCap(ex.unreimbursedMedical, ex.agi))
    + Min(Pos(ex.firstHomeClaimed), Clause_72t_2F_FirstHomeExceptionCap(ex.firstHomeQualifyingExpenses))
    + (if Clause_72t_2G_ReservistQualifies(ex.reservistActiveDutyDays) then Pos(ex.reservistClaimed) else 0)
    + Clause_72t_2H_BirthAdoptionExceptionCap(ex.birthAdoptionClaimed)
    + Min(Pos(ex.emergencyExpenseClaimed), Clause_72t_2I_EmergencyExpenseExceptionCap(ex.emergencyVestedBalance))
    + Min(Pos(ex.domesticAbuseClaimed), Clause_72t_2K_DomesticAbuseExceptionCap(ex.domesticAbuseVestedBalance, ex.domesticAbuseInflationCap))
    + Clause_72t_11B_DisasterRecoveryCap(ex.disasterRecoveryClaimed)
    + Pos(ex.otherUncappedExceptionsClaimed)
  }

  // usc-26-2025::sec::s72::t-2; irs-5329-face-2025::sec::face-part-i::b01
  // Exception amount cannot exceed Line 1 distributions included in income.
  function Clause_72t_2_Line2_Exception(f: Facts): Dollars {
    Min(Clause_72t_1_Line1_Includible(f), Clause_72t_2_AllowedItemizedExceptions(f.partI.exceptions))
  }

  // irs-5329-face-2025::sec::face-part-i::b01
  function Clause_72t_1_Line3_TaxableEarlyDist(f: Facts): Dollars {
    Pos(Clause_72t_1_Line1_Includible(f) - Clause_72t_2_Line2_Exception(f))
  }

  // irs-5329-inst-2025::sec::line-4::b01 (§ 72(t)(6); SIMPLE_IRA_2YR_OVERRIDE)
  function Clause_72t_6_SimplePortion(f: Facts): Dollars {
    if |SIMPLE_IRA_2YR_OVERRIDE.id| > 0 then
      Min(Clause_72t_1_Line3_TaxableEarlyDist(f), Pos(f.partI.simpleIraWithin2Years))
    else
      0
  }

  // usc-26-2025::sec::s72::t-1
  function Clause_72t_1_StandardPortion(f: Facts): Dollars {
    Pos(Clause_72t_1_Line3_TaxableEarlyDist(f) - Clause_72t_6_SimplePortion(f))
  }

  // usc-26-2025::sec::s72::t-1
  function Clause_72t_1_StandardEarlyDistTax(f: Facts): Dollars {
    RoundRatio(Clause_72t_1_StandardPortion(f) * EARLY_DIST_RATE_BPS, BPS_DENOM)
  }

  // irs-5329-inst-2025::sec::line-4::b01 (§ 72(t)(6))
  function Clause_72t_6_SimpleEarlyDistTax(f: Facts): Dollars {
    RoundRatio(Clause_72t_6_SimplePortion(f) * SIMPLE_EARLY_DIST_RATE_BPS, BPS_DENOM)
  }

  // irs-5329-face-2025::sec::face-part-i::b01; irs-5329-inst-2025::sec::line-4::b01
  function Clause_72t_Line4_TotalEarlyDistTax(f: Facts): Dollars {
    Clause_72t_1_StandardEarlyDistTax(f) + Clause_72t_6_SimpleEarlyDistTax(f)
  }

  // --- Verbatim § 72(t)(2) Exception Cap Helpers (upstream exception verification) ---

  // usc-26-2025::sec::s72::t-2-A; usc-26-2025::sec::s72::t-10-A
  predicate Clause_72t_2A_Age55SeparationQualifies(
    ageAtSeparation: int,
    isPublicSafetyOrFirefighter: bool,
    yearsOfService: int
  ) {
    if isPublicSafetyOrFirefighter then
      ageAtSeparation >= PUBLIC_SAFETY_AGE || yearsOfService >= PUBLIC_SAFETY_YEARS_SERVICE
    else
      ageAtSeparation >= STANDARD_SEPARATION_AGE
  }

  // usc-26-2025::sec::s72::t-2-B; irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b02
  function Clause_72t_2B_MedicalExceptionCap(unreimbursedMedical: Dollars, agi: Dollars): Dollars {
    Pos(Pos(unreimbursedMedical) - RoundRatio(Pos(agi) * MEDICAL_AGI_FLOOR_BPS, BPS_DENOM))
  }

  // usc-26-2025::sec::s72::t-2-F; irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b02
  function Clause_72t_2F_FirstHomeExceptionCap(qualifyingExpenses: Dollars): Dollars {
    Min(Pos(qualifyingExpenses), FIRST_HOME_CAP_2025)
  }

  // usc-26-2025::sec::s72::t-2-G-iii (> 179 days == >= 180 days)
  predicate Clause_72t_2G_ReservistQualifies(activeDutyDays: int) {
    activeDutyDays >= MIN_RESERVIST_DAYS
  }

  // usc-26-2025::sec::s72::t-2-H-ii
  function Clause_72t_2H_BirthAdoptionExceptionCap(distributionAmt: Dollars): Dollars {
    Min(Pos(distributionAmt), BIRTH_ADOPTION_CAP_2025)
  }

  // usc-26-2025::sec::s72::t-2-I-iii
  function Clause_72t_2I_EmergencyExpenseExceptionCap(vestedBalance: Dollars): Dollars {
    Min(EMERGENCY_EXPENSE_CAP_2025, Pos(Pos(vestedBalance) - EMERGENCY_EXPENSE_CAP_2025))
  }

  // usc-26-2025::sec::s72::t-2-K-ii; usc-26-2025::sec::s72::t-2-K-vii
  // Note: 2025 COLA-adjusted limit is not in the blind packet; caller passes it explicitly.
  function Clause_72t_2K_DomesticAbuseExceptionCap(vestedBalance: Dollars, inflationAdjustedCap: Dollars): Dollars {
    Min(Pos(inflationAdjustedCap), RoundRatio(Pos(vestedBalance) * DOMESTIC_ABUSE_BALANCE_PCT_BPS, BPS_DENOM))
  }

  // usc-26-2025::sec::s72::t-11-B
  function Clause_72t_11B_DisasterRecoveryCap(distributionAmt: Dollars): Dollars {
    Min(Pos(distributionAmt), DISASTER_RECOVERY_CAP_2025)
  }

  // =========================================================================
  // Shared § 4973 Core Clauses (6% Excess Contribution Tax & Value Cap)
  // =========================================================================

  // usc-26-2025::sec::s4973::b-2 vs irs-5329-inst-2025::sec::line-9::b01
  function Clause_4973_PriorExcessCarryover(acct: ExcessAccountFacts, p: Policy): Dollars {
    match p.priorExcessCarryRule
    case CarryUnconditionalPerStatute =>
      Pos(acct.priorYearExcess)
    case CarryOnlyIfPriorTaxPosPerForm =>
      if acct.priorYearTax > 0 then Pos(acct.priorYearExcess) else 0
  }

  // irs-5329-face-2025::sec::face-part-iii::b01 (line 9: "If zero, go to line 15")
  function Clause_4973_UnusedRoomIfCarry(acct: ExcessAccountFacts, p: Policy): Dollars {
    if Clause_4973_PriorExcessCarryover(acct, p) > 0 then
      Pos(acct.unusedContributionRoom)
    else
      0
  }

  // usc-26-2025::sec::s4973::b-2; usc-26-2025::sec::s4973::g
  function Clause_4973_PriorRemaining(priorCarry: Dollars, totalOffset: Dollars): Dollars {
    Pos(Pos(priorCarry) - Pos(totalOffset))
  }

  // usc-26-2025::sec::s4973::b; usc-26-2025::sec::s4973::g
  function Clause_4973_TotalExcess(priorRemaining: Dollars, currentExcess: Dollars): Dollars {
    Pos(priorRemaining) + Pos(currentExcess)
  }

  // usc-26-2025::sec::s4973::a-cont
  function Clause_4973a_TaxableBase(totalExcess: Dollars, yearEndValue: Dollars): Dollars {
    Min(Pos(totalExcess), Pos(yearEndValue))
  }

  // usc-26-2025::sec::s4973::a-cont
  function Clause_4973a_UncappedTax(totalExcess: Dollars): Dollars {
    RoundRatio(Pos(totalExcess) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM)
  }

  // usc-26-2025::sec::s4973::a-cont ("shall not exceed 6 percent of the value of the account")
  function Clause_4973a_ValueCap(yearEndValue: Dollars): Dollars {
    RoundRatio(Pos(yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM)
  }

  // usc-26-2025::sec::s4973::a-cont; irs-5329-face-2025::sec::face-part-iii/iv/vii::b01
  function Clause_4973a_ExcessTax(totalExcess: Dollars, yearEndValue: Dollars): Dollars {
    var base := Clause_4973a_TaxableBase(totalExcess, yearEndValue);
    Min(Clause_4973a_UncappedTax(base), Clause_4973a_ValueCap(yearEndValue))
  }

  // =========================================================================
  // Part III — Traditional IRAs (IRC § 4973(a), (b); Form 5329 Lines 9–17)
  // =========================================================================

  // usc-26-2025::sec::s4973::b-2; irs-5329-face-2025::sec::face-part-iii::b01
  function Clause_4973b_Line9_TradPriorExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorExcessCarryover(f.partIII_TradIra, p)
  }

  // usc-26-2025::sec::s4973::b-2; irs-5329-inst-2025::sec::line-10::b01
  function Clause_4973b_Line10_TradUnusedRoom(f: Facts, p: Policy): Dollars {
    Clause_4973_UnusedRoomIfCarry(f.partIII_TradIra, p)
  }

  // usc-26-2025::sec::s4973::b-2 (lines 10 + 11 + 12)
  function Clause_4973b_Line13_TradTotalOffset(f: Facts, p: Policy): Dollars {
    Clause_4973b_Line10_TradUnusedRoom(f, p)
      + Pos(f.partIII_TradIra.distributionsOffset)
      + Pos(f.partIII_TradIra.priorExcessReturned)
  }

  // irs-5329-face-2025::sec::face-part-iii::b01 (line 14)
  function Clause_4973b_Line14_TradPriorRemaining(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorRemaining(Clause_4973b_Line9_TradPriorExcess(f, p), Clause_4973b_Line13_TradTotalOffset(f, p))
  }

  // usc-26-2025::sec::s4973::b-1; irs-5329-face-2025::sec::face-part-iii::b01 (line 15)
  function Clause_4973b_Line15_TradCurrentExcess(f: Facts): Dollars {
    Pos(f.partIII_TradIra.currentYearExcess)
  }

  // usc-26-2025::sec::s4973::b; irs-5329-face-2025::sec::face-part-iii::b01 (line 16)
  function Clause_4973b_Line16_TradTotalExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_TotalExcess(Clause_4973b_Line14_TradPriorRemaining(f, p), Clause_4973b_Line15_TradCurrentExcess(f))
  }

  // usc-26-2025::sec::s4973::a-cont; irs-5329-face-2025::sec::face-part-iii::b01 (line 17)
  function Clause_4973b_Line17_TradExcessTax(f: Facts, p: Policy): Dollars {
    Clause_4973a_ExcessTax(Clause_4973b_Line16_TradTotalExcess(f, p), f.partIII_TradIra.yearEndValue)
  }

  // =========================================================================
  // Part IV — Roth IRAs (IRC § 4973(a); Form 5329 Lines 18–25)
  // =========================================================================

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 18)
  function Clause_4973f_Line18_RothPriorExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorExcessCarryover(f.partIV_RothIra, p)
  }

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 19)
  function Clause_4973f_Line19_RothUnusedRoom(f: Facts, p: Policy): Dollars {
    Clause_4973_UnusedRoomIfCarry(f.partIV_RothIra, p)
  }

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 21 = line 19 + line 20)
  function Clause_4973f_Line21_RothTotalOffset(f: Facts, p: Policy): Dollars {
    Clause_4973f_Line19_RothUnusedRoom(f, p) + Pos(f.partIV_RothIra.distributionsOffset)
  }

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 22)
  function Clause_4973f_Line22_RothPriorRemaining(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorRemaining(Clause_4973f_Line18_RothPriorExcess(f, p), Clause_4973f_Line21_RothTotalOffset(f, p))
  }

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 23)
  function Clause_4973f_Line23_RothCurrentExcess(f: Facts): Dollars {
    Pos(f.partIV_RothIra.currentYearExcess)
  }

  // irs-5329-face-2025::sec::face-part-iv::b01 (line 24)
  function Clause_4973f_Line24_RothTotalExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_TotalExcess(Clause_4973f_Line22_RothPriorRemaining(f, p), Clause_4973f_Line23_RothCurrentExcess(f))
  }

  // usc-26-2025::sec::s4973::a-cont; irs-5329-face-2025::sec::face-part-iv::b01 (line 25)
  function Clause_4973f_Line25_RothExcessTax(f: Facts, p: Policy): Dollars {
    Clause_4973a_ExcessTax(Clause_4973f_Line24_RothTotalExcess(f, p), f.partIV_RothIra.yearEndValue)
  }

  // =========================================================================
  // Part VII — HSAs (IRC § 4973(a), (g); Form 5329 Lines 42–49)
  // =========================================================================

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 42)
  function Clause_4973g_Line42_HsaPriorExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorExcessCarryover(f.partVII_Hsa, p)
  }

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 43)
  function Clause_4973g_Line43_HsaUnusedRoom(f: Facts, p: Policy): Dollars {
    Clause_4973_UnusedRoomIfCarry(f.partVII_Hsa, p)
  }

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 45 = line 43 + line 44)
  function Clause_4973g_Line45_HsaTotalOffset(f: Facts, p: Policy): Dollars {
    Clause_4973g_Line43_HsaUnusedRoom(f, p) + Pos(f.partVII_Hsa.distributionsOffset)
  }

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 46)
  function Clause_4973g_Line46_HsaPriorRemaining(f: Facts, p: Policy): Dollars {
    Clause_4973_PriorRemaining(Clause_4973g_Line42_HsaPriorExcess(f, p), Clause_4973g_Line45_HsaTotalOffset(f, p))
  }

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 47)
  function Clause_4973g_Line47_HsaCurrentExcess(f: Facts): Dollars {
    Pos(f.partVII_Hsa.currentYearExcess)
  }

  // usc-26-2025::sec::s4973::g; irs-5329-face-2025::sec::face-part-vii::b01 (line 48)
  function Clause_4973g_Line48_HsaTotalExcess(f: Facts, p: Policy): Dollars {
    Clause_4973_TotalExcess(Clause_4973g_Line46_HsaPriorRemaining(f, p), Clause_4973g_Line47_HsaCurrentExcess(f))
  }

  // usc-26-2025::sec::s4973::a-cont; irs-5329-face-2025::sec::face-part-vii::b01 (line 49)
  function Clause_4973g_Line49_HsaExcessTax(f: Facts, p: Policy): Dollars {
    Clause_4973a_ExcessTax(Clause_4973g_Line48_HsaTotalExcess(f, p), f.partVII_Hsa.yearEndValue)
  }

  // =========================================================================
  // Part IX — RMD Shortfall / Excess Accumulation (IRC § 4974; Lines 52a–55)
  // =========================================================================

  // usc-26-2025::sec::s4974::e; irs-5329-face-2025::sec::face-part-ix::b01 (52a - 53a)
  function Clause_4974e_ShortfallTimelyCorrected(f: Facts): Dollars {
    Pos(Pos(f.partIX_Rmd.rmdRequiredTimelyCorrected) - Pos(f.partIX_Rmd.rmdDistributedTimelyCorrected))
  }

  // usc-26-2025::sec::s4974::a; irs-5329-face-2025::sec::face-part-ix::b01 (52b - 53b)
  function Clause_4974a_ShortfallOther(f: Facts): Dollars {
    Pos(Pos(f.partIX_Rmd.rmdRequiredOther) - Pos(f.partIX_Rmd.rmdDistributedOther))
  }

  // usc-26-2025::sec::s4974::e; irs-5329-inst-2025::sec::who-must-file::b02 (waiver)
  function Clause_4974e_Line54a_TimelyCorrectedTax(f: Facts): Dollars {
    if f.partIX_Rmd.waiverApprovedTimelyCorrected then
      0
    else
      RoundRatio(Clause_4974e_ShortfallTimelyCorrected(f) * RMD_CORRECTED_RATE_BPS, BPS_DENOM)
  }

  // usc-26-2025::sec::s4974::a; irs-5329-inst-2025::sec::who-must-file::b02 (waiver)
  function Clause_4974a_Line54b_OtherTax(f: Facts): Dollars {
    if f.partIX_Rmd.waiverApprovedOther then
      0
    else
      RoundRatio(Clause_4974a_ShortfallOther(f) * RMD_SHORTFALL_RATE_BPS, BPS_DENOM)
  }

  // irs-5329-face-2025::sec::face-part-ix::b01 (line 55)
  function Clause_4974_Line55_TotalRmdTax(f: Facts): Dollars {
    Clause_4974e_Line54a_TimelyCorrectedTax(f) + Clause_4974a_Line54b_OtherTax(f)
  }

  // =========================================================================
  // Combined Form 5329 Core Additional Tax (-> Schedule 2, line 8)
  // =========================================================================

  function Clause_5329_TotalAdditionalTax(f: Facts, p: Policy): Dollars {
    Clause_72t_Line4_TotalEarlyDistTax(f)
      + Clause_4973b_Line17_TradExcessTax(f, p)
      + Clause_4973f_Line25_RothExcessTax(f, p)
      + Clause_4973g_Line49_HsaExcessTax(f, p)
      + Clause_4974_Line55_TotalRmdTax(f)
  }

  // =========================================================================
  // Declarative Return Specification & Sound Runtime Checker
  // =========================================================================

  predicate ReturnObeys_IRC_072t_4973(f: Facts, p: Policy, r: ReturnSnapshot) {
    // Part I
    && r.line1_earlyDistIncludible == Clause_72t_1_Line1_Includible(f)
    && r.line2_exceptionAmount == Clause_72t_2_Line2_Exception(f)
    && r.line3_amountSubjectToTax == Clause_72t_1_Line3_TaxableEarlyDist(f)
    && r.line4_earlyDistTax == Clause_72t_Line4_TotalEarlyDistTax(f)
    // Part III
    && r.line9_tradPriorExcess == Clause_4973b_Line9_TradPriorExcess(f, p)
    && r.line10_tradUnusedRoom == Clause_4973b_Line10_TradUnusedRoom(f, p)
    && r.line13_tradTotalOffset == Clause_4973b_Line13_TradTotalOffset(f, p)
    && r.line14_tradPriorRemaining == Clause_4973b_Line14_TradPriorRemaining(f, p)
    && r.line15_tradCurrentExcess == Clause_4973b_Line15_TradCurrentExcess(f)
    && r.line16_tradTotalExcess == Clause_4973b_Line16_TradTotalExcess(f, p)
    && r.line17_tradExcessTax == Clause_4973b_Line17_TradExcessTax(f, p)
    // Part IV
    && r.line18_rothPriorExcess == Clause_4973f_Line18_RothPriorExcess(f, p)
    && r.line19_rothUnusedRoom == Clause_4973f_Line19_RothUnusedRoom(f, p)
    && r.line21_rothTotalOffset == Clause_4973f_Line21_RothTotalOffset(f, p)
    && r.line22_rothPriorRemaining == Clause_4973f_Line22_RothPriorRemaining(f, p)
    && r.line23_rothCurrentExcess == Clause_4973f_Line23_RothCurrentExcess(f)
    && r.line24_rothTotalExcess == Clause_4973f_Line24_RothTotalExcess(f, p)
    && r.line25_rothExcessTax == Clause_4973f_Line25_RothExcessTax(f, p)
    // Part VII
    && r.line42_hsaPriorExcess == Clause_4973g_Line42_HsaPriorExcess(f, p)
    && r.line43_hsaUnusedRoom == Clause_4973g_Line43_HsaUnusedRoom(f, p)
    && r.line45_hsaTotalOffset == Clause_4973g_Line45_HsaTotalOffset(f, p)
    && r.line46_hsaPriorRemaining == Clause_4973g_Line46_HsaPriorRemaining(f, p)
    && r.line47_hsaCurrentExcess == Clause_4973g_Line47_HsaCurrentExcess(f)
    && r.line48_hsaTotalExcess == Clause_4973g_Line48_HsaTotalExcess(f, p)
    && r.line49_hsaExcessTax == Clause_4973g_Line49_HsaExcessTax(f, p)
    // Part IX
    && r.line54a_rmdTaxTimelyCorrected == Clause_4974e_Line54a_TimelyCorrectedTax(f)
    && r.line54b_rmdTaxOther == Clause_4974a_Line54b_OtherTax(f)
    && r.line55_totalRmdTax == Clause_4974_Line55_TotalRmdTax(f)
    // Total
    && r.totalAdditionalTax == Clause_5329_TotalAdditionalTax(f, p)
  }

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_IRC_072t_4973(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_072t_4973(f, p, r)| == 0 ==> ReturnObeys_IRC_072t_4973(f, p, r)
    ensures ReturnObeys_IRC_072t_4973(f, p, r) ==> |Check_IRC_072t_4973(f, p, r)| == 0
  {
    // Part I
    CheckEq("IRC 72(t)(1)", "line1_earlyDistIncludible", "Early distributions includible in income mismatch", Clause_72t_1_Line1_Includible(f), r.line1_earlyDistIncludible)
    + CheckEq("IRC 72(t)(2)", "line2_exceptionAmount", "Early distribution exception amount mismatch", Clause_72t_2_Line2_Exception(f), r.line2_exceptionAmount)
    + CheckEq("IRC 72(t)(1)", "line3_amountSubjectToTax", "Amount subject to early distribution tax mismatch", Clause_72t_1_Line3_TaxableEarlyDist(f), r.line3_amountSubjectToTax)
    + CheckEq("IRC 72(t)(1)/(6)", "line4_earlyDistTax", "Additional tax on early distributions (10% / 25% SIMPLE) mismatch", Clause_72t_Line4_TotalEarlyDistTax(f), r.line4_earlyDistTax)
    // Part III
    + CheckEq("IRC 4973(b)(2)", "line9_tradPriorExcess", "Traditional IRA prior-year excess carryover mismatch", Clause_4973b_Line9_TradPriorExcess(f, p), r.line9_tradPriorExcess)
    + CheckEq("IRC 4973(b)(2)(C)", "line10_tradUnusedRoom", "Traditional IRA unused contribution room mismatch", Clause_4973b_Line10_TradUnusedRoom(f, p), r.line10_tradUnusedRoom)
    + CheckEq("IRC 4973(b)(2)", "line13_tradTotalOffset", "Traditional IRA total offset (lines 10+11+12) mismatch", Clause_4973b_Line13_TradTotalOffset(f, p), r.line13_tradTotalOffset)
    + CheckEq("IRC 4973(b)(2)", "line14_tradPriorRemaining", "Traditional IRA remaining prior-year excess mismatch", Clause_4973b_Line14_TradPriorRemaining(f, p), r.line14_tradPriorRemaining)
    + CheckEq("IRC 4973(b)(1)", "line15_tradCurrentExcess", "Traditional IRA current-year excess mismatch", Clause_4973b_Line15_TradCurrentExcess(f), r.line15_tradCurrentExcess)
    + CheckEq("IRC 4973(b)", "line16_tradTotalExcess", "Traditional IRA total excess mismatch", Clause_4973b_Line16_TradTotalExcess(f, p), r.line16_tradTotalExcess)
    + CheckEq("IRC 4973(a)", "line17_tradExcessTax", "Traditional IRA 6% excess contribution tax (capped at 6% value) mismatch", Clause_4973b_Line17_TradExcessTax(f, p), r.line17_tradExcessTax)
    // Part IV
    + CheckEq("IRC 4973(a)", "line18_rothPriorExcess", "Roth IRA prior-year excess carryover mismatch", Clause_4973f_Line18_RothPriorExcess(f, p), r.line18_rothPriorExcess)
    + CheckEq("IRC 4973(a)", "line19_rothUnusedRoom", "Roth IRA unused contribution room mismatch", Clause_4973f_Line19_RothUnusedRoom(f, p), r.line19_rothUnusedRoom)
    + CheckEq("IRC 4973(a)", "line21_rothTotalOffset", "Roth IRA total offset (lines 19+20) mismatch", Clause_4973f_Line21_RothTotalOffset(f, p), r.line21_rothTotalOffset)
    + CheckEq("IRC 4973(a)", "line22_rothPriorRemaining", "Roth IRA remaining prior-year excess mismatch", Clause_4973f_Line22_RothPriorRemaining(f, p), r.line22_rothPriorRemaining)
    + CheckEq("IRC 4973(a)", "line23_rothCurrentExcess", "Roth IRA current-year excess mismatch", Clause_4973f_Line23_RothCurrentExcess(f), r.line23_rothCurrentExcess)
    + CheckEq("IRC 4973(a)", "line24_rothTotalExcess", "Roth IRA total excess mismatch", Clause_4973f_Line24_RothTotalExcess(f, p), r.line24_rothTotalExcess)
    + CheckEq("IRC 4973(a)", "line25_rothExcessTax", "Roth IRA 6% excess contribution tax (capped at 6% value) mismatch", Clause_4973f_Line25_RothExcessTax(f, p), r.line25_rothExcessTax)
    // Part VII
    + CheckEq("IRC 4973(g)", "line42_hsaPriorExcess", "HSA prior-year excess carryover mismatch", Clause_4973g_Line42_HsaPriorExcess(f, p), r.line42_hsaPriorExcess)
    + CheckEq("IRC 4973(g)(2)(B)", "line43_hsaUnusedRoom", "HSA unused contribution room mismatch", Clause_4973g_Line43_HsaUnusedRoom(f, p), r.line43_hsaUnusedRoom)
    + CheckEq("IRC 4973(g)(2)", "line45_hsaTotalOffset", "HSA total offset (lines 43+44) mismatch", Clause_4973g_Line45_HsaTotalOffset(f, p), r.line45_hsaTotalOffset)
    + CheckEq("IRC 4973(g)(2)", "line46_hsaPriorRemaining", "HSA remaining prior-year excess mismatch", Clause_4973g_Line46_HsaPriorRemaining(f, p), r.line46_hsaPriorRemaining)
    + CheckEq("IRC 4973(g)(1)", "line47_hsaCurrentExcess", "HSA current-year excess mismatch", Clause_4973g_Line47_HsaCurrentExcess(f), r.line47_hsaCurrentExcess)
    + CheckEq("IRC 4973(g)", "line48_hsaTotalExcess", "HSA total excess mismatch", Clause_4973g_Line48_HsaTotalExcess(f, p), r.line48_hsaTotalExcess)
    + CheckEq("IRC 4973(a)/(g)", "line49_hsaExcessTax", "HSA 6% excess contribution tax (capped at 6% value) mismatch", Clause_4973g_Line49_HsaExcessTax(f, p), r.line49_hsaExcessTax)
    // Part IX
    + CheckEq("IRC 4974(e)", "line54a_rmdTaxTimelyCorrected", "Timely-corrected RMD shortfall tax (10%) mismatch", Clause_4974e_Line54a_TimelyCorrectedTax(f), r.line54a_rmdTaxTimelyCorrected)
    + CheckEq("IRC 4974(a)", "line54b_rmdTaxOther", "Other RMD shortfall tax (25%) mismatch", Clause_4974a_Line54b_OtherTax(f), r.line54b_rmdTaxOther)
    + CheckEq("IRC 4974", "line55_totalRmdTax", "Total RMD excess accumulation tax mismatch", Clause_4974_Line55_TotalRmdTax(f), r.line55_totalRmdTax)
    // Total
    + CheckEq("Form 5329", "totalAdditionalTax", "Combined Form 5329 additional tax (Parts I, III, IV, VII, IX) mismatch", Clause_5329_TotalAdditionalTax(f, p), r.totalAdditionalTax)
  }

  function Check_IRC_072t_4973_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_072t_4973_Default(f, r)| == 0 <==> ReturnObeys_IRC_072t_4973(f, DEFAULT_POLICY, r)
  {
    Check_IRC_072t_4973(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // 1. Excess contribution tax is always capped at 6% of year-end account value,
  //    and Form 5329's "6% of smaller" equals § 4973(a)'s "smaller of 6% excess or 6% value".
  lemma Lemma_ExcessTaxCappedAtSixPercentOfValue(totalExcess: Dollars, yearEndValue: Dollars)
    ensures Clause_4973a_ExcessTax(totalExcess, yearEndValue) <= Clause_4973a_ValueCap(yearEndValue)
    ensures Clause_4973a_ExcessTax(totalExcess, yearEndValue) <= Clause_4973a_UncappedTax(totalExcess)
    ensures Clause_4973a_ExcessTax(totalExcess, yearEndValue)
              == Min(Clause_4973a_UncappedTax(totalExcess), Clause_4973a_ValueCap(yearEndValue))
  {
    var e := Pos(totalExcess);
    var v := Pos(yearEndValue);
    if e <= v {
      RoundRatioMonotone(e * EXCESS_CONTRIB_RATE_BPS, v * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    } else {
      RoundRatioMonotone(v * EXCESS_CONTRIB_RATE_BPS, e * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    }
  }

  // 2. If year-end account value is $0 (or negative), the § 4973 excess contribution tax is $0.
  lemma Lemma_ZeroYearEndValueMeansZeroExcessTax(totalExcess: Dollars, yearEndValue: Dollars)
    requires yearEndValue <= 0
    ensures Clause_4973a_ExcessTax(totalExcess, yearEndValue) == 0
  {}

  // 3. SECURE 2.0 timely correction (§ 4974(e)) reduces RMD shortfall tax from 25% to 10%
  //    (weakly for all shortfalls >= 0, strictly for all shortfalls >= 6).
  lemma Lemma_RmdTimelyCorrectionReducesTax(shortfall: Dollars)
    requires shortfall >= 0
    ensures RoundRatio(shortfall * RMD_CORRECTED_RATE_BPS, BPS_DENOM)
              <= RoundRatio(shortfall * RMD_SHORTFALL_RATE_BPS, BPS_DENOM)
    ensures shortfall >= 6 ==>
              RoundRatio(shortfall * RMD_CORRECTED_RATE_BPS, BPS_DENOM)
                < RoundRatio(shortfall * RMD_SHORTFALL_RATE_BPS, BPS_DENOM)
  {
    RoundRatioMonotone(shortfall * RMD_CORRECTED_RATE_BPS, shortfall * RMD_SHORTFALL_RATE_BPS, BPS_DENOM);
    if shortfall == 6 {
      assert RoundRatio(6 * RMD_CORRECTED_RATE_BPS, BPS_DENOM) == 1;
      assert RoundRatio(6 * RMD_SHORTFALL_RATE_BPS, BPS_DENOM) == 2;
    } else if shortfall >= 7 {
      var a := 2 * (shortfall * RMD_CORRECTED_RATE_BPS) + BPS_DENOM;
      var b := 2 * (shortfall * RMD_SHORTFALL_RATE_BPS) + BPS_DENOM;
      var k := 2 * BPS_DENOM;
      assert b - a >= k;
    }
  }

  // 4. Approved reasonable-cause waivers eliminate § 4974 RMD shortfall tax completely.
  lemma Lemma_RmdWaiverZeroesTax(f: Facts)
    requires f.partIX_Rmd.waiverApprovedTimelyCorrected && f.partIX_Rmd.waiverApprovedOther
    ensures Clause_4974_Line55_TotalRmdTax(f) == 0
  {}

  // 5. All Form 5329 core penalty taxes and total additional tax are unconditionally non-negative.
  lemma Lemma_AllPenaltiesNonNeg(f: Facts, p: Policy)
    ensures Clause_72t_Line4_TotalEarlyDistTax(f) >= 0
    ensures Clause_4973b_Line17_TradExcessTax(f, p) >= 0
    ensures Clause_4973f_Line25_RothExcessTax(f, p) >= 0
    ensures Clause_4973g_Line49_HsaExcessTax(f, p) >= 0
    ensures Clause_4974e_Line54a_TimelyCorrectedTax(f) >= 0
    ensures Clause_4974a_Line54b_OtherTax(f) >= 0
    ensures Clause_4974_Line55_TotalRmdTax(f) >= 0
    ensures Clause_5329_TotalAdditionalTax(f, p) >= 0
  {
    RoundRatioNonNeg(Clause_72t_1_StandardPortion(f) * EARLY_DIST_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_72t_6_SimplePortion(f) * SIMPLE_EARLY_DIST_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_4973a_TaxableBase(Clause_4973b_Line16_TradTotalExcess(f, p), f.partIII_TradIra.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Pos(f.partIII_TradIra.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_4973a_TaxableBase(Clause_4973f_Line24_RothTotalExcess(f, p), f.partIV_RothIra.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Pos(f.partIV_RothIra.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_4973a_TaxableBase(Clause_4973g_Line48_HsaTotalExcess(f, p), f.partVII_Hsa.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Pos(f.partVII_Hsa.yearEndValue) * EXCESS_CONTRIB_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_4974e_ShortfallTimelyCorrected(f) * RMD_CORRECTED_RATE_BPS, BPS_DENOM);
    RoundRatioNonNeg(Clause_4974a_ShortfallOther(f) * RMD_SHORTFALL_RATE_BPS, BPS_DENOM);
  }

  // 6. Uniqueness (zero loophole): any two compliant ReturnSnapshots for the same facts & policy are identical.
  lemma Lemma_ReturnUniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_072t_4973(f, p, r1)
    requires ReturnObeys_IRC_072t_4973(f, p, r2)
    ensures r1 == r2
  {}

  // 7. Partial-conflict divergence witness & boundary agreement for 5329-PRIOR-EXCESS-CARRY
  //    (per CONFLICTS.md Section 2).
  lemma Lemma_PriorExcessCarryDivergesWhenPriorTaxZero()
    ensures
      var acct := ExcessAccountFacts(1000, 0, 0, 0, 0, 0, 10000);
      var statPol := Policy(CarryUnconditionalPerStatute);
      var formPol := Policy(CarryOnlyIfPriorTaxPosPerForm);
      var statCarry := Clause_4973_PriorExcessCarryover(acct, statPol);
      var formCarry := Clause_4973_PriorExcessCarryover(acct, formPol);
      statCarry == 1000 && formCarry == 0
      && Clause_4973a_ExcessTax(statCarry, acct.yearEndValue) == 60
      && Clause_4973a_ExcessTax(formCarry, acct.yearEndValue) == 0
      && statCarry != formCarry
  {}

  lemma Lemma_PriorExcessCarryAgreesOutsideConflictZone(acct: ExcessAccountFacts)
    requires acct.priorYearTax > 0 || acct.priorYearExcess <= 0
    ensures Clause_4973_PriorExcessCarryover(acct, Policy(CarryUnconditionalPerStatute))
              == Clause_4973_PriorExcessCarryover(acct, Policy(CarryOnlyIfPriorTaxPosPerForm))
  {}

  // 8. SIMPLE IRA 2-year rate (25%) is always >= standard rate (10%), strictly greater for amounts >= 7.
  lemma Lemma_SimpleIraRateExceedsStandard(amount: Dollars)
    requires amount >= 0
    ensures RoundRatio(amount * SIMPLE_EARLY_DIST_RATE_BPS, BPS_DENOM)
              >= RoundRatio(amount * EARLY_DIST_RATE_BPS, BPS_DENOM)
    ensures amount >= 7 ==>
              RoundRatio(amount * SIMPLE_EARLY_DIST_RATE_BPS, BPS_DENOM)
                > RoundRatio(amount * EARLY_DIST_RATE_BPS, BPS_DENOM)
  {
    RoundRatioMonotone(amount * EARLY_DIST_RATE_BPS, amount * SIMPLE_EARLY_DIST_RATE_BPS, BPS_DENOM);
    if amount >= 7 {
      var a := 2 * (amount * EARLY_DIST_RATE_BPS) + BPS_DENOM;
      var b := 2 * (amount * SIMPLE_EARLY_DIST_RATE_BPS) + BPS_DENOM;
      var k := 2 * BPS_DENOM;
      assert b - a >= k;
    }
  }

  // 9. Emergency personal expense exception (§ 72(t)(2)(I)(iii)) is $0 when vested balance <= $1,000.
  lemma Lemma_EmergencyExpenseZeroBelowThreshold(vestedBalance: Dollars)
    requires vestedBalance <= EMERGENCY_EXPENSE_CAP_2025
    ensures Clause_72t_2I_EmergencyExpenseExceptionCap(vestedBalance) == 0
  {}

  // =========================================================================
  // Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_72t_1_Line1_Includible", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_72t_2_AllowedItemizedExceptions", [IrsSourceIds.USC_s72__t_2]),
      ClauseCitation("Clause_72t_2_Line2_Exception", [IrsSourceIds.USC_s72__t_2, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_72t_1_Line3_TaxableEarlyDist", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_72t_6_SimplePortion", [IrsSourceIds.USC_s72__t_6_A, IrsSourceIds.USC_s72__t_6_cont, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_4__b01]),
      ClauseCitation("Clause_72t_1_StandardPortion", [IrsSourceIds.USC_s72__t_1]),
      ClauseCitation("Clause_72t_1_StandardEarlyDistTax", [IrsSourceIds.USC_s72__t_1]),
      ClauseCitation("Clause_72t_6_SimpleEarlyDistTax", [IrsSourceIds.USC_s72__t_6_A, IrsSourceIds.USC_s72__t_6_cont, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_4__b01]),
      ClauseCitation("Clause_72t_Line4_TotalEarlyDistTax", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_4__b01]),
      ClauseCitation("Clause_72t_2A_Age55SeparationQualifies", [IrsSourceIds.USC_s72__t_2_A, IrsSourceIds.USC_s72__t_10_A]),
      ClauseCitation("Clause_72t_2B_MedicalExceptionCap", [IrsSourceIds.USC_s72__t_2_B, IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b02]),
      ClauseCitation("Clause_72t_2F_FirstHomeExceptionCap", [IrsSourceIds.USC_s72__t_2_F, IrsSourceIds.USC_s72__t_8_B, IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b02]),
      ClauseCitation("Clause_72t_2G_ReservistQualifies", [IrsSourceIds.USC_s72__t_2_G_i, IrsSourceIds.USC_s72__t_2_G_iii]),
      ClauseCitation("Clause_72t_2H_BirthAdoptionExceptionCap", [IrsSourceIds.USC_s72__t_2_H_i, IrsSourceIds.USC_s72__t_2_H_ii]),
      ClauseCitation("Clause_72t_2I_EmergencyExpenseExceptionCap", [IrsSourceIds.USC_s72__t_2_I_i, IrsSourceIds.USC_s72__t_2_I_iii]),
      ClauseCitation("Clause_72t_2K_DomesticAbuseExceptionCap", [IrsSourceIds.USC_s72__t_2_K_i, IrsSourceIds.USC_s72__t_2_K_ii, IrsSourceIds.USC_s72__t_2_K_vii]),
      ClauseCitation("Clause_72t_11B_DisasterRecoveryCap", [IrsSourceIds.USC_s72__t_2_M, IrsSourceIds.USC_s72__t_11_B]),
      ClauseCitation("Clause_4973_PriorExcessCarryover", [IrsSourceIds.USC_s4973__b_2, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_9__b01]),
      ClauseCitation("Clause_4973_UnusedRoomIfCarry", [IrsSourceIds.USC_s4973__b_2, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973_PriorRemaining", [IrsSourceIds.USC_s4973__b_2, IrsSourceIds.USC_s4973__g]),
      ClauseCitation("Clause_4973_TotalExcess", [IrsSourceIds.USC_s4973__b, IrsSourceIds.USC_s4973__g]),
      ClauseCitation("Clause_4973a_TaxableBase", [IrsSourceIds.USC_s4973__a, IrsSourceIds.USC_s4973__a_1, IrsSourceIds.USC_s4973__a_5, IrsSourceIds.USC_s4973__a_cont]),
      ClauseCitation("Clause_4973a_UncappedTax", [IrsSourceIds.USC_s4973__a_cont]),
      ClauseCitation("Clause_4973a_ValueCap", [IrsSourceIds.USC_s4973__a_cont]),
      ClauseCitation("Clause_4973a_ExcessTax", [IrsSourceIds.USC_s4973__a_cont]),
      ClauseCitation("Clause_4973b_Line9_TradPriorExcess", [IrsSourceIds.USC_s4973__b_2, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973b_Line10_TradUnusedRoom", [IrsSourceIds.USC_s4973__b_2, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01]),
      ClauseCitation("Clause_4973b_Line13_TradTotalOffset", [IrsSourceIds.USC_s4973__b_2]),
      ClauseCitation("Clause_4973b_Line14_TradPriorRemaining", [IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973b_Line15_TradCurrentExcess", [IrsSourceIds.USC_s4973__b_1, IrsSourceIds.USC_s4973__b_cont, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973b_Line16_TradTotalExcess", [IrsSourceIds.USC_s4973__b, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973b_Line17_TradExcessTax", [IrsSourceIds.USC_s4973__a_cont, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_4973f_Line18_RothPriorExcess", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line19_RothUnusedRoom", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line21_RothTotalOffset", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line22_RothPriorRemaining", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line23_RothCurrentExcess", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line24_RothTotalExcess", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973f_Line25_RothExcessTax", [IrsSourceIds.USC_s4973__a_cont, IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973g_Line42_HsaPriorExcess", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line43_HsaUnusedRoom", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line45_HsaTotalOffset", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line46_HsaPriorRemaining", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line47_HsaCurrentExcess", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line48_HsaTotalExcess", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973g_Line49_HsaExcessTax", [IrsSourceIds.USC_s4973__a_cont, IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4974e_ShortfallTimelyCorrected", [IrsSourceIds.USC_s4974__e, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_4974a_ShortfallOther", [IrsSourceIds.USC_s4974__a, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_4974e_Line54a_TimelyCorrectedTax", [IrsSourceIds.USC_s4974__d, IrsSourceIds.USC_s4974__e, IrsSourceIds.CORPUS_irs_5329_inst_2025__who_must_file__b02]),
      ClauseCitation("Clause_4974a_Line54b_OtherTax", [IrsSourceIds.USC_s4974__a, IrsSourceIds.USC_s4974__d, IrsSourceIds.CORPUS_irs_5329_inst_2025__who_must_file__b02]),
      ClauseCitation("Clause_4974_Line55_TotalRmdTax", [IrsSourceIds.USC_s4974__a, IrsSourceIds.USC_s4974__e, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_5329_TotalAdditionalTax", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.USC_s4973__a_cont, IrsSourceIds.USC_s4974__a])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_072t_4973_RetirementPenalties",
      [IrsSourceIds.SEC_USC_s72, IrsSourceIds.SEC_USC_s4973, IrsSourceIds.SEC_USC_s4974],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s72__a, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__b_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__b_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__b_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__b_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_2_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_2_B, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_2_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_2_cont, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__c_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_B_i, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_B_ii, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_B_iii, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_B_iv, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_D, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_E, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_F, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_1_G, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__d_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_10, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_11, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_12, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_4_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_4_B, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_4_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_5_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_5_B, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_5_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_5_D, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_5_E, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_6, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_7, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_8_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_8_B, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_8_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_8_D, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__e_9, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__f, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__f_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__f_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__f_cont, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__g, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__g_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__g_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__g_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__g_cont, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__h, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__i, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__j, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__k, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__l, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_1, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_10, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_2, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_3_A, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_3_B, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_3_C, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_4, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_5, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_6, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_7, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_8, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__m_9, "Special employee-annuity and life-insurance plan rules under § 72(m) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__n, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_5, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__o_6, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_1, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_2_A, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_2_B, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_2_C, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_2_D, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_2_E, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_3, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_4, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_5, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_6_A, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_6_B, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__p_6_C, "Qualified plan loan deemed-distribution rules under § 72(p) are reflected upstream in Form 1099-R Box 2a."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_1, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_A, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_B, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_C, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_D, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_E, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_F, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_G, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_H, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_I, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_J, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_2_cont, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_3_A, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__q_3_B, "10% penalty on premature non-qualified annuity contract distributions (§ 72(q)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_A, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_B, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_B_cont, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_B_i, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_B_ii, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_B_iii, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_2_C, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__r_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_5, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_6, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__s_7, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_10_B, "Qualified public safety employee occupational definition (§ 72(t)(10)(B)) is supplied upstream via isPublicSafetyOrFirefighter."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_A, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_C_i, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_C_ii, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_C_iii, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_D, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_E, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_F, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_11_G, "Disaster recovery 3-year income spread, repayment, and federal-disaster definitions (Form 8915-F) are handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_C, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_D_i, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_D_ii, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_D_iii, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_E, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_G_ii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_G_iv, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_iii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_iv, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_v_I, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_v_II, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_v_III, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_v_IV, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_H_vi, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_ii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_iv, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_v, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_vi, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_vii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_I_viii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_J, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_K_cont, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_K_iii, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_K_iv, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_K_v, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_K_vi, "Multi-year recontribution, plan-level treatment, and definitional subclauses of § 72(t)(2) exception are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_L, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_N, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_2_cont, "Uncapped or upstream-verified § 72(t)(2) exception category supplied via otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_3, "IRA-vs-plan exception eligibility restrictions (§ 72(t)(3)) are applied upstream when classifying claimed exceptions."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_4_A, "Recapture tax on modification of § 72(t)(2)(A)(iv) substantially equal periodic payments is outside single-year checking."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_4_B, "Recapture tax on modification of § 72(t)(2)(A)(iv) substantially equal periodic payments is outside single-year checking."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_4_C, "Recapture tax on modification of § 72(t)(2)(A)(iv) substantially equal periodic payments is outside single-year checking."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_5, "Definitional rule treating plan participants and beneficiaries as employees applies across § 72(t)."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_6_B, "SIMPLE IRA conversion-to-401(k)/403(b) waiver rule (§ 72(t)(6)(B)) is evaluated upstream in simpleIraWithin2Years."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_7, "Higher education expense definition for § 72(t)(2)(E) is evaluated upstream in otherUncappedExceptionsClaimed."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_A, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_C, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_D, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_E, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_F_i, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_F_ii, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_8_F_iii, "First-time homebuyer acquisition/delay/recontribution definitions (§ 72(t)(8)) are evaluated upstream in firstHomeQualifyingExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__t_9, "Special rule for rollovers to § 457(b) plans is an upstream Form 1099-R taxable-amount classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__u_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__u_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__u_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__u_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__v, "10% penalty on modified endowment contract distributions (§ 72(v)) is outside Form 5329 qualified plan scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__w_1, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__w_2, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__w_3, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__w_4, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s72__x, "Annuity/contract income-inclusion and basis recovery rules under § 72(a)-(s)/(u)/(w) are outside Form 5329 § 72(t) penalty scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__a_2, "Archer MSA excess contributions (Form 5329 Part VI) are explicitly scoped out of core parts I/III/IV/VII/IX."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__a_3, "Individual retirement annuity and § 403(b)(7) custodial account excess rules are outside core Form 5329 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__a_4, "Coverdell ESA excess contributions (Form 5329 Part V) are explicitly scoped out of core parts I/III/IV/VII/IX."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__a_6, "ABLE account excess contributions (Form 5329 Part VIII) are explicitly scoped out of core parts I/III/IV/VII/IX."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__c, "Section 403(b)(7) custodial account excess contribution formula is outside core IRA/HSA scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__d, "Archer MSA excess contribution formula (Form 5329 Part VI) is explicitly scoped out."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__e, "Coverdell ESA excess contribution formula (Form 5329 Part V) is explicitly scoped out."),
        OutOfScopeBlock(IrsSourceIds.USC_s4973__h, "ABLE account excess contribution formula (Form 5329 Part VIII) is explicitly scoped out."),
        OutOfScopeBlock(IrsSourceIds.USC_s4974__b, "Minimum required distribution actuarial computation under Treasury regulations is supplied upstream via rmdRequired."),
        OutOfScopeBlock(IrsSourceIds.USC_s4974__c, "Definition of qualified retirement plan (§§ 401/403/408/457) is an upstream account classification.")
      ]
    )
  }
}
