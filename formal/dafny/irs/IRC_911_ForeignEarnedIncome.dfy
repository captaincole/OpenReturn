/*
 * Section 911: pay for work abroad that is left out of income, and the cost of a home abroad.
 * Form 2555, and the two Foreign Earned Income Tax Worksheets, for tax year 2025.
 *
 * One `Facts` value is one person: each spouse has a limit and a form of their own (26 CFR 1.911-5).
 *   - `Check_IRC_911` compares that person's Form 2555, lines 19 to 50.
 *   - `Check_IRC_911_Return` compares Schedule 1 lines 8d and 24j, which add the persons of the return.
 *   - `Check_IRC_911_f_RegularTax` compares the tax of Form 1040 line 16, section 911(f)(1)(A).
 *   - `Check_IRC_911_f_MinimumTax` compares Form 6251 line 7, section 911(f)(1)(B).
 *
 * Section 911(f) needs three other modules, and calls them: IRC_001j_RateSchedule (the tax at the
 * rates, and the Tax Table under $100,000), IRC_001h_CapitalGains (the lower rates for gains) and
 * IRC_055_AMT (the minimum tax). Each of the two taxes has two lawful amounts, and the checks take both and
 * no other: the worksheet's lines with their cents and one rounding at the end, and each line rounded
 * (1H-ROUND-ONCE of IRC_001h_CapitalGains).
 *
 * What the module does not cover:
 *   - Which place is a foreign country, where a home or an abode is, whether a residence is bona
 *     fide, whether an expense is reasonable, whether capital is material, and what a reasonable
 *     allowance for services is. These are inputs.
 *   - The part of a foreign tax credit that section 911(d)(6) denies (26 CFR 1.911-6(c), Form 1116
 *     line 12). The engine reports a gap for it.
 *   - Joint housing of two spouses with different periods, when the one with the shorter period claims it:
 *     only the expenses of that period count (26 CFR 1.911-5(a)(3)(i)). The expenses are an input.
 *   - The split of a move, a bonus or stock over two years (26 CFR 1.911-3(e)(4) and (5), 1.911-6(b)(2)).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"
include "IRC_001h_CapitalGains.dfy"
include "IRC_001j_RateSchedule.dfy"
include "IRC_055_AMT.dfy"

module IRC_911_ForeignEarnedIncome {
  import opened TaxCore
  import IrsSourceIds
  import Rates = IRC_001j_RateSchedule
  import Gains = IRC_001h_CapitalGains
  import MinimumTax = IRC_055_AMT

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsection (b)(2)(D): the exclusion amount. The statute prints the rule; the IRS prints the 2025 result.
  const EXCLUSION_b2Di := StatuteNumber(80000, "exclusion amount for any calendar year is $80,000", IrsSourceIds.USC_s911__b_2_D)
  const LAST_YEAR_BEFORE_b2Dii := StatuteNumber(2005, "beginning in a calendar year after 2005", IrsSourceIds.USC_s911__b_2_D)
  const ROUNDING_b2D := StatuteNumber(100, "next lowest multiple of $100", IrsSourceIds.USC_s911__b_2_D)
  const EXCLUSION_2025 := StatuteNumber(130000, "maximum exclusion amount has increased to $130,000", IrsSourceIds.CORPUS_irs_2555_inst_2025__what_s_new__b01)

  // Subsection (c): the housing cost amount.
  const BASE_RATE_c1Bi := StatuteNumber(16, "16 percent of the amount (computed on a daily basis)", IrsSourceIds.USC_s911__c_1)
  const LIMIT_RATE_c2Ai := StatuteNumber(30, "30 percent (adjusted as may be provided under subparagraph (B))", IrsSourceIds.USC_s911__c_2)

  // Subsection (d): who qualifies, and earned income.
  const FULL_DAYS_d1B := StatuteNumber(330, "at least 330 full days in such period", IrsSourceIds.USC_s911__d_1)
  const SERVICES_SHARE_d2B := StatuteNumber(30, "not in excess of 30 percent of his share of the net profits", IrsSourceIds.USC_s911__d_2)

  // Subsection (e)(2): how long a revocation lasts.
  const REELECTION_e2 := StatuteNumber(6, "before the 6th taxable year after the taxable year for which such revocation was made", IrsSourceIds.USC_s911__e)

  // Form 2555 lines 31 and 39.
  const DAYS_IN_YEAR := StatuteNumber(365, "days in your 2025 tax year (usually 365)", IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01)
  const DAYS_WITH_LEAP_DAY := StatuteNumber(366, "(366 days during a leap year)", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_16__b01)
  // Lines 35 and 39: "rounded to at least three places". The form prints the word, and shows the
  // places: 1.000. So the places are counted from what it shows.
  const ONE_IN_PLACES := StatuteNumber(1, "enter “1.000.”", IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01)
  const RATIO_PLACES_AT_LEAST: int := |ONE_IN_PLACES.printed| - |"enter “1..”"|

  // The base housing amount that 26 CFR 1.911-4(c) still describes: 16 percent of a salary.
  const GS14_SALARY_1982 := StatuteNumber(39689, "individual's taxable year begins is $39,689", IrsSourceIds.CFR_s1_911_4__f)

  // Arithmetic, not law: how many digits the decimal system has, and the cents in a dollar.
  const DECIMAL_BASE: int := |"0123456789"|
  const CENTS_PER_DOLLAR: int := PERCENT
  const FEBRUARY: int := 1 + 1

  // ---------------------------------------------------------------------------
  // Places where two official texts differ
  // ---------------------------------------------------------------------------

  // 26 CFR 1.911-3(d)(2) and 1.911-4(d)(3) against Form 2555 lines 35, 36, 39 and 40.
  datatype RatioReading = ExactFraction | RoundedDecimal
  const ACTIVE_RATIO_RULE: RuleChoice<RatioReading> := RuleChoice(
    id := "911-RATIO-PLACES",
    chosen := ExactFraction,
    rejected := RoundedDecimal,
    chosenSource := IrsSourceIds.USC_s911__b_2_A + "; " + IrsSourceIds.CFR_s1_911_3__f_ex2 + "; " + IrsSourceIds.CFR_s1_911_4__d_3,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01 + "; " + IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01,
    reason := "Lines 35 and 39 print the ratio as a decimal rounded to at least three places, and lines 36 and 40 multiply by that line. The statute computes the limit on a daily basis, and the regulations multiply by the fraction. Example 2 of 26 CFR 1.911-3(f): $75,000 × 181/365 is $37,192; three places give $37,200. The IRS page on figuring the exclusion does the same for 2025: 140/365 x $130,000 is $49,863; three places give $49,920. So lines 36 and 40 take the fraction. Lines 35 and 39 still print it, with the places of the filer, 3 or more, exactly rounded. The engine multiplies by three places (decision A28)."
  )

  // Form 2555 lines 29b and 32 against section 911(c)(1) and (2).
  datatype DailyReading = AmountForADayInCents | YearAmountTimesDays
  const ACTIVE_DAILY_AMOUNT_RULE: RuleChoice<DailyReading> := RuleChoice(
    id := "911-DAILY-AMOUNT-CENTS",
    chosen := AmountForADayInCents,
    rejected := YearAmountTimesDays,
    chosenSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01 + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01,
    rejectedSource := IrsSourceIds.USC_s911__c_1 + "; " + IrsSourceIds.USC_s911__c_2,
    reason := "The statute takes 16 (30) percent of the amount computed on a daily basis, times the days. It does not say that the amount for a day is rounded. The form rounds it to the cent: $56.99 and $106.85. So does the Treasury in the daily column of its yearly notice under section 911(c)(2)(B). For 276 days the limit is $29,491, and $29,490 without that rounding."
  )

  // 26 CFR 1.911-4(c) against section 911(c)(1)(B).
  datatype BaseReading = SixteenPercentOfTheExclusion | SixteenPercentOfASalary
  const ACTIVE_BASE_AMOUNT_RULE: RuleChoice<BaseReading> := RuleChoice(
    id := "911-BASE-AMOUNT-GS14",
    chosen := SixteenPercentOfTheExclusion,
    rejected := SixteenPercentOfASalary,
    chosenSource := IrsSourceIds.USC_s911__c_1,
    rejectedSource := IrsSourceIds.CFR_s1_911_4__c,
    reason := "The regulation takes 16 percent of the salary of a federal employee at step 1 of grade GS-14. The statute has taken 16 percent of the exclusion amount since 2006, and the regulation was not changed. The only salary that the regulation prints is that of 1982."
  )

  // Section 911(d)(1)(A) against the Form 2555 instructions for Part II.
  datatype AlienReading = NationalsOfTreatyCountriesToo | CitizensOnly
  const ACTIVE_ALIEN_RULE: RuleChoice<AlienReading> := RuleChoice(
    id := "911-RESIDENCE-TEST-ALIENS",
    chosen := NationalsOfTreatyCountriesToo,
    rejected := CitizensOnly,
    chosenSource := IrsSourceIds.CORPUS_irs_2555_inst_2025__part_ii_taxpayers_qualifying_under__b01,
    rejectedSource := IrsSourceIds.USC_s911__d_1,
    reason := "The statute opens the residence test to a citizen of the United States. The instructions open it also to a resident alien who is a national of a country with an income tax treaty. The treaties forbid worse treatment of those nationals, and Rev. Rul. 91-58 applies that to section 911."
  )

  // 26 CFR 1.911-2(a)(1) against 26 CFR 1.911-3(d)(3) and the line 31 instructions.
  datatype TaxHomeReading = ThroughoutTheResidence | WhileBothTestsAreMet
  const ACTIVE_TAX_HOME_RULE: RuleChoice<TaxHomeReading> := RuleChoice(
    id := "911-TAX-HOME-DURING-RESIDENCE",
    chosen := ThroughoutTheResidence,
    rejected := WhileBothTestsAreMet,
    chosenSource := IrsSourceIds.CFR_s1_911_2__a + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__who_qualifies__b01,
    rejectedSource := IrsSourceIds.CFR_s1_911_3__d_3 + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__line_31__b01,
    reason := "OPEN: for a tax professional. The residence can start before the tax home moves abroad. 26 CFR 1.911-2(a)(1) says who is a qualified individual: the tax home is in a foreign country throughout the period of bona fide residence. Section 911(d)(1) has no such word. 26 CFR 1.911-3(d)(3) counts the days within the period during which the individual met the tax home requirement and the residence requirement, and the line 31 instructions say the same; so the part of the residence with a foreign tax home could be the period, if it includes an entire taxable year. No text settles the case, so the words of the regulation on who qualifies are followed. The engine does the same. Example: a residence since November 15, 2023, a foreign tax home since February 1, 2024. There is no exclusion for 2025; by the other reading there are 365 days."
  )

  // 26 CFR 1.911-7(b)(1) against section 911(e)(2).
  datatype RevocationReading = TheSameElection | EveryElection
  const ACTIVE_REVOCATION_RULE: RuleChoice<RevocationReading> := RuleChoice(
    id := "911-REVOCATION-SCOPE",
    chosen := TheSameElection,
    rejected := EveryElection,
    chosenSource := IrsSourceIds.CFR_s1_911_7__b_1,
    rejectedSource := IrsSourceIds.USC_s911__e,
    reason := "There are two elections, one for pay and one for housing, and section 911(a) makes them separately. After a revocation the statute bars another election under this section. The regulation bars only the same election. The regulation says what another election means, so it is followed."
  )

  // The instructions for line 20 against section 911(d)(2)(B).
  datatype NetProfitReading = AfterHalfOfSelfEmploymentTax | BeforeIt
  const ACTIVE_NET_PROFIT_RULE: RuleChoice<NetProfitReading> := RuleChoice(
    id := "911-TRADE-BUSINESS-NET-PROFIT-BASIS",
    chosen := AfterHalfOfSelfEmploymentTax,
    rejected := BeforeIt,
    chosenSource := IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01 + "; " + IrsSourceIds.USC_s164__f,
    rejectedSource := IrsSourceIds.USC_s911__d_2,
    reason := "Section 911(d)(2)(B) limits earned income to 30 percent of the net profits and does not define them. Section 164(f)(2) treats the deduction for one-half of self-employment tax as attributable to the business, for all of chapter 1. So the net profits are after it, as the line 20 instructions say. Example 3 of Pub. 54 leaves it out."
  )

  // Pub. 54 example 4 against section 911(d)(2)(B) and 26 CFR 1.911-3(b)(2).
  datatype LossReading = NoLimitWithoutNetProfits | LimitIsZero
  const ACTIVE_LOSS_RULE: RuleChoice<LossReading> := RuleChoice(
    id := "911-NET-LOSS-NO-LIMIT",
    chosen := NoLimitWithoutNetProfits,
    rejected := LimitIsZero,
    chosenSource := IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05,
    rejectedSource := IrsSourceIds.USC_s911__d_2 + "; " + IrsSourceIds.CFR_s1_911_3__b_2,
    reason := "A business with material capital has a net loss. Thirty percent of no profits is 0, and the regulation says that earned income shall in no case exceed it. The courts read the same words otherwise: the limit is for a business that realizes net profits (Brewster v. Commissioner, 55 T.C. 251, affirmed 473 F.2d 160). Pub. 54, example 4, follows them: with a net loss, the limit does not apply. Net profits are the same amount in both rules, after one-half of self-employment tax (911-TRADE-BUSINESS-NET-PROFIT-BASIS)."
  )

  // The Form 2555 line 36 limit against 26 CFR 1.911-4(d)(1).
  datatype ExclusionCapReading = CapIsForeignEarnedIncome | CapIsEmployerAmounts
  const ACTIVE_EXCLUSION_CAP_RULE: RuleChoice<ExclusionCapReading> := RuleChoice(
    id := "911-LINE36-CAP",
    chosen := CapIsForeignEarnedIncome,
    rejected := CapIsEmployerAmounts,
    chosenSource := IrsSourceIds.CFR_s1_911_4__d_1,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01,
    reason := "The regulation excludes the lesser of the housing cost amount attributable to employer provided amounts, or the foreign earned income. Line 36 says: not more than line 34, the employer provided amounts. They differ only when the housing cost amount is more than the foreign earned income of a person who is both employed and self-employed. Example: housing cost $18,200, pay $5,000, self-employment $5,000. The regulation excludes $9,100 as housing, the form $5,000, and the pay exclusion takes the rest of the $10,000 in both. The amount carried to 2026 differs: $9,100 by the regulation, $13,200 by the form."
  )

  // The note above Form 2555 Part IX against section 911(c)(4)(C).
  datatype PartIXReading = WheneverAnAmountIsLeft | OnlyWithBothConditions
  const ACTIVE_PART_IX_RULE: RuleChoice<PartIXReading> := RuleChoice(
    id := "911-PART-IX-CONDITIONS",
    chosen := WheneverAnAmountIsLeft,
    rejected := OnlyWithBothConditions,
    chosenSource := IrsSourceIds.USC_s911__c_4_C + "; " + IrsSourceIds.CFR_s1_911_4__e_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01,
    reason := "The form says: complete Part IX only if line 33 is more than line 36 and line 27 is more than line 43. Without the first, the carryover from 2024 is never deducted. The statute allows it to the extent of the limitation, with no such condition. Without the second, no line holds the amount carried to 2026; examples 6 and 8 of 26 CFR 1.911-4(f) carry it over."
  )

  // The line 44 instructions against Pub. 54 example 2.
  datatype TaxDeductionReading = HalfOfSelfEmploymentTaxToo | ExpensesOnly
  const ACTIVE_TAX_DEDUCTION_RULE: RuleChoice<TaxDeductionReading> := RuleChoice(
    id := "911-LINE44-SELF-EMPLOYMENT-TAX",
    chosen := HalfOfSelfEmploymentTaxToo,
    rejected := ExpensesOnly,
    chosenSource := IrsSourceIds.USC_s164__f + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__line_44__b01,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b04,
    reason := "Line 44 names the deductible part of self-employment tax. Example 2 of Pub. 54, a self-employed person, has only the business expenses there. Section 164(f)(2) treats the deduction as attributable to the business, so section 911(d)(6) reaches it. The IRS page on figuring the exclusion adds it to the expenses in its own example."
  )

  // 26 CFR 1.911-6(a) against the Form 2555 instructions for Part VIII.
  datatype ShareReading = ShareOfThePayExclusion | ShareOfBothExclusions
  const ACTIVE_BUSINESS_SHARE_RULE: RuleChoice<ShareReading> := RuleChoice(
    id := "911-LINE44-HOUSING-SHARE",
    chosen := ShareOfThePayExclusion,
    rejected := ShareOfBothExclusions,
    chosenSource := IrsSourceIds.CFR_s1_911_6__a_p3,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_inst_2025__part_viii_taxpayers_claiming_the__b01,
    reason := "A person has pay from an employer and income from a business. Which exclusion takes back a part of the business expenses? The instructions prorate by all excluded income, line 43. The regulation says that the amount excluded under section 911(a)(1) is deemed to include a pro rata amount of the self-employment income: that is line 42. The housing exclusion is only for employer provided amounts, so no business income is in it. Pub. 54 also takes the foreign earned income exclusion alone. A moving expense is different: 26 CFR 1.911-6(b)(3) takes all amounts excluded under section 911(a). Example: $100,000 of each kind, $40,000 of expenses, line 36 $9,100, line 42 $130,000. Line 44 is $26,000 by the regulation and $27,820 by line 43."
  )

  // 26 CFR 1.911-6(d) against the examples of Pub. 54.
  datatype AllocationReading = AllocationIsExact | AllocationInFourPlaces
  const ACTIVE_ALLOCATION_RULE: RuleChoice<AllocationReading> := RuleChoice(
    id := "911-LINE44-SHARE-PLACES",
    chosen := AllocationIsExact,
    rejected := AllocationInFourPlaces,
    chosenSource := IrsSourceIds.CFR_s1_911_6__d_ex1 + "; " + IrsSourceIds.CFR_s1_911_6__d_ex2,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05,
    reason := "The regulation multiplies the deductions by the fraction: $500,000 × $75,000/1,000,000. The examples of Pub. 54 first round the fraction to four places. The form prints no share for line 44 and allows no rounding of it, unlike lines 35 and 39. The IRS page on figuring the exclusion does the same: ($130,000 ÷ $150,000) x ($50,000 + $7,065) is $49,456; four places give $49,458."
  )

  // The Foreign Earned Income Tax Worksheets, line 2a, against section 911(f)(1).
  datatype StackReading = HousingDeductionToo | ExcludedAmountsOnly
  const ACTIVE_STACK_RULE: RuleChoice<StackReading> := RuleChoice(
    id := "911F-HOUSING-DEDUCTION",
    chosen := HousingDeductionToo,
    rejected := ExcludedAmountsOnly,
    chosenSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b01 + "; " + IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b01,
    rejectedSource := IrsSourceIds.USC_s911__f_1 + "; " + IrsSourceIds.USC_s911__f_1_A,
    reason := "OPEN: for a tax professional. Section 911(f)(1) adds back the amount excluded from gross income under subsection (a). The housing deduction of a self-employed person is not such an amount: subsection (c)(4)(A) treats it as a deduction. The worksheets add it back too, line 50 with line 45. The Chief Counsel explains why (CCA 201313023): the exclusion and the deduction are to give the same tax, and one deduction with no add-back was not the intent of the statute. Example, single, line 45 $108,986, line 50 $15,257, taxable income $25,000: the worksheets tax the last $25,000 of $149,243, the words of the statute the last $25,000 of $133,986."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_RATIO_RULE.id, "IRC_911_ForeignEarnedIncome", "form_mechanics",
        "ExactFraction", "RoundedDecimal",
        ACTIVE_RATIO_RULE.chosenSource, ACTIVE_RATIO_RULE.rejectedSource,
        "The ratio of line 35 or line 39 has more places than the form prints",
        ACTIVE_RATIO_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DAILY_AMOUNT_RULE.id, "IRC_911_ForeignEarnedIncome", "delegated_table",
        "AmountForADayInCents", "YearAmountTimesDays",
        ACTIVE_DAILY_AMOUNT_RULE.chosenSource, ACTIVE_DAILY_AMOUNT_RULE.rejectedSource,
        "Housing is claimed and the qualifying days are fewer than the days of the year",
        ACTIVE_DAILY_AMOUNT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_BASE_AMOUNT_RULE.id, "IRC_911_ForeignEarnedIncome", "effective_date",
        "SixteenPercentOfTheExclusion", "SixteenPercentOfASalary",
        ACTIVE_BASE_AMOUNT_RULE.chosenSource, ACTIVE_BASE_AMOUNT_RULE.rejectedSource,
        "Housing is claimed",
        ACTIVE_BASE_AMOUNT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ALIEN_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "NationalsOfTreatyCountriesToo", "CitizensOnly",
        ACTIVE_ALIEN_RULE.chosenSource, ACTIVE_ALIEN_RULE.rejectedSource,
        "A resident alien who is a national of a treaty country uses the residence test",
        ACTIVE_ALIEN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TAX_HOME_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "ThroughoutTheResidence", "WhileBothTestsAreMet",
        ACTIVE_TAX_HOME_RULE.chosenSource, ACTIVE_TAX_HOME_RULE.rejectedSource,
        "A bona fide residence is longer than the time with a foreign tax home",
        ACTIVE_TAX_HOME_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_REVOCATION_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "TheSameElection", "EveryElection",
        ACTIVE_REVOCATION_RULE.chosenSource, ACTIVE_REVOCATION_RULE.rejectedSource,
        "One election was revoked in the last five years, and the person makes the other",
        ACTIVE_REVOCATION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_NET_PROFIT_RULE.id, "IRC_911_ForeignEarnedIncome", "choice",
        "AfterHalfOfSelfEmploymentTax", "BeforeIt",
        ACTIVE_NET_PROFIT_RULE.chosenSource, ACTIVE_NET_PROFIT_RULE.rejectedSource,
        "Capital is a material income-producing factor of a business with net profits",
        ACTIVE_NET_PROFIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LOSS_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "NoLimitWithoutNetProfits", "LimitIsZero",
        ACTIVE_LOSS_RULE.chosenSource, ACTIVE_LOSS_RULE.rejectedSource,
        "Capital is a material income-producing factor of a business with no net profits",
        ACTIVE_LOSS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_EXCLUSION_CAP_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "CapIsForeignEarnedIncome", "CapIsEmployerAmounts",
        ACTIVE_EXCLUSION_CAP_RULE.chosenSource, ACTIVE_EXCLUSION_CAP_RULE.rejectedSource,
        "Employed and self-employed, with a housing cost amount above the foreign earned income",
        ACTIVE_EXCLUSION_CAP_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_PART_IX_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "WheneverAnAmountIsLeft", "OnlyWithBothConditions",
        ACTIVE_PART_IX_RULE.chosenSource, ACTIVE_PART_IX_RULE.rejectedSource,
        "A 2024 carryover with no housing deduction for 2025, or a deduction with no income left",
        ACTIVE_PART_IX_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TAX_DEDUCTION_RULE.id, "IRC_911_ForeignEarnedIncome", "choice",
        "HalfOfSelfEmploymentTaxToo", "ExpensesOnly",
        ACTIVE_TAX_DEDUCTION_RULE.chosenSource, ACTIVE_TAX_DEDUCTION_RULE.rejectedSource,
        "A self-employed person excludes foreign earned income",
        ACTIVE_TAX_DEDUCTION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_BUSINESS_SHARE_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "ShareOfThePayExclusion", "ShareOfBothExclusions",
        ACTIVE_BUSINESS_SHARE_RULE.chosenSource, ACTIVE_BUSINESS_SHARE_RULE.rejectedSource,
        "Business expenses together with a housing exclusion",
        ACTIVE_BUSINESS_SHARE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ALLOCATION_RULE.id, "IRC_911_ForeignEarnedIncome", "form_mechanics",
        "AllocationIsExact", "AllocationInFourPlaces",
        ACTIVE_ALLOCATION_RULE.chosenSource, ACTIVE_ALLOCATION_RULE.rejectedSource,
        "Line 44 is more than 0 and the share has more than four places",
        ACTIVE_ALLOCATION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_STACK_RULE.id, "IRC_911_ForeignEarnedIncome", "partial_conflict",
        "HousingDeductionToo", "ExcludedAmountsOnly",
        ACTIVE_STACK_RULE.chosenSource, ACTIVE_STACK_RULE.rejectedSource,
        "A return with a housing deduction and taxable income",
        ACTIVE_STACK_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Dates
  // ---------------------------------------------------------------------------

  // A calendar day. `number` counts the days since the first day of the tax year, which is day 0.
  datatype Date = Date(year: int, month: int, day: int, number: int)

  // From `from` up to, and without, `until`. A period that goes on ends the day after the last day
  // that is known, at the latest the day of the return.
  datatype Period = Period(from: Date, until: Date)

  function Later(a: Date, b: Date): Date {
    if a.number >= b.number then a else b
  }

  function Earlier(a: Date, b: Date): Date {
    if a.number <= b.number then a else b
  }

  function Common(a: Period, b: Period): Period {
    Period(Later(a.from, b.from), Earlier(a.until, b.until))
  }

  predicate HasDays(p: Period) {
    p.from.number < p.until.number
  }

  // The days of the period in the tax year.
  function DaysInTaxYear(p: Period): int
    ensures 0 <= DaysInTaxYear(p) <= DAYS_IN_YEAR.value
  {
    Pos(Min(p.until.number, DAYS_IN_YEAR.value) - Pos(p.from.number))
  }

  function DaysInAll(periods: seq<Period>): int
    ensures DaysInAll(periods) >= 0
  {
    if |periods| == 0 then 0
    else Pos(periods[0].until.number - periods[0].from.number) + DaysInAll(periods[1..])
  }

  function DaysInTaxYearOfAll(periods: seq<Period>): int
    ensures DaysInTaxYearOfAll(periods) >= 0
  {
    if |periods| == 0 then 0 else DaysInTaxYear(periods[0]) + DaysInTaxYearOfAll(periods[1..])
  }

  function EachWithin(periods: seq<Period>, within: Period): seq<Period> {
    if |periods| == 0 then [] else [Common(periods[0], within)] + EachWithin(periods[1..], within)
  }

  // ---------------------------------------------------------------------------
  // Facts about one person
  // ---------------------------------------------------------------------------

  datatype Status = Citizen | ResidentFromTreatyCountry | OtherResident | NotResident

  // Line 9. A home lasts until the next one is established.
  datatype TaxHome = TaxHome(
    established: Date,
    foreign: bool,                  // In a country other than the United States, 26 CFR 1.911-2(h)
    abodeInUnitedStates: bool,      // The engine has no input for it
    supportsForcesInCombatZone: bool    // The engine has no input for it
  )

  // Lines 13a and 13b: a statement of nonresidence to the foreign country, and what became of it.
  datatype Statement = NoStatement | HeldNotTaxable | NotDecided | HeldTaxable

  // Line 18: one stay, from its first to its last full day. A full day goes "from midnight to midnight"
  // (26 CFR 1.911-2(d)(2)), so the days of arrival and of departure are none. `fullDays` is column (d), as
  // the person states it.
  datatype Stay = Stay(period: Period, fullDays: int, foreign: bool, barred: bool)

  datatype Test =
    // Part II. `barred`: stays in a country against the travel rules of § 911(d)(8).
    | Residence(period: Period, statement: Statement, barred: seq<Period>)
    // Part III. A person with no travel has one stay: the whole period.
    | Presence(period: Period, stays: seq<Stay>)
    // § 911(d)(4): left because of war or unrest that the Secretary has published, before the time of
    // (d)(1) was over, which could reasonably have been met. The engine has no input for it.
    | Waiver(period: Period)

  datatype Revocation = NeverRevoked | Revoked(forYear: int, consentToReelect: bool)

  // § 911(b)(1)(B), (d)(2)(A) and (d)(8)(A)(i): what an amount from an employer is.
  datatype PayKind =
    | ForServicesAbroad             // In a foreign country, in the qualifying period, received in 2025 for 2025
    | PensionOrAnnuity
    | PaidByTheUnitedStates
    | FromNonexemptTrust
    | ReceivedTooLate
    | DistributionOfProfits
    | EarnedInBarredCountry
    | NotInThePeriodOrPlace

  // One printed line of Part IV, 19 and 21a to 23, in dollars at the rate of the day of receipt.
  datatype PayLine = PayLine(line: string, amount: Cents, kind: PayKind, allowance: bool)

  // Line 20a or 20b: a business, or the partner's share of one.
  datatype Business =
    | NoBusiness
    | Business(
        grossIncome: Cents,
        expenses: Cents,
        capitalIsMaterial: bool,
        reasonableAllowance: Cents,             // For the services, when capital is material. The engine has no input for it
        halfOfSelfEmploymentTax: Dollars        // Its part of Schedule 1 line 15, § 164(f) (IRC_1401_SelfEmployment)
      )

  // § 911(c)(3), 26 CFR 1.911-4(b): what an expense is.
  datatype ExpenseKind =
    | HomeNearestToTheTaxHome       // Reasonable, in a foreign country, in the qualifying period
    | SecondHomeForAdverseConditions
    | AnotherHome
    | InterestTaxesOrCooperative
    | LavishOrExtravagant
    | HomeInBarredCountry
  datatype HousingExpense = HousingExpense(amount: Cents, kind: ExpenseKind)

  // § 911(c)(2)(B): the limit of the place, by the yearly notice of the Treasury. The notices are not in
  // the law library: Notice 2025-16, and Notice 2026-25, whose section 4 opens its limits to 2025.
  datatype PlaceLimit = GeneralLimit | AdjustedLimit(fullYear: Dollars, daily: Cents)
  datatype Place = Place(
    period: Period,
    limit: PlaceLimit,
    limitOfNextNotice: PlaceLimit,
    usesNextNotice: bool            // The person's choice; without one, the limit for 2025. The engine never asks
  )

  datatype Housing =
    | NoHousing
    | Housing(
        electsExclusion: bool,
        expenses: seq<HousingExpense>,
        nontaxableAllowance: Cents, // 26 CFR 1.911-4(a), of the United States. The engine has no input for it
        places: seq<Place>
      )

  datatype Facts = Facts(
    // Who qualifies
    status: Status,
    taxHomes: seq<TaxHome>,         // In the order they were established
    test: Test,
    // Elections
    electsPayExclusion: bool,
    payElectionRevoked: Revocation,
    housingElectionRevoked: Revocation,
    // Foreign earned income
    pay: seq<PayLine>,
    ownBusiness: Business,
    partnership: Business,
    mealsAndLodging: Cents,         // § 119, included in `pay`
    // § 911(b)(2)(B): pay received in 2025 for services in 2024, and how much more could have been
    // excluded for 2024 had it been received then: 0 for a person who did not qualify in 2024. The engine
    // has no input for either
    payFor2024: Dollars,
    roomUnderLimitOf2024: Dollars,
    // Housing
    housing: Housing,
    line46Of2024: Cents,
    line48Of2024: Cents,
    // § 911(d)(6): other deductions in figuring adjusted gross income
    movingExpenses: Dollars,        // Form 3903 (§ 217), of a move to the place of work abroad
    otherRelatedDeductions: Cents   // Definitely related to all the foreign earned income
  )

  predicate ValidDate(p: Period) {
    p.from.number <= p.until.number
  }

  predicate ValidBusiness(b: Business) {
    b.NoBusiness? || (b.grossIncome >= 0 && b.expenses >= 0 && b.reasonableAllowance >= 0
      && b.halfOfSelfEmploymentTax >= 0 && b.reasonableAllowance <= b.grossIncome)
  }

  predicate ValidFacts(f: Facts) {
    && (forall i :: 0 <= i < |f.taxHomes| - 1 ==> f.taxHomes[i].established.number < f.taxHomes[i + 1].established.number)
    && ValidDate(f.test.period)
    && (f.test.Presence? ==> forall i :: 0 <= i < |f.test.stays| ==>
        ValidDate(f.test.stays[i].period)
        && 0 <= f.test.stays[i].fullDays <= f.test.stays[i].period.until.number - f.test.stays[i].period.from.number)
    // One stay after another: a day counts once.
    && (f.test.Presence? ==> forall i :: 0 <= i < |f.test.stays| - 1 ==>
        f.test.stays[i].period.until.number <= f.test.stays[i + 1].period.from.number)
    && (forall i :: 0 <= i < |f.pay| ==> f.pay[i].amount >= 0)
    && ValidBusiness(f.ownBusiness) && ValidBusiness(f.partnership)
    && f.mealsAndLodging >= 0 && f.payFor2024 >= 0 && f.roomUnderLimitOf2024 >= 0
    && (f.housing.Housing? ==>
        && f.housing.nontaxableAllowance >= 0
        && (forall i :: 0 <= i < |f.housing.expenses| ==> f.housing.expenses[i].amount >= 0)
        // "If you moved": one place after another.
        && (forall i :: 0 <= i < |f.housing.places| - 1 ==>
            f.housing.places[i].period.until.number <= f.housing.places[i + 1].period.from.number))
    && f.line46Of2024 >= 0 && f.line48Of2024 >= 0
    && f.movingExpenses >= 0 && f.otherRelatedDeductions >= 0
  }

  // ---------------------------------------------------------------------------
  // That person's Form 2555, lines 19 to 50. A line that the form tells the filer to skip is 0.
  // ---------------------------------------------------------------------------

  // Lines 35 and 39 are a decimal with `places` digits after the point: 0.838 is Decimal(838, 3).
  datatype Decimal = Decimal(digits: int, places: nat)

  datatype PartIV = PartIV(
    pay: seq<Dollars>,              // Line 19 and lines 21a to 23, in the order of the facts
    line20a: Dollars, line20b: Dollars, line22g: Dollars, line24: Dollars, line25: Dollars, line26: Dollars
  )

  // Lines 34 and 35: not for a person whose income is all from self-employment, or with a 0 on line 33.
  datatype EmployerLines = NoEmployerLines | EmployerLines(line34: Dollars, line35: Decimal)

  datatype PartVI =
    | NoPartVI
    | PartVI(
        line28: Dollars, line29b: Dollars, line30: Dollars, line31: int, line32: Dollars, line33: Dollars,
        employer: EmployerLines,
        line36: Dollars
      )

  datatype PartVII =
    | NoPartVII
    | PartVII(line37: Dollars, line38: int, line39: Decimal, line40: Dollars, line41: Dollars, line42: Dollars)

  datatype PartVIII =
    | NoPartVIII
    | PartVIII(line43: Dollars, line44: Dollars, line45: Dollars)

  datatype PartIX =
    | NoPartIX
    | PartIX(line46: Dollars, line47: Dollars, line48: Dollars, line49: Dollars, line50: Dollars)

  datatype ReturnSnapshot =
    | NoForm
    | Form2555(partIV: PartIV, line27: Dollars, partVI: PartVI, partVII: PartVII, partVIII: PartVIII, partIX: PartIX)

  // ---------------------------------------------------------------------------
  // Rounding
  // ---------------------------------------------------------------------------

  // Form 1040 instructions: "drop amounts under 50 cents and increase amounts from 50 to 99 cents
  // to the next dollar", and add the cents first.
  function Clause_RoundToDollars(amount: Cents): Dollars {
    RoundRatio(amount, CENTS_PER_DOLLAR)
  }

  function DecimalScale(places: nat): int
    ensures DecimalScale(places) > 0
  {
    if places == 0 then 1 else DECIMAL_BASE * DecimalScale(places - 1)
  }

  datatype Share = Share(part: int, whole: int)

  function ShareOf(amount: int, share: Share): int
    requires share.whole > 0
  {
    RoundRatio(amount * share.part, share.whole)
  }

  // Lines 35 and 39 as printed: "rounded to at least three places", and never more than 1. `places` is the
  // filer's.
  function AsPrinted(part: int, whole: int, places: nat): Decimal {
    Decimal(if part >= whole || whole <= 0 then DecimalScale(places) else RoundRatio(part * DecimalScale(places), whole), places)
  }

  // The ratio that lines 36 and 40 multiply by.
  function RatioByRule(rule: RatioReading, part: int, whole: int, places: nat): Share
    ensures RatioByRule(rule, part, whole, places).whole > 0
  {
    if part >= whole || whole <= 0 then Share(1, 1)
    else
      match rule
      case ExactFraction => Share(part, whole)
      case RoundedDecimal => Share(AsPrinted(part, whole, places).digits, DecimalScale(places))
  }

  // ---------------------------------------------------------------------------
  // Who qualifies, and for how many days
  // ---------------------------------------------------------------------------

  // § 911(d)(3): no tax home in a foreign country "for any period for which his abode is within the
  // United States, unless such individual is serving in an area designated ... as a combat zone".
  predicate Clause_911_d_3_ForeignTaxHome(home: TaxHome) {
    home.foreign && (!home.abodeInUnitedStates || home.supportsForcesInCombatZone)
  }

  // The day when a run of foreign tax homes that holds home `i` ends, at the latest `end`.
  function EndOfRun(homes: seq<TaxHome>, i: nat, end: Date): Date
    requires i < |homes|
    decreases |homes| - i
  {
    if i + 1 == |homes| then end
    else if Clause_911_d_3_ForeignTaxHome(homes[i + 1]) then EndOfRun(homes, i + 1, end)
    else Earlier(end, homes[i + 1].established)
  }

  // The parts of `within` with a tax home in a foreign country or countries.
  function PartsWithForeignTaxHome(homes: seq<TaxHome>, within: Period, i: nat): seq<Period>
    decreases |homes| - i
  {
    if i >= |homes| then []
    else
      var startsRun := Clause_911_d_3_ForeignTaxHome(homes[i])
        && (i == 0 || !Clause_911_d_3_ForeignTaxHome(homes[i - 1]));
      var part := Period(Later(within.from, homes[i].established), EndOfRun(homes, i, within.until));
      (if startsRun && HasDays(part) then [part] else []) + PartsWithForeignTaxHome(homes, within, i + 1)
  }

  // § 911(d)(5), and 26 CFR 1.911-2(c)(2): a statement of nonresidence that the country has accepted,
  // or not yet decided, rules out bona fide residence.
  predicate Clause_911_d_5_StatementRulesOutResidence(statement: Statement) {
    statement.HeldNotTaxable? || statement.NotDecided?
  }

  // § 911(d)(1)(A): "a citizen of the United States".
  predicate Clause_911_d_1_A_MayUseResidenceTest(status: Status) {
    || status.Citizen?
    || (status.ResidentFromTreatyCountry? && ACTIVE_ALIEN_RULE.chosen.NationalsOfTreatyCountriesToo?)
  }

  // § 911(d)(1)(A): "an uninterrupted period which includes an entire taxable year". `until` is the
  // day after, so the period holds the whole of a year when it goes on into the next one.
  predicate Clause_911_d_1_A_IncludesEntireYear(p: Period) {
    var firstWholeYear := p.from.year + (if p.from.month == 1 && p.from.day == 1 then 0 else 1);
    p.until.year > firstWholeYear
  }

  function WithEntireYear(periods: seq<Period>): seq<Period> {
    if |periods| == 0 then []
    else (if Clause_911_d_1_A_IncludesEntireYear(periods[0]) then [periods[0]] else []) + WithEntireYear(periods[1..])
  }

  // § 911(d)(1)(A), with 26 CFR 1.911-2(a)(1): the tax home is in a foreign country "throughout" the residence.
  function Clause_911_d_1_A_ResidencePeriods(f: Facts): seq<Period>
    requires f.test.Residence?
  {
    if !Clause_911_d_1_A_MayUseResidenceTest(f.status) || Clause_911_d_5_StatementRulesOutResidence(f.test.statement) then []
    else
      var parts := PartsWithForeignTaxHome(f.taxHomes, f.test.period, 0);
      match ACTIVE_TAX_HOME_RULE.chosen
      case ThroughoutTheResidence => if parts == [f.test.period] then WithEntireYear(parts) else []
      case WhileBothTestsAreMet => WithEntireYear(parts)
  }

  // § 911(d)(1)(B): "any period of 12 consecutive months". 26 CFR 1.911-2(d)(1): it "may begin with
  // any day but must end on the day before the corresponding day in the twelfth succeeding month". No
  // day of 2025 corresponds to February 29, 2024: that period ends with February, after the 366 days of
  // the line 16 instructions.
  predicate Clause_911_d_1_B_TwelveMonths(p: Period) {
    && p.until.year == p.from.year + 1
    && ((p.until.month == p.from.month && p.until.day == p.from.day)
        || (&& p.until.year == TAX_YEAR && p.from.month == FEBRUARY
            && p.until.month == FEBRUARY + 1 && p.until.day == 1
            && p.until.number - p.from.number == DAYS_WITH_LEAP_DAY.value))
  }

  // § 911(d)(1)(B) and (d)(8)(A)(iii), with 26 CFR 1.911-2(a)(1)(ii): full days in a foreign country, in
  // the period, not against the travel rules, and with a foreign tax home on each of them.
  function Clause_911_d_1_B_FullDays(homes: seq<TaxHome>, period: Period, stays: seq<Stay>): int {
    if |stays| == 0 then 0
    else
      var stay := stays[0];
      var counted :=
        if stay.foreign && !stay.barred
        then Min(stay.fullDays, DaysInAll(PartsWithForeignTaxHome(homes, Common(stay.period, period), 0)))
        else 0;
      counted + Clause_911_d_1_B_FullDays(homes, period, stays[1..])
  }

  // § 911(d)(1)(B): "a citizen or resident of the United States". The days of the whole period count,
  // also those without a foreign tax home (26 CFR 1.911-3(d)(3)).
  function Clause_911_d_1_B_PresencePeriods(f: Facts): seq<Period>
    requires f.test.Presence?
  {
    if !f.status.NotResident?
       && Clause_911_d_1_B_TwelveMonths(f.test.period)
       && Clause_911_d_1_B_FullDays(f.taxHomes, f.test.period, f.test.stays) >= FULL_DAYS_d1B.value
    then [f.test.period] else []
  }

  // § 911(d)(4): "only the days within such period shall be taken into account".
  function Clause_911_d_4_WaiverPeriods(f: Facts): seq<Period>
    requires f.test.Waiver?
  {
    if f.status.NotResident? then [] else PartsWithForeignTaxHome(f.taxHomes, f.test.period, 0)
  }

  // § 911(d)(1): the period or periods for which the person is a qualified individual.
  function Clause_911_d_1_QualifyingPeriods(f: Facts): seq<Period> {
    match f.test
    case Residence(_, _, _) => Clause_911_d_1_A_ResidencePeriods(f)
    case Presence(_, _) => Clause_911_d_1_B_PresencePeriods(f)
    case Waiver(_) => Clause_911_d_4_WaiverPeriods(f)
  }

  // § 911(d)(8)(A)(iii): no bona fide resident "for any day during which such individual was present in
  // such country". For the presence test those days are out of the 330 already.
  function Clause_911_d_8_A_iii_BarredDays(f: Facts, period: Period): int {
    if f.test.Residence? then DaysInTaxYearOfAll(EachWithin(f.test.barred, period)) else 0
  }

  function QualifyingDaysIn(f: Facts, periods: seq<Period>, within: Period): int
    ensures QualifyingDaysIn(f, periods, within) >= 0
  {
    if |periods| == 0 then 0
    else
      var period := Common(periods[0], within);
      Pos(DaysInTaxYear(period) - Clause_911_d_8_A_iii_BarredDays(f, period)) + QualifyingDaysIn(f, periods[1..], within)
  }

  // § 911(b)(2)(A), (c)(1)(B)(ii) and (c)(2)(A)(ii): "the number of days of such taxable year within the
  // applicable period described in subparagraph (A) or (B) of subsection (d)(1)". Lines 31 and 38.
  function Clause_911_c_1_B_ii_QualifyingDays(f: Facts): int
    ensures 0 <= Clause_911_c_1_B_ii_QualifyingDays(f) <= DAYS_IN_YEAR.value
  {
    Min(DAYS_IN_YEAR.value, QualifyingDaysIn(f, Clause_911_d_1_QualifyingPeriods(f), f.test.period))
  }

  predicate Clause_911_d_1_Qualifies(f: Facts) {
    Clause_911_c_1_B_ii_QualifyingDays(f) > 0
  }

  // ---------------------------------------------------------------------------
  // Elections
  // ---------------------------------------------------------------------------

  // § 911(e)(2): without consent, no other election "for any subsequent taxable year before the 6th
  // taxable year after the taxable year for which such revocation was made".
  predicate Clause_911_e_2_Bars(revocation: Revocation, taxYear: int) {
    revocation.Revoked? && !revocation.consentToReelect
      && revocation.forYear <= taxYear < revocation.forYear + REELECTION_e2.value
  }

  predicate BarredByRule(own: Revocation, other: Revocation) {
    Clause_911_e_2_Bars(own, TAX_YEAR)
      || (ACTIVE_REVOCATION_RULE.chosen.EveryElection? && Clause_911_e_2_Bars(other, TAX_YEAR))
  }

  // § 911(a): "At the election of a qualified individual (made separately with respect to paragraphs
  // (1) and (2))".
  predicate Clause_911_a_1_PayElection(f: Facts) {
    Clause_911_d_1_Qualifies(f) && PayElectionInEffect(f)
  }

  predicate PayElectionInEffect(f: Facts) {
    f.electsPayExclusion && !BarredByRule(f.payElectionRevoked, f.housingElectionRevoked)
  }

  predicate Clause_911_a_2_HousingElection(f: Facts) {
    Clause_911_d_1_Qualifies(f) && f.housing.Housing? && f.housing.electsExclusion
      && !BarredByRule(f.housingElectionRevoked, f.payElectionRevoked)
  }

  // ---------------------------------------------------------------------------
  // Foreign earned income: lines 19 to 27
  // ---------------------------------------------------------------------------

  // § 911(b)(1)(B), (d)(2)(A) and (d)(8)(A)(i).
  function Clause_911_b_1_PayThatCounts(pay: PayLine): Dollars {
    if pay.kind.ForServicesAbroad? then Clause_RoundToDollars(pay.amount) else 0
  }

  function PayLines(pay: seq<PayLine>): seq<Dollars> {
    if |pay| == 0 then [] else [Clause_911_b_1_PayThatCounts(pay[0])] + PayLines(pay[1..])
  }

  function TotalPay(pay: seq<PayLine>, allowancesOnly: bool): Dollars {
    if |pay| == 0 then 0
    else
      (if allowancesOnly && !pay[0].allowance then 0 else Clause_911_b_1_PayThatCounts(pay[0]))
      + TotalPay(pay[1..], allowancesOnly)
  }

  function Clause_911_d_2_B_NetProfits(b: Business): Cents
    requires b.Business?
  {
    b.grossIncome - b.expenses
    - (match ACTIVE_NET_PROFIT_RULE.chosen
       case AfterHalfOfSelfEmploymentTax => CENTS_PER_DOLLAR * b.halfOfSelfEmploymentTax
       case BeforeIt => 0)
  }

  // § 911(d)(2)(B): "a reasonable allowance as compensation for the personal services rendered by the
  // taxpayer, not in excess of 30 percent of his share of the net profits".
  function Clause_911_d_2_B_AllowanceForServices(b: Business): Dollars
    requires b.Business?
  {
    var allowance := Clause_RoundToDollars(b.reasonableAllowance);
    var netProfits := Clause_911_d_2_B_NetProfits(b);
    if netProfits <= 0 then
      match ACTIVE_LOSS_RULE.chosen
      case NoLimitWithoutNetProfits => allowance
      case LimitIsZero => 0
    else
      Min(allowance, RoundRatio(SERVICES_SHARE_d2B.value * netProfits, PERCENT * CENTS_PER_DOLLAR))
  }

  // § 911(d)(2). Without material capital, "your entire gross income is earned income". Lines 20a and 20b.
  function Clause_911_d_2_EarnedFromBusiness(b: Business): Dollars {
    if b.NoBusiness? then 0
    else if b.capitalIsMaterial then Clause_911_d_2_B_AllowanceForServices(b)
    else Clause_RoundToDollars(b.grossIncome)
  }

  function SelfEmploymentIncome(f: Facts): Dollars {
    Clause_911_d_2_EarnedFromBusiness(f.ownBusiness) + Clause_911_d_2_EarnedFromBusiness(f.partnership)
  }

  // 26 CFR 1.911-3(c)(1): not an amount excluded under section 119. Line 25.
  function Clause_119_MealsAndLodging(f: Facts): Dollars {
    Clause_RoundToDollars(f.mealsAndLodging)
  }

  // "Attributable to services performed by such individual during the period described in subparagraph (A)
  // or (B) of subsection (d)(1)": none without such a period.
  // § 911(b)(1)(A), without the limit of (b)(2)(A), as § 911(c)(4)(E) says. Lines 26 and 27.
  function Clause_911_b_1_A_ForeignEarnedIncome(f: Facts): Dollars
    ensures Clause_911_b_1_A_ForeignEarnedIncome(f) >= 0
  {
    if !Clause_911_d_1_Qualifies(f) then 0
    else Pos(TotalPay(f.pay, false) + SelfEmploymentIncome(f) - Clause_119_MealsAndLodging(f))
  }

  function Zeros(count: nat): seq<Dollars> {
    if count == 0 then [] else [0] + Zeros(count - 1)
  }

  // A person with only pay for 2024 to exclude has no 2025 foreign earned income to show.
  function RequiredPartIV(f: Facts): PartIV {
    if !Clause_911_d_1_Qualifies(f) then PartIV(Zeros(|f.pay|), 0, 0, 0, 0, 0, 0)
    else PartIV(
      PayLines(f.pay),
      Clause_911_d_2_EarnedFromBusiness(f.ownBusiness),
      Clause_911_d_2_EarnedFromBusiness(f.partnership),
      TotalPay(f.pay, true),
      TotalPay(f.pay, false) + SelfEmploymentIncome(f),
      Clause_119_MealsAndLodging(f),
      Clause_911_b_1_A_ForeignEarnedIncome(f)
    )
  }

  // ---------------------------------------------------------------------------
  // The housing cost amount: lines 28 to 33
  // ---------------------------------------------------------------------------

  // § 911(b)(2)(D): $80,000, increased for inflation "in the case of any taxable year beginning in a
  // calendar year after 2005". Line 37.
  function Clause_911_b_2_D_ExclusionAmount(taxYear: int): Dollars {
    if taxYear > LAST_YEAR_BEFORE_b2Dii.value then EXCLUSION_2025.value else EXCLUSION_b2Di.value
  }

  // § 911(c)(3)(A) and (B), (d)(8)(A)(ii).
  predicate Clause_911_c_3_ExpenseCounts(kind: ExpenseKind) {
    kind.HomeNearestToTheTaxHome? || kind.SecondHomeForAdverseConditions?
  }

  function SumOfExpenses(expenses: seq<HousingExpense>): Cents {
    if |expenses| == 0 then 0
    else (if Clause_911_c_3_ExpenseCounts(expenses[0].kind) then expenses[0].amount else 0) + SumOfExpenses(expenses[1..])
  }

  // Line 28.
  function Clause_911_c_3_HousingExpenses(housing: Housing): Dollars
    requires housing.Housing?
  {
    Clause_RoundToDollars(SumOfExpenses(housing.expenses))
  }

  // § 911(c)(1)(B) and (c)(2)(A): `percent` of the exclusion amount "(computed on a daily basis)", times
  // the days. The whole year is `percent` of the whole amount.
  function PercentForDays(percent: int, amount: Dollars, days: int): Dollars {
    if days == DAYS_IN_YEAR.value then RoundRatio(percent * amount, PERCENT)
    else
      match ACTIVE_DAILY_AMOUNT_RULE.chosen
      case AmountForADayInCents => RoundRatio(AmountForADay(percent, amount) * days, CENTS_PER_DOLLAR)
      case YearAmountTimesDays => RoundRatio(percent * amount * days, PERCENT * DAYS_IN_YEAR.value)
  }

  function AmountForADay(percent: int, amount: Dollars): Cents {
    RoundRatio(percent * amount * CENTS_PER_DOLLAR, PERCENT * DAYS_IN_YEAR.value)
  }

  // § 911(c)(2)(B): the Secretary's limit for the place, in place of the 30 percent.
  function Clause_911_c_2_LimitForDays(limit: PlaceLimit, days: int): Dollars {
    match limit
    case GeneralLimit => PercentForDays(LIMIT_RATE_c2Ai.value, Clause_911_b_2_D_ExclusionAmount(TAX_YEAR), days)
    case AdjustedLimit(fullYear, daily) =>
      if days == DAYS_IN_YEAR.value then fullYear else RoundRatio(daily * days, CENTS_PER_DOLLAR)
  }

  function LimitOfPlace(place: Place): PlaceLimit {
    if place.usesNextNotice && place.limitOfNextNotice.AdjustedLimit? then place.limitOfNextNotice else place.limit
  }

  // § 911(c)(2). Line 29b: "Add the results shown on line 4 of each worksheet".
  function Clause_911_c_2_Limit(f: Facts, places: seq<Place>): Dollars {
    if |places| == 0 then 0
    else
      Clause_911_c_2_LimitForDays(
        LimitOfPlace(places[0]),
        Min(DAYS_IN_YEAR.value, QualifyingDaysIn(f, Clause_911_d_1_QualifyingPeriods(f), places[0].period)))
      + Clause_911_c_2_Limit(f, places[1..])
  }

  // § 911(c)(1)(B). Line 32.
  function Clause_911_c_1_B_BaseAmount(f: Facts): Dollars {
    var days := Clause_911_c_1_B_ii_QualifyingDays(f);
    match ACTIVE_BASE_AMOUNT_RULE.chosen
    case SixteenPercentOfTheExclusion => PercentForDays(BASE_RATE_c1Bi.value, Clause_911_b_2_D_ExclusionAmount(TAX_YEAR), days)
    case SixteenPercentOfASalary => PercentForDays(BASE_RATE_c1Bi.value, GS14_SALARY_1982.value, days)
  }

  // Line 30.
  function Clause_911_c_1_A_ExpensesWithinLimit(f: Facts): Dollars
    requires f.housing.Housing?
  {
    Min(Clause_911_c_3_HousingExpenses(f.housing), Clause_911_c_2_Limit(f, f.housing.places))
  }

  // § 911(c)(1): the excess, and 26 CFR 1.911-4(a): "must be reduced by the amount of any military or
  // section 912 allowance or similar allowance excludable from gross income". Line 33.
  function Clause_911_c_1_HousingCostAmount(f: Facts): Dollars
    ensures Clause_911_c_1_HousingCostAmount(f) >= 0
  {
    if f.housing.NoHousing? || !Clause_911_d_1_Qualifies(f) then 0
    else Pos(Clause_911_c_1_A_ExpensesWithinLimit(f) - Clause_911_c_1_B_BaseAmount(f)
             - Clause_RoundToDollars(f.housing.nontaxableAllowance))
  }

  // ---------------------------------------------------------------------------
  // The housing exclusion: lines 34 to 36
  // ---------------------------------------------------------------------------

  // § 911(c)(4)(D). 26 CFR 1.911-4(d)(2): "An individual will only have earnings that are not employer
  // provided amounts if the individual has earnings from self-employment." Line 34.
  function Clause_911_c_4_D_EmployerProvided(f: Facts): Dollars
    ensures 0 <= Clause_911_c_4_D_EmployerProvided(f)
  {
    Pos(Clause_911_b_1_A_ForeignEarnedIncome(f) - Pos(SelfEmploymentIncome(f)))
  }

  // 26 CFR 1.911-4(d)(3): "Employer provided amounts over foreign earned income". Line 35.
  function Clause_911_c_4_A_EmployerRatio(f: Facts, places: nat): Share
    ensures Clause_911_c_4_A_EmployerRatio(f, places).whole > 0
  {
    RatioByRule(ACTIVE_RATIO_RULE.chosen, Clause_911_c_4_D_EmployerProvided(f), Clause_911_b_1_A_ForeignEarnedIncome(f), places)
  }

  // § 911(c)(4)(A): the part of the housing cost amount "attributable to employer provided amounts".
  function Clause_911_c_4_A_EmployerPart(f: Facts, places: nat): Dollars {
    if Clause_911_c_4_D_EmployerProvided(f) == 0 then 0
    else ShareOf(Clause_911_c_1_HousingCostAmount(f), Clause_911_c_4_A_EmployerRatio(f, places))
  }

  // § 911(a)(2), with 26 CFR 1.911-4(d)(1). Line 36.
  function Clause_911_a_2_HousingExclusion(f: Facts, places: nat): Dollars {
    if !Clause_911_a_2_HousingElection(f) then 0
    else
      Min(
        Clause_911_c_4_A_EmployerPart(f, places),
        match ACTIVE_EXCLUSION_CAP_RULE.chosen
        case CapIsForeignEarnedIncome => Clause_911_b_1_A_ForeignEarnedIncome(f)
        case CapIsEmployerAmounts => Clause_911_c_4_D_EmployerProvided(f)
      )
  }

  // ---------------------------------------------------------------------------
  // The exclusion of pay: lines 37 to 42
  // ---------------------------------------------------------------------------

  // § 911(b)(2)(A), with 26 CFR 1.911-3(d)(2): the annual rate times the qualifying days over the
  // number of days in the taxable year. Line 39.
  function Clause_911_b_2_A_DayRatio(f: Facts, places: nat): Share
    ensures Clause_911_b_2_A_DayRatio(f, places).whole > 0
  {
    RatioByRule(ACTIVE_RATIO_RULE.chosen, Clause_911_c_1_B_ii_QualifyingDays(f), DAYS_IN_YEAR.value, places)
  }

  // § 911(b)(2)(A): "computed on a daily basis at an annual rate equal to the exclusion amount". Line 40.
  function Clause_911_b_2_A_Limit(f: Facts, places: nat): Dollars {
    ShareOf(Clause_911_b_2_D_ExclusionAmount(TAX_YEAR), Clause_911_b_2_A_DayRatio(f, places))
  }

  // § 911(a)(1), and 26 CFR 1.911-3(d)(2): the limit, or the foreign earned income "in excess of
  // amounts that the individual elected to exclude from gross income under section 911(a)(2)". Line 42.
  function Clause_911_a_1_PayExclusion(f: Facts, places35: nat, places39: nat): Dollars {
    if !Clause_911_a_1_PayElection(f) then 0
    else
      Pos(Min(
        Clause_911_b_2_A_Limit(f, places39),
        Clause_911_b_1_A_ForeignEarnedIncome(f) - Clause_911_a_2_HousingExclusion(f, places35)
      ))
  }

  // § 911(a): what is excluded under both paragraphs. Line 43.
  function Clause_911_a_Excluded(f: Facts, places35: nat, places39: nat): Dollars {
    Clause_911_a_2_HousingExclusion(f, places35) + Clause_911_a_1_PayExclusion(f, places35, places39)
  }

  // § 911(b)(2)(B): pay for 2024 counts against the limit of 2024 (26 CFR 1.911-3(e)(1): "only to the
  // extent such amount could have been excluded ... in the preceding taxable year"). So the person need not
  // qualify in 2025. The exclusion is of the gross income "for any taxable year" of an election (§ 911(a)), so
  // the election for pay must be in effect for 2025.
  function Clause_911_b_2_B_PayForLastYear(f: Facts): Dollars {
    if PayElectionInEffect(f) then Min(f.payFor2024, f.roomUnderLimitOf2024) else 0
  }

  // ---------------------------------------------------------------------------
  // § 911(d)(6): deductions that belong to the excluded income. Lines 44 and 45
  // ---------------------------------------------------------------------------

  // The deductions of one business that belong to its foreign earned income. With material capital only
  // the allowance is earned income, so only that part of the gross income takes its part of the
  // deductions (Pub. 54, examples 3 and 4: the excluded income over the gross income).
  function Clause_911_d_6_BusinessDeductions(b: Business): Cents {
    if b.NoBusiness? || b.grossIncome <= 0 then 0
    else
      var deductions :=
        b.expenses
        + (match ACTIVE_TAX_DEDUCTION_RULE.chosen
           case HalfOfSelfEmploymentTaxToo => CENTS_PER_DOLLAR * b.halfOfSelfEmploymentTax
           case ExpensesOnly => 0);
      if !b.capitalIsMaterial then deductions
      else ShareOf(deductions, Share(CENTS_PER_DOLLAR * Clause_911_d_2_EarnedFromBusiness(b), b.grossIncome))
  }

  // The deductions `business` take the share `businessExcluded` of `income`; the others, `general`, take
  // the share `allExcluded`. In dollars.
  function RelatedDeductions(
    rule: AllocationReading, business: Cents, businessExcluded: Dollars, general: Cents, allExcluded: Dollars, income: Dollars
  ): Dollars
    requires income > 0
  {
    match rule
    case AllocationIsExact =>
      RoundRatio(business * businessExcluded + general * allExcluded, income * CENTS_PER_DOLLAR)
    case AllocationInFourPlaces =>
      var scale := DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE;
      RoundRatio(
        business * RoundRatio(businessExcluded * scale, income) + general * RoundRatio(allExcluded * scale, income),
        scale * CENTS_PER_DOLLAR)
  }

  // § 911(d)(6): "No deduction ... shall be allowed to the extent such deduction ... is properly allocable
  // to or chargeable against amounts excluded from gross income under subsection (a)." The part of a
  // moving expense is "all amounts excluded under section 911(a)" over foreign earned income (26 CFR
  // 1.911-6(b)(3)). Line 44.
  function Clause_911_d_6_DisallowedDeductions(f: Facts, places35: nat, places39: nat): Dollars {
    var income := Clause_911_b_1_A_ForeignEarnedIncome(f);
    var both := Clause_911_a_Excluded(f, places35, places39);
    if income == 0 then 0
    else
      RelatedDeductions(
        ACTIVE_ALLOCATION_RULE.chosen,
        Clause_911_d_6_BusinessDeductions(f.ownBusiness) + Clause_911_d_6_BusinessDeductions(f.partnership),
        match ACTIVE_BUSINESS_SHARE_RULE.chosen
        case ShareOfThePayExclusion => Clause_911_a_1_PayExclusion(f, places35, places39)
        case ShareOfBothExclusions => both,
        CENTS_PER_DOLLAR * f.movingExpenses + f.otherRelatedDeductions,
        both,
        income)
  }

  // Line 45: "Subtract line 44 from line 43", with the pay for 2024 that is excluded. It can be below 0.
  function Clause_911_f_1_cont_NetExclusion(f: Facts, places35: nat, places39: nat): Dollars {
    Clause_911_a_Excluded(f, places35, places39)
    - Clause_911_d_6_DisallowedDeductions(f, places35, places39)
    + Clause_911_b_2_B_PayForLastYear(f)
  }

  // ---------------------------------------------------------------------------
  // The housing deduction: lines 46 to 50
  // ---------------------------------------------------------------------------

  // § 911(c)(4)(A): the housing cost amount "not attributable to employer provided amounts". It needs no
  // election (26 CFR 1.911-7(a)(3)). Line 46.
  function Clause_911_c_4_A_NotFromEmployer(f: Facts, places35: nat): Dollars {
    Clause_911_c_1_HousingCostAmount(f)
    - (match ACTIVE_EXCLUSION_CAP_RULE.chosen
       case CapIsForeignEarnedIncome => Clause_911_c_4_A_EmployerPart(f, places35)
       case CapIsEmployerAmounts => Clause_911_a_2_HousingExclusion(f, places35))
  }

  // § 911(c)(4)(B): the foreign earned income over the amount "excluded from gross income under
  // subsection (a)". Line 47.
  function Clause_911_c_4_B_Limitation(f: Facts, places35: nat, places39: nat): Dollars {
    if !Clause_911_d_1_Qualifies(f) then 0
    else Clause_911_b_1_A_ForeignEarnedIncome(f) - Clause_911_a_Excluded(f, places35, places39)
  }

  // Line 48.
  function Clause_911_c_4_A_Deduction(f: Facts, places35: nat, places39: nat): Dollars {
    Min(Clause_911_c_4_A_NotFromEmployer(f, places35), Clause_911_c_4_B_Limitation(f, places35, places39))
  }

  // § 911(c)(4)(C)(i): what the limitation did not allow in 2024. Line 3 of the carryover worksheet.
  function Clause_911_c_4_C_i_LeftFrom2024(f: Facts): Dollars {
    Pos(Clause_RoundToDollars(f.line46Of2024) - Clause_RoundToDollars(f.line48Of2024))
  }

  // § 911(c)(4)(C)(ii): the limitation of (B) for this year, over the deduction of (A) for this year. Line 49.
  function Clause_911_c_4_C_ii_Carryover(f: Facts, places35: nat, places39: nat): Dollars {
    Min(
      Clause_911_c_4_C_i_LeftFrom2024(f),
      Pos(Clause_911_c_4_B_Limitation(f, places35, places39) - Clause_911_c_4_A_Deduction(f, places35, places39)))
  }

  predicate Clause_911_c_4_C_PartIXApplies(f: Facts, places35: nat, places39: nat) {
    match ACTIVE_PART_IX_RULE.chosen
    case WheneverAnAmountIsLeft =>
      Clause_911_c_4_A_NotFromEmployer(f, places35) > 0 || Clause_911_c_4_C_ii_Carryover(f, places35, places39) > 0
    case OnlyWithBothConditions =>
      Clause_911_c_4_A_NotFromEmployer(f, places35) > 0 && Clause_911_c_4_B_Limitation(f, places35, places39) > 0
  }

  // ---------------------------------------------------------------------------
  // The form the statute asks for
  // ---------------------------------------------------------------------------

  function RequiredPartVI(f: Facts, places: nat): PartVI {
    if f.housing.NoHousing? || !Clause_911_d_1_Qualifies(f) then NoPartVI
    else PartVI(
      Clause_911_c_3_HousingExpenses(f.housing),
      Clause_911_c_2_Limit(f, f.housing.places),
      Clause_911_c_1_A_ExpensesWithinLimit(f),
      Clause_911_c_1_B_ii_QualifyingDays(f),
      Clause_911_c_1_B_BaseAmount(f),
      Clause_911_c_1_HousingCostAmount(f),
      if Clause_911_c_1_HousingCostAmount(f) == 0 || Clause_911_c_4_D_EmployerProvided(f) == 0 then NoEmployerLines
      else EmployerLines(Clause_911_c_4_D_EmployerProvided(f), AsPrinted(Clause_911_c_4_D_EmployerProvided(f), Clause_911_b_1_A_ForeignEarnedIncome(f), places)),
      Clause_911_a_2_HousingExclusion(f, places)
    )
  }

  function RequiredPartVII(f: Facts, places35: nat, places39: nat): PartVII {
    if !Clause_911_a_1_PayElection(f) then NoPartVII
    else PartVII(
      Clause_911_b_2_D_ExclusionAmount(TAX_YEAR),
      Clause_911_c_1_B_ii_QualifyingDays(f),
      AsPrinted(Clause_911_c_1_B_ii_QualifyingDays(f), DAYS_IN_YEAR.value, places39),
      Clause_911_b_2_A_Limit(f, places39),
      Clause_911_b_1_A_ForeignEarnedIncome(f) - Clause_911_a_2_HousingExclusion(f, places35),
      Clause_911_a_1_PayExclusion(f, places35, places39)
    )
  }

  // "Taxpayers Claiming the Housing Exclusion, Foreign Earned Income Exclusion, or Both", and line 45
  // for a person who has only pay for 2024 to exclude.
  function RequiredPartVIII(f: Facts, places35: nat, places39: nat): PartVIII {
    if !Clause_911_a_1_PayElection(f) && Clause_911_a_2_HousingExclusion(f, places35) == 0
       && Clause_911_b_2_B_PayForLastYear(f) == 0
    then NoPartVIII
    else PartVIII(
      Clause_911_a_Excluded(f, places35, places39),
      Clause_911_d_6_DisallowedDeductions(f, places35, places39),
      Clause_911_f_1_cont_NetExclusion(f, places35, places39)
    )
  }

  function RequiredPartIX(f: Facts, places35: nat, places39: nat): PartIX {
    if !Clause_911_c_4_C_PartIXApplies(f, places35, places39) then NoPartIX
    else PartIX(
      Clause_911_c_4_A_NotFromEmployer(f, places35),
      Clause_911_c_4_B_Limitation(f, places35, places39),
      Clause_911_c_4_A_Deduction(f, places35, places39),
      Clause_911_c_4_C_ii_Carryover(f, places35, places39),
      Clause_911_c_4_A_Deduction(f, places35, places39) + Clause_911_c_4_C_ii_Carryover(f, places35, places39)
    )
  }

  // The form is for a person who qualifies and claims "the foreign earned income exclusion and/or the
  // housing exclusion or deduction", with the housing deduction carried from 2024, or who excludes pay for 2024.
  predicate Clause_2555_Files(f: Facts) {
    || Clause_911_b_2_B_PayForLastYear(f) > 0
    || (Clause_911_d_1_Qualifies(f)
        && (Clause_911_a_1_PayElection(f) || f.housing.Housing? || Clause_911_c_4_C_i_LeftFrom2024(f) > 0))
  }

  // `filed` is the return's own form: it decides only the places of lines 35 and 39.
  function RequiredForm(f: Facts, filed: ReturnSnapshot): ReturnSnapshot {
    if !Clause_2555_Files(f) then NoForm
    else
      var places35 := PlacesOfLine35(filed);
      var places39 := PlacesOfLine39(filed);
      Form2555(
        RequiredPartIV(f),
        Clause_911_b_1_A_ForeignEarnedIncome(f),
        RequiredPartVI(f, places35),
        RequiredPartVII(f, places35, places39),
        RequiredPartVIII(f, places35, places39),
        RequiredPartIX(f, places35, places39)
      )
  }

  // The filer picks the places. A form without the line has no place count to pick.
  function PlacesOfLine35(r: ReturnSnapshot): nat {
    if r.Form2555? && r.partVI.PartVI? && r.partVI.employer.EmployerLines? then r.partVI.employer.line35.places
    else Pos(RATIO_PLACES_AT_LEAST)
  }

  function PlacesOfLine39(r: ReturnSnapshot): nat {
    if r.Form2555? && r.partVII.PartVII? then r.partVII.line39.places else Pos(RATIO_PLACES_AT_LEAST)
  }

  predicate ReturnObeys_IRC_911(f: Facts, r: ReturnSnapshot) {
    && ValidFacts(f)
    && PlacesOfLine35(r) >= RATIO_PLACES_AT_LEAST
    && PlacesOfLine39(r) >= RATIO_PLACES_AT_LEAST
    && r == RequiredForm(f, r)
  }

  // ---------------------------------------------------------------------------
  // The check of one form
  // ---------------------------------------------------------------------------

  function CheckField(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation>
    ensures |CheckField(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC_911", clause, reason, expected, actual)]
  }

  // 1 when the part is there, 0 when it is not.
  function Shown(present: bool): int {
    if present then 1 else 0
  }

  function LineName(pay: seq<PayLine>, i: nat): string {
    "2555 line " + (if i < |pay| then pay[i].line else "of Part IV")
  }

  function CheckPay(pay: seq<PayLine>, need: seq<Dollars>, have: seq<Dollars>, i: nat): seq<ClauseViolation>
    requires i <= |need| && |need| == |have|
    decreases |need| - i
    ensures |CheckPay(pay, need, have, i)| == 0 <==> need[i..] == have[i..]
  {
    if i == |need| then []
    else
      assert need[i..] == [need[i]] + need[i + 1..];
      assert have[i..] == [have[i]] + have[i + 1..];
      CheckField(LineName(pay, i), "911(b)(1): foreign earned income of this line", need[i], have[i])
      + CheckPay(pay, need, have, i + 1)
  }

  function CheckPartIV(pay: seq<PayLine>, need: PartIV, have: PartIV): seq<ClauseViolation>
    ensures |CheckPartIV(pay, need, have)| == 0 <==> need == have
  {
    (if |need.pay| != |have.pay| then CheckField("2555 Part IV", "One amount for each line", |need.pay|, |have.pay|)
     else
       assert need.pay[0..] == need.pay && have.pay[0..] == have.pay;
       CheckPay(pay, need.pay, have.pay, 0))
    + CheckField("2555 line 20a", "911(d)(2): earned income of a business", need.line20a, have.line20a)
    + CheckField("2555 line 20b", "911(d)(2): earned income of a partnership", need.line20b, have.line20b)
    + CheckField("2555 line 22g", "Lines 22a to 22f", need.line22g, have.line22g)
    + CheckField("2555 line 24", "Lines 19 to 23", need.line24, have.line24)
    + CheckField("2555 line 25", "119: meals and lodging", need.line25, have.line25)
    + CheckField("2555 line 26", "911(b)(1)(A): foreign earned income", need.line26, have.line26)
  }

  function CheckEmployerLines(need: EmployerLines, have: EmployerLines): seq<ClauseViolation>
    ensures |CheckEmployerLines(need, have)| == 0 <==> need == have
  {
    if need.NoEmployerLines? || have.NoEmployerLines? then
      CheckField("2555 lines 34-35", "Lines 34 and 35 go with employer provided amounts", Shown(need.EmployerLines?), Shown(have.EmployerLines?))
    else
      CheckField("2555 line 34", "911(c)(4)(D): employer provided amounts", need.line34, have.line34)
      + CheckField("2555 line 35", "911(c)(4)(A): ratio, exactly rounded to the places used", need.line35.digits, have.line35.digits)
      + CheckField("2555 line 35 places", "Line 35: same number of places", need.line35.places, have.line35.places)
  }

  function CheckPartVI(need: PartVI, have: PartVI): seq<ClauseViolation>
    ensures |CheckPartVI(need, have)| == 0 <==> need == have
  {
    if need.NoPartVI? || have.NoPartVI? then
      CheckField("2555 Part VI", "911(c): Part VI goes with a claim for housing", Shown(need.PartVI?), Shown(have.PartVI?))
    else
      CheckField("2555 line 28", "911(c)(3): housing expenses", need.line28, have.line28)
      + CheckField("2555 line 29b", "911(c)(2): limit on housing expenses", need.line29b, have.line29b)
      + CheckField("2555 line 30", "911(c)(1)(A): expenses within the limit", need.line30, have.line30)
      + CheckField("2555 line 31", "911(c)(1)(B)(ii): qualifying days", need.line31, have.line31)
      + CheckField("2555 line 32", "911(c)(1)(B): base housing amount", need.line32, have.line32)
      + CheckField("2555 line 33", "911(c)(1): housing cost amount", need.line33, have.line33)
      + CheckEmployerLines(need.employer, have.employer)
      + CheckField("2555 line 36", "911(a)(2): housing exclusion", need.line36, have.line36)
  }

  function CheckPartVII(need: PartVII, have: PartVII): seq<ClauseViolation>
    ensures |CheckPartVII(need, have)| == 0 <==> need == have
  {
    if need.NoPartVII? || have.NoPartVII? then
      CheckField("2555 Part VII", "911(a)(1): Part VII goes with the election", Shown(need.PartVII?), Shown(have.PartVII?))
    else
      CheckField("2555 line 37", "911(b)(2)(D): exclusion amount", need.line37, have.line37)
      + CheckField("2555 line 38", "911(b)(2)(A): qualifying days", need.line38, have.line38)
      + CheckField("2555 line 39", "911(b)(2)(A): ratio, exactly rounded to the places used", need.line39.digits, have.line39.digits)
      + CheckField("2555 line 39 places", "Line 39: same number of places", need.line39.places, have.line39.places)
      + CheckField("2555 line 40", "911(b)(2)(A): limit for the days", need.line40, have.line40)
      + CheckField("2555 line 41", "Line 27 less line 36", need.line41, have.line41)
      + CheckField("2555 line 42", "911(a)(1): foreign earned income exclusion", need.line42, have.line42)
  }

  function CheckPartVIII(need: PartVIII, have: PartVIII): seq<ClauseViolation>
    ensures |CheckPartVIII(need, have)| == 0 <==> need == have
  {
    if need.NoPartVIII? || have.NoPartVIII? then
      CheckField("2555 Part VIII", "911(a): Part VIII goes with an exclusion", Shown(need.PartVIII?), Shown(have.PartVIII?))
    else
      CheckField("2555 line 43", "911(a): both exclusions", need.line43, have.line43)
      + CheckField("2555 line 44", "911(d)(6): deductions allocable to the excluded income", need.line44, have.line44)
      + CheckField("2555 line 45", "Line 43 less line 44", need.line45, have.line45)
  }

  function CheckPartIX(need: PartIX, have: PartIX): seq<ClauseViolation>
    ensures |CheckPartIX(need, have)| == 0 <==> need == have
  {
    if need.NoPartIX? || have.NoPartIX? then
      CheckField("2555 Part IX", "911(c)(4): who completes Part IX", Shown(need.PartIX?), Shown(have.PartIX?))
    else
      CheckField("2555 line 46", "911(c)(4)(A): housing not from the employer", need.line46, have.line46)
      + CheckField("2555 line 47", "911(c)(4)(B): limitation", need.line47, have.line47)
      + CheckField("2555 line 48", "911(c)(4)(A): housing deduction of the year", need.line48, have.line48)
      + CheckField("2555 line 49", "911(c)(4)(C): carryover from 2024", need.line49, have.line49)
      + CheckField("2555 line 50", "Lines 48 and 49", need.line50, have.line50)
  }

  // Facts that cannot be are a violation. No other line of the check speaks of them.
  function CheckFacts(clause: string, valid: bool): seq<ClauseViolation>
    ensures |CheckFacts(clause, valid)| == 0 <==> valid
  {
    CheckField(clause, "The facts are out of range, or a day counts twice", Shown(true), Shown(valid))
  }

  function CheckPlaces(clause: string, places: nat): seq<ClauseViolation>
    ensures |CheckPlaces(clause, places)| == 0 <==> places >= RATIO_PLACES_AT_LEAST
  {
    if places >= RATIO_PLACES_AT_LEAST then []
    else [ClauseViolation("IRC_911", clause, "A decimal rounded to at least three places", RATIO_PLACES_AT_LEAST, places)]
  }

  function Check_IRC_911(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_911(f, r)| == 0 <==> ReturnObeys_IRC_911(f, r)
  {
    var need := RequiredForm(f, r);
    CheckFacts("2555 facts", ValidFacts(f))
    + CheckPlaces("2555 line 35 places", PlacesOfLine35(r))
    + CheckPlaces("2555 line 39 places", PlacesOfLine39(r))
    + (if need.NoForm? || r.NoForm? then
         CheckField("Form 2555", "911(d)(1): who files", Shown(need.Form2555?), Shown(r.Form2555?))
       else
         CheckPartIV(f.pay, need.partIV, r.partIV)
         + CheckField("2555 line 27", "The amount from line 26", need.line27, r.line27)
         + CheckPartVI(need.partVI, r.partVI)
         + CheckPartVII(need.partVII, r.partVII)
         + CheckPartVIII(need.partVIII, r.partVIII)
         + CheckPartIX(need.partIX, r.partIX))
  }

  // ---------------------------------------------------------------------------
  // The persons of one return: Schedule 1 lines 8d and 24j
  // ---------------------------------------------------------------------------

  datatype Person = Person(facts: Facts, filed: ReturnSnapshot)

  function NetExclusionOf(p: Person): Dollars {
    var form := RequiredForm(p.facts, p.filed);
    if form.Form2555? && form.partVIII.PartVIII? then form.partVIII.line45 else 0
  }

  function HousingDeductionOf(p: Person): Dollars {
    var form := RequiredForm(p.facts, p.filed);
    if form.Form2555? && form.partIX.PartIX? then form.partIX.line50 else 0
  }

  // § 911(b)(2)(C), with 26 CFR 1.911-5(a)(2) and (b): each spouse's exclusion is figured apart, from the
  // income of that spouse's own services "without regard to community property laws", and a joint
  // return takes the sum. Schedule 1 line 8d.
  function Clause_911_b_2_C_ExclusionOfReturn(people: seq<Person>): Dollars {
    if |people| == 0 then 0 else NetExclusionOf(people[0]) + Clause_911_b_2_C_ExclusionOfReturn(people[1..])
  }

  // § 62, by § 911(c)(4)(A): "a deduction allowable in computing adjusted gross income". Schedule 1 line 24j.
  function Clause_911_c_4_A_DeductionOfReturn(people: seq<Person>): Dollars {
    if |people| == 0 then 0 else HousingDeductionOf(people[0]) + Clause_911_c_4_A_DeductionOfReturn(people[1..])
  }

  // § 911(d)(9)(A), with 26 CFR 1.911-5(a)(3): when both spouses claim housing.
  datatype Household = OneHousehold | ApartBeyondCommuting | ApartWithinCommuting

  predicate Clause_911_d_9_A_BothMayClaimHousing(household: Household) {
    !household.ApartWithinCommuting?
  }

  function ClaimsOfHousing(people: seq<Person>): int {
    if |people| == 0 then 0 else Shown(people[0].facts.housing.Housing?) + ClaimsOfHousing(people[1..])
  }

  function Check_IRC_911_Return(people: seq<Person>, household: Household, line8d: Dollars, line24j: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_911_Return(people, household, line8d, line24j)| == 0 ==>
      && (forall i :: 0 <= i < |people| ==> ValidFacts(people[i].facts))
      && line8d == Clause_911_b_2_C_ExclusionOfReturn(people) && line24j == Clause_911_c_4_A_DeductionOfReturn(people)
  {
    CheckFacts("2555 facts", forall i :: 0 <= i < |people| ==> ValidFacts(people[i].facts))
    + CheckField("Schedule 1 line 8d", "911(a) and (b)(2)(C): exclusions of the return", Clause_911_b_2_C_ExclusionOfReturn(people), line8d)
    + CheckField("Schedule 1 line 24j", "911(c)(4): housing deductions of the return", Clause_911_c_4_A_DeductionOfReturn(people), line24j)
    + (if ClaimsOfHousing(people) > 1 && !Clause_911_d_9_A_BothMayClaimHousing(household)
       then CheckField("2555 Part VI, both spouses", "26 CFR 1.911-5(a)(3)(ii): only one spouse may claim housing", 1, ClaimsOfHousing(people))
       else [])
  }

  // ---------------------------------------------------------------------------
  // § 911(f): the tax on the income that is not excluded
  // ---------------------------------------------------------------------------

  // § 911(f)(1), last sentence. `line45` and `line50` are the totals of the return; `itemized` is the
  // itemized deductions that § 911(d)(6) disallows. Worksheet lines 2a to 2c.
  function Clause_911_f_1_ExcludedAmount(line45: Dollars, line50: Dollars, itemized: Dollars): Dollars
    ensures Clause_911_f_1_ExcludedAmount(line45, line50, itemized) >= 0
  {
    var deduction := match ACTIVE_STACK_RULE.chosen case HousingDeductionToo => line50 case ExcludedAmountsOnly => 0;
    Pos(line45 + deduction - itemized)
  }

  // § 911(f)(2)(A): "the taxpayer's net capital gain exceeds taxable income (hereafter ... the capital gain
  // excess)", and (B)(i) with the taxable excess in place of taxable income.
  function Clause_911_f_2_CapitalGainExcess(gainAndDividends: Dollars, income: Dollars): Dollars
    ensures Clause_911_f_2_CapitalGainExcess(gainAndDividends, income) >= 0
  {
    Pos(gainAndDividends - Pos(income))
  }

  // § 911(f)(2)(A)(i): the net capital gain without dividends "shall be reduced (but not below zero) by
  // such capital gain excess".
  function Clause_911_f_2_A_i_Gain(gain: Dollars, excess: Dollars): Dollars
    ensures Clause_911_f_2_A_i_Gain(gain, excess) >= 0
  {
    Pos(gain - excess)
  }

  // § 911(f)(2)(A)(ii): the dividends, "by so much of such capital gain excess as exceeds" that gain.
  function Clause_911_f_2_A_ii_Dividends(dividends: Dollars, gain: Dollars, excess: Dollars): Dollars
    ensures Clause_911_f_2_A_ii_Dividends(dividends, gain, excess) >= 0
  {
    Pos(dividends - Pos(excess - gain))
  }

  // What the regular tax needs. `gains` holds taxable income (Form 1040 line 15), the dividends, the gains
  // at every rate and the election of § 163(d)(4)(B), as IRC_001h_CapitalGains takes them.
  datatype TaxedReturn = TaxedReturn(
    gains: Gains.Facts,
    itemizedDisallowed: Dollars     // § 911(d)(6). The engine reports a gap for an itemizer
  )

  predicate ValidTaxedReturn(t: TaxedReturn) {
    Gains.ValidFacts(t.gains) && t.itemizedDisallowed >= 0
  }

  // § 911(f)(2)(A)(iii): "adjusted net capital gain, unrecaptured section 1250 gain, and 28-percent rate gain
  // shall each be determined after increasing the amount described in section 1(h)(4)(B) by such capital
  // gain excess". Subparagraph (4)(B) is a sum of losses, and the carried loss is one of them.
  function Clause_911_f_2_A_iii_MoreLoss(f: Gains.Facts, excess: Dollars): Gains.Facts
    requires Gains.ValidFacts(f) && excess >= 0
    ensures Gains.ValidFacts(Clause_911_f_2_A_iii_MoreLoss(f, excess))
  {
    f.(longTermLossCarryover := f.longTermLossCarryover + excess)
  }

  // § 911(f)(2)(A): the gains for the tax with the exclusion. § 911(f)(2)(C): the terms are those of § 1(h),
  // so they are the gains after the election.
  function Clause_911_f_2_A_Gains(f: Gains.Facts): Gains.Gains
    requires Gains.ValidFacts(f)
    ensures Gains.ValidGains(Clause_911_f_2_A_Gains(f))
  {
    var g := Gains.GainsOf(f);
    var excess := Clause_911_f_2_CapitalGainExcess(Gains.Clause_1_h_11_A_NetCapitalGain(g), f.taxableIncome);
    var after := Gains.GainsOf(Clause_911_f_2_A_iii_MoreLoss(f, excess));
    Gains.Gains(
      Clause_911_f_2_A_ii_Dividends(g.dividends, g.gain, excess), Clause_911_f_2_A_i_Gain(g.gain, excess),
      after.rate28, after.unrecaptured1250)
  }

  // § 911(f)(1)(A)(i): "if the taxpayer's taxable income were increased by the amount excluded". Lines 3 and 4.
  function Clause_911_f_1_A_i_TaxWithTheExclusion(t: TaxedReturn, excluded: Dollars, way: Gains.WholeDollars): Cents
    requires ValidTaxedReturn(t) && excluded >= 0
  {
    Gains.Clause_1_h_1_TaxCents(t.gains.filingStatus, t.gains.taxableIncome + excluded, Clause_911_f_2_A_Gains(t.gains), way)
  }

  // § 911(f)(1)(A)(ii): "if the taxpayer's taxable income were equal to the amount excluded". Line 5.
  function Clause_911_f_1_A_ii_TaxOnTheExclusion(t: TaxedReturn, excluded: Dollars, way: Gains.WholeDollars): Cents
    requires excluded >= 0
  {
    Gains.Clause_6102_c_WorksheetLine(Rates.Clause_3_c_TaxCents(excluded, t.gains.filingStatus), way)
  }

  // § 911(f)(1)(A): "if such taxpayer has taxable income ..., the excess (if any)". Line 6, for Form 1040
  // line 16.
  function Clause_911_f_1_A_RegularTax(t: TaxedReturn, excluded: Dollars, way: Gains.WholeDollars): Dollars
    requires ValidTaxedReturn(t) && excluded >= 0
  {
    if t.gains.taxableIncome == 0 then 0
    else Gains.Clause_6102_a_WholeDollars(
      Pos(Clause_911_f_1_A_i_TaxWithTheExclusion(t, excluded, way) - Clause_911_f_1_A_ii_TaxOnTheExclusion(t, excluded, way)))
  }

  // A tax with two lawful amounts. The violation names the one of the better reading.
  function CheckTax(line: string, text: string, once: Dollars, byLine: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckTax(line, text, once, byLine, actual)| == 0 <==> actual == once || actual == byLine
  {
    if actual == byLine then [] else CheckField(line, text, once, actual)
  }

  // `line45` and `line50` are Schedule 1 lines 8d and 24j of the return, which Check_IRC_911_Return checks.
  function Check_IRC_911_f_RegularTax(t: TaxedReturn, line45: Dollars, line50: Dollars, line16: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_911_f_RegularTax(t, line45, line50, line16)| == 0 ==> ValidTaxedReturn(t)
  {
    var excluded := Clause_911_f_1_ExcludedAmount(line45, line50, t.itemizedDisallowed);
    if !ValidTaxedReturn(t) then CheckFacts("1040 line 16 facts", false)
    else CheckTax("1040 line 16", "911(f)(1)(A): tax on the income that is not excluded",
      Clause_911_f_1_A_RegularTax(t, excluded, Gains.ACTIVE_ROUNDING_RULE.chosen),
      Clause_911_f_1_A_RegularTax(t, excluded, Gains.ACTIVE_ROUNDING_RULE.rejected), line16)
  }

  // The lines that hold the two amounts already have the losses of § 1(h)(4)(B) in them. To take the excess
  // off the 28 percent gain, and what is left of it off the section 1250 gain, is the same as (iii).
  lemma TheExcessIsOneMoreLoss(gains28: Dollars, gains25: Dollars, losses: Dollars, excess: Dollars)
    requires gains25 >= 0 && losses >= 0 && excess >= 0
    ensures var line18 := Pos(gains28 - losses);
            var line19 := Pos(gains25 - Pos(losses - gains28));
            && Pos(line18 - excess) == Pos(gains28 - (losses + excess))
            && Pos(line19 - Pos(excess - line18)) == Pos(gains25 - Pos(losses + excess - gains28))
  {}

  // § 911(f)(2)(A) and (B)(i), on the facts of the minimum tax module: `income` in place of taxable income,
  // the gains reduced by the excess, and by (iii) "28-percent rate gain" and "unrecaptured section 1250
  // gain" figured after the excess is added to the losses of § 1(h)(4)(B). A loss there reduces the
  // 28 percent gain first, and what is left of it the section 1250 gain (TheExcessIsOneMoreLoss).
  function Clause_911_f_2_A_iii_GainsAfterExcess(m: MinimumTax.Facts, excess: Dollars, income: Dollars): MinimumTax.Facts {
    var gain := MinimumTax.Clause_1_h_2_GainAfterElection(m);
    var dividends := MinimumTax.Clause_1_h_11_D_DividendsAfterElection(m);
    m.(
      taxableIncome := income,
      netCapitalGain := Clause_911_f_2_A_i_Gain(gain, excess),
      qualifiedDividends := Clause_911_f_2_A_ii_Dividends(dividends, gain, excess),
      gainElectedAsInvestmentIncome := 0,
      gainFromInvestmentProperty := 0,
      gainTaxedAt28Percent := Pos(m.gainTaxedAt28Percent - excess),
      unrecaptured1250Gain := Pos(m.unrecaptured1250Gain - Pos(excess - m.gainTaxedAt28Percent)))
  }

  // § 911(f)(1)(B)(i): the 26 and 28 percent "if the taxpayer's taxable excess ... were increased by the
  // amount excluded", "subject to the limitation of section 55(b)(3)". § 911(f)(2)(B)(ii): the room at 0 and
  // at 15 percent is that of the regular tax "as determined under the rules of subparagraph (A)".
  // Lines 12 to 40 of Form 6251 Part III, which are on a form of the return, so each is in whole dollars.
  function Clause_911_f_1_B_i_LimitForGain(m: MinimumTax.Facts, excluded: Dollars): Dollars {
    var gains := MinimumTax.Clause_1_h_11_A_NetCapitalGain(m);
    var taxableExcess := MinimumTax.Clause_55_b_1_B_TaxableExcess(m);
    var increased := taxableExcess + excluded;
    var regular := Clause_911_f_2_A_iii_GainsAfterExcess(
      m, Clause_911_f_2_CapitalGainExcess(gains, m.taxableIncome), Pos(m.taxableIncome) + excluded);
    var minimum := Clause_911_f_2_A_iii_GainsAfterExcess(m, Clause_911_f_2_CapitalGainExcess(gains, taxableExcess), increased);
    var adjusted := MinimumTax.Clause_1_h_3_AdjustedNetCapitalGain(minimum);
    var room := MinimumTax.ACTIVE_GAIN_ROOM_RULE.chosen;
    // § 55(b)(3)(A) to (E), as IRC_055_AMT.Clause_55_b_3_Parts, with the room of the regular tax.
    var ordinary := Pos(increased - Min(
      MinimumTax.Clause_1_h_11_A_NetCapitalGain(minimum), adjusted + Pos(minimum.unrecaptured1250Gain)));
    var atGainRates := Min(adjusted, increased);
    var atZero := Min(atGainRates, MinimumTax.Clause_1_h_1_B_ZeroRateExcess(regular, room));
    var at15 := Min(atGainRates - atZero, MinimumTax.Clause_1_h_1_C_FifteenRateExcess(regular, room));
    var at20 := atGainRates - atZero - at15;
    var at25 := increased - ordinary - atGainRates;
    Min(
      MinimumTax.Clause_55_b_1_A_TaxAtRates(m.filingStatus, increased),
      MinimumTax.Clause_55_b_1_A_TaxAtRates(m.filingStatus, ordinary)
      + RoundRatio(MinimumTax.GAIN_RATE_b3C.value * at15, PERCENT)
      + RoundRatio(MinimumTax.GAIN_RATE_b3D.value * at20, PERCENT)
      + RoundRatio(MinimumTax.GAIN_RATE_b3E.value * at25, PERCENT))
  }

  // § 55(b)(1)(A)(i) and (ii): the 26 and 28 percent, in cents. IRC_055_AMT has them in whole dollars, for
  // lines of Form 6251.
  function Clause_55_b_1_A_RatesInCents(m: MinimumTax.Facts, amount: Dollars): Cents {
    var step := MinimumTax.Clause_55_b_1_A_RateStep(m.filingStatus, TAX_YEAR);
    MinimumTax.LOW_RATE_b1Ai.value * Min(Pos(amount), step) + MinimumTax.HIGH_RATE_b1Aii.value * Pos(amount - step)
  }

  lemma TheRatesAreThoseOf55(m: MinimumTax.Facts, amount: Dollars)
    ensures RoundRatio(Clause_55_b_1_A_RatesInCents(m, amount), PERCENT) == MinimumTax.Clause_55_b_1_A_TaxAtRates(m.filingStatus, amount)
  {}

  // Worksheet line 4, § 911(f)(1)(B)(i). With a dividend or a gain it is line 40 of Form 6251, in whole
  // dollars. "All others" multiply on the worksheet, which is not filed.
  function Clause_911_f_1_B_i_TaxWithTheExclusion(m: MinimumTax.Facts, excluded: Dollars, way: Gains.WholeDollars): Cents {
    if m.netCapitalGain > 0 || m.qualifiedDividends > 0
    then Rates.CENTS_PER_DOLLAR * Clause_911_f_1_B_i_LimitForGain(m, excluded)
    else Gains.Clause_6102_c_WorksheetLine(
      Clause_55_b_1_A_RatesInCents(m, MinimumTax.Clause_55_b_1_B_TaxableExcess(m) + excluded), way)
  }

  // Worksheet line 5, § 911(f)(1)(B)(ii).
  function Clause_911_f_1_B_ii_TaxOnTheExclusion(m: MinimumTax.Facts, excluded: Dollars, way: Gains.WholeDollars): Cents {
    Gains.Clause_6102_c_WorksheetLine(Clause_55_b_1_A_RatesInCents(m, excluded), way)
  }

  // § 911(f)(1)(B): "if such taxpayer has a taxable excess". Worksheet line 6 and Form 6251 line 7.
  function Clause_911_f_1_B_MinimumTax(m: MinimumTax.Facts, excluded: Dollars, way: Gains.WholeDollars): Dollars {
    if MinimumTax.Clause_55_b_1_B_TaxableExcess(m) == 0 then 0
    else Gains.Clause_6102_a_WholeDollars(
      Pos(Clause_911_f_1_B_i_TaxWithTheExclusion(m, excluded, way) - Clause_911_f_1_B_ii_TaxOnTheExclusion(m, excluded, way)))
  }

  function Check_IRC_911_f_MinimumTax(m: MinimumTax.Facts, line45: Dollars, line50: Dollars, itemized: Dollars, line7: Dollars): seq<ClauseViolation> {
    var excluded := Clause_911_f_1_ExcludedAmount(line45, line50, itemized);
    CheckFacts("6251 line 7 facts", MinimumTax.ValidFacts(m))
    + CheckTax("6251 line 7", "911(f)(1)(B): minimum tax on the income that is not excluded",
        Clause_911_f_1_B_MinimumTax(m, excluded, Gains.ACTIVE_ROUNDING_RULE.chosen),
        Clause_911_f_1_B_MinimumTax(m, excluded, Gains.ACTIVE_ROUNDING_RULE.rejected), line7)
  }

  // ---------------------------------------------------------------------------
  // Sources of each clause, and the parts of section 911 that are not here
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_RoundToDollars", [
        IrsSourceIds.CORPUS_irs_1040_inst_2025__rounding_off_to_whole__b01
      ]),
      ClauseCitation("Clause_911_d_3_ForeignTaxHome", [
        IrsSourceIds.USC_s911__d_3,
        IrsSourceIds.CFR_s1_911_2__b,
        IrsSourceIds.CFR_s1_911_2__h
      ]),
      ClauseCitation("Clause_911_d_5_StatementRulesOutResidence", [
        IrsSourceIds.USC_s911__d_5,
        IrsSourceIds.CFR_s1_911_2__c,
        IrsSourceIds.CFR_s1_911_2__c_1,
        IrsSourceIds.CFR_s1_911_2__c_2,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__lines_13a_and_13b__b01
      ]),
      ClauseCitation("Clause_911_d_1_A_MayUseResidenceTest", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_ii_taxpayers_qualifying_under__b01
      ]),
      ClauseCitation("Clause_911_d_1_A_IncludesEntireYear", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.CFR_s1_911_2__a
      ]),
      ClauseCitation("Clause_911_d_1_A_ResidencePeriods", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.CFR_s1_911_2__a,
        IrsSourceIds.CFR_s1_911_3__d_3,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_31__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__who_qualifies__b01
      ]),
      ClauseCitation("Clause_911_d_1_B_TwelveMonths", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.CFR_s1_911_2__d_1,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_16__b01
      ]),
      ClauseCitation("Clause_911_d_1_B_FullDays", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.USC_s911__d_8_A,
        IrsSourceIds.USC_s911__d_8_C,
        IrsSourceIds.CFR_s1_911_2__a,
        IrsSourceIds.CFR_s1_911_2__d_2,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__travel_to_cuba__b01
      ]),
      ClauseCitation("Clause_911_d_1_B_PresencePeriods", [
        IrsSourceIds.USC_s911__d_1,
        IrsSourceIds.CFR_s1_911_3__d_3_p2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_iii_taxpayers_qualifying_under__b01
      ]),
      ClauseCitation("Clause_911_d_4_WaiverPeriods", [
        IrsSourceIds.USC_s911__d_4,
        IrsSourceIds.USC_s911__d_4_A,
        IrsSourceIds.USC_s911__d_4_B,
        IrsSourceIds.USC_s911__d_4_C,
        IrsSourceIds.USC_s911__d_4_cont,
        IrsSourceIds.CFR_s1_911_2__f,
        IrsSourceIds.CFR_s1_911_2__f_p2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__waiver_of_time_requirements__b01
      ]),
      ClauseCitation("Clause_911_d_1_QualifyingPeriods", [
        IrsSourceIds.USC_s911__d,
        IrsSourceIds.USC_s911__d_1
      ]),
      ClauseCitation("Clause_911_d_8_A_iii_BarredDays", [
        IrsSourceIds.USC_s911__d_8_A,
        IrsSourceIds.USC_s911__d_8_C,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__travel_to_cuba__b01
      ]),
      ClauseCitation("Clause_911_c_1_B_ii_QualifyingDays", [
        IrsSourceIds.USC_s911__c_1,
        IrsSourceIds.USC_s911__b_2_A,
        IrsSourceIds.CFR_s1_911_3__d_3,
        IrsSourceIds.CFR_s1_911_3__d_3_p2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_31__b01
      ]),
      ClauseCitation("Clause_911_d_1_Qualifies", [
        IrsSourceIds.USC_s911__d_1
      ]),
      ClauseCitation("Clause_911_e_2_Bars", [
        IrsSourceIds.USC_s911__e,
        IrsSourceIds.CFR_s1_911_7__b_1,
        IrsSourceIds.CFR_s1_911_7__b_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__choosing_the_exclusion_s__b02
      ]),
      ClauseCitation("Clause_911_a_1_PayElection", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.CFR_s1_911_7__a_1
      ]),
      ClauseCitation("Clause_911_a_2_HousingElection", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.CFR_s1_911_7__a_1
      ]),
      ClauseCitation("Clause_911_b_1_PayThatCounts", [
        IrsSourceIds.USC_s911__b_1,
        IrsSourceIds.USC_s911__d_2,
        IrsSourceIds.USC_s911__d_8_A,
        IrsSourceIds.CFR_s1_911_3__a,
        IrsSourceIds.CFR_s1_911_3__b_1,
        IrsSourceIds.CFR_s1_911_3__c,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_iv__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_iv_all_taxpayers__b02
      ]),
      ClauseCitation("Clause_911_d_2_B_NetProfits", [
        IrsSourceIds.USC_s911__d_2,
        IrsSourceIds.USC_s164__f,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01
      ]),
      ClauseCitation("Clause_911_d_2_B_AllowanceForServices", [
        IrsSourceIds.USC_s911__d_2,
        IrsSourceIds.CFR_s1_911_3__b_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01,
        IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05
      ]),
      ClauseCitation("Clause_911_d_2_EarnedFromBusiness", [
        IrsSourceIds.USC_s911__d_2,
        IrsSourceIds.CFR_s1_911_3__b_3,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01
      ]),
      ClauseCitation("Clause_119_MealsAndLodging", [
        IrsSourceIds.CFR_s1_911_3__c,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_25__b01
      ]),
      ClauseCitation("Clause_911_b_1_A_ForeignEarnedIncome", [
        IrsSourceIds.USC_s911__b_1,
        IrsSourceIds.USC_s911__c_4_E,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_iv__b02
      ]),
      ClauseCitation("Clause_911_b_2_D_ExclusionAmount", [
        IrsSourceIds.USC_s911__b_2_D,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__what_s_new__b01,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01
      ]),
      ClauseCitation("Clause_911_c_3_ExpenseCounts", [
        IrsSourceIds.USC_s911__c_3_A,
        IrsSourceIds.USC_s911__c_3_B,
        IrsSourceIds.USC_s911__d_8_A,
        IrsSourceIds.CFR_s1_911_4__b_1,
        IrsSourceIds.CFR_s1_911_4__b_2,
        IrsSourceIds.CFR_s1_911_4__b_3,
        IrsSourceIds.CFR_s1_911_4__b_5_i,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_28__b02,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_28__b03
      ]),
      ClauseCitation("Clause_911_c_3_HousingExpenses", [
        IrsSourceIds.USC_s911__c_3_A,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_28__b01
      ]),
      ClauseCitation("Clause_911_c_2_LimitForDays", [
        IrsSourceIds.USC_s911__c_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__limit_on_housing_expenses_worksheet_line_29b__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__limit_on_housing_expenses_worksheet_line_29b__b02
      ]),
      ClauseCitation("Clause_911_c_2_Limit", [
        IrsSourceIds.USC_s911__c_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b03
      ]),
      ClauseCitation("Clause_911_c_1_B_BaseAmount", [
        IrsSourceIds.USC_s911__c_1,
        IrsSourceIds.CFR_s1_911_4__c,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_911_c_1_A_ExpensesWithinLimit", [
        IrsSourceIds.USC_s911__c_1,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_911_c_1_HousingCostAmount", [
        IrsSourceIds.USC_s911__c,
        IrsSourceIds.USC_s911__c_1,
        IrsSourceIds.CFR_s1_911_4__a,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_911_c_4_D_EmployerProvided", [
        IrsSourceIds.USC_s911__c_4_D,
        IrsSourceIds.CFR_s1_911_4__d_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_34__b01
      ]),
      ClauseCitation("Clause_911_c_4_A_EmployerRatio", [
        IrsSourceIds.USC_s911__c_4_A,
        IrsSourceIds.CFR_s1_911_4__d_3,
        IrsSourceIds.CFR_s1_911_5__a_3_iii,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_911_c_4_A_EmployerPart", [
        IrsSourceIds.USC_s911__c_4_A,
        IrsSourceIds.CFR_s1_911_4__d_3
      ]),
      ClauseCitation("Clause_911_a_2_HousingExclusion", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.CFR_s1_911_4__d_1,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_911_b_2_A_DayRatio", [
        IrsSourceIds.USC_s911__b_2_A,
        IrsSourceIds.CFR_s1_911_3__d_2,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01
      ]),
      ClauseCitation("Clause_911_b_2_A_Limit", [
        IrsSourceIds.USC_s911__b_2_A,
        IrsSourceIds.CFR_s1_911_3__d_2
      ]),
      ClauseCitation("Clause_911_a_1_PayExclusion", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.USC_s911__d_7,
        IrsSourceIds.CFR_s1_911_3__d_1,
        IrsSourceIds.CFR_s1_911_3__d_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_vii_taxpayers_claiming_the__b01
      ]),
      ClauseCitation("Clause_911_a_Excluded", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_viii__b01
      ]),
      ClauseCitation("Clause_911_b_2_B_PayForLastYear", [
        IrsSourceIds.USC_s911__a,
        IrsSourceIds.USC_s911__b_2_B,
        IrsSourceIds.CFR_s1_911_3__e_1,
        IrsSourceIds.CFR_s1_911_3__e_1_p2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_iv_all_taxpayers__b03
      ]),
      ClauseCitation("Clause_911_d_6_BusinessDeductions", [
        IrsSourceIds.USC_s911__d_6,
        IrsSourceIds.USC_s164__f,
        IrsSourceIds.CFR_s1_911_6__a,
        IrsSourceIds.CFR_s1_911_6__a_p2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_44__b01,
        IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b04
      ]),
      ClauseCitation("Clause_911_d_6_DisallowedDeductions", [
        IrsSourceIds.USC_s911__d_6,
        IrsSourceIds.CFR_s1_911_6__a_p3,
        IrsSourceIds.CFR_s1_911_6__a_p4,
        IrsSourceIds.CFR_s1_911_6__b_3,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_viii_taxpayers_claiming_the__b01,
        IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b01
      ]),
      ClauseCitation("Clause_911_f_1_cont_NetExclusion", [
        IrsSourceIds.USC_s911__f_1_cont,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_viii__b01
      ]),
      ClauseCitation("Clause_911_c_4_A_NotFromEmployer", [
        IrsSourceIds.USC_s911__c_4_A,
        IrsSourceIds.CFR_s1_911_4__d_3,
        IrsSourceIds.CFR_s1_911_7__a_3,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01
      ]),
      ClauseCitation("Clause_911_c_4_B_Limitation", [
        IrsSourceIds.USC_s911__c_4_B,
        IrsSourceIds.CFR_s1_911_4__e_1,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01
      ]),
      ClauseCitation("Clause_911_c_4_A_Deduction", [
        IrsSourceIds.USC_s911__c_4_A,
        IrsSourceIds.USC_s911__d_7,
        IrsSourceIds.CFR_s1_911_4__e_1
      ]),
      ClauseCitation("Clause_911_c_4_C_i_LeftFrom2024", [
        IrsSourceIds.USC_s911__c_4_C,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__housing_deduction_carryover_worksheet_line_49__b01
      ]),
      ClauseCitation("Clause_911_c_4_C_ii_Carryover", [
        IrsSourceIds.USC_s911__c_4_C,
        IrsSourceIds.CFR_s1_911_4__e_2,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_49__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__housing_deduction_carryover_worksheet_line_49__b01,
        IrsSourceIds.CORPUS_irs_pub_54_2025__foreign_housing_deduction__b03
      ]),
      ClauseCitation("Clause_911_c_4_C_PartIXApplies", [
        IrsSourceIds.USC_s911__c_4_C,
        IrsSourceIds.CFR_s1_911_4__f_ex6,
        IrsSourceIds.CFR_s1_911_4__f_ex8_p2,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__part_ix_taxpayers_claiming_the__b01
      ]),
      ClauseCitation("Clause_2555_Files", [
        IrsSourceIds.CORPUS_irs_2555_inst_2025__who_qualifies__b01,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_v__b01
      ]),
      ClauseCitation("Clause_911_b_2_C_ExclusionOfReturn", [
        IrsSourceIds.USC_s911__b_2_C,
        IrsSourceIds.USC_s911__d_9,
        IrsSourceIds.CFR_s1_911_5__a_2,
        IrsSourceIds.CFR_s1_911_5__b,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_45__b01
      ]),
      ClauseCitation("Clause_911_c_4_A_DeductionOfReturn", [
        IrsSourceIds.USC_s911__c_4_A,
        IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01
      ]),
      ClauseCitation("Clause_911_d_9_A_BothMayClaimHousing", [
        IrsSourceIds.USC_s911__d_9,
        IrsSourceIds.CFR_s1_911_5__a_3_i,
        IrsSourceIds.CFR_s1_911_5__a_3_ii,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__line_28__b04
      ]),
      ClauseCitation("Clause_911_f_1_ExcludedAmount", [
        IrsSourceIds.USC_s911__f_1,
        IrsSourceIds.USC_s911__f_1_cont,
        IrsSourceIds.CORPUS_irs_2555_inst_2025__figuring_tax_on_income_not_excluded__b01,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b01
      ]),
      ClauseCitation("Clause_911_f_2_CapitalGainExcess", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.USC_s911__f_2_B,
        IrsSourceIds.USC_s911__f_2_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b03,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__keep_the_amt_form_8949_amt_schedule_d_and_the__b01
      ]),
      ClauseCitation("Clause_911_f_2_A_i_Gain", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_911_f_2_A_ii_Dividends", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b04
      ]),
      ClauseCitation("Clause_911_f_2_A_iii_MoreLoss", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.USC_s1__h_4,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b04
      ]),
      ClauseCitation("Clause_911_f_2_A_Gains", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.USC_s911__f_2_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b03,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b04
      ]),
      ClauseCitation("Clause_911_f_1_A_i_TaxWithTheExclusion", [
        IrsSourceIds.USC_s911__f_1_A,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b01
      ]),
      ClauseCitation("Clause_911_f_1_A_ii_TaxOnTheExclusion", [
        IrsSourceIds.USC_s911__f_1_A,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_911_f_1_A_RegularTax", [
        IrsSourceIds.USC_s911__f_1_A,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__foreign_earned_income_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_911_f_2_A_iii_GainsAfterExcess", [
        IrsSourceIds.USC_s911__f_2_A,
        IrsSourceIds.USC_s911__f_2_B,
        IrsSourceIds.USC_s1__h_4,
        IrsSourceIds.USC_s1__h_6
      ]),
      ClauseCitation("Clause_55_b_1_A_RatesInCents", [
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b02
      ]),
      ClauseCitation("Clause_911_f_1_B_i_LimitForGain", [
        IrsSourceIds.USC_s911__f_1_B,
        IrsSourceIds.USC_s911__f_2_B,
        IrsSourceIds.CFR_s301_6102_1__a,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b02
      ]),
      ClauseCitation("Clause_911_f_1_B_i_TaxWithTheExclusion", [
        IrsSourceIds.USC_s911__f_1_B,
        IrsSourceIds.USC_s911__f_2_B,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b02,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_20__b01
      ]),
      ClauseCitation("Clause_911_f_1_B_ii_TaxOnTheExclusion", [
        IrsSourceIds.USC_s911__f_1_B,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b02
      ]),
      ClauseCitation("Clause_911_f_1_B_MinimumTax", [
        IrsSourceIds.USC_s911__f_1_B,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__foreign_earned_income_tax_worksheet_line_7__b03
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_911_ForeignEarnedIncome",
      coveredSections := [IrsSourceIds.SEC_USC_s911],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s911__d_8_B, "Says which travel regulations count. Whether a stay was against them is an input (barred stays, pay and housing)."),
        OutOfScopeBlock(IrsSourceIds.USC_s911__g, "Cross-references to administrative and penal provisions. They hold no amount.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  lemma QuotientIs(top: int, bottom: int, quotient: int)
    requires bottom > 0
    requires quotient * bottom <= top < quotient * bottom + bottom
    ensures top / bottom == quotient
  {
    var found := top / bottom;
    var rest := top % bottom;
    assert found * bottom + rest == top;
    if found > quotient {
      assert (found - quotient - 1) * bottom >= 0;
      assert found * bottom >= quotient * bottom + bottom;
    } else if found < quotient {
      assert (quotient - found - 1) * bottom >= 0;
      assert quotient * bottom >= found * bottom + bottom;
    }
  }

  lemma WholeShareIsAll(amount: int, whole: int)
    requires whole > 0
    ensures RoundRatio(amount * whole, whole) == amount
  {
    var product := amount * whole;
    var bottom := whole + whole;
    assert amount * bottom == product + product;
    QuotientIs(product + product + whole, bottom, amount);
  }

  lemma ShareIsWithin(amount: int, share: Share)
    requires amount >= 0 && 0 <= share.part <= share.whole && share.whole > 0
    ensures 0 <= ShareOf(amount, share) <= amount
  {
    var product := amount * share.part;
    assert product >= 0;
    assert amount * (share.whole - share.part) >= 0;
    assert product <= amount * share.whole;
    RoundRatioNonNeg(product, share.whole);
    RoundRatioMonotone(product, amount * share.whole, share.whole);
    WholeShareIsAll(amount, share.whole);
  }

  lemma RatioIsAShare(rule: RatioReading, part: int, whole: int, places: nat)
    requires part >= 0
    ensures 0 <= RatioByRule(rule, part, whole, places).part <= RatioByRule(rule, part, whole, places).whole
  {
    if part < whole {
      ShareIsWithin(DecimalScale(places), Share(part, whole));
      assert part * DecimalScale(places) == DecimalScale(places) * part;
    }
  }

  // § 911(c)(4)(A) splits the housing cost amount: a part from the employer, and the rest.
  lemma HousingCostAmountIsSplit(f: Facts, places: nat)
    ensures 0 <= Clause_911_c_4_A_EmployerPart(f, places) <= Clause_911_c_1_HousingCostAmount(f)
    ensures 0 <= Clause_911_c_4_A_NotFromEmployer(f, places)
  {
    if Clause_911_c_4_D_EmployerProvided(f) != 0 {
      RatioIsAShare(ACTIVE_RATIO_RULE.chosen, Clause_911_c_4_D_EmployerProvided(f), Clause_911_b_1_A_ForeignEarnedIncome(f), places);
      ShareIsWithin(Clause_911_c_1_HousingCostAmount(f), Clause_911_c_4_A_EmployerRatio(f, places));
    }
  }

  lemma BenefitArithmetic(income: Dollars, excluded: Dollars, notFromEmployer: Dollars, carried: Dollars)
    requires 0 <= excluded <= income && notFromEmployer >= 0 && carried >= 0
    ensures var limitation := income - excluded;
      var deduction := Min(notFromEmployer, limitation);
      0 <= deduction && excluded + deduction + Min(carried, Pos(limitation - deduction)) <= income
  {}

  // § 911(d)(7): "The sum of the amount excluded under subsection (a) and the amount deducted under
  // subsection (c)(4)(A) for the taxable year shall not exceed the individual's foreign earned income for
  // such year." With the carryover too, by the limitation of (c)(4)(C)(ii).
  lemma AggregateBenefitIsWithinForeignEarnedIncome(f: Facts, places35: nat, places39: nat)
    requires Clause_911_d_1_Qualifies(f)
    ensures Clause_911_a_Excluded(f, places35, places39)
         + Clause_911_c_4_A_Deduction(f, places35, places39)
         + Clause_911_c_4_C_ii_Carryover(f, places35, places39)
         <= Clause_911_b_1_A_ForeignEarnedIncome(f)
  {
    hide *;
    reveal Clause_911_c_4_A_Deduction, Clause_911_c_4_B_Limitation, Clause_911_c_4_C_ii_Carryover;
    reveal Min, Max, Pos;
    HousingCostAmountIsSplit(f, places35);
    ExcludedIsWithinIncome(f, places35, places39);
    assert Clause_911_c_4_C_i_LeftFrom2024(f) >= 0 by { reveal Clause_911_c_4_C_i_LeftFrom2024; }
    BenefitArithmetic(
      Clause_911_b_1_A_ForeignEarnedIncome(f), Clause_911_a_Excluded(f, places35, places39),
      Clause_911_c_4_A_NotFromEmployer(f, places35), Clause_911_c_4_C_i_LeftFrom2024(f));
  }

  lemma ExcludedIsWithinIncome(f: Facts, places35: nat, places39: nat)
    ensures 0 <= Clause_911_a_Excluded(f, places35, places39) <= Clause_911_b_1_A_ForeignEarnedIncome(f)
  {
    HousingCostAmountIsSplit(f, places35);
    hide *;
    reveal Clause_911_a_Excluded, Clause_911_a_1_PayExclusion, Clause_911_a_2_HousingExclusion;
    reveal Min, Max, Pos;
    reveal ACTIVE_EXCLUSION_CAP_RULE;
  }

  // Form 2555 line 32 and the line 29b instructions print what the 16 and the 30 percent give.
  const BASE_FULL_YEAR := StatuteNumber(20800, "enter $20,800 here", IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01)
  const BASE_DAY_DOLLARS := StatuteNumber(56, "Multiply $56.99 by the number of days", IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01)
  const BASE_DAY_CENTS := StatuteNumber(99, "Multiply $56.99 by the number of days", IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01)
  const LIMIT_FULL_YEAR := StatuteNumber(39000, "this limit is $39,000", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01)
  const LIMIT_DAY_DOLLARS := StatuteNumber(106, "or $106.85 per day", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01)
  const LIMIT_DAY_CENTS := StatuteNumber(85, "or $106.85 per day", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01)
  const LIMIT_EXAMPLE_DAYS := StatuteNumber(276, "(276 days)", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02)
  const LIMIT_EXAMPLE := StatuteNumber(29491, "enter $29,491 on line 29b", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02)

  lemma PublishedHousingAmountsFollowTheStatute()
    ensures PercentForDays(BASE_RATE_c1Bi.value, EXCLUSION_2025.value, DAYS_IN_YEAR.value) == BASE_FULL_YEAR.value
    ensures AmountForADay(BASE_RATE_c1Bi.value, EXCLUSION_2025.value) == CENTS_PER_DOLLAR * BASE_DAY_DOLLARS.value + BASE_DAY_CENTS.value
    ensures PercentForDays(LIMIT_RATE_c2Ai.value, EXCLUSION_2025.value, DAYS_IN_YEAR.value) == LIMIT_FULL_YEAR.value
    ensures AmountForADay(LIMIT_RATE_c2Ai.value, EXCLUSION_2025.value) == CENTS_PER_DOLLAR * LIMIT_DAY_DOLLARS.value + LIMIT_DAY_CENTS.value
    ensures Clause_911_c_2_LimitForDays(GeneralLimit, LIMIT_EXAMPLE_DAYS.value) == LIMIT_EXAMPLE.value
  {}

  // § 911(b)(2)(D)(ii): the increase is a multiple of $100.
  lemma PublishedExclusionFollowsTheRule()
    ensures EXCLUSION_2025.value >= EXCLUSION_b2Di.value
    ensures (EXCLUSION_2025.value - EXCLUSION_b2Di.value) % ROUNDING_b2D.value == 0
  {}

  // 26 CFR 1.911-3(f), example 2: the limit for 181 days of 1982 is $37,192. Three places give $37,200.
  const LIMIT_1982_RATE := StatuteNumber(75000, "$37,192 ($75,000 × 181/365)", IrsSourceIds.CFR_s1_911_3__f_ex2)
  const LIMIT_1982_DAYS := StatuteNumber(181, "$37,192 ($75,000 × 181/365)", IrsSourceIds.CFR_s1_911_3__f_ex2)
  const LIMIT_1982_YEAR := StatuteNumber(365, "$37,192 ($75,000 × 181/365)", IrsSourceIds.CFR_s1_911_3__f_ex2)
  const LIMIT_1982 := StatuteNumber(37192, "$37,192 ($75,000 × 181/365)", IrsSourceIds.CFR_s1_911_3__f_ex2)

  lemma Example_LimitTakesTheFraction()
    ensures ShareOf(LIMIT_1982_RATE.value, RatioByRule(ACTIVE_RATIO_RULE.chosen, LIMIT_1982_DAYS.value, LIMIT_1982_YEAR.value, RATIO_PLACES_AT_LEAST)) == LIMIT_1982.value
    ensures ShareOf(LIMIT_1982_RATE.value, RatioByRule(ACTIVE_RATIO_RULE.rejected, LIMIT_1982_DAYS.value, LIMIT_1982_YEAR.value, RATIO_PLACES_AT_LEAST)) != LIMIT_1982.value
  {
    assert DecimalScale(1) == DECIMAL_BASE;
    assert DecimalScale(1 + 1) == DECIMAL_BASE * DECIMAL_BASE;
    assert DecimalScale(1 + 1 + 1) == DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE;
  }

  // The IRS page on figuring the exclusion: for 140 days of 2025, "$49,863 (140/365 x $130,000)". The page is
  // not in the library, so its result is not quoted: the two bounds leave only that dollar.
  const DAYS_FROM_AUGUST_14 := StatuteNumber(140, "tax year is 140 (August 14 through December 31, 2025)", IrsSourceIds.CORPUS_irs_2555_inst_2025__line_31__b01)

  lemma Example_LimitFor140Days(limit: Dollars)
    requires limit == ShareOf(EXCLUSION_2025.value, RatioByRule(ACTIVE_RATIO_RULE.chosen, DAYS_FROM_AUGUST_14.value, DAYS_IN_YEAR.value, RATIO_PLACES_AT_LEAST))
    ensures limit * DAYS_IN_YEAR.value <= EXCLUSION_2025.value * DAYS_FROM_AUGUST_14.value < (limit + 1) * DAYS_IN_YEAR.value
  {}

  // § 911(d)(2)(B): one meaning of "net profits" for both of its rules. The allowance has no limit exactly
  // when no net profits are left, and it is never more than 30 percent of net profits that are left.
  lemma AllowanceFollowsTheNetProfits(b: Business)
    requires b.Business? && ValidBusiness(b)
    ensures Clause_911_d_2_B_NetProfits(b) <= 0
      ==> Clause_911_d_2_B_AllowanceForServices(b) == Clause_RoundToDollars(b.reasonableAllowance)
    ensures Clause_911_d_2_B_NetProfits(b) > 0
      ==> Clause_911_d_2_B_AllowanceForServices(b)
          <= RoundRatio(SERVICES_SHARE_d2B.value * Clause_911_d_2_B_NetProfits(b), PERCENT * CENTS_PER_DOLLAR)
  {}

  // 26 CFR 1.911-6(d), examples 1 and 2: which business expenses are not deductible.
  const ARCHITECT_EXPENSES := StatuteNumber(500000, "$500,000 × $75,000/1,000,000", IrsSourceIds.CFR_s1_911_6__d_ex1)
  const ARCHITECT_EXCLUDED := StatuteNumber(75000, "$500,000 × $75,000/1,000,000", IrsSourceIds.CFR_s1_911_6__d_ex1)
  const ARCHITECT_INCOME := StatuteNumber(1000000, "$500,000 × $75,000/1,000,000", IrsSourceIds.CFR_s1_911_6__d_ex1)
  const ARCHITECT_DISALLOWED := StatuteNumber(37500, "$37,500 of the business expenses are not deductible", IrsSourceIds.CFR_s1_911_6__d_ex1)
  const ARCHITECT_EXPENSES_2 := StatuteNumber(432000, "$432,000 × $75,000/$900,000", IrsSourceIds.CFR_s1_911_6__d_ex2)
  const ARCHITECT_INCOME_2 := StatuteNumber(900000, "$432,000 × $75,000/$900,000", IrsSourceIds.CFR_s1_911_6__d_ex2)
  const ARCHITECT_DISALLOWED_2 := StatuteNumber(36000, "or $36,000, which are not deductible", IrsSourceIds.CFR_s1_911_6__d_ex2)

  lemma Example_ArchitectAbroad()
    ensures RelatedDeductions(AllocationIsExact, CENTS_PER_DOLLAR * ARCHITECT_EXPENSES.value, ARCHITECT_EXCLUDED.value, 0, ARCHITECT_EXCLUDED.value, ARCHITECT_INCOME.value) == ARCHITECT_DISALLOWED.value
    ensures RelatedDeductions(AllocationIsExact, CENTS_PER_DOLLAR * ARCHITECT_EXPENSES_2.value, ARCHITECT_EXCLUDED.value, 0, ARCHITECT_EXCLUDED.value, ARCHITECT_INCOME_2.value) == ARCHITECT_DISALLOWED_2.value
  {}

  // Pub. 54, example 4: $146,000 of gross income, a net loss, and an allowance of $77,000. The whole
  // allowance is earned income. The rounded share of the publication gives $1 more on line 44.
  const BRAZIL_ALLOWANCE := StatuteNumber(77000, "performed for the business is $77,000", IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05)
  const BRAZIL_INCOME := StatuteNumber(146000, "was $146,000, business expenses were $172,000", IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05)
  const BRAZIL_EXPENSES := StatuteNumber(172000, "was $146,000, business expenses were $172,000", IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05)
  const BRAZIL_DISALLOWED := StatuteNumber(90713, "and show $90,713 on line 44", IrsSourceIds.CORPUS_irs_pub_54_2025__how_to_report_deductions__b05)

  lemma Example_BusinessWithANetLoss()
    ensures Clause_911_d_2_EarnedFromBusiness(Business(
      CENTS_PER_DOLLAR * BRAZIL_INCOME.value, CENTS_PER_DOLLAR * BRAZIL_EXPENSES.value, true,
      CENTS_PER_DOLLAR * BRAZIL_ALLOWANCE.value, 0)) == BRAZIL_ALLOWANCE.value
    ensures RelatedDeductions(AllocationInFourPlaces, CENTS_PER_DOLLAR * BRAZIL_EXPENSES.value, BRAZIL_ALLOWANCE.value, 0, 0, BRAZIL_INCOME.value) == BRAZIL_DISALLOWED.value
    ensures RelatedDeductions(AllocationIsExact, CENTS_PER_DOLLAR * BRAZIL_EXPENSES.value, BRAZIL_ALLOWANCE.value, 0, 0, BRAZIL_INCOME.value) == BRAZIL_DISALLOWED.value - 1
  {}

  // § 911(f)(2)(A)(i) and (ii): the excess comes off the gain first and then off the dividends, and what
  // is left of both is the taxable income without the exclusion.
  lemma GainsLeftFillTheTaxableIncome(gain: Dollars, dividends: Dollars, income: Dollars)
    requires gain >= 0 && dividends >= 0 && income >= 0
    ensures var excess := Clause_911_f_2_CapitalGainExcess(gain + dividends, income);
      Clause_911_f_2_A_i_Gain(gain, excess) + Clause_911_f_2_A_ii_Dividends(dividends, gain, excess)
      == Min(gain + dividends, income)
  {}

}
