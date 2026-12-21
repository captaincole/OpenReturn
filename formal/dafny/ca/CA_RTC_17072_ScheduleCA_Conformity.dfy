include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

/*
 * Blind Pass-1 Dafny 4.11 formalization of California Schedule CA (540)
 * Conformity Adjustments — TY 2025.
 *
 * Covered verbatim California R&TC sections & 2025 FTB Schedule CA (540)
 * face/instruction blocks from packet:
 *   formal/dafny/packets/ca/CA_RTC_17072_ScheduleCA_Conformity.md
 *
 * Key packet omissions noted honestly (not fabricated):
 *   - Verbatim R&TC §§ 17024.5 (conformity date / SB 711 vs Jan 1, 2015),
 *     17072, 17083 (UI), 17201, and 17276.24 (NOL suspension) are not in Part 1.
 *   - Detailed Part I line 1 (CA tax refund), line 7 (UI), and Part II
 *     line 8 (mortgage cap), line 11 (50% cash charity), and line 29
 *     (Itemized Deductions Worksheet formula) instruction blocks were
 *     truncated from Part 2 of the packet.
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`).
 * Zero floating-point (`real`), `assume`, `{:verify false}`, or `expect`.
 */
module CA_RTC_17072_ScheduleCA_Conformity {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Statutory Constants & 2025 Schedule CA (540) Thresholds
  // =========================================================================

  // Federal SALT cap on 2025 Schedule CA (540) Part II, Line 5e, Col A
  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01`
  const FED_SALT_CAP_OBBBA_GENERAL: Dollars := 40_000
  const FED_SALT_CAP_OBBBA_MFS: Dollars := 20_000

  // Pre-OBBBA (TCJA) federal SALT cap — non-conforming baseline referenced by
  // `ca-540-sched-ca-inst-2025::sec::what-s-new::b04` & `ca-rtc-2025::sec::s17220::c`
  const FED_SALT_CAP_TCJA_GENERAL: Dollars := 10_000
  const FED_SALT_CAP_TCJA_MFS: Dollars := 5_000

  // CA Excess Business Loss (FTB 3461 / IRC § 461(l)) TY 2025 thresholds
  // `ca-540-sched-ca-inst-2025::sec::general-information::b21`
  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04`
  const CA_EBL_THRESHOLD_GENERAL: Dollars := 313_000
  const CA_EBL_THRESHOLD_MFJ: Dollars := 626_000

  // CA NOL suspension net business income / MAGI threshold (TY 2024–2026)
  // `ca-540-sched-ca-inst-2025::sec::general-information::b03` (R&TC § 17276.24)
  const CA_NOL_SUSPENSION_THRESHOLD: Dollars := 1_000_000

  // CA Itemized Deductions Phaseout Thresholds — Line 29 (TY 2025)
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b02`
  const CA_ITEMIZED_PHASEOUT_SINGLE_MFS: Dollars := 252_203
  const CA_ITEMIZED_PHASEOUT_HOH: Dollars := 378_310
  const CA_ITEMIZED_PHASEOUT_MFJ_QSS: Dollars := 504_411

  // CA Standard Deduction — Line 30 (TY 2025)
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b02`
  const CA_STD_DED_SINGLE_MFS: Dollars := 5_706
  const CA_STD_DED_MFJ_HOH_QSS: Dollars := 11_412

  // CA Mortgage Interest Debt Limits (pre-TCJA; CA did not conform to TCJA $750k)
  // `ca-540-sched-ca-inst-2025::sec::general-information::b22` (note: verbatim
  // line 8 instructions truncated from packet)
  const CA_ACQ_DEBT_LIMIT_GENERAL: Dollars := 1_000_000
  const CA_ACQ_DEBT_LIMIT_MFS: Dollars := 500_000
  const CA_HOME_EQUITY_LIMIT_GENERAL: Dollars := 100_000
  const CA_HOME_EQUITY_LIMIT_MFS: Dollars := 50_000

  // Medical & Miscellaneous Itemized Floor Percentages (in tenths of a percent / bps)
  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01` (7.5% = 75/1000)
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b01` (2% = 2/100)
  const MEDICAL_FLOOR_NUM: int := 75
  const MEDICAL_FLOOR_DEN: int := 1000
  const MISC_FLOOR_NUM: int := 2
  const MISC_FLOOR_DEN: int := 100

  // Charitable Cash Contribution Limit Percentages (pre-TCJA 50% vs fed 60%)
  // `ca-540-sched-ca-inst-2025::sec::general-information::b22` (note: verbatim
  // line 11 instructions truncated from packet)
  const CA_CHARITY_CASH_LIMIT_PCT: int := 50
  const FED_CHARITY_CASH_LIMIT_PCT: int := 60

  // Standard CA Line 29 Itemized Deductions Worksheet factors (6% / 80% cap)
  // Note: worksheet block was truncated from packet; recorded here explicitly.
  const CA_PHASEOUT_RATE_PCT: int := 6
  const CA_PHASEOUT_MAX_PCT: int := 80

  // =========================================================================
  // 2. Conflict & Ambiguity Annotations (Single Source of Truth)
  // =========================================================================

  datatype FedSaltCapRule =
    | FedSaltCap_OBBBA_40k   // 2025 Schedule CA face Line 5e: $40k ($20k MFS)
    | FedSaltCap_TCJA_10k    // Pre-OBBBA federal cap: $10k ($5k MFS)

  datatype Salt5aDisallowanceRule =
    | FullLine5aDisallowed   // Subtract full Line 5a in Col B (honors R&TC § 17220(a))
    | CapLine5aAtColA        // Naive reading: cap Col B at Line 5e Col A

  datatype CharityCashPctRule =
    | CaCashLimit50Pct       // Pre-TCJA 50% of AGI
    | FedCashLimit60Pct      // Post-TCJA 60% of AGI

  // Conflict 1: 2025 federal SALT cap printed on Schedule CA face ($40k/$20k)
  // vs pre-OBBBA § 164(b)(6) baseline ($10k/$5k) referenced in non-conformity text.
  // Net CA deductible tax is provably identical (5b + 5c) under BOTH choices!
  const ACTIVE_SALT_CAP_RULE: RuleChoice<FedSaltCapRule> := RuleChoice(
    id := "CA-SCHCA-SALT-CAP-2025",
    chosen := FedSaltCap_OBBBA_40k,
    rejected := FedSaltCap_TCJA_10k,
    chosenSource := CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__what_s_new__b04 + "; " + CaSourceIds.CA_RTC_s17220__c,
    reason := "2025 Schedule CA (540) Line 5e prints $40,000 ($20,000 MFS) in Column A and adds back the excess over that cap in Column C. California does not conform to IRC § 164(b)(6) either way, so net CA deductible taxes equal 5b + 5c identically under both readings ($0 CA tax diff)."
  )

  // Conflict 2: Line 5e Column B subtraction when Line 5a exceeds federal SALT cap.
  const ACTIVE_SALT_5A_RULE: RuleChoice<Salt5aDisallowanceRule> := RuleChoice(
    id := "CA-SCHCA-5A-SUBTRACTION-ORDER",
    chosen := FullLine5aDisallowed,
    rejected := CapLine5aAtColA,
    chosenSource := CaSourceIds.CA_RTC_s17220__a + "; " + CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01,
    reason := "R&TC § 17220(a)-(b) disallows all state/local income and sales taxes. Because Line 5e Col C restores (5d - Col A), Line 5e Col B must subtract the full Line 5a (not capped at Col A) so net CA taxes equal exactly 5b + 5c."
  )

  // Conflict 3: Charitable cash contribution AGI limit (CA 50% vs federal 60%).
  const ACTIVE_CHARITY_CASH_RULE: RuleChoice<CharityCashPctRule> := RuleChoice(
    id := "CA-SCHCA-CHARITY-CASH-LIMIT",
    chosen := CaCashLimit50Pct,
    rejected := FedCashLimit60Pct,
    chosenSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22,
    reason := "CA does not conform to TCJA's increase of the cash charitable contribution limitation from 50% to 60% of AGI. Line 11 instruction block was truncated from the packet; flagged for verification."
  )

