/*
 * California R&TC § 17041(b), (d) and (i): the income tax of a nonresident or part-year resident for
 * tax year 2025, on Form 540NR (lines 11 to 74) and Schedule CA (540NR), Part IV.
 *
 * The tax is figured in three steps (Appeal of Williams, 2023-OTA-041P, which is precedential):
 *   1. The deductions are allowed in the ratio of California AGI to total AGI (§ 17304).
 *   2. The tax on total taxable income, as if the person were a resident, is divided by that income.
 *      The rate applies to California taxable income (§ 17041(b)(2) and (d)(2)).
 *   3. The credits are allowed in the ratio of California taxable income to total taxable income
 *      (§ 17055).
 * The tax on total taxable income comes from CA_RTC_17041_TaxBrackets (§§ 17041 and 17048).
 *
 * Not covered here:
 *   - California AGI, Schedule CA (540NR), line 27, column E (§§ 17041(i) and 17301.3). It is the
 *     taxpayer's own statement for each line, so it is an input.
 *   - A child's tax (forms FTB 3800 and 3803), Schedule G-1 and form FTB 5870A on Form 540NR. The
 *     engine reports a gap there. Line 41 is an input, and line 31 has no term for the first two.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"
include "CA_RTC_17041_TaxBrackets.dfy"

module CA_RTC_17041_NR_NonresidentRatio {
  import opened TaxCore
  import CaSourceIds
  import TaxBrackets = CA_RTC_17041_TaxBrackets

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 17073.5: the standard deduction, as the Franchise Tax Board recomputes it for 2025.
  // CA_RTC_17073_5_StandardDeduction checks it on Form 540.
  const STANDARD_SINGLE_2025 := StatuteNumber(5706, "Single or married/RDP filing separately. See instructions $5,706", CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10)
  const STANDARD_JOINT_2025 := StatuteNumber(11412, "Married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP $11,412", CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10)
  // § 17073.5(c)(2) keeps IRC § 63(c)(5): a dependent of another gets the greater of an amount, or an
  // addition to earned income. These are its 2025 amounts.
  const DEPENDENT_MINIMUM_2025 := StatuteNumber(1350, "Minimum standard deduction $1,350.00", CaSourceIds.CORPUS_ca_540nr_booklet_2025__california_standard_deduction_worksheet_for_dependents__b01)
  const DEPENDENT_ADDITION_2025 := StatuteNumber(450, "Add $450 to your earned income", CaSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03)

  // § 17054: the exemption credits, as the 2025 form prints them (CA_RTC_17054_ExemptionCredits).
  const PERSONAL_EXEMPTION_2025 := StatuteNumber(153, "8 X $153 =", CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02)
  const DEPENDENT_EXEMPTION_2025 := StatuteNumber(475, "10 X $475 =", CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02)

  // § 17054.1: the credits get smaller above an income limit.
  const LIMIT_REDUCTION_a1 := StatuteNumber(6, "reduced by six dollars ($6) for each", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_STEP_a1 := StatuteNumber(2500, "two thousand five hundred dollars ($2,500), or fraction thereof", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_STEP_SEPARATE_a3 := StatuteNumber(1250, "substituting “one thousand two hundred fifty dollars ($1,250).”", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_SINGLE_2025 := StatuteNumber(252203, "Single or married/RDP filing separately $252,203", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)
  const LIMIT_JOINT_2025 := StatuteNumber(504411, "Married/RDP filing jointly or qualifying surviving spouse/RDP . . . . . $504,411", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)
  const LIMIT_HEAD_2025 := StatuteNumber(378310, "Head of household $378,310", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)

  // § 17054.5: joint custody head of household, and dependent parent. The maximum is recomputed.
  const CUSTODY_RATE_a1 := StatuteNumber(30, "an amount equal to 30 percent of the net tax", CaSourceIds.CA_RTC_s17054_5__a)
  const CUSTODY_MAXIMUM_2025 := StatuteNumber(610, "line the result or $610, whichever is less", CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b02)

  // § 17054.7: senior head of household. The AGI limit is recomputed.
  const SENIOR_RATE_a := StatuteNumber(2, "an amount equal to 2 percent of the taxable income", CaSourceIds.CA_RTC_s17054_7__a)
  const SENIOR_AGI_LIMIT_2025 := StatuteNumber(98652, "Did not have AGI over $98,652 for 2025", CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_53_credit_for_senior_head_of_household_code_163__b01)
  const SENIOR_MAXIMUM_2025 := StatuteNumber(1860, "the result or $1,860, whichever is less", CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_53_credit_for_senior_head_of_household_code_163__b02)

  // § 17043(a): 1 percent over $1,000,000.
  const BEHAVIORAL_HEALTH_OVER_a := StatuteNumber(1000000, "in excess of one million dollars ($1,000,000)", CaSourceIds.CA_RTC_s17043__a)

  // FTB Pub. 1100, example 1, used by a theorem at the end.
  const EXAMPLE_DEDUCTIONS := StatuteNumber(24000, "$ 24,000 (Total itemized deductions)", CaSourceIds.CORPUS_ftb_pub_1100_2025__example_1__b01)
  const EXAMPLE_CA_AGI := StatuteNumber(68000, "$ 68,000 Total AGI", CaSourceIds.CORPUS_ftb_pub_1100_2025__example_1__b01)
  const EXAMPLE_TOTAL_AGI := StatuteNumber(84000, "$ 84,000 CA itemized deductions", CaSourceIds.CORPUS_ftb_pub_1100_2025__example_1__b01)
  const EXAMPLE_CA_DEDUCTIONS := StatuteNumber(19428, "$ 19,428 (continued on next page)", CaSourceIds.CORPUS_ftb_pub_1100_2025__example_1__b01)
  const EXAMPLE_CA_INCOME := StatuteNumber(48572, "$ 48,572 (CA taxable income)", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)
  const EXAMPLE_TOTAL_INCOME := StatuteNumber(60000, "$ 60,000 Tax on total taxable income", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)
  const EXAMPLE_TOTAL_TAX := StatuteNumber(2260, "$ 2,260 (Tax table)", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)
  const EXAMPLE_CA_TAX := StatuteNumber(1831, "$ 1,831 (Prorated tax)", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)
  const EXAMPLE_EXEMPTION := StatuteNumber(149, "$ 149 (Personal exemption credit)", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)
  const EXAMPLE_CA_EXEMPTION := StatuteNumber(121, "- 121 (Prorated exemption credit)", CaSourceIds.CORPUS_ftb_pub_1100_2025__page_4_ftb_pub_1100_2025__b01)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // The Code gives three ratios and says for none of them how many digits it has. The Franchise Tax
  // Board enters each with four digits after the decimal, which is a percentage with two.
  datatype RatioDigits = FourDigits | Exact

  const ACTIVE_RATE_DIGITS_RULE: RuleChoice<RatioDigits> := RuleChoice(
    id             := "CA17041NR-RATE-DIGITS",
    chosen         := FourDigits,
    rejected       := Exact,
    chosenSource   := "Appeal of Williams, 2023-OTA-041P; FTB Pub. 1100, example 1; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_36_ca_tax_rate__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17041__b + "; " + CaSourceIds.CA_RTC_s17041__d,
    reason         := "The statute says \"a rate (expressed as a percentage)\" and not how exact it is. In Williams the Office of Tax Appeals sustains a tax of $5,159, figured as $72,968 x 0.0707. The exact ratio, $8,146 / $115,300, gives $5,155."
  )

  const ACTIVE_DEDUCTION_DIGITS_RULE: RuleChoice<RatioDigits> := RuleChoice(
    id             := "CA17304-DEDUCTION-DIGITS",
    chosen         := FourDigits,
    rejected       := Exact,
    chosenSource   := "Appeal of Williams, 2023-OTA-041P; FTB Pub. 1100, example 1; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_3_deduction_percentage__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17304__text,
    reason         := "§ 17304 says \"in the ratio (not to exceed 1.00)\". Williams uses 0.6329 for $75,581 / $119,429. Pub. 1100 allows $19,428 of $24,000 at .8095, where the exact ratio gives $19,429."
  )

  const ACTIVE_CREDIT_DIGITS_RULE: RuleChoice<RatioDigits> := RuleChoice(
    id             := "CA17055-CREDIT-DIGITS",
    chosen         := FourDigits,
    rejected       := Exact,
    chosenSource   := "Appeal of Williams, 2023-OTA-041P; FTB Pub. 1100, example 1; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17055__a,
    reason         := "§ 17055(a) says \"in the same proportion as the ratio\". Williams (note 7) uses 0.6329 for $72,968 / $115,300 and multiplies the exemption credit by it."
  )

  // "Carry the decimal to four places" can mean to cut off the other digits.
  datatype FourthDigit = RoundedHalfUp | CutOff
  const ACTIVE_FOURTH_DIGIT_RULE: RuleChoice<FourthDigit> := RuleChoice(
    id             := "CA17304-FOURTH-DIGIT",
    chosen         := RoundedHalfUp,
    rejected       := CutOff,
    chosenSource   := "Appeal of Williams, 2023-OTA-041P; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_36_ca_tax_rate__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_3_deduction_percentage__b01,
    reason         := "The Board \"rounds the tax rate to four digits\". Williams has 0.6329 for $75,581 / $119,429 = 0.63285, and 0.0707 for $8,146 / $115,300 = 0.07065. Cut off, they are 0.6328 and 0.0706."
  )

  // California taxable income is more than total taxable income when a loss comes from another state.
  // Lines 38 and 54 say "If more than 1, enter 1.0000". § 17055(a) has no such limit. § 17304 has
  // one, "not to exceed 1.00", in the same Act (Stats. 2001, ch. 920).
  datatype CreditRatioAboveOne = OnlyTheCreditsOwnLimit | NotMoreThanOne
  const ACTIVE_CREDIT_ABOVE_ONE_RULE: RuleChoice<CreditRatioAboveOne> := RuleChoice(
    id             := "CA17055-RATIO-ABOVE-ONE",
    chosen         := OnlyTheCreditsOwnLimit,
    rejected       := NotMoreThanOne,
    chosenSource   := CaSourceIds.CA_RTC_s17055__a + "; FTB Tax News, September/October 2002, page 7",
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_38_ca_exemption_credit_percentage__b01 + "; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01,
    reason         := "When the Act was new, the Board wrote: \"For prorated credits, the ratio is not limited to 1.00. However, the actual prorated credit amount cannot exceed the specific dollar limit applicable to the credit.\" That explains why Part II still compares each prorated credit with $610 or $1,860, which a ratio of 1 or less never reaches. Lines 38 and 54 print 1.0000; the credit on line 55 uses the ratio."
  )

  // § 17054.7 sets an AGI limit and no maximum. The worksheet for line 53 has a maximum of $1,860.
  datatype SeniorMaximum = NoMaximum | MaximumOfTheWorksheet
  const ACTIVE_SENIOR_MAXIMUM_RULE: RuleChoice<SeniorMaximum> := RuleChoice(
    id             := "CA17054_7-SENIOR-MAXIMUM",
    chosen         := NoMaximum,
    rejected       := MaximumOfTheWorksheet,
    chosenSource   := CaSourceIds.CA_RTC_s17054_7__a + "; " + CaSourceIds.CA_RTC_s17054_7__b,
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_53_credit_for_senior_head_of_household_code_163__b02,
    reason         := "The credit is \"2 percent of the taxable income\", and § 17054.7(b) recomputes only the AGI limit. The $1,860 is about 2 percent of that limit less the standard deduction, so it matters only when the deductions are smaller, as on a separate return when the spouse itemizes."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    var name := "CA_RTC_17041_NR_NonresidentRatio";
    [
      RuleConflictRecord(
        ACTIVE_RATE_DIGITS_RULE.id, name, "full_conflict", "FourDigits", "Exact",
        ACTIVE_RATE_DIGITS_RULE.chosenSource, ACTIVE_RATE_DIGITS_RULE.rejectedSource,
        "Every Form 540NR with California taxable income (lines 36 and 37)",
        ACTIVE_RATE_DIGITS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DEDUCTION_DIGITS_RULE.id, name, "full_conflict", "FourDigits", "Exact",
        ACTIVE_DEDUCTION_DIGITS_RULE.chosenSource, ACTIVE_DEDUCTION_DIGITS_RULE.rejectedSource,
        "California AGI above 0 and below total AGI (Schedule CA (540NR), Part IV, lines 3 and 4)",
        ACTIVE_DEDUCTION_DIGITS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CREDIT_DIGITS_RULE.id, name, "full_conflict", "FourDigits", "Exact",
        ACTIVE_CREDIT_DIGITS_RULE.chosenSource, ACTIVE_CREDIT_DIGITS_RULE.rejectedSource,
        "Every prorated credit (lines 39 and 55)",
        ACTIVE_CREDIT_DIGITS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_FOURTH_DIGIT_RULE.id, name, "choice", "RoundedHalfUp", "CutOff",
        ACTIVE_FOURTH_DIGIT_RULE.chosenSource, ACTIVE_FOURTH_DIGIT_RULE.rejectedSource,
        "Each four-digit ratio (lines 36 and 38; Part IV, line 3)",
        ACTIVE_FOURTH_DIGIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CREDIT_ABOVE_ONE_RULE.id, name, "partial_conflict", "OnlyTheCreditsOwnLimit", "NotMoreThanOne",
        ACTIVE_CREDIT_ABOVE_ONE_RULE.chosenSource, ACTIVE_CREDIT_ABOVE_ONE_RULE.rejectedSource,
        "California taxable income above total taxable income, with a credit on lines 51 to 53",
        ACTIVE_CREDIT_ABOVE_ONE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SENIOR_MAXIMUM_RULE.id, name, "partial_conflict", "NoMaximum", "MaximumOfTheWorksheet",
        ACTIVE_SENIOR_MAXIMUM_RULE.chosenSource, ACTIVE_SENIOR_MAXIMUM_RULE.rejectedSource,
        "Senior head of household with total taxable income above $93,000",
        ACTIVE_SENIOR_MAXIMUM_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the completed return
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    federalAgi: Dollars,                 // Line 13 (IRC § 62)
    subtractions: Dollars,               // Line 14: Schedule CA (540NR), line 27, column B (§ 17072)
    additions: Dollars,                  // Line 16: the same line, column C (§ 17072)
    californiaAgi: Dollars,              // The same line, column E (§ 17301.3). No module checks it.
    itemizedDeductions: Dollars,         // Schedule CA (540NR), Part III, line 29; 0 with none. No module checks it.
    dependentOfAnother: bool,            // Line 6: another taxpayer can claim the filer (or the joint spouse)
    earnedIncome: Dollars,               // IRC § 63(c)(5)(B): read only when dependentOfAnother
    spouseItemizes: bool,                // IRC § 63(c)(6)(A): the spouse's separate return itemizes
    personalExemptions: int,             // The counts on lines 7, 8 and 9 (CA_RTC_17054_ExemptionCredits)
    dependentExemptions: int,            // The count on line 10 (CA_RTC_17054_ExemptionCredits)
    otherTax: Dollars,                   // Line 41: Schedule G-1 and form FTB 5870A. No module checks it.
    jointCustodyHeadOfHousehold: bool,   // § 17054.5(c), other than the filing status
    dependentParent: bool,               // § 17054.5(e), other than the filing status
    seniorHeadOfHousehold: bool,         // § 17054.7(c), other than the AGI limit
    creditsOnScheduleP: bool,            // Schedule P (540NR) files, so lines 51 to 54 stay blank
    otherCredits: Dollars,               // Lines 50 and 58 to 61 added: § 17053.5 and others. No module checks them.
    minimumTax: Dollars,                 // Line 71 (§ 17062). CA_RTC_17062_AMT checks it on Form 540 only.
    otherTaxesAndRecapture: Dollars      // Line 73: § 17085 and credit recapture. No module checks it here.
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line11: Dollars,
    line15: Dollars,
    line17: Dollars,
    line18: Dollars,
    line19: Dollars,
    taxTableBox: bool,
    rateScheduleBox: bool,
    line31: Dollars,
    line32: Dollars,
    partIVLine3: BasisPoints,            // A ratio, in hundredths of a percent: .6329 is 6329
    partIVLine4: Dollars,
    line35: Dollars,
    line36: BasisPoints,
    line37: Dollars,
    line38: BasisPoints,
    line39: Dollars,
    line40: Dollars,
    line42: Dollars,
    line51: Dollars,
    line52: Dollars,
    line53: Dollars,
    line54: BasisPoints,
    line55: Dollars,
    line62: Dollars,
    line63: Dollars,
    line72: Dollars,
    line74: Dollars
  )

  // ---------------------------------------------------------------------------
  // The ratio of two amounts, and an amount times a ratio
  // ---------------------------------------------------------------------------

  // Four digits after the decimal: a percentage with two decimals, as in "7.07 percent".
  const WHOLE_RATIO: BasisPoints := PERCENT * PERCENT

  function Clause_17041_b_2_FourDigits(part: int, whole: int): BasisPoints
    requires whole > 0
  {
    match ACTIVE_FOURTH_DIGIT_RULE.chosen
    case RoundedHalfUp => RoundRatio(part * WHOLE_RATIO, whole)
    case CutOff => FloorDiv(part * WHOLE_RATIO, whole)
  }

  // An amount "in the ratio that" part bears to whole, in whole dollars (§ 18623(a)(2)).
  function InTheRatio(amount: Dollars, part: int, whole: int, digits: RatioDigits): Dollars
    requires whole > 0
  {
    match digits
    case FourDigits => RoundRatio(amount * Clause_17041_b_2_FourDigits(part, whole), WHOLE_RATIO)
    case Exact => RoundRatio(amount * part, whole)
  }

  // ---------------------------------------------------------------------------
  // Total taxable income, and the tax on it as if the person were a resident
  // ---------------------------------------------------------------------------

  function Clause_540NR_Line15(f: Facts): Dollars {
    f.federalAgi - f.subtractions
  }

  // § 17301.4: "adjusted gross income for the entire year ... regardless of source".
  function Clause_540NR_Line17_TotalAgi(f: Facts): Dollars {
    Clause_540NR_Line15(f) + f.additions
  }

  // § 17073.5(a), with IRC § 63(c)(5) and (6), which § 17073.5(c)(2) keeps.
  function Clause_17073_5_StandardDeduction(f: Facts): Dollars {
    var amount := match f.filingStatus
      case Single => STANDARD_SINGLE_2025.value
      case MFS => STANDARD_SINGLE_2025.value
      case MFJ => STANDARD_JOINT_2025.value
      case HOH => STANDARD_JOINT_2025.value
      case QSS => STANDARD_JOINT_2025.value;
    if f.filingStatus == MFS && f.spouseItemizes then 0
    else if f.dependentOfAnother then
      Min(amount, Max(DEPENDENT_MINIMUM_2025.value, f.earnedIncome + DEPENDENT_ADDITION_2025.value))
    else amount
  }

  // "Enter the larger of: Your California itemized deductions ... OR Your California standard deduction"
  function Clause_540NR_Line18(f: Facts): Dollars {
    Max(f.itemizedDeductions, Clause_17073_5_StandardDeduction(f))
  }

  // § 17301.5: total taxable income is "taxable income for the entire year ... regardless of source".
  function Clause_17301_5_TotalTaxableIncome(f: Facts): Dollars {
    Pos(Clause_540NR_Line17_TotalAgi(f) - Clause_540NR_Line18(f))
  }

  // § 17041(b)(2) and (d)(2): "the tax computed under subdivision (a) [or (c)] on the entire taxable
  // income ... as if the nonresident or part-year resident were a resident of this state". § 17048(a)
  // treats the tax table's amount "as tax imposed by Section 17041".
  function Clause_17041_b_2_TaxAsAResident(f: Facts): Dollars {
    TaxBrackets.Clause_17048_Tax(f.filingStatus, Clause_17301_5_TotalTaxableIncome(f), false)
  }

  // The instructions for line 31: the tax table for $100,000 or less, else the schedules.
  predicate Clause_540NR_Line31_TaxTableBox(f: Facts) {
    Clause_17301_5_TotalTaxableIncome(f) <= TaxBrackets.TABLE_END.value
  }

  // ---------------------------------------------------------------------------
  // California taxable income (§ 17041(i)(1)): Schedule CA (540NR), Part IV
  // ---------------------------------------------------------------------------

  // § 17304: "in the ratio (not to exceed 1.00) that California adjusted gross income ... bears to
  // total adjusted gross income". Part IV, line 3: "If less than zero, enter 0". With a total of 0
  // there is nothing to divide by, and the limit of 1.00 decides.
  function Clause_17304_DeductionRatio(f: Facts): BasisPoints
    ensures 0 <= Clause_17304_DeductionRatio(f) <= WHOLE_RATIO
  {
    var total := Clause_540NR_Line17_TotalAgi(f);
    if total == 0 then (if f.californiaAgi > 0 then WHOLE_RATIO else 0)
    else if total > 0 then Min(WHOLE_RATIO, Pos(Clause_17041_b_2_FourDigits(f.californiaAgi, total)))
    else Min(WHOLE_RATIO, Pos(Clause_17041_b_2_FourDigits(-f.californiaAgi, -total)))
  }

  function Clause_17304_CaliforniaDeductions(f: Facts): Dollars {
    var total := Clause_540NR_Line17_TotalAgi(f);
    match ACTIVE_DEDUCTION_DIGITS_RULE.chosen
    case FourDigits => RoundRatio(Clause_540NR_Line18(f) * Clause_17304_DeductionRatio(f), WHOLE_RATIO)
    case Exact =>
      if 0 < f.californiaAgi < total then InTheRatio(Clause_540NR_Line18(f), f.californiaAgi, total, Exact)
      else if f.californiaAgi > 0 then Clause_540NR_Line18(f)
      else 0
  }

  // Part IV, line 5: "Subtract line 4 from line 1. If less than zero, enter 0".
  function Clause_17041_i_1_CaliforniaTaxableIncome(f: Facts): Dollars {
    Pos(f.californiaAgi - Clause_17304_CaliforniaDeductions(f))
  }

  // ---------------------------------------------------------------------------
  // The California tax before credits: lines 36 and 37
  // ---------------------------------------------------------------------------

  // Line 36: "Divide line 31 by line 19". With no total taxable income there is no tax to divide.
  function Clause_17041_b_2_Rate(f: Facts): BasisPoints {
    var income := Clause_17301_5_TotalTaxableIncome(f);
    if income == 0 then 0 else Clause_17041_b_2_FourDigits(Clause_17041_b_2_TaxAsAResident(f), income)
  }

  // § 17041(b)(2): "multiplying the 'taxable income of a nonresident or part-year resident' ... by a rate".
  function Clause_17041_b_2_CaliforniaTax(f: Facts): Dollars {
    var income := Clause_17301_5_TotalTaxableIncome(f);
    if income == 0 then 0
    else InTheRatio(Clause_17041_i_1_CaliforniaTaxableIncome(f), Clause_17041_b_2_TaxAsAResident(f), income, ACTIVE_RATE_DIGITS_RULE.chosen)
  }

  // ---------------------------------------------------------------------------
  // The credits: § 17054 with § 17054.1, §§ 17054.5 and 17054.7, and the proportion of § 17055
  // ---------------------------------------------------------------------------

  function Clause_540NR_Line11(f: Facts): Dollars {
    f.personalExemptions * PERSONAL_EXEMPTION_2025.value + f.dependentExemptions * DEPENDENT_EXEMPTION_2025.value
  }

  // § 17054.1(b), as recomputed under (f).
  function Clause_17054_1_b_Threshold(status: FilingStatus): Dollars {
    match status
    case Single => LIMIT_SINGLE_2025.value
    case MFS => LIMIT_SINGLE_2025.value
    case MFJ => LIMIT_JOINT_2025.value
    case QSS => LIMIT_JOINT_2025.value
    case HOH => LIMIT_HEAD_2025.value
  }

  // § 17054.1(a): $6 for each $2,500 "or fraction thereof". Paragraph (2) makes it $12 for the credit
  // of a joint return. The form counts that credit as two, so each count takes $6.
  function Clause_17054_1_a_Reduction(f: Facts): Dollars {
    var step := if f.filingStatus == MFS then LIMIT_STEP_SEPARATE_a3.value else LIMIT_STEP_a1.value;
    CeilDiv(Pos(f.federalAgi - Clause_17054_1_b_Threshold(f.filingStatus)), step) * LIMIT_REDUCTION_a1.value
  }

  // § 17054.1(d): the reduction comes "prior to proration". Paragraph (a)(4): no credit "below zero".
  function Clause_17054_1_ExemptionCredits(f: Facts): Dollars {
    var reduction := Clause_17054_1_a_Reduction(f);
    Pos(PERSONAL_EXEMPTION_2025.value - reduction) * f.personalExemptions
    + Pos(DEPENDENT_EXEMPTION_2025.value - reduction) * f.dependentExemptions
  }

  // Line 38: "Divide line 35 by line 19. If more than 1, enter 1.0000".
  function Clause_540NR_Line38(f: Facts): BasisPoints {
    var california := Clause_17041_i_1_CaliforniaTaxableIncome(f);
    var income := Clause_17301_5_TotalTaxableIncome(f);
    if california >= income then (if california > 0 then WHOLE_RATIO else 0)
    else Clause_17041_b_2_FourDigits(california, income)
  }

  // § 17055(a): the credit "in the same proportion as the ratio that" California taxable income
  // "bears to 'total taxable income'". With no total taxable income, the credit in full.
  function Clause_17055_a_InProportion(f: Facts, credit: Dollars): Dollars {
    var california := Clause_17041_i_1_CaliforniaTaxableIncome(f);
    var income := Clause_17301_5_TotalTaxableIncome(f);
    if california == 0 then 0
    else if income == 0 then credit
    else if california > income && ACTIVE_CREDIT_ABOVE_ONE_RULE.chosen == NotMoreThanOne then credit
    else InTheRatio(credit, california, income, ACTIVE_CREDIT_DIGITS_RULE.chosen)
  }

  // Line 39. The dollar limit of an exemption credit is its own amount in § 17054.
  function Clause_17055_a_ExemptionCredits(f: Facts): Dollars {
    var credits := Clause_17054_1_ExemptionCredits(f);
    Min(credits, Clause_17055_a_InProportion(f, credits))
  }

  // Line 40: "Subtract line 39 from line 37. If less than zero, enter -0-".
  function Clause_540NR_Line40(f: Facts): Dollars {
    Pos(Clause_17041_b_2_CaliforniaTax(f) - Clause_17055_a_ExemptionCredits(f))
  }

  function Clause_540NR_Line42(f: Facts): Dollars {
    Clause_540NR_Line40(f) + f.otherTax
  }

  // § 17054.5(a)(1): "30 percent of the net tax". § 17039(a): net tax is the tax of § 17041 or § 17048
  // less the credits of § 17054, plus the tax of § 17504, and not below the last. Before proration it
  // is the tax of a resident (the worksheet for line 51).
  function Clause_17054_5_a_Credit(f: Facts): Dollars {
    var netTax := Pos(Clause_17041_b_2_TaxAsAResident(f) - Clause_17054_1_ExemptionCredits(f)) + f.otherTax;
    Min(CUSTODY_MAXIMUM_2025.value, RoundRatio(CUSTODY_RATE_a1.value * netTax, PERCENT))
  }

  // § 17054.5(c)(1): "Is not married at the close of the taxable year, or files a separate return".
  // Paragraph (4) leaves out a head of household and a surviving spouse.
  function Clause_17054_5_c_JointCustodyCredit(f: Facts): Dollars {
    if f.jointCustodyHeadOfHousehold && (f.filingStatus == Single || f.filingStatus == MFS)
    then Clause_17054_5_a_Credit(f)
    else 0
  }

  // § 17054.5(e)(1): "Is married and files a separate return". The two credits are one credit, for "a
  // qualified individual" under either definition, so only one is claimed.
  function Clause_17054_5_e_DependentParentCredit(f: Facts): Dollars {
    if f.dependentParent && f.filingStatus == MFS && !f.jointCustodyHeadOfHousehold
    then Clause_17054_5_a_Credit(f)
    else 0
  }

  function WithinSeniorMaximum(credit: Dollars): Dollars {
    match ACTIVE_SENIOR_MAXIMUM_RULE.chosen
    case NoMaximum => credit
    case MaximumOfTheWorksheet => Min(SENIOR_MAXIMUM_2025.value, credit)
  }

  // § 17054.7(a) and (c)(3): 2 percent of taxable income, when AGI "does not exceed" the limit.
  function Clause_17054_7_SeniorCredit(f: Facts): Dollars {
    if f.seniorHeadOfHousehold && Clause_540NR_Line17_TotalAgi(f) <= SENIOR_AGI_LIMIT_2025.value then
      WithinSeniorMaximum(RoundRatio(SENIOR_RATE_a.value * Clause_17301_5_TotalTaxableIncome(f), PERCENT))
    else 0
  }

  // Lines 51 to 54 hold the credits unless Schedule P (540NR) does: "do not enter an amount on line 51
  // through line 53".
  function Clause_540NR_OnTheForm(f: Facts, amount: int): int {
    if f.creditsOnScheduleP then 0 else amount
  }

  // Line 54: line 38 again, "If you claimed credits on line 51, line 52, or line 53".
  function Clause_540NR_Line54(f: Facts): BasisPoints {
    var claimed := Clause_17054_5_c_JointCustodyCredit(f)
      + Clause_17054_5_e_DependentParentCredit(f)
      + Clause_17054_7_SeniorCredit(f);
    if claimed > 0 then Clause_540NR_OnTheForm(f, Clause_540NR_Line38(f)) else 0
  }

  // Line 55, Part II: each credit times the percentage, up to its own limit, then added. On Schedule P
  // (540NR) a credit is also not more than the tax left, which starts at line 42.
  function Clause_17055_a_HouseholdCredits(f: Facts): Dollars {
    var credits :=
      Min(CUSTODY_MAXIMUM_2025.value, Clause_17055_a_InProportion(f, Clause_17054_5_c_JointCustodyCredit(f)))
      + Min(CUSTODY_MAXIMUM_2025.value, Clause_17055_a_InProportion(f, Clause_17054_5_e_DependentParentCredit(f)))
      + WithinSeniorMaximum(Clause_17055_a_InProportion(f, Clause_17054_7_SeniorCredit(f)));
    if f.creditsOnScheduleP then Min(Clause_540NR_Line42(f), credits) else credits
  }

  // § 17055(b) allows some credits in full; the form adds them on lines 50 and 58 to 61.
  function Clause_540NR_Line62(f: Facts): Dollars {
    Clause_17055_a_HouseholdCredits(f) + f.otherCredits
  }

  function Clause_540NR_Line63(f: Facts): Dollars {
    Pos(Clause_540NR_Line42(f) - Clause_540NR_Line62(f))
  }

  // § 17043(a): "1 percent on that portion of a taxpayer's taxable income in excess of" $1,000,000.
  // Line 72 starts from line 35, the taxable income of a nonresident.
  function Clause_17043_a_BehavioralHealthTax(f: Facts): Dollars {
    RoundRatio(Pos(Clause_17041_i_1_CaliforniaTaxableIncome(f) - BEHAVIORAL_HEALTH_OVER_a.value), PERCENT)
  }

  // Line 74: "Add line 63, line 71, line 72, and line 73. This is your total tax."
  function Clause_540NR_Line74(f: Facts): Dollars {
    Clause_540NR_Line63(f) + f.minimumTax + Clause_17043_a_BehavioralHealthTax(f) + f.otherTaxesAndRecapture
  }

  // ---------------------------------------------------------------------------
  // Declarative specification and runtime checker
  // ---------------------------------------------------------------------------

  function LawfulReturn(f: Facts): ReturnSnapshot {
    ReturnSnapshot(
      line11 := Clause_540NR_Line11(f),
      line15 := Clause_540NR_Line15(f),
      line17 := Clause_540NR_Line17_TotalAgi(f),
      line18 := Clause_540NR_Line18(f),
      line19 := Clause_17301_5_TotalTaxableIncome(f),
      taxTableBox := Clause_540NR_Line31_TaxTableBox(f),
      rateScheduleBox := !Clause_540NR_Line31_TaxTableBox(f),
      line31 := Clause_17041_b_2_TaxAsAResident(f),
      line32 := f.californiaAgi,
      partIVLine3 := Clause_17304_DeductionRatio(f),
      partIVLine4 := Clause_17304_CaliforniaDeductions(f),
      line35 := Clause_17041_i_1_CaliforniaTaxableIncome(f),
      line36 := Clause_17041_b_2_Rate(f),
      line37 := Clause_17041_b_2_CaliforniaTax(f),
      line38 := Clause_540NR_Line38(f),
      line39 := Clause_17055_a_ExemptionCredits(f),
      line40 := Clause_540NR_Line40(f),
      line42 := Clause_540NR_Line42(f),
      line51 := Clause_540NR_OnTheForm(f, Clause_17054_5_c_JointCustodyCredit(f)),
      line52 := Clause_540NR_OnTheForm(f, Clause_17054_5_e_DependentParentCredit(f)),
      line53 := Clause_540NR_OnTheForm(f, Clause_17054_7_SeniorCredit(f)),
      line54 := Clause_540NR_Line54(f),
      line55 := Clause_17055_a_HouseholdCredits(f),
      line62 := Clause_540NR_Line62(f),
      line63 := Clause_540NR_Line63(f),
      line72 := Clause_17043_a_BehavioralHealthTax(f),
      line74 := Clause_540NR_Line74(f)
    )
  }

  predicate ReturnObeys_CA_RTC_17041_NR(f: Facts, r: ReturnSnapshot) {
    r == LawfulReturn(f)
  }

  function CheckLine(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("CA_RTC_17041_NR", clause, reason, expected, actual)]
  }

  function AsNumber(box: bool): int {
    if box then 1 else 0
  }

  function CheckTotalIncome(e: ReturnSnapshot, r: ReturnSnapshot): seq<ClauseViolation> {
    CheckLine("17054/L11", "Exemption credits on lines 7 to 10, added", e.line11, r.line11)
    + CheckLine("540NR/L15", "Line 13 less line 14", e.line15, r.line15)
    + CheckLine("17301.4/L17", "Total AGI: line 15 plus line 16", e.line17, r.line17)
    + CheckLine("17073.5/L18", "The larger of itemized deductions and the standard deduction", e.line18, r.line18)
    + CheckLine("17301.5/L19", "Total taxable income: line 17 less line 18, not below 0", e.line19, r.line19)
    + CheckLine("540NR/L31 Tax Table", "The box is checked when line 19 is $100,000 or less", AsNumber(e.taxTableBox), AsNumber(r.taxTableBox))
    + CheckLine("540NR/L31 Tax Rate Schedule", "The box is checked when line 19 is over $100,000", AsNumber(e.rateScheduleBox), AsNumber(r.rateScheduleBox))
    + CheckLine("17041(b)(2)/L31", "Tax on total taxable income as if a resident", e.line31, r.line31)
  }

  function CheckCaliforniaTax(e: ReturnSnapshot, r: ReturnSnapshot): seq<ClauseViolation> {
    CheckLine("17301.3/L32", "California AGI", e.line32, r.line32)
    + CheckLine("17304/Part IV L3", "California AGI divided by total AGI, from 0 to 1, four digits", e.partIVLine3, r.partIVLine3)
    + CheckLine("17304/Part IV L4", "Deductions in that ratio", e.partIVLine4, r.partIVLine4)
    + CheckLine("17041(i)(1)/L35", "California taxable income", e.line35, r.line35)
    + CheckLine("17041(b)(2)/L36", "Line 31 divided by line 19, four digits", e.line36, r.line36)
    + CheckLine("17041(b)(2)/L37", "California taxable income times the rate", e.line37, r.line37)
    + CheckLine("17055(a)/L38", "Line 35 divided by line 19, not above 1, four digits", e.line38, r.line38)
    + CheckLine("17055(a)/L39", "Exemption credits after the limit of section 17054.1, in proportion", e.line39, r.line39)
    + CheckLine("540NR/L40", "Line 37 less line 39, not below 0", e.line40, r.line40)
    + CheckLine("540NR/L42", "Line 40 plus line 41", e.line42, r.line42)
  }

  function CheckCreditsAndTotal(e: ReturnSnapshot, r: ReturnSnapshot): seq<ClauseViolation> {
    CheckLine("17054.5(c)/L51", "Joint custody head of household credit", e.line51, r.line51)
    + CheckLine("17054.5(e)/L52", "Dependent parent credit", e.line52, r.line52)
    + CheckLine("17054.7/L53", "Senior head of household credit", e.line53, r.line53)
    + CheckLine("540NR/L54", "Line 38 when a credit is on lines 51 to 53", e.line54, r.line54)
    + CheckLine("17055(a)/L55", "Those credits in proportion", e.line55, r.line55)
    + CheckLine("540NR/L62", "Total credits", e.line62, r.line62)
    + CheckLine("540NR/L63", "Line 42 less line 62, not below 0", e.line63, r.line63)
    + CheckLine("17043(a)/L72", "1 percent of California taxable income over $1,000,000", e.line72, r.line72)
    + CheckLine("540NR/L74", "Lines 63, 71, 72 and 73 added", e.line74, r.line74)
  }

  function Check_CA_RTC_17041_NR(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17041_NR(f, r)| == 0 <==> ReturnObeys_CA_RTC_17041_NR(f, r)
  {
    var e := LawfulReturn(f);
    CheckTotalIncome(e, r) + CheckCaliforniaTax(e, r) + CheckCreditsAndTotal(e, r)
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage and citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_17041_b_2_FourDigits", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_36_ca_tax_rate__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_3_deduction_percentage__b01
      ]),
      ClauseCitation("Clause_540NR_Line15", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540NR_Line17_TotalAgi", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17073_5_StandardDeduction", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__california_standard_deduction_worksheet_for_dependents__b01,
        CaSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03
      ]),
      ClauseCitation("Clause_540NR_Line18", [
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_18_california_itemized_deductions_or_california__b01
      ]),
      ClauseCitation("Clause_17301_5_TotalTaxableIncome", [
        CaSourceIds.CA_RTC_s17301_5__text,
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01
      ]),
      ClauseCitation("Clause_17041_b_2_TaxAsAResident", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CA_RTC_s17041__d,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__how_nonresidents_and_part_year_residents_are_taxed__b01
      ]),
      ClauseCitation("Clause_540NR_Line31_TaxTableBox", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_31_tax__b01]),
      ClauseCitation("Clause_17304_DeductionRatio", [
        CaSourceIds.CA_RTC_s17304__text,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10
      ]),
      ClauseCitation("Clause_17304_CaliforniaDeductions", [
        CaSourceIds.CA_RTC_s17304__text,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10
      ]),
      ClauseCitation("Clause_17041_i_1_CaliforniaTaxableIncome", [
        CaSourceIds.CA_RTC_s17041__i_1,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_5_california_taxable_income__b01
      ]),
      ClauseCitation("Clause_17041_b_2_Rate", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CA_RTC_s17041__d,
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01
      ]),
      ClauseCitation("Clause_17041_b_2_CaliforniaTax", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CA_RTC_s17041__d,
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02
      ]),
      ClauseCitation("Clause_540NR_Line11", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_17054_1_b_Threshold", [
        CaSourceIds.CA_RTC_s17054_1__b,
        CaSourceIds.CA_RTC_s17054_1__f,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01
      ]),
      ClauseCitation("Clause_17054_1_a_Reduction", [CaSourceIds.CA_RTC_s17054_1__a]),
      ClauseCitation("Clause_17054_1_ExemptionCredits", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CA_RTC_s17054_1__d,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b02
      ]),
      ClauseCitation("Clause_540NR_Line38", [
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_38_ca_exemption_credit_percentage__b01
      ]),
      ClauseCitation("Clause_17055_a_InProportion", [CaSourceIds.CA_RTC_s17055__a]),
      ClauseCitation("Clause_17055_a_ExemptionCredits", [
        CaSourceIds.CA_RTC_s17055__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01
      ]),
      ClauseCitation("Clause_540NR_Line40", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_540NR_Line42", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_17054_5_a_Credit", [
        CaSourceIds.CA_RTC_s17054_5__a,
        CaSourceIds.CA_RTC_s17054_5__b,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b02
      ]),
      ClauseCitation("Clause_17054_5_c_JointCustodyCredit", [CaSourceIds.CA_RTC_s17054_5__c]),
      ClauseCitation("Clause_17054_5_e_DependentParentCredit", [
        CaSourceIds.CA_RTC_s17054_5__e,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_52_credit_for_dependent_parent_code_173__b01
      ]),
      ClauseCitation("Clause_17054_7_SeniorCredit", [
        CaSourceIds.CA_RTC_s17054_7__a,
        CaSourceIds.CA_RTC_s17054_7__b,
        CaSourceIds.CA_RTC_s17054_7__c
      ]),
      ClauseCitation("Clause_540NR_OnTheForm", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_p_540nr__b01]),
      ClauseCitation("Clause_540NR_Line54", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_54_and_line_55__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01
      ]),
      ClauseCitation("Clause_17055_a_HouseholdCredits", [
        CaSourceIds.CA_RTC_s17055__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_ii__b01
      ]),
      ClauseCitation("Clause_540NR_Line62", [
        CaSourceIds.CA_RTC_s17055__b,
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_3__b01
      ]),
      ClauseCitation("Clause_540NR_Line63", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_63__b01]),
      ClauseCitation("Clause_17043_a_BehavioralHealthTax", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_72_behavioral_health_services_tax__b01
      ]),
      ClauseCitation("Clause_540NR_Line74", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_3__b01])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17041_NR_NonresidentRatio",
      coveredSections := [
        CaSourceIds.SEC_CA_RTC_s17041,
        CaSourceIds.SEC_CA_RTC_s17054_5,
        CaSourceIds.SEC_CA_RTC_s17054_7,
        CaSourceIds.SEC_CA_RTC_s17055,
        CaSourceIds.SEC_CA_RTC_s17301_5,
        CaSourceIds.SEC_CA_RTC_s17304
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__a, "The brackets are in CA_RTC_17041_TaxBrackets, and this module uses its tax."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_1, "The brackets of a head of a household are in CA_RTC_17041_TaxBrackets, and this module uses its tax."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_2, "The rates added in 2009 and 2010 are in CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__e, "An estate or trust files Form 541, which the engine does not compute."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__f, "It says that the tax is not a surtax and sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__g, "A child's tax on Form 540NR is not covered here, and the engine reports a gap when form FTB 3800 or 3803 is needed."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__h, "The recomputed brackets are in CA_RTC_17041_TaxBrackets, and this module uses its tax."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_2, "Not covered: the limit on a nonresident's net operating loss changes California AGI, which is an input."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_3, "Not covered: the source of a carryover or suspended loss changes California AGI, which is an input."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054_5__d, "Who is a qualifying child is part of the taxpayer's answer, jointCustodyHeadOfHousehold.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // FTB Pub. 1100, example 1, in the Board's own numbers. The exact ratio gives another deduction and
  // another tax, so the example decides between the two readings.
  lemma Theorem_Pub1100Example()
    ensures InTheRatio(EXAMPLE_DEDUCTIONS.value, EXAMPLE_CA_AGI.value, EXAMPLE_TOTAL_AGI.value, FourDigits) == EXAMPLE_CA_DEDUCTIONS.value
    ensures InTheRatio(EXAMPLE_CA_INCOME.value, EXAMPLE_TOTAL_TAX.value, EXAMPLE_TOTAL_INCOME.value, FourDigits) == EXAMPLE_CA_TAX.value
    ensures InTheRatio(EXAMPLE_EXEMPTION.value, EXAMPLE_CA_INCOME.value, EXAMPLE_TOTAL_INCOME.value, FourDigits) == EXAMPLE_CA_EXEMPTION.value
    ensures InTheRatio(EXAMPLE_DEDUCTIONS.value, EXAMPLE_CA_AGI.value, EXAMPLE_TOTAL_AGI.value, Exact) != EXAMPLE_CA_DEDUCTIONS.value
    ensures InTheRatio(EXAMPLE_CA_INCOME.value, EXAMPLE_TOTAL_TAX.value, EXAMPLE_TOTAL_INCOME.value, Exact) != EXAMPLE_CA_TAX.value
  {}

  // § 17304, "not to exceed 1.00": the California deductions are never more than all the deductions.
  lemma Theorem_DeductionsNotAboveTheTotal(f: Facts)
    requires Clause_540NR_Line18(f) >= 0
    ensures 0 <= Clause_17304_CaliforniaDeductions(f) <= Clause_540NR_Line18(f)
  {
    AmountInAShare(Clause_540NR_Line18(f), Clause_17304_DeductionRatio(f));
  }

  lemma AmountInAShare(amount: Dollars, ratio: BasisPoints)
    requires amount >= 0 && 0 <= ratio <= WHOLE_RATIO
    ensures 0 <= RoundRatio(amount * ratio, WHOLE_RATIO) <= amount
  {
    ProductGrows(amount, 0, ratio);
    ProductGrows(amount, ratio, WHOLE_RATIO);
    RoundRatioNonNeg(amount * ratio, WHOLE_RATIO);
    RoundRatioMonotone(amount * ratio, amount * WHOLE_RATIO, WHOLE_RATIO);
    assert RoundRatio(amount * WHOLE_RATIO, WHOLE_RATIO) == amount;
  }

  lemma ProductGrows(amount: int, less: int, more: int)
    requires amount >= 0 && less <= more
    ensures amount * less <= amount * more
  {}

  // All income is California's: the return allows every deduction and every exemption credit.
  lemma Theorem_AllIncomeFromCalifornia(f: Facts)
    requires f.californiaAgi == Clause_540NR_Line17_TotalAgi(f) > Clause_540NR_Line18(f) >= 0
    ensures Clause_17304_DeductionRatio(f) == WHOLE_RATIO
    ensures Clause_17304_CaliforniaDeductions(f) == Clause_540NR_Line18(f)
    ensures Clause_17041_i_1_CaliforniaTaxableIncome(f) == Clause_17301_5_TotalTaxableIncome(f)
    ensures Clause_540NR_Line38(f) == WHOLE_RATIO
  {
    WholeOfItself(f.californiaAgi);
    assert RoundRatio(Clause_540NR_Line18(f) * WHOLE_RATIO, WHOLE_RATIO) == Clause_540NR_Line18(f);
  }

  lemma WholeOfItself(whole: int)
    requires whole > 0
    ensures RoundRatio(whole * WHOLE_RATIO, whole) == WHOLE_RATIO
  {
    var top := whole * WHOLE_RATIO;
    assert (top + top + whole) == (whole + whole) * WHOLE_RATIO + whole;
    assert (top + top + whole) / (whole + whole) == WHOLE_RATIO;
  }

  // No California AGI: no California tax before the lines that other rules add.
  lemma Theorem_NoCaliforniaIncomeNoTax(f: Facts)
    requires f.californiaAgi <= 0 && Clause_540NR_Line18(f) >= 0
    ensures Clause_17041_i_1_CaliforniaTaxableIncome(f) == 0
    ensures Clause_17041_b_2_CaliforniaTax(f) == 0
    ensures Clause_17043_a_BehavioralHealthTax(f) == 0
  {
    Theorem_DeductionsNotAboveTheTotal(f);
  }
}