  // Partial override 1: R&TC § 17275.5(f) selective post-2015 conformity to
  // SECURE 2.0 § 605(b) / IRC § 170(f)(19) for qualified conservation contributions.
  const CONSERVATION_170F19_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA-SCHCA-17275.5F-CONSERVATION",
    baseSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22,
    overrideSource := CaSourceIds.CA_RTC_s17275_5__f,
    whenDesc := "Qualified conservation contribution made on or after January 1, 2024",
    reason := "Although CA generally does not conform to post-2015 federal amendments, R&TC § 17275.5(f) explicitly adopts IRC § 170(f)(19) (SECURE 2.0 § 605(b)) for contributions made on or after Jan 1, 2024."
  )

  // Partial override 2: TY 2024–2026 NOL suspension exception (< $1M or disaster loss).
  const NOL_SUSPENSION_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA-SCHCA-NOL-SUSPENSION-1M",
    baseSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b03,
    overrideSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b03,
    whenDesc := "CA net business income or MAGI < $1,000,000 OR disaster loss carryover",
    reason := "R&TC § 17276.24 suspends NOL carryover deductions for TY 2024–2026, except for disaster loss carryovers and taxpayers with net business income or MAGI under $1,000,000."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_SALT_CAP_RULE.id,
        moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
        kind := "form_mechanics",
        chosenLabel := "FedSaltCap_OBBBA_40k ($40k / $20k MFS)",
        rejectedLabel := "FedSaltCap_TCJA_10k ($10k / $5k MFS)",
        chosenSource := ACTIVE_SALT_CAP_RULE.chosenSource,
        rejectedSource := ACTIVE_SALT_CAP_RULE.rejectedSource,
        whenScope := "Part II Line 5d > $10,000 ($5,000 MFS); $0 CA net tax difference everywhere",
        reason := ACTIVE_SALT_CAP_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_SALT_5A_RULE.id,
        moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
        kind := "choice",
        chosenLabel := "FullLine5aDisallowed (subtract full 5a in Col B)",
        rejectedLabel := "CapLine5aAtColA (subtract min(5a, Col A) in Col B)",
        chosenSource := ACTIVE_SALT_5A_RULE.chosenSource,
        rejectedSource := ACTIVE_SALT_5A_RULE.rejectedSource,
        whenScope := "Part II Line 5a > federal SALT cap",
        reason := ACTIVE_SALT_5A_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_CHARITY_CASH_RULE.id,
        moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
        kind := "choice",
        chosenLabel := "CaCashLimit50Pct (50% of AGI)",
        rejectedLabel := "FedCashLimit60Pct (60% of AGI)",
        chosenSource := ACTIVE_CHARITY_CASH_RULE.chosenSource,
        rejectedSource := ACTIVE_CHARITY_CASH_RULE.rejectedSource,
        whenScope := "Cash charitable gifts > 50% of federal AGI",
        reason := ACTIVE_CHARITY_CASH_RULE.reason
      ),
      RuleConflictRecord(
        id := CONSERVATION_170F19_OVERRIDE.id,
        moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
        kind := "effective_date",
        chosenLabel := "Apply IRC § 170(f)(19) disallowance on/after 2024-01-01",
        rejectedLabel := "Ignore post-2015 federal amendment",
        chosenSource := CONSERVATION_170F19_OVERRIDE.overrideSource,
        rejectedSource := CONSERVATION_170F19_OVERRIDE.baseSource,
        whenScope := CONSERVATION_170F19_OVERRIDE.whenDesc,
        reason := CONSERVATION_170F19_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := NOL_SUSPENSION_OVERRIDE.id,
        moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
        kind := "partial_override",
        chosenLabel := "Allow NOL carryover when < $1M or disaster loss",
        rejectedLabel := "Suspend NOL carryover for TY 2024-2026",
        chosenSource := NOL_SUSPENSION_OVERRIDE.overrideSource,
        rejectedSource := NOL_SUSPENSION_OVERRIDE.baseSource,
        whenScope := NOL_SUSPENSION_OVERRIDE.whenDesc,
        reason := NOL_SUSPENSION_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Policy, Facts & ReturnSnapshot
  // =========================================================================

  datatype Policy = Policy(
    saltCapRule: FedSaltCapRule,
    salt5aRule: Salt5aDisallowanceRule,
    charityCashRule: CharityCashPctRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    saltCapRule := ACTIVE_SALT_CAP_RULE.chosen,
    salt5aRule := ACTIVE_SALT_5A_RULE.chosen,
    charityCashRule := ACTIVE_CHARITY_CASH_RULE.chosen
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,

    // Federal Form 1040 / Schedule 1 baselines (Column A)
    // `ca-540-sched-ca-face-2025::sec::face-part-i::b01`, `::b05`, `::b08`
    fedAgi: Dollars,                      // Form 1040 line 11b (= line 27 Col A)
    fedLine26TotalAdj: Dollars,           // Schedule 1 Part II total (= line 26 Col A)

    // ---- Part I Income Subtractions (Column B) ----
    fedSocialSecurityTaxable: Dollars,    // Sec A line 6b (Social Security & Tier 1 RRB)
    fedTier2RrbTaxable: Dollars,          // Sec A line 5b Tier 2 RRB portion
    railroadSickPay105h: Dollars,         // R&TC § 17087(c) sick pay exclusion
    usTreasuryInterest: Dollars,          // Sec A line 2b (U.S. obligations, net of qualifying EE educ.)
    caStateTaxRefund: Dollars,            // Sec B line 1 (state/local income tax refund)
    unemploymentComp: Dollars,            // Sec B line 7 (100% exempt in CA)
    caLotteryWinnings: Dollars,           // Sec B line 8b (CA lottery only; non-CA stays taxable)
    unqualifiedHsaDistribution: Dollars,  // Sec B line 8f (Form 8889 unqualified dist.)
    irc951aCfcInclusion: Dollars,         // Sec B line 8n
    irc951AGiltiInclusion: Dollars,       // Sec B line 8o
    fed461lEblAdjustment: Dollars,        // Sec B line 8p (federal EBL backed out)
    priorYearCaEblCarryover: Dollars,     // Sec B line 8z (prior-year FTB 3461 carryover)
    medicaidWaiverExclusion: Dollars,     // Sec B line 8s
    otherCaIncomeSubtractions: Dollars,   // Sec B line 8z (Venues, Fire Victims Trust, etc.)

    // NOL & disaster loss deductions (Sec B lines 9b1, 9b2, 9b3)
    caNetBusIncomeOrMagi: Dollars,        // Used for $1M NOL suspension test
    caDisasterLoss9b1: Dollars,           // FTB 3805V disaster loss (NOT suspended)
    caNolCarryover9b2: Dollars,           // FTB 3805V NOL carryover (suspended >= $1M)
    caSpecialNol9b3: Dollars,             // FTB 3805Z/3807/3809 NOL carryover (suspended >= $1M)

    // ---- Part I Income Additions (Column C) ----
    employerHsaContrib: Dollars,          // Sec A line 1h (W-2 box 12 code W)
    hsaInterestAndEarnings: Dollars,      // Sec A line 2b (HSA earnings taxable annually)
    nonCaMuniBondInterest: Dollars,       // Sec A line 2b (other-state/local muni bonds, DC post-1973, etc.)
    nonCaDividendAdditions: Dollars,      // Sec A line 3b (CFC/RIC/pre-1987 S-corp)
    ineligibleEntityAb80Exp: Dollars,     // Sec B line 3 (AB 80 PPP covered expenses)
    fedNolAddback: Dollars,               // Sec B line 8a (positive add-back)
    codNonConforming: Dollars,            // Sec B line 8c (mortgage debt relief + CARES student loans)
    foreignEarnedIncomeExcl: Dollars,     // Sec B line 8d (Form 2555 FEIE & housing)
    archerMsaToHsaRollover: Dollars,      // Sec B line 8e (Form 8853 rollover)
    caNetBusinessLossFor461l: Dollars,    // Positive net loss from all trades/businesses for FTB 3461
    sec529ToRothRollover: Dollars,        // Sec B line 8z (CAA 2023 529->Roth rollover)
    nonConformingWildfireRelief: Dollars, // Sec B line 8z (federal Disaster Tax Relief Act of 2023)
    otherCaIncomeAdditions: Dollars,      // Other non-conforming income additions

    // ---- Part I Section C Adjustments to Income (Line 26 Col B / Col C) ----
    fedHsaDeductionLine13: Dollars,       // Disallowed in CA -> entered in Line 13 Col B
    otherAdjColB: Dollars,                // Other adjustments subtracted from Col A (reduces Line 26)
    otherAdjColC: Dollars,                // Other adjustments added to Col A (increases Line 26)

    // ---- Part II Itemized Deductions ----
    medicalExpensesLine1: Dollars,        // Line 1 gross medical & dental expenses
    stateLocalIncomeOrSalesTax5a: Dollars,// Line 5a (includes CA SDI if reported on 5a)
    realEstateTaxes5b: Dollars,           // Line 5b (uncapped in CA)
    personalPropertyTaxes5c: Dollars,     // Line 5c (uncapped in CA)
    fedOtherTaxesLine6: Dollars,          // Line 6 Col A
    disallowedEntityTaxes17220d: Dollars, // R&TC § 17220(d) LLC/corp franchise taxes in Line 6

    // Interest (Lines 8a–10)
    fedAcqInterestAllowed: Dollars,       // Federal allowed mortgage interest (Col A)
    acqDebtBalance: Dollars,              // Average acquisition mortgage balance
    acqInterestPaid: Dollars,             // Total acquisition mortgage interest paid
    homeEquityDebtBalance: Dollars,       // Average home equity (non-acq.) debt balance
    homeEquityInterestPaid: Dollars,      // Home equity interest paid (allowed in CA up to $100k/$50k)
    fedInvestmentInterest: Dollars,       // Federal investment interest (Line 9 Col A)
    caInvestmentInterestAdj: Dollars,     // Signed CA adjustment to Line 9
    caPointsAdjNet: Dollars,              // Signed CA adjustment for points/non-1098 interest

    // Gifts to Charity (Lines 11–14)
    fedCharityLine14: Dollars,            // Federal total charitable deduction (Col A)
    cashCharityGifts: Dollars,            // Cash/check gifts eligible for 50% (CA) vs 60% (fed)
    nonCashCharityCa: Dollars,            // CA-allowed non-cash gifts
    charityCarryoverCa: Dollars,          // CA-allowed prior-year carryover
    qualifiedConservationAmount: Dollars, // Conservation contribution amount
    charityViolates170f19: bool,          // Fails IRC § 170(f)(19) syndicated conservation rule
    contributionOnOrAfter2024: bool,      // Effective date for R&TC § 17275.5(f)

    // Casualty/Theft (Line 15) & Other Itemized (Line 16)
    fedCasualtyLine15: Dollars,
    caCasualtyColB: Dollars,
    caCasualtyColC: Dollars,
    fedOtherItemizedLine16: Dollars,
    caLotteryGamblingLossDisallowed: Dollars, // Gambling loss offset to CA lottery winnings
    otherItemizedLine16ColB: Dollars,
    otherItemizedLine16ColC: Dollars,

    // 2% Miscellaneous Itemized Deductions (Lines 19–25)
    unreimbursedEmpExpenses19: Dollars,   // Form 2106 / union dues / job travel
    taxPrepFees20: Dollars,               // Tax preparation fees
    otherMiscExpenses21: Dollars,         // Investment advisory fees, safe deposit box, etc.

    // Line 27 other adjustments & Line 29 non-reducible itemized portion
    line27OtherItemizedAdj: Dollars,      // Signed Line 27 adjustment
    nonReducibleItemized: Dollars         // Medical + investment interest + casualty + gambling losses
  )

  predicate ValidFacts(f: Facts) {
    f.fedLine26TotalAdj >= 0 &&
    f.fedHsaDeductionLine13 >= 0 &&
    f.fedHsaDeductionLine13 <= f.fedLine26TotalAdj &&

    // Non-negative income subtraction inputs
    f.fedSocialSecurityTaxable >= 0 &&
    f.fedTier2RrbTaxable >= 0 &&
    f.railroadSickPay105h >= 0 &&
    f.usTreasuryInterest >= 0 &&
    f.caStateTaxRefund >= 0 &&
    f.unemploymentComp >= 0 &&
    f.caLotteryWinnings >= 0 &&
    f.unqualifiedHsaDistribution >= 0 &&
    f.irc951aCfcInclusion >= 0 &&
    f.irc951AGiltiInclusion >= 0 &&
    f.fed461lEblAdjustment >= 0 &&
    f.priorYearCaEblCarryover >= 0 &&
    f.medicaidWaiverExclusion >= 0 &&
    f.otherCaIncomeSubtractions >= 0 &&
    f.caDisasterLoss9b1 >= 0 &&
    f.caNolCarryover9b2 >= 0 &&
    f.caSpecialNol9b3 >= 0 &&

    // Non-negative income addition inputs
    f.employerHsaContrib >= 0 &&
    f.hsaInterestAndEarnings >= 0 &&
    f.nonCaMuniBondInterest >= 0 &&
    f.nonCaDividendAdditions >= 0 &&
    f.ineligibleEntityAb80Exp >= 0 &&
    f.fedNolAddback >= 0 &&
    f.codNonConforming >= 0 &&
    f.foreignEarnedIncomeExcl >= 0 &&
    f.archerMsaToHsaRollover >= 0 &&
    f.caNetBusinessLossFor461l >= 0 &&
    f.sec529ToRothRollover >= 0 &&
    f.nonConformingWildfireRelief >= 0 &&
    f.otherCaIncomeAdditions >= 0 &&

    // Non-negative adjustment inputs
    f.otherAdjColB >= 0 &&
    f.otherAdjColC >= 0 &&

    // Non-negative itemized deduction inputs
    f.medicalExpensesLine1 >= 0 &&
    f.stateLocalIncomeOrSalesTax5a >= 0 &&
    f.realEstateTaxes5b >= 0 &&
    f.personalPropertyTaxes5c >= 0 &&
    f.fedOtherTaxesLine6 >= 0 &&
    f.disallowedEntityTaxes17220d >= 0 &&
    f.fedAcqInterestAllowed >= 0 &&
    f.acqDebtBalance >= 0 &&
    f.acqInterestPaid >= 0 &&
    f.homeEquityDebtBalance >= 0 &&
    f.homeEquityInterestPaid >= 0 &&
    f.fedInvestmentInterest >= 0 &&
    f.fedCharityLine14 >= 0 &&
    f.cashCharityGifts >= 0 &&
    f.nonCashCharityCa >= 0 &&
    f.charityCarryoverCa >= 0 &&
    f.qualifiedConservationAmount >= 0 &&
    f.fedCasualtyLine15 >= 0 &&
    f.caCasualtyColB >= 0 &&
    f.caCasualtyColC >= 0 &&
    f.fedOtherItemizedLine16 >= 0 &&
    f.caLotteryGamblingLossDisallowed >= 0 &&
    f.otherItemizedLine16ColB >= 0 &&
    f.otherItemizedLine16ColC >= 0 &&
    f.unreimbursedEmpExpenses19 >= 0 &&
    f.taxPrepFees20 >= 0 &&
    f.otherMiscExpenses21 >= 0 &&
    f.nonReducibleItemized >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I summary
    line10ColA: Dollars,
    line10ColB: Dollars,
    line10ColC: Dollars,
    line26ColA: Dollars,
    line26ColB: Dollars,
    line26ColC: Dollars,
    line27ColA: Dollars,
    line27ColB: Dollars,
    line27ColC: Dollars,
    totalSubtractions: Dollars,
    totalAdditions: Dollars,
    caAgi: Dollars,

    // Part II key lines
    line4MedicalCa: Dollars,
    line5eColA: Dollars,
    line5eColB: Dollars,
    line5eColC: Dollars,
    line5eCaNet: Dollars,
    line7TaxesCa: Dollars,
    line10InterestCa: Dollars,
    line14CharityCa: Dollars,
    line18SubtotalCa: Dollars,
    line22MiscGross: Dollars,
    line24MiscFloor: Dollars,
    line25MiscNet: Dollars,
    line26TotalItemized: Dollars,
    line28CombinedItemized: Dollars,
    line29PhaseoutReduction: Dollars,
    line29AfterPhaseout: Dollars,
    caStandardDeduction: Dollars,
    line30FinalDeduction: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Part I — Income Subtractions (Column B)
  // =========================================================================

  // `ca-rtc-2025::sec::s17087::a`, `ca-540-sched-ca-inst-2025::sec::line-6-social-security-benefits::b01`
  function Clause_17087a_SocialSecuritySub(f: Facts): Dollars {
    f.fedSocialSecurityTaxable
  }

  // `ca-rtc-2025::sec::s17087::b`, `ca-540-sched-ca-inst-2025::sec::line-5a-and-line-5b-pensions-and-annuities::b01`
  function Clause_17087b_Tier2RrbSub(f: Facts): Dollars {
    f.fedTier2RrbTaxable
  }

  // `ca-rtc-2025::sec::s17087::c`
  function Clause_17087c_RailroadSickPaySub(f: Facts): Dollars {
    f.railroadSickPay105h
  }

  // `ca-rtc-2025::sec::s17133::text`, `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b01`
  function Clause_17133_UsTreasuryInterestSub(f: Facts): Dollars {
    f.usTreasuryInterest
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b01` (Sec B Line 1)
  function Clause_PartI_B1_CaStateTaxRefundSub(f: Facts): Dollars {
    f.caStateTaxRefund
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b02` (Sec B Line 7; verbatim § 17083 omitted from packet)
  function Clause_PartI_B7_UnemploymentSub(f: Facts): Dollars {
    f.unemploymentComp
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01` (Sec B Line 8b)
  function Clause_PartI_B8b_CaLotterySub(f: Facts): Dollars {
    f.caLotteryWinnings
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03` (Sec B Line 8f)
  function Clause_PartI_B8f_UnqualifiedHsaDistSub(f: Facts): Dollars {
    f.unqualifiedHsaDistribution
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03` (Sec B Lines 8n, 8o)
  function Clause_PartI_B8no_CfcAndGiltiSub(f: Facts): Dollars {
    f.irc951aCfcInclusion + f.irc951AGiltiInclusion
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04` (Sec B Line 8p Col B)
  function Clause_PartI_B8p_FedEblBackoutSub(f: Facts): Dollars {
    f.fed461lEblAdjustment
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b13`, `ca-540-sched-ca-face-2025::sec::face-part-i::b03`
  function Clause_PartI_B8sz_OtherSpecificSubs(f: Facts): Dollars {
    f.priorYearCaEblCarryover + f.medicaidWaiverExclusion + f.otherCaIncomeSubtractions
  }

  // `ca-540-sched-ca-inst-2025::sec::general-information::b03` (R&TC § 17276.24 suspension)
  predicate Clause_17276_24_NolSuspensionApplies(f: Facts) {
    f.caNetBusIncomeOrMagi >= CA_NOL_SUSPENSION_THRESHOLD
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b05` (Lines 9b1, 9b2, 9b3)
  function Clause_PartI_B9b_NolAndDisasterSub(f: Facts): Dollars {
    var allowedNol :=
      if |NOL_SUSPENSION_OVERRIDE.id| > 0 && Clause_17276_24_NolSuspensionApplies(f) then 0
      else f.caNolCarryover9b2 + f.caSpecialNol9b3;
    f.caDisasterLoss9b1 + allowedNol
  }

  // Total Part I Income Subtractions — Line 10, Column B
  // `ca-540-sched-ca-face-2025::sec::face-part-i::b05`
  function Clause_PartI_Line10ColB(f: Facts): Dollars {
    Clause_17087a_SocialSecuritySub(f) +
    Clause_17087b_Tier2RrbSub(f) +
    Clause_17087c_RailroadSickPaySub(f) +
    Clause_17133_UsTreasuryInterestSub(f) +
    Clause_PartI_B1_CaStateTaxRefundSub(f) +
    Clause_PartI_B7_UnemploymentSub(f) +
    Clause_PartI_B8b_CaLotterySub(f) +
    Clause_PartI_B8f_UnqualifiedHsaDistSub(f) +
    Clause_PartI_B8no_CfcAndGiltiSub(f) +
    Clause_PartI_B8p_FedEblBackoutSub(f) +
    Clause_PartI_B8sz_OtherSpecificSubs(f) +
    Clause_PartI_B9b_NolAndDisasterSub(f)
  }

  // =========================================================================
  // 5. Clause-Atomic Part I — Income Additions (Column C)
  // =========================================================================

  // `ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b02` (Sec A Line 1h Col C)
  function Clause_PartI_A1h_EmployerHsaAdd(f: Facts): Dollars {
    f.employerHsaContrib
  }

  // `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03` (Sec A Line 2b Col C)
  function Clause_PartI_A2b_HsaEarningsAdd(f: Facts): Dollars {
    f.hsaInterestAndEarnings
  }

  // `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03` (Sec A Line 2b Col C)
  function Clause_PartI_A2b_NonCaMuniInterestAdd(f: Facts): Dollars {
    f.nonCaMuniBondInterest
  }

  // `ca-540-sched-ca-inst-2025::sec::line-3-ordinary-dividends::b01` (Sec A Line 3b Col C)
  function Clause_PartI_A3b_NonCaDividendAdd(f: Facts): Dollars {
    f.nonCaDividendAdditions
  }

  // `ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b02` (Sec B Line 3 Col C)
  function Clause_PartI_B3_Ab80IneligibleExpensesAdd(f: Facts): Dollars {
    f.ineligibleEntityAb80Exp
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01` (Sec B Line 8a Col C)
  function Clause_PartI_B8a_FedNolAdd(f: Facts): Dollars {
    f.fedNolAddback
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01`, `::b02` (Sec B Line 8c Col C)
  function Clause_PartI_B8c_CodNonConformingAdd(f: Facts): Dollars {
    f.codNonConforming
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b02` (Sec B Line 8d Col C)
  function Clause_PartI_B8d_ForeignEarnedIncomeAdd(f: Facts): Dollars {
    f.foreignEarnedIncomeExcl
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b02` (Sec B Line 8e Col C)
  function Clause_PartI_B8e_ArcherMsaToHsaAdd(f: Facts): Dollars {
    f.archerMsaToHsaRollover
  }

  // `ca-540-sched-ca-inst-2025::sec::general-information::b21`
  function Clause_461l_CaEblThreshold(fs: FilingStatus): Dollars {
    match fs
    case MFJ => CA_EBL_THRESHOLD_MFJ
    case _   => CA_EBL_THRESHOLD_GENERAL
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04` (Sec B Line 8p Col C)
  function Clause_PartI_B8p_Ca461lEblAdd(f: Facts): Dollars {
    Pos(f.caNetBusinessLossFor461l - Clause_461l_CaEblThreshold(f.filingStatus))
  }

  // `ca-540-sched-ca-inst-2025::sec::general-information::b04`, `::b03` (Sec B Line 8z Col C)
  function Clause_PartI_B8z_OtherNonConformingAdds(f: Facts): Dollars {
    f.sec529ToRothRollover + f.nonConformingWildfireRelief + f.otherCaIncomeAdditions
  }

  // Total Part I Income Additions — Line 10, Column C
  // `ca-540-sched-ca-face-2025::sec::face-part-i::b05`
  function Clause_PartI_Line10ColC(f: Facts): Dollars {
    Clause_PartI_A1h_EmployerHsaAdd(f) +
    Clause_PartI_A2b_HsaEarningsAdd(f) +
    Clause_PartI_A2b_NonCaMuniInterestAdd(f) +
    Clause_PartI_A3b_NonCaDividendAdd(f) +
    Clause_PartI_B3_Ab80IneligibleExpensesAdd(f) +
    Clause_PartI_B8a_FedNolAdd(f) +
    Clause_PartI_B8c_CodNonConformingAdd(f) +
    Clause_PartI_B8d_ForeignEarnedIncomeAdd(f) +
    Clause_PartI_B8e_ArcherMsaToHsaAdd(f) +
    Clause_PartI_B8p_Ca461lEblAdd(f) +
    Clause_PartI_B8z_OtherNonConformingAdds(f)
  }

  // =========================================================================
  // 6. Clause-Atomic Part I — Section C Adjustments (Lines 26 & 27) & CA AGI
  // =========================================================================

  // `ca-540-sched-ca-inst-2025::sec::line-27-total::b01`
  function Clause_PartI_Line10ColA(f: Facts): Dollars {
    f.fedAgi + f.fedLine26TotalAdj
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b05` (Line 13 HSA deduction disallowed in CA)
  function Clause_PartI_C13_HsaDeductionDisallowed(f: Facts): Dollars {
    f.fedHsaDeductionLine13
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b08` (Line 26 Col B)
  // Note: A positive entry in Line 26 Col B reduces CA adjustments, which INCREASES CA AGI.
  function Clause_PartI_Line26ColB(f: Facts): Dollars {
    Clause_PartI_C13_HsaDeductionDisallowed(f) + f.otherAdjColB
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-i::b08` (Line 26 Col C)
  // Note: A positive entry in Line 26 Col C increases CA adjustments, which DECREASES CA AGI.
  function Clause_PartI_Line26ColC(f: Facts): Dollars {
    f.otherAdjColC
  }

  // Total AGI subtractions (reduces federal AGI to reach CA AGI)
  function Clause_PartI_TotalAgiSubtractions(f: Facts): Dollars {
    Clause_PartI_Line10ColB(f) + Clause_PartI_Line26ColC(f)
  }

  // Total AGI additions (increases federal AGI to reach CA AGI)
  function Clause_PartI_TotalAgiAdditions(f: Facts): Dollars {
    Clause_PartI_Line10ColC(f) + Clause_PartI_Line26ColB(f)
  }

  // CA AGI = Line 27A - Line 27B + Line 27C = fedAgi - totalSubtractions + totalAdditions
  // `ca-540-sched-ca-face-2025::sec::face-part-i::b08`
  function Clause_PartI_CaAgi(f: Facts): Dollars {
    var line27A := Clause_PartI_Line10ColA(f) - f.fedLine26TotalAdj;
    var line27B := Clause_PartI_Line10ColB(f) - Clause_PartI_Line26ColB(f);
    var line27C := Clause_PartI_Line10ColC(f) - Clause_PartI_Line26ColC(f);
    line27A - line27B + line27C
  }

  // =========================================================================
  // 7. Clause-Atomic Part II — Itemized Deductions (Lines 1–30)
  // =========================================================================

  // ---- Medical & Dental Expenses (Lines 1–4) ----
  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01`
  function Clause_PartII_Line3_MedicalFloor(f: Facts): Dollars {
    Pos(RoundRatio(f.fedAgi * MEDICAL_FLOOR_NUM, MEDICAL_FLOOR_DEN))
  }

  function Clause_PartII_Line4_MedicalAllowed(f: Facts): Dollars {
    Pos(f.medicalExpensesLine1 - Clause_PartII_Line3_MedicalFloor(f))
  }

  // ---- Taxes You Paid (Lines 5a–7) ----
  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01`, `ca-rtc-2025::sec::s17220::c`
  function Clause_17220_FedSaltCap(fs: FilingStatus, rule: FedSaltCapRule): Dollars {
    match (rule, fs)
    case (FedSaltCap_OBBBA_40k, MFS) => FED_SALT_CAP_OBBBA_MFS
    case (FedSaltCap_OBBBA_40k, _)   => FED_SALT_CAP_OBBBA_GENERAL
    case (FedSaltCap_TCJA_10k, MFS)  => FED_SALT_CAP_TCJA_MFS
    case (FedSaltCap_TCJA_10k, _)    => FED_SALT_CAP_TCJA_GENERAL
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01` (Line 5d)
  function Clause_PartII_Line5d_TotalTaxes(f: Facts): Dollars {
    f.stateLocalIncomeOrSalesTax5a + f.realEstateTaxes5b + f.personalPropertyTaxes5c
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-ii::b01` (Line 5e Col A)
  function Clause_PartII_Line5eColA(f: Facts, rule: FedSaltCapRule): Dollars {
    Min(Clause_PartII_Line5d_TotalTaxes(f), Clause_17220_FedSaltCap(f.filingStatus, rule))
  }

  // `ca-rtc-2025::sec::s17220::a`, `::b`, `ca-540-sched-ca-face-2025::sec::face-part-ii::b01` (Line 5e Col B)
  function Clause_PartII_Line5eColB(f: Facts, p: Policy): Dollars {
    match p.salt5aRule
    case FullLine5aDisallowed => f.stateLocalIncomeOrSalesTax5a
    case CapLine5aAtColA      => Min(f.stateLocalIncomeOrSalesTax5a, Clause_PartII_Line5eColA(f, p.saltCapRule))
  }

  // `ca-rtc-2025::sec::s17220::c`, `ca-540-sched-ca-face-2025::sec::face-part-ii::b01` (Line 5e Col C)
  function Clause_PartII_Line5eColC(f: Facts, rule: FedSaltCapRule): Dollars {
    Clause_PartII_Line5d_TotalTaxes(f) - Clause_PartII_Line5eColA(f, rule)
  }

  // Net CA taxes on Line 5e = Col A - Col B + Col C
  function Clause_PartII_Line5eCaNet(f: Facts, p: Policy): Dollars {
    Clause_PartII_Line5eColA(f, p.saltCapRule) -
    Clause_PartII_Line5eColB(f, p) +
    Clause_PartII_Line5eColC(f, p.saltCapRule)
  }

  // `ca-rtc-2025::sec::s17220::d` (LLC/franchise taxes disallowed in Line 6)
  function Clause_17220d_Line6CaNet(f: Facts): Dollars {
    Pos(f.fedOtherTaxesLine6 - f.disallowedEntityTaxes17220d)
  }

  // Line 7 CA net taxes
  function Clause_PartII_Line7CaNet(f: Facts, p: Policy): Dollars {
    Clause_PartII_Line5eCaNet(f, p) + Clause_17220d_Line6CaNet(f)
  }

  // ---- Interest You Paid (Lines 8a–10) ----
  // `ca-540-sched-ca-inst-2025::sec::general-information::b22`
  function Clause_PartII_CaAcqDebtLimit(fs: FilingStatus): Dollars {
    match fs
    case MFS => CA_ACQ_DEBT_LIMIT_MFS
    case _   => CA_ACQ_DEBT_LIMIT_GENERAL
  }

  function Clause_PartII_CaHomeEquityLimit(fs: FilingStatus): Dollars {
    match fs
    case MFS => CA_HOME_EQUITY_LIMIT_MFS
    case _   => CA_HOME_EQUITY_LIMIT_GENERAL
  }

  // Exact integer pro-rata interest limitation (zero float64 drift).
  function ProratedInterest(paid: Dollars, debtBalance: Dollars, limit: Dollars): Dollars
    requires paid >= 0 && debtBalance >= 0 && limit >= 0
  {
    if paid == 0 || debtBalance == 0 then 0
    else if debtBalance <= limit then paid
    else RoundRatio(paid * limit, debtBalance)
  }

  // Line 10 CA net interest (acquisition + home equity + investment + points adj)
  function Clause_PartII_Line10InterestCa(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var acq := ProratedInterest(f.acqInterestPaid, f.acqDebtBalance, Clause_PartII_CaAcqDebtLimit(f.filingStatus));
    var heq := ProratedInterest(f.homeEquityInterestPaid, f.homeEquityDebtBalance, Clause_PartII_CaHomeEquityLimit(f.filingStatus));
    var inv := Pos(f.fedInvestmentInterest + f.caInvestmentInterestAdj);
    Pos(acq + heq + inv + f.caPointsAdjNet)
  }

  // ---- Gifts to Charity (Lines 11–14) ----
  // `ca-540-sched-ca-inst-2025::sec::general-information::b22`
  function Clause_PartII_CharityCashPct(rule: CharityCashPctRule): int {
    match rule
    case CaCashLimit50Pct  => CA_CHARITY_CASH_LIMIT_PCT
    case FedCashLimit60Pct => FED_CHARITY_CASH_LIMIT_PCT
  }

  function Clause_PartII_CashCharityCap(fedAgi: Dollars, rule: CharityCashPctRule): Dollars {
    RoundRatio(Pos(fedAgi) * Clause_PartII_CharityCashPct(rule), 100)
  }

  // `ca-rtc-2025::sec::s17275.5::f` (effective on/after Jan 1, 2024)
  function Clause_17275_5f_ConservationAllowed(f: Facts): Dollars {
    if |CONSERVATION_170F19_OVERRIDE.id| > 0 && f.contributionOnOrAfter2024 && f.charityViolates170f19 then 0
    else f.qualifiedConservationAmount
  }

  // Line 14 CA total charitable deduction (`s17275.5::a–f`, `face-part-ii-2::b01`)
  function Clause_PartII_Line14CharityCa(f: Facts, p: Policy): Dollars {
    var cashAllowed := Min(f.cashCharityGifts, Clause_PartII_CashCharityCap(f.fedAgi, p.charityCashRule));
    cashAllowed + f.nonCashCharityCa + f.charityCarryoverCa + Clause_17275_5f_ConservationAllowed(f)
  }

  // ---- Casualty/Theft (Line 15) & Other Itemized (Line 16) ----
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b01`
  function Clause_PartII_Line15CasualtyCa(f: Facts): Dollars {
    Pos(f.fedCasualtyLine15 - f.caCasualtyColB + f.caCasualtyColC)
  }

  // `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01` (reduce gambling losses for CA lottery)
  function Clause_PartII_Line16OtherCa(f: Facts): Dollars {
    Pos(f.fedOtherItemizedLine16 - f.caLotteryGamblingLossDisallowed - f.otherItemizedLine16ColB + f.otherItemizedLine16ColC)
  }

  // Line 18 combined itemized deductions before 2% misc (`face-part-ii-2::b01`)
  function Clause_PartII_Line18Subtotal(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Clause_PartII_Line4_MedicalAllowed(f) +
    Clause_PartII_Line7CaNet(f, p) +
    Clause_PartII_Line10InterestCa(f) +
    Clause_PartII_Line14CharityCa(f, p) +
    Clause_PartII_Line15CasualtyCa(f) +
    Clause_PartII_Line16OtherCa(f)
  }

  // ---- 2% Miscellaneous Itemized Deductions (Lines 19–25) ----
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b01`
  function Clause_PartII_Line22MiscGross(f: Facts): Dollars {
    f.unreimbursedEmpExpenses19 + f.taxPrepFees20 + f.otherMiscExpenses21
  }

  function Clause_PartII_Line24MiscFloor(f: Facts): Dollars {
    Pos(RoundRatio(f.fedAgi * MISC_FLOOR_NUM, MISC_FLOOR_DEN))
  }

  function Clause_PartII_Line25MiscNet(f: Facts): Dollars {
    Pos(Clause_PartII_Line22MiscGross(f) - Clause_PartII_Line24MiscFloor(f))
  }

  // ---- Lines 26–30 Totals, Phaseout & Standard Deduction Floor ----
  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b02`
  function Clause_PartII_Line26Total(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Clause_PartII_Line18Subtotal(f, p) + Clause_PartII_Line25MiscNet(f)
  }

  function Clause_PartII_Line28Combined(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Pos(Clause_PartII_Line26Total(f, p) + f.line27OtherItemizedAdj)
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b02` (exact 2025 thresholds)
  function Clause_PartII_Line29PhaseoutThreshold(fs: FilingStatus): Dollars {
    match fs
    case Single | MFS => CA_ITEMIZED_PHASEOUT_SINGLE_MFS
    case HOH          => CA_ITEMIZED_PHASEOUT_HOH
    case MFJ | QSS    => CA_ITEMIZED_PHASEOUT_MFJ_QSS
  }

  // Note: Line 29 worksheet formula (6% of excess AGI capped at 80% of reducible
  // itemized deductions) was truncated from the packet; exact trigger threshold
  // is verbatim from `face-part-ii-2::b02`.
  function Clause_PartII_Line29Reduction(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var threshold := Clause_PartII_Line29PhaseoutThreshold(f.filingStatus);
    var line28 := Clause_PartII_Line28Combined(f, p);
    if f.fedAgi <= threshold then 0
    else
      var reducible := Pos(line28 - f.nonReducibleItemized);
      var sixPctExcess := RoundRatio((f.fedAgi - threshold) * CA_PHASEOUT_RATE_PCT, 100);
      var eightyPctCap := RoundRatio(reducible * CA_PHASEOUT_MAX_PCT, 100);
      Min(sixPctExcess, eightyPctCap)
  }

  function Clause_PartII_Line29AfterPhaseout(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Pos(Clause_PartII_Line28Combined(f, p) - Clause_PartII_Line29Reduction(f, p))
  }

  // `ca-540-sched-ca-face-2025::sec::face-part-ii-2::b02` (exact 2025 standard deductions)
  function Clause_PartII_CaStandardDeduction(fs: FilingStatus): Dollars {
    match fs
    case Single | MFS  => CA_STD_DED_SINGLE_MFS
    case MFJ | HOH | QSS => CA_STD_DED_MFJ_HOH_QSS
  }

  function Clause_PartII_Line30FinalDeduction(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Max(Clause_PartII_Line29AfterPhaseout(f, p), Clause_PartII_CaStandardDeduction(f.filingStatus))
  }

  // =========================================================================
  // 8. Declarative Return Computation, Specification & Runtime Checker
  // =========================================================================

  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot
    requires ValidFacts(f)
  {
    var l10A := Clause_PartI_Line10ColA(f);
    var l10B := Clause_PartI_Line10ColB(f);
    var l10C := Clause_PartI_Line10ColC(f);
    var l26A := f.fedLine26TotalAdj;
    var l26B := Clause_PartI_Line26ColB(f);
    var l26C := Clause_PartI_Line26ColC(f);
    var l27A := l10A - l26A;
    var l27B := l10B - l26B;
    var l27C := l10C - l26C;
    var totSub := Clause_PartI_TotalAgiSubtractions(f);
    var totAdd := Clause_PartI_TotalAgiAdditions(f);
    var caAgi := Clause_PartI_CaAgi(f);

    var l4 := Clause_PartII_Line4_MedicalAllowed(f);
    var l5eA := Clause_PartII_Line5eColA(f, p.saltCapRule);
    var l5eB := Clause_PartII_Line5eColB(f, p);
    var l5eC := Clause_PartII_Line5eColC(f, p.saltCapRule);
    var l5eNet := Clause_PartII_Line5eCaNet(f, p);
    var l7 := Clause_PartII_Line7CaNet(f, p);
    var l10Int := Clause_PartII_Line10InterestCa(f);
    var l14Char := Clause_PartII_Line14CharityCa(f, p);
    var l18 := Clause_PartII_Line18Subtotal(f, p);
    var l22 := Clause_PartII_Line22MiscGross(f);
    var l24 := Clause_PartII_Line24MiscFloor(f);
    var l25 := Clause_PartII_Line25MiscNet(f);
    var l26 := Clause_PartII_Line26Total(f, p);
    var l28 := Clause_PartII_Line28Combined(f, p);
    var l29Red := Clause_PartII_Line29Reduction(f, p);
    var l29 := Clause_PartII_Line29AfterPhaseout(f, p);
    var stdDed := Clause_PartII_CaStandardDeduction(f.filingStatus);
    var l30 := Clause_PartII_Line30FinalDeduction(f, p);

    ReturnSnapshot(
      line10ColA := l10A,
      line10ColB := l10B,
      line10ColC := l10C,
      line26ColA := l26A,
      line26ColB := l26B,
      line26ColC := l26C,
      line27ColA := l27A,
      line27ColB := l27B,
      line27ColC := l27C,
      totalSubtractions := totSub,
      totalAdditions := totAdd,
      caAgi := caAgi,
      line4MedicalCa := l4,
      line5eColA := l5eA,
      line5eColB := l5eB,
      line5eColC := l5eC,
      line5eCaNet := l5eNet,
      line7TaxesCa := l7,
      line10InterestCa := l10Int,
      line14CharityCa := l14Char,
      line18SubtotalCa := l18,
      line22MiscGross := l22,
      line24MiscFloor := l24,
      line25MiscNet := l25,
      line26TotalItemized := l26,
      line28CombinedItemized := l28,
      line29PhaseoutReduction := l29Red,
      line29AfterPhaseout := l29,
      caStandardDeduction := stdDed,
      line30FinalDeduction := l30
    )
  }

  predicate ReturnObeys_ScheduleCA(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    r == ExpectedReturn(f, p)
  }

  // Typed helper to keep conditional violation appends clean in Dafny 4.11.
  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_ScheduleCA(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_ScheduleCA(f, p, r)| == 0 ==> ReturnObeys_ScheduleCA(f, p, r)
  {
    var e := ExpectedReturn(f, p);
    CheckEq("CA-SchCA-PartI", "Line10ColA", "Total income Col A mismatch", e.line10ColA, r.line10ColA) +
    CheckEq("CA-SchCA-PartI", "Line10ColB", "Total income subtractions Col B mismatch", e.line10ColB, r.line10ColB) +
    CheckEq("CA-SchCA-PartI", "Line10ColC", "Total income additions Col C mismatch", e.line10ColC, r.line10ColC) +
    CheckEq("CA-SchCA-PartI", "Line26ColA", "Total adjustments Col A mismatch", e.line26ColA, r.line26ColA) +
    CheckEq("CA-SchCA-PartI", "Line26ColB", "Total adjustments Col B (incl. HSA) mismatch", e.line26ColB, r.line26ColB) +
    CheckEq("CA-SchCA-PartI", "Line26ColC", "Total adjustments Col C mismatch", e.line26ColC, r.line26ColC) +
    CheckEq("CA-SchCA-PartI", "Line27ColA", "Net Line 27 Col A mismatch", e.line27ColA, r.line27ColA) +
    CheckEq("CA-SchCA-PartI", "Line27ColB", "Net Line 27 Col B mismatch", e.line27ColB, r.line27ColB) +
    CheckEq("CA-SchCA-PartI", "Line27ColC", "Net Line 27 Col C mismatch", e.line27ColC, r.line27ColC) +
    CheckEq("CA-SchCA-PartI", "TotalSubtractions", "Total AGI subtractions mismatch", e.totalSubtractions, r.totalSubtractions) +
    CheckEq("CA-SchCA-PartI", "TotalAdditions", "Total AGI additions mismatch", e.totalAdditions, r.totalAdditions) +
    CheckEq("CA-RTC-17072", "CA_AGI", "CA AGI bridge mismatch", e.caAgi, r.caAgi) +
    CheckEq("CA-SchCA-PartII", "Line4Medical", "Medical deduction (7.5% floor) mismatch", e.line4MedicalCa, r.line4MedicalCa) +
    CheckEq("CA-RTC-17220", "Line5eColA", "SALT Col A federal cap mismatch", e.line5eColA, r.line5eColA) +
    CheckEq("CA-RTC-17220", "Line5eColB", "SALT Col B state income/sales tax disallowance mismatch", e.line5eColB, r.line5eColB) +
    CheckEq("CA-RTC-17220", "Line5eColC", "SALT Col C excess-over-cap addback mismatch", e.line5eColC, r.line5eColC) +
    CheckEq("CA-RTC-17220", "Line5eCaNet", "Net CA taxes deducted on Line 5e mismatch", e.line5eCaNet, r.line5eCaNet) +
    CheckEq("CA-RTC-17220", "Line7TaxesCa", "Total CA taxes deducted mismatch", e.line7TaxesCa, r.line7TaxesCa) +
    CheckEq("CA-SchCA-PartII", "Line10Interest", "CA mortgage/investment interest mismatch", e.line10InterestCa, r.line10InterestCa) +
    CheckEq("CA-RTC-17275.5", "Line14Charity", "CA charitable deduction mismatch", e.line14CharityCa, r.line14CharityCa) +
    CheckEq("CA-SchCA-PartII", "Line18Subtotal", "Itemized subtotal before 2% misc mismatch", e.line18SubtotalCa, r.line18SubtotalCa) +
    CheckEq("CA-SchCA-PartII", "Line22MiscGross", "2% misc gross deductions mismatch", e.line22MiscGross, r.line22MiscGross) +
    CheckEq("CA-SchCA-PartII", "Line24MiscFloor", "2% misc AGI floor mismatch", e.line24MiscFloor, r.line24MiscFloor) +
    CheckEq("CA-SchCA-PartII", "Line25MiscNet", "2% misc net deductions mismatch", e.line25MiscNet, r.line25MiscNet) +
    CheckEq("CA-SchCA-PartII", "Line26Total", "Total itemized deductions mismatch", e.line26TotalItemized, r.line26TotalItemized) +
    CheckEq("CA-SchCA-PartII", "Line28Combined", "Combined itemized deductions mismatch", e.line28CombinedItemized, r.line28CombinedItemized) +
    CheckEq("CA-SchCA-PartII", "Line29Reduction", "High-income itemized phaseout reduction mismatch", e.line29PhaseoutReduction, r.line29PhaseoutReduction) +
    CheckEq("CA-SchCA-PartII", "Line29AfterPhaseout", "Itemized deductions after phaseout mismatch", e.line29AfterPhaseout, r.line29AfterPhaseout) +
    CheckEq("CA-SchCA-PartII", "CaStandardDeduction", "CA standard deduction mismatch", e.caStandardDeduction, r.caStandardDeduction) +
    CheckEq("CA-SchCA-PartII", "Line30FinalDeduction", "Final CA deduction max(itemized, standard) mismatch", e.line30FinalDeduction, r.line30FinalDeduction)
  }

  function Check_ScheduleCA_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_ScheduleCA_Default(f, r)| == 0 <==> ReturnObeys_ScheduleCA(f, DEFAULT_POLICY, r)
  {
    Check_ScheduleCA(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 8b. Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17087a_SocialSecuritySub", [
        CaSourceIds.CA_RTC_s17087__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_6_social_security_benefits__b01
      ]),
      ClauseCitation("Clause_17087b_Tier2RrbSub", [
        CaSourceIds.CA_RTC_s17087__b,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_5a_and_line_5b_pensions_and_annuities__b01
      ]),
      ClauseCitation("Clause_17087c_RailroadSickPaySub", [CaSourceIds.CA_RTC_s17087__c]),
      ClauseCitation("Clause_17133_UsTreasuryInterestSub", [
        CaSourceIds.CA_RTC_s17133__text,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2_taxable_interest__b01
      ]),
      ClauseCitation("Clause_PartI_B1_CaStateTaxRefundSub", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_PartI_B7_UnemploymentSub", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_PartI_B8b_CaLotterySub", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01]),
      ClauseCitation("Clause_PartI_B8f_UnqualifiedHsaDistSub", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b03]),
      ClauseCitation("Clause_PartI_B8no_CfcAndGiltiSub", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b03]),
      ClauseCitation("Clause_PartI_B8p_FedEblBackoutSub", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b04]),
      ClauseCitation("Clause_PartI_B8sz_OtherSpecificSubs", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b13,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_17276_24_NolSuspensionApplies", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b03]),
      ClauseCitation("Clause_PartI_B9b_NolAndDisasterSub", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_PartI_Line10ColB", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_PartI_A1h_EmployerHsaAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__h_other_earned_income__b02]),
      ClauseCitation("Clause_PartI_A2b_HsaEarningsAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2_taxable_interest__b03]),
      ClauseCitation("Clause_PartI_A2b_NonCaMuniInterestAdd", [
        CaSourceIds.CA_RTC_s17133__text,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2_taxable_interest__b03
      ]),
      ClauseCitation("Clause_PartI_A3b_NonCaDividendAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_3_ordinary_dividends__b01]),
      ClauseCitation("Clause_PartI_B3_Ab80IneligibleExpensesAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_3_business_income_or_loss__b02]),
      ClauseCitation("Clause_PartI_B8a_FedNolAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01]),
      ClauseCitation("Clause_PartI_B8c_CodNonConformingAdd", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b02
      ]),
      ClauseCitation("Clause_PartI_B8d_ForeignEarnedIncomeAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b02]),
      ClauseCitation("Clause_PartI_B8e_ArcherMsaToHsaAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b02]),
      ClauseCitation("Clause_461l_CaEblThreshold", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b21]),
      ClauseCitation("Clause_PartI_B8p_Ca461lEblAdd", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b04]),
      ClauseCitation("Clause_PartI_B8z_OtherNonConformingAdds", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b03,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b04
      ]),
      ClauseCitation("Clause_PartI_Line10ColC", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_PartI_Line10ColA", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_27_total__b01]),
      ClauseCitation("Clause_PartI_C13_HsaDeductionDisallowed", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_PartI_Line26ColB", [
        CaSourceIds.CA_RTC_s17072__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08
      ]),
      ClauseCitation("Clause_PartI_Line26ColC", [
        CaSourceIds.CA_RTC_s17072__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08
      ]),
      ClauseCitation("Clause_PartI_TotalAgiSubtractions", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08]),
      ClauseCitation("Clause_PartI_TotalAgiAdditions", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08]),
      ClauseCitation("Clause_PartI_CaAgi", [
        CaSourceIds.CA_RTC_s17072__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08
      ]),
      ClauseCitation("Clause_PartII_Line3_MedicalFloor", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_PartII_Line4_MedicalAllowed", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_17220_FedSaltCap", [
        CaSourceIds.CA_RTC_s17220__c,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_PartII_Line5d_TotalTaxes", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_PartII_Line5eColA", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_PartII_Line5eColB", [
        CaSourceIds.CA_RTC_s17220__a,
        CaSourceIds.CA_RTC_s17220__b,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_PartII_Line5eColC", [
        CaSourceIds.CA_RTC_s17220__c,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_PartII_Line5eCaNet", [
        CaSourceIds.CA_RTC_s17220__a,
        CaSourceIds.CA_RTC_s17220__b,
        CaSourceIds.CA_RTC_s17220__c
      ]),
      ClauseCitation("Clause_17220d_Line6CaNet", [CaSourceIds.CA_RTC_s17220__d]),
      ClauseCitation("Clause_PartII_Line7CaNet", [CaSourceIds.CA_RTC_s17220__d]),
      ClauseCitation("Clause_PartII_CaAcqDebtLimit", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22]),
      ClauseCitation("Clause_PartII_CaHomeEquityLimit", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22]),
      ClauseCitation("Clause_PartII_Line10InterestCa", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22]),
      ClauseCitation("Clause_PartII_CharityCashPct", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22]),
      ClauseCitation("Clause_PartII_CashCharityCap", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22]),
      ClauseCitation("Clause_17275_5f_ConservationAllowed", [CaSourceIds.CA_RTC_s17275_5__f]),
      ClauseCitation("Clause_PartII_Line14CharityCa", [
        CaSourceIds.CA_RTC_s17275_5__f,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01
      ]),
      ClauseCitation("Clause_PartII_Line15CasualtyCa", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line16OtherCa", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01
      ]),
      ClauseCitation("Clause_PartII_Line18Subtotal", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line22MiscGross", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line24MiscFloor", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line25MiscNet", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line26Total", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line28Combined", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line29PhaseoutThreshold", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line29Reduction", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line29AfterPhaseout", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_CaStandardDeduction", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line30FinalDeduction", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17072_ScheduleCA_Conformity",
      coveredSections := [
        CaSourceIds.SEC_CA_RTC_s17072,
        CaSourceIds.SEC_CA_RTC_s17087,
        CaSourceIds.SEC_CA_RTC_s17133,
        CaSourceIds.SEC_CA_RTC_s17220,
        CaSourceIds.SEC_CA_RTC_s17275_5
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17072__b, "Educator expense non-conformity (IRC § 62(a)(2)(D)) is an upstream Schedule CA Part I Section C Line 11 adjustment supplied via otherAdjColB."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17072__c, "Whistleblower attorney fees non-conformity (IRC § 62(a)(21)) is an upstream Schedule CA Part I Section C Line 24i adjustment supplied via otherAdjColB."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__a, "Good-faith substantiation relief under IRC § 170(f)(8) is an evidentiary audit determination upstream of Schedule CA arithmetic."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__b, "Non-conformity to IRC § 170(f)(10)(F) charitable split-dollar excise tax applies to exempt organizations, not individual Form 540."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__c, "Qualified appraisal and appraiser requirements under IRC § 170(f)(11)(E) are evidentiary substantiation facts upstream of nonCashCharityCa."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__d, "Non-conformity to IRC § 170(f)(13) historic-district building contribution rules is an upstream charitable deduction fact."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__e, "Non-conformity to IRC § 170(f)(18) donor-advised fund sponsoring-organization rules is an upstream charitable eligibility fact.")
      ]
    )
  }

  // =========================================================================
  // 9. Machine-Checked Z3 Theorems (Soundness, Uniqueness, Statutory Bounds,
  //    Conflict Divergence & Boundary Proofs)
  // =========================================================================

  // Theorem 1: Soundness (completeness of violation detector).
  lemma CheckScheduleCASound(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    ensures |Check_ScheduleCA(f, p, r)| == 0 <==> ReturnObeys_ScheduleCA(f, p, r)
  {}

  // Theorem 2: Uniqueness (zero loophole — only one valid return per facts & policy).
  lemma ReturnSnapshotIsUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_ScheduleCA(f, p, r1)
    requires ReturnObeys_ScheduleCA(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 3: CA AGI bridge conservation identity.
  lemma CaAgiBridgeConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var e := ExpectedReturn(f, p);
      e.caAgi == f.fedAgi - e.totalSubtractions + e.totalAdditions &&
      e.caAgi == e.line27ColA - e.line27ColB + e.line27ColC
  {}

  // Theorem 4: Social Security (§ 17087(a)) & Unemployment Compensation are 100% exempt in CA.
  // Adding Δ >= 0 of taxable SS or UI to both federal AGI and the exclusion line leaves CA AGI unchanged.
  lemma SocialSecurityAndUiFullyExcluded(f: Facts, deltaSS: Dollars, deltaUI: Dollars)
    requires ValidFacts(f) && deltaSS >= 0 && deltaUI >= 0
    ensures var f2 := f.(
        fedAgi := f.fedAgi + deltaSS + deltaUI,
        fedSocialSecurityTaxable := f.fedSocialSecurityTaxable + deltaSS,
        unemploymentComp := f.unemploymentComp + deltaUI
      );
      ValidFacts(f2) && Clause_PartI_CaAgi(f2) == Clause_PartI_CaAgi(f)
  {}

  // Theorem 5: CA Property Taxes are 100% uncapped and state/local income/sales taxes are 0% deductible
  // under the active full-Line-5a disallowance rule, regardless of federal SALT cap ($40k/$20k or $10k/$5k).
  lemma CaPropertyTaxUncapped(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires p.salt5aRule == FullLine5aDisallowed
    ensures Clause_PartII_Line5eCaNet(f, p) == f.realEstateTaxes5b + f.personalPropertyTaxes5c
  {}

  // Theorem 6: SALT cap choice divergence witness (OBBBA $40k vs TCJA $10k diverge at $30k Single).
  lemma SaltCapChoiceDivergesAt30k(f: Facts)
    requires ValidFacts(f)
    requires f.filingStatus == Single
    requires Clause_PartII_Line5d_TotalTaxes(f) == 30_000
    ensures Clause_PartII_Line5eColA(f, FedSaltCap_OBBBA_40k) == 30_000
    ensures Clause_PartII_Line5eColA(f, FedSaltCap_TCJA_10k) == 10_000
    ensures Clause_PartII_Line5eColA(f, FedSaltCap_OBBBA_40k) != Clause_PartII_Line5eColA(f, FedSaltCap_TCJA_10k)
    ensures Clause_PartII_Line5eColC(f, FedSaltCap_OBBBA_40k) == 0
    ensures Clause_PartII_Line5eColC(f, FedSaltCap_TCJA_10k) == 20_000
  {}

  // Theorem 7: SALT cap choice conflict-zone boundary (agree identically below TCJA cap).
  lemma SaltCapChoiceAgreesBelowTcjaCap(f: Facts)
    requires ValidFacts(f)
    requires Clause_PartII_Line5d_TotalTaxes(f) <= Clause_17220_FedSaltCap(f.filingStatus, FedSaltCap_TCJA_10k)
    ensures Clause_PartII_Line5eColA(f, FedSaltCap_OBBBA_40k) == Clause_PartII_Line5eColA(f, FedSaltCap_TCJA_10k)
    ensures Clause_PartII_Line5eColC(f, FedSaltCap_OBBBA_40k) == Clause_PartII_Line5eColC(f, FedSaltCap_TCJA_10k)
  {}

  // Theorem 8: SALT cap choice is 100% tax-neutral for CA net deductible taxes under FullLine5aDisallowed.
  lemma SaltCapChoiceTaxNeutralForCA(f: Facts)
    requires ValidFacts(f)
    ensures var pObbba := DEFAULT_POLICY.(saltCapRule := FedSaltCap_OBBBA_40k, salt5aRule := FullLine5aDisallowed);
            var pTcja  := DEFAULT_POLICY.(saltCapRule := FedSaltCap_TCJA_10k,  salt5aRule := FullLine5aDisallowed);
            Clause_PartII_Line5eCaNet(f, pObbba) == Clause_PartII_Line5eCaNet(f, pTcja)
  {}

  // Theorem 9: Line 5a subtraction-order divergence witness above the federal cap.
  lemma Line5aDisallowanceDivergesAboveCap(f: Facts)
    requires ValidFacts(f)
    requires f.filingStatus == Single
    requires f.stateLocalIncomeOrSalesTax5a == 50_000
    requires f.realEstateTaxes5b == 10_000
    requires f.personalPropertyTaxes5c == 0
    ensures var pFull := DEFAULT_POLICY.(saltCapRule := FedSaltCap_OBBBA_40k, salt5aRule := FullLine5aDisallowed);
            var pCap  := DEFAULT_POLICY.(saltCapRule := FedSaltCap_OBBBA_40k, salt5aRule := CapLine5aAtColA);
            Clause_PartII_Line5eCaNet(f, pFull) == 10_000 &&
            Clause_PartII_Line5eCaNet(f, pCap)  == 20_000 &&
            Clause_PartII_Line5eCaNet(f, pFull) != Clause_PartII_Line5eCaNet(f, pCap)
  {}

  // Theorem 10: Line 5a subtraction-order boundary (agree whenever 5a <= federal cap).
  lemma Line5aDisallowanceAgreesUpToCap(f: Facts, rule: FedSaltCapRule)
    requires ValidFacts(f)
    requires f.stateLocalIncomeOrSalesTax5a <= Clause_17220_FedSaltCap(f.filingStatus, rule)
    ensures var pFull := DEFAULT_POLICY.(saltCapRule := rule, salt5aRule := FullLine5aDisallowed);
            var pCap  := DEFAULT_POLICY.(saltCapRule := rule, salt5aRule := CapLine5aAtColA);
            Clause_PartII_Line5eColB(f, pFull) == Clause_PartII_Line5eColB(f, pCap)
  {}

  // Theorem 11: Charitable cash limit divergence witness (50% CA vs 60% federal).
  lemma CharityCashLimitDivergesBetween50And60(f: Facts)
    requires ValidFacts(f)
    requires f.fedAgi == 100_000
    requires f.cashCharityGifts == 60_000
    ensures var p50 := DEFAULT_POLICY.(charityCashRule := CaCashLimit50Pct);
            var p60 := DEFAULT_POLICY.(charityCashRule := FedCashLimit60Pct);
            Clause_PartII_Line14CharityCa(f, p60) - Clause_PartII_Line14CharityCa(f, p50) == 10_000
  {}

  // Theorem 12: Charitable cash limit boundary (agree up to 50% of positive federal AGI).
  lemma CharityCashLimitAgreesUpTo50Pct(f: Facts)
    requires ValidFacts(f)
    requires f.cashCharityGifts <= Clause_PartII_CashCharityCap(f.fedAgi, CaCashLimit50Pct)
    ensures var p50 := DEFAULT_POLICY.(charityCashRule := CaCashLimit50Pct);
            var p60 := DEFAULT_POLICY.(charityCashRule := FedCashLimit60Pct);
            Clause_PartII_Line14CharityCa(f, p50) == Clause_PartII_Line14CharityCa(f, p60)
  {
    RoundRatioMonotone(Pos(f.fedAgi) * CA_CHARITY_CASH_LIMIT_PCT, Pos(f.fedAgi) * FED_CHARITY_CASH_LIMIT_PCT, 100);
  }

  // Theorem 13: Statutory non-negativity & standard deduction floor.
  lemma DeductionBoundsAndStandardFloor(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var e := ExpectedReturn(f, p);
      e.line4MedicalCa >= 0 &&
      e.line25MiscNet >= 0 &&
      e.line28CombinedItemized >= 0 &&
      e.line29AfterPhaseout >= 0 &&
      e.line30FinalDeduction >= e.caStandardDeduction &&
      e.caStandardDeduction > 0
  {}

  // Theorem 14: Line 29 high-income phaseout is strictly zero at or below filing-status threshold.
  lemma ItemizedPhaseoutZeroAtOrBelowThreshold(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.fedAgi <= Clause_PartII_Line29PhaseoutThreshold(f.filingStatus)
    ensures Clause_PartII_Line29Reduction(f, p) == 0 &&
            Clause_PartII_Line29AfterPhaseout(f, p) == Clause_PartII_Line28Combined(f, p)
  {}

  // Theorem 15: NOL suspension enforces zero non-disaster NOL carryover at/above $1M.
  lemma NolSuspensionEnforcedAbove1M(f: Facts)
    requires ValidFacts(f)
    requires f.caNetBusIncomeOrMagi >= CA_NOL_SUSPENSION_THRESHOLD
    ensures Clause_PartI_B9b_NolAndDisasterSub(f) == f.caDisasterLoss9b1
  {}
}
