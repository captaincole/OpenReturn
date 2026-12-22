/*
 * IRC § 55: the alternative minimum tax of an individual (Form 6251), for tax year 2025.
 *
 * The module figures the tax from the regular return: alternative minimum taxable income
 * (§ 55(b)(1)(D), with the adjustments of § 56 and the preferences of § 57), the exemption
 * (§ 55(d)), the tentative minimum tax (§ 55(b)(1)), the limit on the tax of net capital gain
 * (§ 55(b)(3), with the terms of § 1(h)) and the regular tax it is compared with (§ 55(c)).
 *
 * The limit of § 55(b)(3) is not a choice of the return: the text says "shall not exceed", so
 * the module always applies it. With no net capital gain the limit equals the 26/28 percent tax.
 *
 * Not covered here, and said again at the fields below:
 *   - The AMT foreign tax credit of § 59(a) with a Form 1116. Its amount is an input.
 *   - A return with Form 2555 (§ 911(f)). The engine reports a gap on line 7 there too.
 *   - Capital gains that differ for the AMT (line 2k with Part III). The engine reports a gap.
 *   - Deductions tied to private activity bond interest (§ 56(b)(1)(B)(ii), § 57(a)(5)(A)). They
 *     would lower line 2g and change line 2c. The engine has no fact for them, so it does not
 *     take them off either (engine/src/federal/6251/bindings.ts, line 2g).
 *   - Net investment income with the other adjustments (§ 56(b)(1)(B)(iv)). Line 2c adds only the
 *     bond interest of clause (ii). An AMT gain or expense that differs would change it too. The
 *     engine has no fact for it, so its line 2c leaves it out as well. The sweep counts the returns
 *     where that can matter.
 *   - Line 2h, the 7 percent of an excluded § 1202 gain (§ 57(a)(7)).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_055_AMT {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 55(b)(1): the rates, and the amount where the higher one starts.
  const LOW_RATE_b1Ai := StatuteNumber(26, "26 percent of so much of the taxable excess", IrsSourceIds.USC_s55__b_1_A)
  const HIGH_RATE_b1Aii := StatuteNumber(28, "28 percent of so much of the taxable excess", IrsSourceIds.USC_s55__b_1_A)
  const RATE_STEP_b1A := StatuteNumber(175000, "as does not exceed $175,000", IrsSourceIds.USC_s55__b_1_A)
  const SEPARATE_SHARE_b1C := StatuteNumber(50, "substituting 50 percent of the dollar amount otherwise applicable under clause (i) and clause (ii)", IrsSourceIds.USC_s55__b_1_C)
  const RATE_STEP_2025 := StatuteNumber(239100, "26% tax rate applies to the first $239,100", IrsSourceIds.CORPUS_irs_6251_inst_2025__what_s_new__b01)

  // § 55(b)(3): the rates on adjusted net capital gain and unrecaptured section 1250 gain.
  const GAIN_RATE_b3C := StatuteNumber(15, "15 percent of the lesser of", IrsSourceIds.USC_s55__b_3_C)
  const GAIN_RATE_b3D := StatuteNumber(20, "20 percent of the adjusted net capital gain", IrsSourceIds.USC_s55__b_3_D)
  const GAIN_RATE_b3E := StatuteNumber(25, "25 percent of the amount of taxable excess", IrsSourceIds.USC_s55__b_3_E)

  // § 55(d)(1) and (2): the exemption and its phase-out as first enacted.
  const EXEMPTION_JOINT_d1A := StatuteNumber(78750, "$78,750 in the case of— (i) a joint return, or (ii) a surviving spouse", IrsSourceIds.USC_s55__d_1)
  const EXEMPTION_NOT_MARRIED_d1B := StatuteNumber(50600, "$50,600 in the case of an individual who— (i) is not a married individual", IrsSourceIds.USC_s55__d_1)
  const SEPARATE_SHARE_d1C := StatuteNumber(50, "50 percent of the dollar amount applicable under subparagraph (A) in the case of a married individual who files a separate return", IrsSourceIds.USC_s55__d_1)
  const PHASEOUT_RATE_d2 := StatuteNumber(25, "by an amount equal to 25 percent of the amount by which", IrsSourceIds.USC_s55__d_2)
  const THRESHOLD_JOINT_d2A := StatuteNumber(150000, "$150,000 in the case of a taxpayer described in paragraph (1)(A)", IrsSourceIds.USC_s55__d_2)
  const THRESHOLD_NOT_MARRIED_d2B := StatuteNumber(112500, "$112,500 in the case of a taxpayer described in paragraph (1)(B)", IrsSourceIds.USC_s55__d_2)
  const SEPARATE_SHARE_d2C := StatuteNumber(50, "50 percent of the dollar amount applicable under subparagraph (A) in the case of a taxpayer described in subparagraph (C)", IrsSourceIds.USC_s55__d_2)
  const SEPARATE_INCREASE_RATE_d2 := StatuteNumber(25, "the lesser of (i) 25 percent of the excess of alternative minimum taxable income", IrsSourceIds.USC_s55__d_2)

  // § 55(d)(3): inflation for the amounts that paragraph (4) does not replace.
  const LAST_YEAR_BEFORE_d3 := StatuteNumber(2012, "beginning in a calendar year after 2012", IrsSourceIds.USC_s55__d_3)
  const ROUNDING_d3C := StatuteNumber(100, "nearest multiple of $100", IrsSourceIds.USC_s55__d_3)

  // § 55(d)(4): what replaces the amounts in taxable years beginning after 2017.
  const LAST_YEAR_BEFORE_d4A := StatuteNumber(2017, "beginning after December 31, 2017", IrsSourceIds.USC_s55__d_4_A)
  const EXEMPTION_JOINT_d4A := StatuteNumber(109400, "substituting “$109,400” for “$78,750”", IrsSourceIds.USC_s55__d_4_A)
  const EXEMPTION_NOT_MARRIED_d4A := StatuteNumber(70300, "substituting “$70,300” for “$50,600”", IrsSourceIds.USC_s55__d_4_A)
  const THRESHOLD_JOINT_d4A := StatuteNumber(1000000, "substituting “$1,000,000” for “$150,000”", IrsSourceIds.USC_s55__d_4_A)
  const NOT_MARRIED_SHARE_d4A := StatuteNumber(50, "substituting “50 percent of the dollar amount applicable under subparagraph (A)” for “$112,500”", IrsSourceIds.USC_s55__d_4_A)
  const PHASEOUT_RATE_d4A := StatuteNumber(50, "substituting “50 percent” for “25 percent”", IrsSourceIds.USC_s55__d_4_A)
  const LAST_YEAR_BEFORE_d4B := StatuteNumber(2018, "beginning in a calendar year after 2018", IrsSourceIds.USC_s55__d_4_B_i)
  // The present $1,000,000 is indexed in years after 2026, so 2026 is the first year that has it. The
  // Act says the same (55-EFFDATE-2025), in a sentence that no block of the library prints.
  const FIRST_YEAR_OF_RESET_d4B := StatuteNumber(2026, "after 2018 (2026, in the case of the $1,000,000 amount in subparagraph (A)(ii)(I))", IrsSourceIds.USC_s55__d_4_B_i)
  const ROUNDING_d4B := StatuteNumber(100, "nearest multiple of $100", IrsSourceIds.USC_s55__d_4_B_iii)

  // The indexed 2025 amounts, as the IRS prints them.
  const EXEMPTION_JOINT_2025 := StatuteNumber(137000, "$137,000 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const EXEMPTION_NOT_MARRIED_2025 := StatuteNumber(88100, "$88,100 if single or head of household", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const THRESHOLD_JOINT_2025 := StatuteNumber(1252700, "$1,252,700 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)

  // § 1(h)(1), as § 1(j)(5) applies it: where the 0 and 15 percent rates end. The statute
  // prints the 2018 amounts; the form prints the indexed ones.
  const ZERO_RATE_END_JOINT_2025 := StatuteNumber(96700, "$96,700 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b02)
  const ZERO_RATE_END_OTHER_2025 := StatuteNumber(48350, "$48,350 if single or married filing separately", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b02)
  const ZERO_RATE_END_HEAD_2025 := StatuteNumber(64750, "$64,750 if head of household", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b02)
  const RATE_15_END_JOINT_2025 := StatuteNumber(600050, "$600,050 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03)
  const RATE_15_END_SEPARATE_2025 := StatuteNumber(300000, "$300,000 if married filing separately", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03)
  const RATE_15_END_SINGLE_2025 := StatuteNumber(533400, "$533,400 if single", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03)
  const RATE_15_END_HEAD_2025 := StatuteNumber(566700, "$566,700 if head of household", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03)
  // § 1(h)(1)(A)(ii)(I): the top of the 24 percent bracket, "taxed at a rate below 25 percent".
  const BELOW_25_JOINT_2025 := StatuteNumber(394600, "$394,600 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)
  const BELOW_25_OTHER_2025 := StatuteNumber(197300, "$197,300 if single or married filing separately", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)
  const BELOW_25_HEAD_2025 := StatuteNumber(197300, "$197,300 if head of household", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)

  // § 56(d) and § 57(a)(2).
  const ATNOLD_RATE_56d := StatuteNumber(90, "90 percent of alternative minimum taxable income", IrsSourceIds.USC_s56__d_1_A)
  const IDC_INCOME_RATE_57a2A := StatuteNumber(65, "65 percent of the net income of the taxpayer", IrsSourceIds.USC_s57__a_2_A)
  const IDC_PRODUCER_RATE_57a2E := StatuteNumber(40, "shall not exceed 40 percent of the alternative minimum taxable income", IrsSourceIds.USC_s57__a_2_E)

  // Amounts that only the theorems at the end use: the IRS's own examples and printed results.
  const PRINTED_EXEMPTION_SEPARATE := StatuteNumber(68500, "$68,500 if married filing separately", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const PRINTED_THRESHOLD_NOT_MARRIED := StatuteNumber(626350, "Enter $626,350 if single or head of household", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const PRINTED_NO_EXEMPTION_NOT_MARRIED := StatuteNumber(978750, "more than $978,750 if single or head of household", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const PRINTED_NO_EXEMPTION_JOINT := StatuteNumber(1800700, "$1,800,700 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const PRINTED_NO_EXEMPTION_SEPARATE := StatuteNumber(900350, "$900,350 if married filing separately, your exemption is zero", IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01)
  const PRINTED_RATE_STEP_SEPARATE := StatuteNumber(119550, "($119,550 or less if married filing separately)", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01)
  const PRINTED_SUBTRACTION := StatuteNumber(4782, "subtract $4,782", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01)
  const PRINTED_SUBTRACTION_SEPARATE := StatuteNumber(2391, "($2,391 if married filing separately)", IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01)
  const EXAMPLE_LINE_4 := StatuteNumber(920350, "line 4 is $920,350", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01)
  const EXAMPLE_LINE_4_AFTER := StatuteNumber(925350, "enter $925,350 instead", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01)
  const PRINTED_FULL_INCREASE_FROM := StatuteNumber(1174350, "If line 4 is $1,174,350 or more", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // The library prints § 55(d)(4) as Pub. L. 119-21, § 70107 amended it. Its § 70107(d): "The
  // amendments made by this section shall apply to taxable years beginning after December 31, 2025."
  datatype PhaseoutAmendment = BeginsAfter2025 | InEveryYearAfter2017
  const ACTIVE_PHASEOUT_AMENDMENT_RULE: RuleChoice<PhaseoutAmendment> := RuleChoice(
    id             := "55-EFFDATE-2025",
    chosen         := BeginsAfter2025,
    rejected       := InEveryYearAfter2017,
    chosenSource   := "Pub. L. 119-21, § 70107(d); Rev. Proc. 2024-40, § 2.11",
    rejectedSource := IrsSourceIds.USC_s55__d_4_A,
    reason         := "The library's text already holds the 50 percent phase-out rate and the $1,000,000 amount that restarts in 2026. The Act applies them to taxable years beginning after December 31, 2025, so 2025 keeps 25 percent and the indexed $1,252,700."
  )

  // How much gain the 0 and 15 percent rates can take when the gain is more than taxable income.
  // Pub. L. 108-311, § 406(d), struck "the amount on which a tax is determined under" from
  // § 55(b)(3)(B) and put in "an amount equal to the excess described in". H. Rept. 108-696
  // (conference report, "Capital gains and AMT") gives the meaning: "the excess of the maximum
  // amount of taxable income that may be taxed at a rate of less than 25 percent under the regular
  // tax ... over the taxable income reduced by the adjusted net capital gain".
  datatype GainRoom = UpToTheMaximumAmount | UpToTaxableIncome
  const ACTIVE_GAIN_ROOM_RULE: RuleChoice<GainRoom> := RuleChoice(
    id             := "55B3-GAIN-OVER-TAXABLE-INCOME",
    chosen         := UpToTheMaximumAmount,
    rejected       := UpToTaxableIncome,
    chosenSource   := "Pub. L. 108-311, § 406(d); H. Rept. 108-696; Form 6251, lines 21 and 29",
    rejectedSource := IrsSourceIds.USC_s55__b_3_B,
    reason         := "Read alone, the excess described in § 1(h)(1)(B) cannot be more than taxable income. That was the law before the 2004 Act, which changed § 55(b)(3)(B) so that the AMT can tax more gain at the lowest rate than the regular tax does. Line 21 follows the Act. For the 15 percent amount (line 29) this is an inference: the 2012 Act wrote § 55(b)(3)(C)(ii) with the same words, and no source explains them."
  )

  // Whether the tentative minimum tax is reduced by the credit when the regular tax is higher.
  datatype CreditInTentativeTax = CreditAlwaysReduces | NoCreditWhenRegularTaxIsMore
  const ACTIVE_LINE_8_RULE: RuleChoice<CreditInTentativeTax> := RuleChoice(
    id             := "55-L8-LEFT-BLANK",
    chosen         := CreditAlwaysReduces,
    rejected       := NoCreditWhenRegularTaxIsMore,
    chosenSource   := IrsSourceIds.USC_s55__b_1_A,
    rejectedSource := IrsSourceIds.CORPUS_irs_6251_inst_2025__line_8_alternative_minimum_tax_foreign_tax__b01,
    reason         := "§ 55(b)(1)(A) reduces the tentative minimum tax by the AMT foreign tax credit in every case. The instructions leave line 8 blank when line 10 is at least line 7, so line 9 then prints more than the tentative minimum tax. The minimum tax is 0 either way, but §§ 30C, 38 and 53 limit credits with the statute's amount."
  )

  // Tax from Form 4972 on a lump-sum distribution.
  datatype LumpSumTax = NotRegularTax | PartOfRegularTax
  const ACTIVE_LUMP_SUM_RULE: RuleChoice<LumpSumTax> := RuleChoice(
    id             := "55C1-LUMP-SUM-TAX",
    chosen         := NotRegularTax,
    rejected       := PartOfRegularTax,
    chosenSource   := "Pub. L. 104-188, § 1401(b)(3) and (c)(2); Form 6251, line 10",
    rejectedSource := IrsSourceIds.USC_s55__c,
    reason         := "§ 55(c)(1) once said that the regular tax does not include the tax of § 402(d). The 1996 Act struck those words, but not for a distribution whose recipient can still elect the old rules, and Form 4972 is only for those. For them the old words still apply, as line 10 says."
  )

  // What the 40 percent limit on an independent producer's benefit is compared with.
  datatype ProducerLimit = OilAndGasPreferenceOnly | WholeDrillingPreference
  const ACTIVE_PRODUCER_LIMIT_RULE: RuleChoice<ProducerLimit> := RuleChoice(
    id             := "57A2E-PRODUCER-LIMIT",
    chosen         := OilAndGasPreferenceOnly,
    rejected       := WholeDrillingPreference,
    chosenSource   := IrsSourceIds.USC_s57__a_2_E,
    rejectedSource := IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2t_intangible_drilling_costs_idcs__b03,
    reason         := "§ 57(a)(2)(E) excuses the oil and gas wells of an independent producer and limits that reduction to 40 percent. The instructions compare the IDC preference with the 40 percent, which read alone takes in geothermal wells, but the exception never covered them."
  )

  // Whether a REMIC excess inclusion counts in the base of the 90 percent limit.
  datatype AtnoldBase = WithoutExcessInclusion | WithExcessInclusion
  const ACTIVE_ATNOLD_BASE_RULE: RuleChoice<AtnoldBase> := RuleChoice(
    id             := "860EA4C-ATNOLD-BASE",
    chosen         := WithoutExcessInclusion,
    rejected       := WithExcessInclusion,
    chosenSource   := IrsSourceIds.USC_s860e__a_4,
    rejectedSource := IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2f_alternative_tax_net_operating_loss__b01,
    reason         := "§ 860E(a)(4)(C) disregards an excess inclusion in computing the alternative tax net operating loss deduction. The line 2f instructions limit the deduction to 90 percent of lines 1 through 3 and do not take the excess inclusion out."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id             := ACTIVE_PHASEOUT_AMENDMENT_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "effective_date",
        chosenLabel    := "25% above $1,252,700 / $626,350 (2025)",
        rejectedLabel  := "50% above $1,000,000 / $500,000 (2026 on)",
        chosenSource   := ACTIVE_PHASEOUT_AMENDMENT_RULE.chosenSource,
        rejectedSource := ACTIVE_PHASEOUT_AMENDMENT_RULE.rejectedSource,
        whenScope      := "taxable years 2018 through 2025",
        reason         := ACTIVE_PHASEOUT_AMENDMENT_RULE.reason
      ),
      RuleConflictRecord(
        id             := ACTIVE_GAIN_ROOM_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "partial_conflict",
        chosenLabel    := "0% and 15% room up to the full bracket amount (2004 Act, form)",
        rejectedLabel  := "0% and 15% room limited by regular taxable income (words read alone)",
        chosenSource   := ACTIVE_GAIN_ROOM_RULE.chosenSource,
        rejectedSource := ACTIVE_GAIN_ROOM_RULE.rejectedSource,
        whenScope      := "adjusted net capital gain is more than regular taxable income, and there is a taxable excess",
        reason         := ACTIVE_GAIN_ROOM_RULE.reason
      ),
      RuleConflictRecord(
        id             := ACTIVE_LINE_8_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "partial_conflict",
        chosenLabel    := "Tentative minimum tax after the AMT foreign tax credit (statute)",
        rejectedLabel  := "Line 8 blank, line 9 equal to line 7 (instructions)",
        chosenSource   := ACTIVE_LINE_8_RULE.chosenSource,
        rejectedSource := ACTIVE_LINE_8_RULE.rejectedSource,
        whenScope      := "a foreign tax credit, and line 10 at least line 7",
        reason         := ACTIVE_LINE_8_RULE.reason
      ),
      RuleConflictRecord(
        id             := ACTIVE_LUMP_SUM_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "effective_date",
        chosenLabel    := "Form 4972 tax is not regular tax",
        rejectedLabel  := "Form 4972 tax is regular tax",
        chosenSource   := ACTIVE_LUMP_SUM_RULE.chosenSource,
        rejectedSource := ACTIVE_LUMP_SUM_RULE.rejectedSource,
        whenScope      := "Form 4972 files",
        reason         := ACTIVE_LUMP_SUM_RULE.reason
      ),
      RuleConflictRecord(
        id             := ACTIVE_PRODUCER_LIMIT_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "partial_conflict",
        chosenLabel    := "Only the oil and gas preference is compared with 40%",
        rejectedLabel  := "The whole line 2t preference is compared with 40%",
        chosenSource   := ACTIVE_PRODUCER_LIMIT_RULE.chosenSource,
        rejectedSource := ACTIVE_PRODUCER_LIMIT_RULE.rejectedSource,
        whenScope      := "an independent producer with a geothermal preference",
        reason         := ACTIVE_PRODUCER_LIMIT_RULE.reason
      ),
      RuleConflictRecord(
        id             := ACTIVE_ATNOLD_BASE_RULE.id,
        moduleName     := "IRC_055_AMT",
        kind           := "partial_conflict",
        chosenLabel    := "The base leaves out a REMIC excess inclusion",
        rejectedLabel  := "The base is all of lines 1 through 3",
        chosenSource   := ACTIVE_ATNOLD_BASE_RULE.chosenSource,
        rejectedSource := ACTIVE_ATNOLD_BASE_RULE.rejectedSource,
        whenScope      := "a REMIC residual interest and an alternative tax net operating loss",
        reason         := ACTIVE_ATNOLD_BASE_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the completed return
  // ---------------------------------------------------------------------------

  // The wells of one kind (§ 57(a)(2)(D)). Stated by the taxpayer.
  datatype Wells = Wells(
    excessIdc: Dollars,             // § 57(a)(2)(B)
    grossIncome: Dollars,           // § 57(a)(2)(C)(i)
    deductions: Dollars             // Deductions allocable to the wells, § 57(a)(2)(C)(ii)
  )

  // "Stated" means that the taxpayer states the AMT amount, as the engine also takes it.
  datatype Facts = Facts(
    filingStatus: FilingStatus,
    itemizes: bool,                 // The decision to itemize

    // The regular return. Each comment names the module whose sweep checks the amount, or says
    // that nothing does. An unchecked amount can be wrong here and in the engine alike.
    adjustedGrossIncome: Dollars,   // Form 1040 line 11b. Nothing checks it.
    totalDeductions: Dollars,       // Form 1040 line 14. Nothing checks the total; three parts are checked:
                                    // IRC_063_StandardDeduction, IRC_199A_QBI and IRC_OBBBA_Schedule1A
    seniorDeduction: Dollars,       // Schedule 1-A line 37. IRC_OBBBA_Schedule1A checks it.
    standardDeduction: Dollars,     // Without a disaster loss; 0 for an itemizer. IRC_063_StandardDeduction
                                    // checks it, but not with a disaster loss or for a dependent
    itemizedTaxes: Dollars,         // Schedule A line 7. Nothing checks it; IRC_164_SaltCap checks lines 5d, 5e
    taxRefundInIncome: Dollars,     // Schedule 1 line 1. Nothing checks it.
    investmentInterestPaid: Dollars,        // Form 4952 line 1. Nothing checks it.
    investmentInterestCarryover: Dollars,   // Stated: last year's Form 4952 line 7
    investmentIncome: Dollars,      // Form 4952 line 4h. IRC_163d_InvestmentInterest checks its arithmetic
    investmentExpenses: Dollars,    // Form 4952 line 5. Nothing checks it.
    netOperatingLossDeduction: Dollars,     // Schedule 1 line 8a (§ 172), positive. Nothing checks it.
    fuelCreditInIncome: Dollars,    // Form 8864 line 9 (§ 87). Nothing checks it.

    // Adjustments and preferences.
    transferTaxInItemizedTaxes: Dollars,    // Stated: generation-skipping transfer tax in Schedule A line 7
    otherTaxRefunds: Dollars,       // Stated: refunds of other taxes on Schedule 1 line 8z
    amtInvestmentInterestCarryover: Dollars,// Stated: last year's AMT Form 4952 line 7
    depletion: Dollars,             // Stated
    atnolCarryover: Dollars,        // Stated: every alternative tax net operating loss carried to the year
    atnolOutsideLimit: Dollars,     // Stated: the part that § 56(d)(1)(A)(ii) describes
    // Forms 1099-INT box 9 and 1099-DIV box 13, and Form 8814. No deduction is taken off (see the top).
    privateActivityBondInterest: Dollars,
    incentiveStockOptionSpread: Dollars,    // From Forms 3921, or stated. The sweep figures it from the boxes
    estateOrTrustAdjustment: Dollars,       // Schedule K-1 (Form 1041) box 12 code A
    dispositionOfProperty: Dollars, // Stated
    depreciation: Dollars,          // Stated
    passiveActivities: Dollars,     // Stated
    lossLimitations: Dollars,       // Stated
    circulationCosts: Dollars,      // Stated
    longTermContracts: Dollars,     // Stated
    miningCosts: Dollars,           // Stated
    researchCosts: Dollars,         // Stated
    installmentSaleIncome: Dollars, // Stated: sales between August 16, 1986 and January 1, 1987
    oilAndGasWells: Wells,
    geothermalWells: Wells,
    independentProducer: bool,      // Not an integrated oil company
    mortgageInterestNotQualified: Dollars,  // Stated: deducted interest that is not qualified housing interest
    otherAdjustments: Dollars,      // Stated
    remicExcessInclusion: Dollars,  // Schedule Q line 2c, all REMICs

    // Net capital gain, for § 55(b)(3).
    taxableIncome: Dollars,         // Form 1040 line 15. Nothing checks it.
    qualifiedDividends: Dollars,    // Form 1040 line 3a. Nothing checks it.
    netCapitalGain: Dollars,        // The smaller of Schedule D lines 15 and 16, which IRC_1211_1212_CapitalLossLimit
                                    // adds up; or Form 1040 line 7a with no Schedule D, which nothing checks
    gainTaxedAt28Percent: Dollars,  // Schedule D line 18. Nothing checks it.
    unrecaptured1250Gain: Dollars,  // Schedule D line 19. Nothing checks it.
    gainElectedAsInvestmentIncome: Dollars, // Form 4952 line 4g. Nothing checks it.
    gainFromInvestmentProperty: Dollars,    // Form 4952 line 4e. Nothing checks it.

    // The regular tax, for § 55(c).
    // Form 1040 line 16, without § 1301 averaging. IRC_001j_RateSchedule and IRC_001h_CapitalGains check the
    // tax on taxable income in it, and not the taxes of Forms 8814, 4972, 8621 and 8978 and § 962 that it adds.
    taxOnTaxableIncome: Dollars,
    lumpSumTax: Dollars,            // The Form 4972 tax in line 16. Nothing checks it.
    additionsToTax: Dollars,        // Schedule 2 line 1z. IRC_036B_PremiumTaxCredit checks only its line 1a
    partnerAdjustmentDecrease: Dollars,     // A negative Form 8978 line 14 (§ 6226), positive. Nothing checks it.
    foreignTaxCredit: Dollars,      // Schedule 3 line 1. IRC_901_904_ForeignTaxCredit checks it with Form 1116
    claimsCreditWithoutForm1116: bool,      // The election of § 904(j): the return holds no Form 1116
    // § 59(a) with Form 1116: line 35 of the AMT Forms 1116, also where line 8 stays blank.
    // Nothing checks it: no module figures the AMT Forms 1116.
    amtCreditFromForm1116: Dollars
  )

  // Parts I and II of Form 6251, every line but 2h. A blank line is 0.
  datatype ReturnSnapshot = ReturnSnapshot(
    line1a: Dollars,
    line1b: Dollars,
    line2a: Dollars,
    line2b: Dollars,                // Positive; the form subtracts it
    line2c: Dollars,
    line2d: Dollars,
    line2e: Dollars,
    line2f: Dollars,                // Positive; the form subtracts it
    line2g: Dollars,
    line2i: Dollars,
    line2j: Dollars,
    line2k: Dollars,
    line2l: Dollars,
    line2m: Dollars,
    line2n: Dollars,
    line2o: Dollars,
    line2p: Dollars,
    line2q: Dollars,
    line2r: Dollars,
    line2s: Dollars,                // Positive; the form subtracts it
    line2t: Dollars,
    line3: Dollars,
    line4: Dollars,
    line5: Dollars,
    line6: Dollars,
    line7: Dollars,
    line8: Dollars,
    line9: Dollars,
    line10: Dollars,
    line11: Dollars
  )

  // Part III of Form 6251, every line. A blank line is 0.
  datatype PartIIISnapshot = PartIIISnapshot(
    line12: Dollars,
    line13: Dollars,
    line14: Dollars,
    line15: Dollars,
    line16: Dollars,
    line17: Dollars,
    line18: Dollars,
    line19: Dollars,
    line20: Dollars,
    line21: Dollars,
    line22: Dollars,
    line23: Dollars,
    line24: Dollars,
    line25: Dollars,
    line26: Dollars,
    line27: Dollars,
    line28: Dollars,
    line29: Dollars,
    line30: Dollars,
    line31: Dollars,
    line32: Dollars,
    line33: Dollars,
    line34: Dollars,
    line35: Dollars,
    line36: Dollars,
    line37: Dollars,
    line38: Dollars,
    line39: Dollars,
    line40: Dollars
  )

  // ---------------------------------------------------------------------------
  // § 55(b)(1)(D): alternative minimum taxable income
  // ---------------------------------------------------------------------------

  // § 56(b)(1)(D): the deduction for personal exemptions under section 151 is not allowed. The
  // senior deduction is one (§ 151(d)(5)(C)), so line 1a leaves it out of the deductions.
  function Clause_56_b_1_D_DeductionsWithoutSeniorDeduction(f: Facts): Dollars {
    f.totalDeductions - f.seniorDeduction
  }

  // § 55(b)(1)(D): "the taxable income of the taxpayer for the taxable year". Line 1b can be negative.
  function Clause_55_b_1_D_TaxableIncomeStart(f: Facts): Dollars {
    f.adjustedGrossIncome - Clause_56_b_1_D_DeductionsWithoutSeniorDeduction(f)
  }

  // Schedule A filed only to add a disaster loss to the standard deduction prints no taxes on
  // line 2a, and the standard deduction moves from line 2a to line 3. Either line gives the same total.
  // § 56(b)(1)(A)(ii): no deduction "for any taxes described in paragraph (1), (2), or (3) of
  // section 164(a)". A generation-skipping transfer tax is in § 164(a)(4), so it stays deductible.
  function Clause_56_b_1_A_ItemizedTaxes(f: Facts): Dollars {
    if f.itemizes then f.itemizedTaxes - f.transferTaxInItemizedTaxes else 0
  }

  // § 56(b)(1)(D): "The standard deduction under section 63(c) ... shall not be allowed."
  function Clause_56_b_1_D_StandardDeduction(f: Facts): Dollars {
    if f.itemizes then 0 else f.standardDeduction
  }

  // § 56(b)(1)(C): "No recovery of any tax to which subparagraph (A)(ii) applied shall be
  // included in gross income".
  function Clause_56_b_1_C_TaxRecoveries(f: Facts): Dollars {
    Pos(f.taxRefundInIncome) + Pos(f.otherTaxRefunds)
  }

  // § 163(d)(1): investment interest is deductible up to net investment income.
  function InvestmentInterestAllowed(interest: Dollars, income: Dollars, expenses: Dollars): Dollars {
    Min(interest, Pos(income - expenses))
  }

  // § 56(b)(1)(B)(ii): private activity bond interest "shall be treated as includible in gross
  // income ... for purposes of applying section 163(d)". Line 2c is the regular deduction less the
  // AMT one, each with its own carryover. It applies to interest deducted on Schedule A. Clause (iv)
  // is not covered: "the adjustments of this section and sections 57 and 58 shall apply in determining
  // net investment income". So the AMT side here takes the regular gains and expenses.
  function Clause_56_b_1_B_InvestmentInterest(f: Facts): Dollars {
    if f.itemizes then
      InvestmentInterestAllowed(
        f.investmentInterestPaid + f.investmentInterestCarryover,
        f.investmentIncome, f.investmentExpenses)
      - InvestmentInterestAllowed(
        f.investmentInterestPaid + f.amtInvestmentInterestCarryover,
        f.investmentIncome + f.privateActivityBondInterest, f.investmentExpenses)
    else 0
  }

  // § 56(b)(1)(B)(i) and (e): interest on a home that is not a principal residence or a
  // qualified dwelling (a houseboat, for example) is not deductible.
  function Clause_56_e_MortgageInterest(f: Facts): Dollars {
    if f.itemizes then f.mortgageInterestNotQualified else 0
  }

  // § 56(a)(7): section 87 does not apply, so the fuel credit it puts in income comes out.
  function Clause_56_a_7_FuelCreditIncome(f: Facts): Dollars {
    f.fuelCreditInIncome
  }

  // § 57(a)(2)(A) and (C): the excess drilling costs above 65 percent of the net income of the
  // wells. Net income is an excess, so a net loss counts as 0.
  function Clause_57_a_2_A_DrillingPreference(wells: Wells): Dollars {
    var netIncome := Pos(wells.grossIncome - (wells.deductions - wells.excessIdc));
    Pos(wells.excessIdc - RoundRatio(IDC_INCOME_RATE_57a2A.value * netIncome, PERCENT))
  }

  // § 57(a)(2)(D): oil and gas wells and geothermal wells are figured separately.
  function Clause_57_a_2_D_BothPreferences(f: Facts): Dollars {
    Clause_57_a_2_A_DrillingPreference(f.oilAndGasWells) + Clause_57_a_2_A_DrillingPreference(f.geothermalWells)
  }

  // Lines 1b through 3 without line 2f and without line 2t.
  // The stated differences are the AMT treatment that § 56(a)(1), (2), (3), (5) and (6),
  // § 56(b)(2), § 57(a)(1) and (6) and § 58 prescribe: the taxpayer refigures each item.
  // Line 2e adds back the regular net operating loss deduction (§ 56(a)(4)).
  // Line 2g is § 57(a)(5), line 2i is § 56(b)(3).
  function Clause_55_b_1_D_AdjustedIncome(f: Facts): Dollars {
    Clause_55_b_1_D_TaxableIncomeStart(f)
    + Clause_56_b_1_A_ItemizedTaxes(f)
    + Clause_56_b_1_D_StandardDeduction(f)
    - Clause_56_b_1_C_TaxRecoveries(f)
    + Clause_56_b_1_B_InvestmentInterest(f)
    + f.depletion
    + f.netOperatingLossDeduction
    + f.privateActivityBondInterest
    + f.incentiveStockOptionSpread
    + f.estateOrTrustAdjustment
    + f.dispositionOfProperty
    + f.depreciation
    + f.passiveActivities
    + f.lossLimitations
    + f.circulationCosts
    + f.longTermContracts
    + f.miningCosts
    + f.researchCosts
    - f.installmentSaleIncome
    - Clause_56_a_7_FuelCreditIncome(f)
    + Clause_56_e_MortgageInterest(f)
    + f.otherAdjustments
  }

  // § 57(a)(2)(E): "(i) ... This paragraph shall not apply to any taxpayer which is not an
  // integrated oil company", in the case of an oil or gas well. "(ii) ... The reduction in
  // alternative minimum taxable income by reason of clause (i) ... shall not exceed 40 percent of
  // the alternative minimum taxable income ... determined without regard to clause (i) and the
  // alternative tax net operating loss deduction".
  function Clause_57_a_2_E_DrillingPreferenceOfProducer(f: Facts): Dollars {
    var oilAndGas := Clause_57_a_2_A_DrillingPreference(f.oilAndGasWells);
    var both := Clause_57_a_2_D_BothPreferences(f);
    if !f.independentProducer then both
    else
      var limit := RoundRatio(
        IDC_PRODUCER_RATE_57a2E.value * Pos(Clause_55_b_1_D_AdjustedIncome(f) + both), PERCENT);
      match ACTIVE_PRODUCER_LIMIT_RULE.chosen
      case OilAndGasPreferenceOnly => Pos(oilAndGas - limit) + (both - oilAndGas)
      case WholeDrillingPreference => Pos(both - limit)
  }

  // "alternative minimum taxable income determined without regard to such deduction".
  function Clause_860E_a_4_C_AtnoldBase(f: Facts): Dollars {
    var income := Clause_55_b_1_D_AdjustedIncome(f) + Clause_57_a_2_E_DrillingPreferenceOfProducer(f);
    match ACTIVE_ATNOLD_BASE_RULE.chosen
    case WithoutExcessInclusion => Pos(income - Pos(f.remicExcessInclusion))
    case WithExcessInclusion => Pos(income)
  }

  // § 56(d)(1)(A): the deduction "shall not exceed the sum of— (i) the lesser of (I) the amount
  // of such deduction attributable to net operating losses (other than the deduction described in
  // clause (ii)(I)), or (II) 90 percent of alternative minimum taxable income ..., plus (ii) the
  // lesser of (I) the amount of such deduction attributable to an applicable net operating loss
  // ..., or (II) alternative minimum taxable income ... reduced by the amount determined under clause (i)".
  function Clause_56_d_1_A_AlternativeTaxNol(f: Facts): Dollars {
    var base := Clause_860E_a_4_C_AtnoldBase(f);
    var outside := Min(Pos(f.atnolOutsideLimit), Pos(f.atnolCarryover));
    var first := Min(Pos(f.atnolCarryover) - outside, RoundRatio(ATNOLD_RATE_56d.value * base, PERCENT));
    first + Min(outside, base - first)
  }

  // Alternative minimum taxable income before the last sentence of § 55(d)(2).
  function Clause_55_b_1_D_Amti(f: Facts): Dollars {
    Clause_55_b_1_D_AdjustedIncome(f)
    + Clause_57_a_2_E_DrillingPreferenceOfProducer(f)
    - Clause_56_d_1_A_AlternativeTaxNol(f)
  }

  // ---------------------------------------------------------------------------
  // § 55(d): the exemption
  // ---------------------------------------------------------------------------

  // § 55(d)(4)(A): "In the case of any taxable year beginning after December 31, 2017".
  // Its clause (iii) also turns off the lower exemption of a child in § 59(j).
  function Clause_55_d_4_A_Applies(taxYear: int): bool {
    taxYear > LAST_YEAR_BEFORE_d4A.value
  }

  // § 55(d)(4)(B)(i): the exemption amounts are indexed "after 2018", and clause (iv) turns off
  // the older indexing of paragraph (3) for them.
  function Clause_55_d_4_B_i_ExemptionsIndexed(taxYear: int): bool {
    taxYear > LAST_YEAR_BEFORE_d4B.value
  }

  // The library prints the indexed amounts of TAX_YEAR and of no other year. So a function that
  // gives an amount takes TAX_YEAR, or a year before the indexing.
  predicate HoldsAmountsOf(taxYear: int) {
    taxYear == TAX_YEAR || !Clause_55_d_4_B_i_ExemptionsIndexed(taxYear)
  }

  // Pub. L. 119-21, § 70107(d): the 50 percent rate and the restart at $1,000,000 begin in 2026.
  function Clause_55_d_4_A_ii_PhaseoutAmendmentApplies(taxYear: int): bool {
    match ACTIVE_PHASEOUT_AMENDMENT_RULE.chosen
    case BeginsAfter2025 => taxYear >= FIRST_YEAR_OF_RESET_d4B.value
    case InEveryYearAfter2017 => Clause_55_d_4_A_Applies(taxYear)
  }

  // § 55(d)(1)(A): a joint return or a surviving spouse.
  function Clause_55_d_1_A_JointExemption(taxYear: int): Dollars
    requires HoldsAmountsOf(taxYear)
  {
    if !Clause_55_d_4_A_Applies(taxYear) then EXEMPTION_JOINT_d1A.value
    else if Clause_55_d_4_B_i_ExemptionsIndexed(taxYear) then EXEMPTION_JOINT_2025.value
    else EXEMPTION_JOINT_d4A.value
  }

  // § 55(d)(1)(B): not married and not a surviving spouse.
  function Clause_55_d_1_B_UnmarriedExemption(taxYear: int): Dollars
    requires HoldsAmountsOf(taxYear)
  {
    if !Clause_55_d_4_A_Applies(taxYear) then EXEMPTION_NOT_MARRIED_d1B.value
    else if Clause_55_d_4_B_i_ExemptionsIndexed(taxYear) then EXEMPTION_NOT_MARRIED_2025.value
    else EXEMPTION_NOT_MARRIED_d4A.value
  }

  // § 55(d)(1). Subparagraph (D), for an estate or trust, is not on Form 6251.
  function Clause_55_d_1_ExemptionAmount(status: FilingStatus, taxYear: int): Dollars
    requires HoldsAmountsOf(taxYear)
  {
    match status
    case MFJ => Clause_55_d_1_A_JointExemption(taxYear)
    case QSS => Clause_55_d_1_A_JointExemption(taxYear)
    case MFS => RoundRatio(SEPARATE_SHARE_d1C.value * Clause_55_d_1_A_JointExemption(taxYear), PERCENT)
    case Single => Clause_55_d_1_B_UnmarriedExemption(taxYear)
    case HOH => Clause_55_d_1_B_UnmarriedExemption(taxYear)
  }

  // § 55(d)(2)(A), with § 55(d)(4)(A)(ii)(I). Before the 2025 Act the $1,000,000 was the amount of 2018,
  // "increased" after 2018 like the exemptions. The Act starts it again at $1,000,000.
  function Clause_55_d_2_A_JointThreshold(taxYear: int): Dollars
    requires HoldsAmountsOf(taxYear)
  {
    if !Clause_55_d_4_A_Applies(taxYear) then THRESHOLD_JOINT_d2A.value
    else if Clause_55_d_4_A_ii_PhaseoutAmendmentApplies(taxYear) || !Clause_55_d_4_B_i_ExemptionsIndexed(taxYear)
    then THRESHOLD_JOINT_d4A.value
    else THRESHOLD_JOINT_2025.value
  }

  // § 55(d)(2)(A), (B) and (C), with § 55(d)(4)(A)(ii)(II).
  function Clause_55_d_2_PhaseoutThreshold(status: FilingStatus, taxYear: int): Dollars
    requires HoldsAmountsOf(taxYear)
  {
    var joint := Clause_55_d_2_A_JointThreshold(taxYear);
    match status
    case MFJ => joint
    case QSS => joint
    case MFS => RoundRatio(SEPARATE_SHARE_d2C.value * joint, PERCENT)
    case _ =>
      if Clause_55_d_4_A_Applies(taxYear) then RoundRatio(NOT_MARRIED_SHARE_d4A.value * joint, PERCENT)
      else THRESHOLD_NOT_MARRIED_d2B.value
  }

  // § 55(d)(2): "25 percent of the amount by which"; § 55(d)(4)(A)(ii)(IV): "50 percent".
  function Clause_55_d_2_PhaseoutRate(taxYear: int): int {
    if Clause_55_d_4_A_ii_PhaseoutAmendmentApplies(taxYear) then PHASEOUT_RATE_d4A.value else PHASEOUT_RATE_d2.value
  }

  // The same substitution in the last sentence of paragraph (2).
  function Clause_55_d_2_SeparateIncreaseRate(taxYear: int): int {
    if Clause_55_d_4_A_ii_PhaseoutAmendmentApplies(taxYear) then PHASEOUT_RATE_d4A.value else SEPARATE_INCREASE_RATE_d2.value
  }

  // § 55(d)(2): "reduced (but not below zero) by an amount equal to 25 percent of the amount by
  // which the alternative minimum taxable income of the taxpayer exceeds" the threshold.
  function Clause_55_d_2_ReducedExemption(status: FilingStatus, amti: Dollars): Dollars {
    var excess := Pos(amti - Clause_55_d_2_PhaseoutThreshold(status, TAX_YEAR));
    Pos(Clause_55_d_1_ExemptionAmount(status, TAX_YEAR)
        - RoundRatio(Clause_55_d_2_PhaseoutRate(TAX_YEAR) * excess, PERCENT))
  }

  // "the minimum amount of such income ... for which the exemption amount under paragraph (1)(C) is zero".
  function Clause_55_d_2_SeparateNoExemptionFrom(): Dollars {
    Clause_55_d_2_PhaseoutThreshold(MFS, TAX_YEAR)
    + CeilDiv(PERCENT * Pos(Clause_55_d_1_ExemptionAmount(MFS, TAX_YEAR)), Max(1, Clause_55_d_2_PhaseoutRate(TAX_YEAR)))
  }

  // § 55(d)(2), last sentence: on a separate return, income "shall be increased by the lesser of
  // (i) 25 percent of the excess of alternative minimum taxable income ... over the minimum amount
  // ..., or (ii) such exemption amount (determined without regard to this paragraph)".
  function Clause_55_d_2_SeparateIncrease(status: FilingStatus, amti: Dollars): Dollars {
    if status == MFS then
      Min(
        RoundRatio(Clause_55_d_2_SeparateIncreaseRate(TAX_YEAR) * Pos(amti - Clause_55_d_2_SeparateNoExemptionFrom()), PERCENT),
        Clause_55_d_1_ExemptionAmount(MFS, TAX_YEAR))
    else 0
  }

  // § 860E(a)(4)(B): alternative minimum taxable income "shall in no event be less than the
  // excess inclusion". The instructions compare after the separate return's increase.
  function Clause_860E_a_4_B_Line4(f: Facts): Dollars {
    var amti := Clause_55_b_1_D_Amti(f);
    var increased := amti + Clause_55_d_2_SeparateIncrease(f.filingStatus, amti);
    if f.remicExcessInclusion > 0 then Max(increased, f.remicExcessInclusion) else increased
  }

  // § 55(b)(1)(B): "so much of the alternative minimum taxable income ... as exceeds the exemption amount".
  function Clause_55_b_1_B_TaxableExcess(f: Facts): Dollars {
    var amti := Clause_860E_a_4_B_Line4(f);
    Pos(amti - Clause_55_d_2_ReducedExemption(f.filingStatus, amti))
  }

  // ---------------------------------------------------------------------------
  // § 55(b)(1)(A): the tax at 26 and 28 percent
  // ---------------------------------------------------------------------------

  // § 55(b)(1)(A), indexed by § 55(d)(3)(B)(i) after 2012. § 55(d)(4)(B)(iv) does not turn this
  // indexing off: the $175,000 is not one of the substituted numbers. § 55(b)(1)(C): half of it
  // for a separate return. The library prints the indexed amount of TAX_YEAR only.
  function Clause_55_b_1_A_RateStep(status: FilingStatus, taxYear: int): Dollars
    requires taxYear == TAX_YEAR || taxYear <= LAST_YEAR_BEFORE_d3.value
  {
    var amount := if taxYear > LAST_YEAR_BEFORE_d3.value then RATE_STEP_2025.value else RATE_STEP_b1A.value;
    if status == MFS then RoundRatio(SEPARATE_SHARE_b1C.value * amount, PERCENT) else amount
  }

  // § 55(b)(1)(A), first sentence.
  function Clause_55_b_1_A_TaxAtRates(status: FilingStatus, amount: Dollars): Dollars
    ensures Clause_55_b_1_A_TaxAtRates(status, amount) >= 0
  {
    var step := Clause_55_b_1_A_RateStep(status, TAX_YEAR);
    var low := Min(Pos(amount), step);
    var high := Pos(amount - step);
    RoundRatio(LOW_RATE_b1Ai.value * low + HIGH_RATE_b1Aii.value * high, PERCENT)
  }

  // ---------------------------------------------------------------------------
  // § 55(b)(3): the limit for net capital gain, with the terms of § 1(h)
  // ---------------------------------------------------------------------------

  // § 1(h)(2): net capital gain is "reduced (but not below zero)" by the part taken into account
  // as investment income. The Schedule D Tax Worksheet, line 8, takes the election from gains first.
  function Clause_1_h_2_GainAfterElection(f: Facts): Dollars {
    Pos(Pos(f.netCapitalGain) - Min(Pos(f.gainElectedAsInvestmentIncome), Pos(f.gainFromInvestmentProperty)))
  }

  // § 1(h)(11)(D)(i): qualified dividend income does not include an elected amount (worksheet lines 5, 6).
  function Clause_1_h_11_D_DividendsAfterElection(f: Facts): Dollars {
    Pos(Pos(f.qualifiedDividends) - Pos(Pos(f.gainElectedAsInvestmentIncome) - Pos(f.gainFromInvestmentProperty)))
  }

  // § 1(h)(11)(A): net capital gain "increased by qualified dividend income".
  function Clause_1_h_11_A_NetCapitalGain(f: Facts): Dollars {
    Clause_1_h_2_GainAfterElection(f) + Clause_1_h_11_D_DividendsAfterElection(f)
  }

  // § 1(h)(3): net capital gain without dividends, "reduced (but not below zero)" by the 25 and
  // 28 percent gains, plus qualified dividend income.
  function Clause_1_h_3_AdjustedNetCapitalGain(f: Facts): Dollars {
    Pos(Clause_1_h_2_GainAfterElection(f) - (Pos(f.unrecaptured1250Gain) + Pos(f.gainTaxedAt28Percent)))
    + Clause_1_h_11_D_DividendsAfterElection(f)
  }

  // § 1(j)(5)(B)(i): the maximum zero rate amount.
  function Clause_1_j_5_B_i_MaximumZeroRateAmount(status: FilingStatus): Dollars {
    match status
    case MFJ => ZERO_RATE_END_JOINT_2025.value
    case QSS => ZERO_RATE_END_JOINT_2025.value
    case HOH => ZERO_RATE_END_HEAD_2025.value
    case _ => ZERO_RATE_END_OTHER_2025.value
  }

  // § 1(j)(5)(B)(ii): the maximum 15-percent rate amount.
  function Clause_1_j_5_B_ii_Maximum15PercentAmount(status: FilingStatus): Dollars {
    match status
    case MFJ => RATE_15_END_JOINT_2025.value
    case QSS => RATE_15_END_JOINT_2025.value
    case MFS => RATE_15_END_SEPARATE_2025.value
    case Single => RATE_15_END_SINGLE_2025.value
    case HOH => RATE_15_END_HEAD_2025.value
  }

  // § 1(h)(1)(A)(ii)(I): the end of the brackets "taxed at a rate below 25 percent".
  function Clause_1_h_1_A_Below25PercentAmount(status: FilingStatus): Dollars {
    match status
    case MFJ => BELOW_25_JOINT_2025.value
    case QSS => BELOW_25_JOINT_2025.value
    case HOH => BELOW_25_HEAD_2025.value
    case _ => BELOW_25_OTHER_2025.value
  }

  // § 1(h)(1)(A): the regular taxable income that is taxed at the ordinary rates, "the greater of
  // (i) taxable income reduced by the net capital gain; or (ii) the lesser of ...".
  function Clause_1_h_1_A_OrdinaryAmount(f: Facts): Dollars {
    var income := Pos(f.taxableIncome);
    Max(
      Pos(income - Clause_1_h_11_A_NetCapitalGain(f)),
      Min(Min(income, Clause_1_h_1_A_Below25PercentAmount(f.filingStatus)),
          Pos(income - Clause_1_h_3_AdjustedNetCapitalGain(f))))
  }

  // § 1(h)(1)(B), read with § 1(j)(5)(A)(i): "the excess (if any) of— (i) the amount of taxable
  // income below the maximum zero rate amount, over (ii) the taxable income reduced by the adjusted
  // net capital gain". For the AMT the excess starts from the maximum amount itself
  // (55B3-GAIN-OVER-TAXABLE-INCOME). H. Rept. 108-696 counts a negative (ii) as 0, as line 20 does.
  function Clause_1_h_1_B_ZeroRateExcess(f: Facts, room: GainRoom): Dollars {
    var income := Pos(f.taxableIncome);
    var maximum := Clause_1_j_5_B_i_MaximumZeroRateAmount(f.filingStatus);
    var start := match room case UpToTheMaximumAmount => maximum case UpToTaxableIncome => Min(income, maximum);
    Pos(start - Pos(income - Clause_1_h_3_AdjustedNetCapitalGain(f)))
  }

  // § 1(h)(1)(C)(ii), read with § 1(j)(5)(A)(ii): "the excess of— (I) the amount of taxable income
  // below the maximum 15-percent rate amount, over (II) the sum of the amounts on which a tax is
  // determined under subparagraphs (A) and (B)".
  function Clause_1_h_1_C_FifteenRateExcess(f: Facts, room: GainRoom): Dollars {
    var income := Pos(f.taxableIncome);
    var maximum := Clause_1_j_5_B_ii_Maximum15PercentAmount(f.filingStatus);
    var start := match room case UpToTheMaximumAmount => maximum case UpToTaxableIncome => Min(income, maximum);
    Pos(start - (Clause_1_h_1_A_OrdinaryAmount(f) + Clause_1_h_1_B_ZeroRateExcess(f, room)))
  }

  // How § 55(b)(3) divides the taxable excess among its five rates.
  datatype GainParts = GainParts(ordinary: Dollars, atZero: Dollars, at15: Dollars, at20: Dollars, at25: Dollars)

  // § 55(b)(3)(A) through (E), in order.
  function Clause_55_b_3_Parts(f: Facts, taxableExcess: Dollars, room: GainRoom): GainParts {
    var adjusted := Clause_1_h_3_AdjustedNetCapitalGain(f);
    // (A): "the taxable excess reduced by the lesser of— (i) the net capital gain; or (ii) the sum
    // of (I) the adjusted net capital gain, plus (II) the unrecaptured section 1250 gain".
    var ordinary := Pos(taxableExcess - Min(Clause_1_h_11_A_NetCapitalGain(f), adjusted + Pos(f.unrecaptured1250Gain)));
    // "so much of the adjusted net capital gain (or, if less, taxable excess)".
    var gain := Min(adjusted, taxableExcess);
    // (B): "as does not exceed an amount equal to the excess described in section 1(h)(1)(B)".
    var atZero := Min(gain, Clause_1_h_1_B_ZeroRateExcess(f, room));
    // (C): "the lesser of" what (B) leaves and "the excess described in section 1(h)(1)(C)(ii)".
    var at15 := Min(gain - atZero, Clause_1_h_1_C_FifteenRateExcess(f, room));
    // (D): the adjusted net capital gain "in excess of the sum of the amounts on which tax is
    // determined under subparagraphs (B) and (C)".
    var at20 := gain - atZero - at15;
    // (E): "taxable excess in excess of the sum of the amounts on which tax is determined under
    // the preceding subparagraphs of this paragraph".
    GainParts(ordinary, atZero, at15, at20, taxableExcess - ordinary - atZero - at15 - at20)
  }

  // The sum of § 55(b)(3)(A) through (E). The 0 percent of (B) adds nothing.
  function Clause_55_b_3_LimitForGain(f: Facts, taxableExcess: Dollars): Dollars {
    var parts := Clause_55_b_3_Parts(f, taxableExcess, ACTIVE_GAIN_ROOM_RULE.chosen);
    Clause_55_b_1_A_TaxAtRates(f.filingStatus, parts.ordinary)
    + RoundRatio(GAIN_RATE_b3C.value * parts.at15, PERCENT)
    + RoundRatio(GAIN_RATE_b3D.value * parts.at20, PERCENT)
    + RoundRatio(GAIN_RATE_b3E.value * parts.at25, PERCENT)
  }

  // § 55(b)(3): "The amount determined under the first sentence of paragraph (1)(A) shall not
  // exceed the sum of" (A) through (E). There is no election.
  function Clause_55_b_3_TaxBeforeCredit(f: Facts): Dollars {
    var taxableExcess := Clause_55_b_1_B_TaxableExcess(f);
    Min(Clause_55_b_1_A_TaxAtRates(f.filingStatus, taxableExcess), Clause_55_b_3_LimitForGain(f, taxableExcess))
  }

  // ---------------------------------------------------------------------------
  // § 55(c), § 55(b)(1)(A) last sentence and § 55(a)
  // ---------------------------------------------------------------------------

  // § 55(c)(1): "the regular tax liability for the taxable year (as defined in section 26(b))".
  // § 55(c)(2): income averaging does not apply, so the tax on taxable income is without it.
  // The recapture taxes that the second sentence of (c)(1) leaves out are in Schedule 2, Part II.
  function Clause_55_c_1_TaxBeforeForeignCredit(f: Facts): Dollars {
    var lumpSum := match ACTIVE_LUMP_SUM_RULE.chosen case NotRegularTax => f.lumpSumTax case PartOfRegularTax => 0;
    f.taxOnTaxableIncome - lumpSum + f.additionsToTax - f.partnerAdjustmentDecrease
  }

  // § 55(c)(1): "reduced by the foreign tax credit allowable under section 27(a)".
  function Clause_55_c_1_RegularTax(f: Facts): Dollars {
    Pos(Clause_55_c_1_TaxBeforeForeignCredit(f) - f.foreignTaxCredit)
  }

  // § 59(a)(1): the credit of § 27 with the minimum tax in the limit of § 904. An election under
  // § 904(j) turns that limit off, so the credit is then the regular one.
  function Clause_59_a_1_AmtForeignTaxCredit(f: Facts): Dollars {
    if f.claimsCreditWithoutForm1116 then f.foreignTaxCredit else f.amtCreditFromForm1116
  }

  // § 55(b)(1)(A), last sentence: "shall be reduced by the alternative minimum tax foreign tax credit".
  function Clause_55_b_1_A_TentativeMinimumTax(f: Facts): Dollars {
    var tax := Clause_55_b_3_TaxBeforeCredit(f);
    var reduced := Pos(tax - Clause_59_a_1_AmtForeignTaxCredit(f));
    match ACTIVE_LINE_8_RULE.chosen
    case CreditAlwaysReduces => reduced
    case NoCreditWhenRegularTaxIsMore => if tax <= Clause_55_c_1_RegularTax(f) then tax else reduced
  }

  // What the box of line 9 holds. "If the amount on line 10 is greater than or equal to the amount
  // on line 7 ... Leave line 8 blank", so line 9 then repeats line 7. The other forms must not take
  // that amount as the tentative minimum tax: see Check_IRC_055_TentativeTaxOnCreditForm.
  function Clause_Form6251_Line9Box(f: Facts): Dollars {
    var tax := Clause_55_b_3_TaxBeforeCredit(f);
    if tax <= Clause_55_c_1_RegularTax(f) then tax else Clause_55_b_1_A_TentativeMinimumTax(f)
  }

  // § 55(a): "a tax equal to the excess (if any) of— (1) the tentative minimum tax ..., over (2)
  // the regular tax".
  function Clause_55_a_MinimumTax(f: Facts): Dollars {
    Pos(Clause_55_b_1_A_TentativeMinimumTax(f) - Clause_55_c_1_RegularTax(f))
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  // The standard deduction is on line 2a, or on line 3 when Schedule A only adds a disaster loss.
  function Expected(f: Facts, disasterStandardDeduction: bool): ReturnSnapshot {
    var standard := Clause_56_b_1_D_StandardDeduction(f);
    var line4 := Clause_860E_a_4_B_Line4(f);
    var line7 := Clause_55_b_3_TaxBeforeCredit(f);
    ReturnSnapshot(
      line1a := Clause_56_b_1_D_DeductionsWithoutSeniorDeduction(f),
      line1b := Clause_55_b_1_D_TaxableIncomeStart(f),
      line2a := Clause_56_b_1_A_ItemizedTaxes(f) + (if disasterStandardDeduction then 0 else standard),
      line2b := Clause_56_b_1_C_TaxRecoveries(f),
      line2c := Clause_56_b_1_B_InvestmentInterest(f),
      line2d := f.depletion,
      line2e := f.netOperatingLossDeduction,
      line2f := Clause_56_d_1_A_AlternativeTaxNol(f),
      line2g := f.privateActivityBondInterest,
      line2i := f.incentiveStockOptionSpread,
      line2j := f.estateOrTrustAdjustment,
      line2k := f.dispositionOfProperty,
      line2l := f.depreciation,
      line2m := f.passiveActivities,
      line2n := f.lossLimitations,
      line2o := f.circulationCosts,
      line2p := f.longTermContracts,
      line2q := f.miningCosts,
      line2r := f.researchCosts,
      line2s := f.installmentSaleIncome,
      line2t := Clause_57_a_2_E_DrillingPreferenceOfProducer(f),
      line3 := (if disasterStandardDeduction then standard else 0)
               - Clause_56_a_7_FuelCreditIncome(f) + Clause_56_e_MortgageInterest(f) + f.otherAdjustments,
      line4 := line4,
      line5 := Clause_55_d_2_ReducedExemption(f.filingStatus, line4),
      line6 := Clause_55_b_1_B_TaxableExcess(f),
      line7 := line7,
      line8 := if line7 <= Clause_55_c_1_RegularTax(f) then 0 else Clause_59_a_1_AmtForeignTaxCredit(f),
      line9 := Clause_Form6251_Line9Box(f),
      line10 := Clause_55_c_1_RegularTax(f),
      line11 := Clause_55_a_MinimumTax(f)
    )
  }

  // Line 7: Part III is for a filer with qualified dividends or a net capital gain. Line 6: with no
  // taxable excess, go to line 10.
  function Clause_Form6251_CompletesPartIII(f: Facts): bool {
    Clause_55_b_1_B_TaxableExcess(f) > 0 && (f.qualifiedDividends > 0 || f.netCapitalGain > 0)
  }

  function ExpectedPartIII(f: Facts): PartIIISnapshot {
    if !Clause_Form6251_CompletesPartIII(f) then
      PartIIISnapshot(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    else
      var room := ACTIVE_GAIN_ROOM_RULE.chosen;
      var line12 := Clause_55_b_1_B_TaxableExcess(f);
      var parts := Clause_55_b_3_Parts(f, line12, room);
      var adjusted := Clause_1_h_3_AdjustedNetCapitalGain(f);
      var line14 := Pos(f.unrecaptured1250Gain);
      var line15 := Min(adjusted + line14, Clause_1_h_11_A_NetCapitalGain(f));
      var line18 := Clause_55_b_1_A_TaxAtRates(f.filingStatus, parts.ordinary);
      var line21 := Clause_1_h_1_B_ZeroRateExcess(f, room);
      var line27 := Clause_1_h_1_A_OrdinaryAmount(f);
      var line32 := parts.atZero + parts.at15;
      var line31 := RoundRatio(GAIN_RATE_b3C.value * parts.at15, PERCENT);
      var line34 := RoundRatio(GAIN_RATE_b3D.value * parts.at20, PERCENT);
      var line37 := RoundRatio(GAIN_RATE_b3E.value * parts.at25, PERCENT);
      PartIIISnapshot(
        line12 := line12,
        line13 := adjusted,
        line14 := line14,
        line15 := line15,
        line16 := Min(line12, line15),
        line17 := parts.ordinary,
        line18 := line18,
        line19 := Clause_1_j_5_B_i_MaximumZeroRateAmount(f.filingStatus),
        line20 := Pos(Pos(f.taxableIncome) - adjusted),
        line21 := line21,
        line22 := Min(line12, adjusted),
        line23 := parts.atZero,
        line24 := parts.at15 + parts.at20,
        line25 := Clause_1_j_5_B_ii_Maximum15PercentAmount(f.filingStatus),
        line26 := line21,
        line27 := line27,
        line28 := line21 + line27,
        line29 := Clause_1_h_1_C_FifteenRateExcess(f, room),
        line30 := parts.at15,
        line31 := line31,
        line32 := line32,
        line33 := parts.at20,
        line34 := line34,
        // "If lines 32 and 12 are the same, skip lines 33 through 37"; "If line 14 is zero or
        // blank, skip lines 35 through 37".
        line35 := if line32 == line12 || line14 == 0 then 0 else parts.ordinary + line32 + parts.at20,
        line36 := parts.at25,
        line37 := line37,
        line38 := line18 + line31 + line34 + line37,
        line39 := Clause_55_b_1_A_TaxAtRates(f.filingStatus, line12),
        line40 := Clause_55_b_3_TaxBeforeCredit(f)
      )
  }

  // Amounts that no form prints below 0, and parts that are not more than their whole.
  predicate ValidFacts(f: Facts) {
    && 0 <= f.seniorDeduction <= f.totalDeductions
    && f.standardDeduction >= 0
    && 0 <= f.transferTaxInItemizedTaxes
    && (f.itemizes ==> f.transferTaxInItemizedTaxes <= f.itemizedTaxes)
    && f.investmentInterestPaid >= 0 && f.investmentInterestCarryover >= 0
    && f.amtInvestmentInterestCarryover >= 0
    && f.netOperatingLossDeduction >= 0 && f.fuelCreditInIncome >= 0
    && 0 <= f.atnolOutsideLimit <= f.atnolCarryover
    && f.privateActivityBondInterest >= 0 && f.remicExcessInclusion >= 0
    && f.qualifiedDividends >= 0 && f.netCapitalGain >= 0
    && f.gainTaxedAt28Percent >= 0 && f.unrecaptured1250Gain >= 0
    && f.gainElectedAsInvestmentIncome >= 0 && f.gainFromInvestmentProperty >= 0
    && 0 <= f.lumpSumTax <= f.taxOnTaxableIncome
    && f.partnerAdjustmentDecrease >= 0
    && f.foreignTaxCredit >= 0 && f.amtCreditFromForm1116 >= 0
  }

  function CheckFacts(f: Facts): seq<ClauseViolation>
    ensures |CheckFacts(f)| == 0 <==> ValidFacts(f)
  {
    if ValidFacts(f) then []
    else [ClauseViolation("IRC 55", "facts", "An amount in the facts is below 0, or a part is more than its whole", 1, 0)]
  }

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC 55", clause, reason, expected, actual)]
  }

  // Parts I and II of a return with Form 6251.
  function Check_IRC_055(f: Facts, disasterStandardDeduction: bool, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_055(f, disasterStandardDeduction, r)| == 0 <==> ValidFacts(f) && r == Expected(f, disasterStandardDeduction)
  {
    var e := Expected(f, disasterStandardDeduction);
    CheckFacts(f)
    + CheckField("56(b)(1)(D)/L1a", "Deductions without the senior deduction", e.line1a, r.line1a)
    + CheckField("55(b)(1)(D)/L1b", "Taxable income to start from", e.line1b, r.line1b)
    + CheckField("56(b)(1)(A),(D)/L2a", "Taxes or standard deduction", e.line2a, r.line2a)
    + CheckField("56(b)(1)(C)/L2b", "Tax refunds", e.line2b, r.line2b)
    + CheckField("56(b)(1)(B)/L2c", "Investment interest", e.line2c, r.line2c)
    + CheckField("57(a)(1)/L2d", "Depletion", e.line2d, r.line2d)
    + CheckField("56(a)(4)/L2e", "Regular net operating loss deduction", e.line2e, r.line2e)
    + CheckField("56(d)(1)(A)/L2f", "Alternative tax net operating loss deduction", e.line2f, r.line2f)
    + CheckField("57(a)(5)/L2g", "Private activity bond interest", e.line2g, r.line2g)
    + CheckField("56(b)(3)/L2i", "Incentive stock options", e.line2i, r.line2i)
    + CheckField("59(c)/L2j", "Estates and trusts", e.line2j, r.line2j)
    + CheckField("56(a)(6)/L2k", "Disposition of property", e.line2k, r.line2k)
    + CheckField("56(a)(1)/L2l", "Depreciation", e.line2l, r.line2l)
    + CheckField("58(b)/L2m", "Passive activities", e.line2m, r.line2m)
    + CheckField("59(h)/L2n", "Loss limitations", e.line2n, r.line2n)
    + CheckField("56(b)(2)/L2o", "Circulation costs", e.line2o, r.line2o)
    + CheckField("56(a)(3)/L2p", "Long-term contracts", e.line2p, r.line2p)
    + CheckField("56(a)(2)/L2q", "Mining costs", e.line2q, r.line2q)
    + CheckField("56(b)(2)/L2r", "Research costs", e.line2r, r.line2r)
    + CheckField("56/L2s", "Installment sales before 1987", e.line2s, r.line2s)
    + CheckField("57(a)(2)/L2t", "Intangible drilling costs", e.line2t, r.line2t)
    + CheckField("56(a),(b)/L3", "Other adjustments", e.line3, r.line3)
    + CheckField("55(b)(1)(D)/L4", "Alternative minimum taxable income", e.line4, r.line4)
    + CheckField("55(d)/L5", "Exemption", e.line5, r.line5)
    + CheckField("55(b)(1)(B)/L6", "Taxable excess", e.line6, r.line6)
    + CheckField("55(b)(3)/L7", "Tax on the taxable excess", e.line7, r.line7)
    + CheckField("59(a)/L8", "AMT foreign tax credit", e.line8, r.line8)
    + CheckField("55(b)(1)(A)/L9", "Tentative minimum tax", e.line9, r.line9)
    + CheckField("55(c)/L10", "Regular tax", e.line10, r.line10)
    + CheckField("55(a)/L11", "Alternative minimum tax", e.line11, r.line11)
  }

  // Part III of the same return.
  function Check_IRC_055_PartIII(f: Facts, r: PartIIISnapshot): seq<ClauseViolation>
    ensures |Check_IRC_055_PartIII(f, r)| == 0 <==> ValidFacts(f) && r == ExpectedPartIII(f)
  {
    var e := ExpectedPartIII(f);
    CheckFacts(f)
    + CheckField("55(b)(1)(B)/L12", "Part III", e.line12, r.line12)
    + CheckField("1(h)(3)/L13", "Part III", e.line13, r.line13)
    + CheckField("1(h)(6)/L14", "Part III", e.line14, r.line14)
    + CheckField("55(b)(3)(A)/L15", "Part III", e.line15, r.line15)
    + CheckField("55(b)(3)(A)/L16", "Part III", e.line16, r.line16)
    + CheckField("55(b)(3)(A)/L17", "Part III", e.line17, r.line17)
    + CheckField("55(b)(3)(A)/L18", "Part III", e.line18, r.line18)
    + CheckField("1(j)(5)(B)(i)/L19", "Part III", e.line19, r.line19)
    + CheckField("1(h)(1)(B)(ii)/L20", "Part III", e.line20, r.line20)
    + CheckField("55(b)(3)(B)/L21", "Part III", e.line21, r.line21)
    + CheckField("55(b)(3)(B)/L22", "Part III", e.line22, r.line22)
    + CheckField("55(b)(3)(B)/L23", "Part III", e.line23, r.line23)
    + CheckField("55(b)(3)(C)/L24", "Part III", e.line24, r.line24)
    + CheckField("1(j)(5)(B)(ii)/L25", "Part III", e.line25, r.line25)
    + CheckField("55(b)(3)(C)/L26", "Part III", e.line26, r.line26)
    + CheckField("1(h)(1)(A)/L27", "Part III", e.line27, r.line27)
    + CheckField("55(b)(3)(C)/L28", "Part III", e.line28, r.line28)
    + CheckField("55(b)(3)(C)/L29", "Part III", e.line29, r.line29)
    + CheckField("55(b)(3)(C)/L30", "Part III", e.line30, r.line30)
    + CheckField("55(b)(3)(C)/L31", "Part III", e.line31, r.line31)
    + CheckField("55(b)(3)(D)/L32", "Part III", e.line32, r.line32)
    + CheckField("55(b)(3)(D)/L33", "Part III", e.line33, r.line33)
    + CheckField("55(b)(3)(D)/L34", "Part III", e.line34, r.line34)
    + CheckField("55(b)(3)(E)/L35", "Part III", e.line35, r.line35)
    + CheckField("55(b)(3)(E)/L36", "Part III", e.line36, r.line36)
    + CheckField("55(b)(3)(E)/L37", "Part III", e.line37, r.line37)
    + CheckField("55(b)(3)/L38", "Part III", e.line38, r.line38)
    + CheckField("55(b)(1)(A)/L39", "Part III", e.line39, r.line39)
    + CheckField("55(b)(3)/L40", "Part III", e.line40, r.line40)
  }

  // A return without Form 6251 reports no alternative minimum tax.
  function Check_IRC_055_NoForm6251(f: Facts): seq<ClauseViolation>
    ensures |Check_IRC_055_NoForm6251(f)| == 0 <==> ValidFacts(f) && Clause_55_a_MinimumTax(f) == 0
  {
    CheckFacts(f)
    + CheckField("55(a)/no form", "Alternative minimum tax on a return without Form 6251", Clause_55_a_MinimumTax(f), 0)
  }

  // The tentative minimum tax that a credit form takes: Form 3800 line 14, Form 8801 line 23,
  // Form 8834 line 5 or Form 8911 line 8.
  function Check_IRC_055_TentativeTaxOnCreditForm(f: Facts, amount: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_055_TentativeTaxOnCreditForm(f, amount)| == 0 <==> ValidFacts(f) && amount == Clause_55_b_1_A_TentativeMinimumTax(f)
  {
    CheckFacts(f)
    + CheckField("55(b)(1)(A)/credit form", "Tentative minimum tax on a credit form",
                 Clause_55_b_1_A_TentativeMinimumTax(f), amount)
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage and citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_56_b_1_D_DeductionsWithoutSeniorDeduction", [
        IrsSourceIds.USC_s56__b_1_D,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_1a__b01,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_55_b_1_D_TaxableIncomeStart", [
        IrsSourceIds.USC_s55__b_1,
        IrsSourceIds.USC_s55__b_1_D,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_1b__b01
      ]),
      ClauseCitation("Clause_56_b_1_A_ItemizedTaxes", [
        IrsSourceIds.USC_s56__b,
        IrsSourceIds.USC_s56__b_1_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2a_taxes__b01
      ]),
      ClauseCitation("Clause_56_b_1_D_StandardDeduction", [
        IrsSourceIds.USC_s56__b_1_D,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2a_taxes__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__net_qualified_disaster_loss__b01
      ]),
      ClauseCitation("Clause_56_b_1_C_TaxRecoveries", [
        IrsSourceIds.USC_s56__b_1_C,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2b_refund_of_taxes__b01
      ]),
      ClauseCitation("Clause_56_b_1_B_InvestmentInterest", [
        IrsSourceIds.USC_s56__b_1_B,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2c_investment_interest__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2c_investment_interest__b03
      ]),
      ClauseCitation("Clause_56_e_MortgageInterest", [
        IrsSourceIds.USC_s56__b_1_B,
        IrsSourceIds.USC_s56__e,
        IrsSourceIds.USC_s56__e_1,
        IrsSourceIds.USC_s56__e_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__mortgage_interest__b01
      ]),
      ClauseCitation("Clause_56_a_7_FuelCreditIncome", [
        IrsSourceIds.USC_s56__a_7
      ]),
      ClauseCitation("Clause_57_a_2_A_DrillingPreference", [
        IrsSourceIds.USC_s57__a_2_A,
        IrsSourceIds.USC_s57__a_2_C,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2t_intangible_drilling_costs_idcs__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2t_intangible_drilling_costs_idcs__b02
      ]),
      ClauseCitation("Clause_57_a_2_D_BothPreferences", [
        IrsSourceIds.USC_s57__a_2_D
      ]),
      ClauseCitation("Clause_55_b_1_D_AdjustedIncome", [
        IrsSourceIds.USC_s55__b_1_D,
        IrsSourceIds.USC_s56__a,
        IrsSourceIds.USC_s56__a_4,
        IrsSourceIds.USC_s57__a,
        IrsSourceIds.USC_s57__a_5_A,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_57_a_2_E_DrillingPreferenceOfProducer", [
        IrsSourceIds.USC_s57__a_2_E,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2t_intangible_drilling_costs_idcs__b03
      ]),
      ClauseCitation("Clause_860E_a_4_C_AtnoldBase", [
        IrsSourceIds.USC_s860e__a_4,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2f_alternative_tax_net_operating_loss__b01
      ]),
      ClauseCitation("Clause_56_d_1_A_AlternativeTaxNol", [
        IrsSourceIds.USC_s56__d_1,
        IrsSourceIds.USC_s56__d_1_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2f_alternative_tax_net_operating_loss__b02,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2f_alternative_tax_net_operating_loss__b03
      ]),
      ClauseCitation("Clause_55_b_1_D_Amti", [
        IrsSourceIds.USC_s55__b_1_D
      ]),
      ClauseCitation("Clause_55_d_4_A_Applies", [
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.USC_s59__j
      ]),
      ClauseCitation("Clause_55_d_4_B_i_ExemptionsIndexed", [
        IrsSourceIds.USC_s55__d_4_B_i,
        IrsSourceIds.USC_s55__d_4_B_ii,
        IrsSourceIds.USC_s55__d_4_B_iii,
        IrsSourceIds.USC_s55__d_4_B_iv
      ]),
      ClauseCitation("Clause_55_d_4_A_ii_PhaseoutAmendmentApplies", [
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.USC_s55__d_4_B_i
      ]),
      ClauseCitation("Clause_55_d_1_A_JointExemption", [
        IrsSourceIds.USC_s55__d_1,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_55_d_1_B_UnmarriedExemption", [
        IrsSourceIds.USC_s55__d_1,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_55_d_1_ExemptionAmount", [
        IrsSourceIds.USC_s55__d,
        IrsSourceIds.USC_s55__d_1
      ]),
      ClauseCitation("Clause_55_d_2_A_JointThreshold", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_55_d_2_PhaseoutThreshold", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A
      ]),
      ClauseCitation("Clause_55_d_2_PhaseoutRate", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A
      ]),
      ClauseCitation("Clause_55_d_2_SeparateIncreaseRate", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A
      ]),
      ClauseCitation("Clause_55_d_2_ReducedExemption", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b02
      ]),
      ClauseCitation("Clause_55_d_2_SeparateNoExemptionFrom", [
        IrsSourceIds.USC_s55__d_2
      ]),
      ClauseCitation("Clause_55_d_2_SeparateIncrease", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
      ]),
      ClauseCitation("Clause_860E_a_4_B_Line4", [
        IrsSourceIds.USC_s860e__a_4,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__special_rule_for_holders_of_a_residual_interest_in_a__b01
      ]),
      ClauseCitation("Clause_55_b_1_B_TaxableExcess", [
        IrsSourceIds.USC_s55__b_1_B,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_55_b_1_A_RateStep", [
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.USC_s55__b_1_C,
        IrsSourceIds.USC_s55__d_3,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__what_s_new__b01
      ]),
      ClauseCitation("Clause_55_b_1_A_TaxAtRates", [
        IrsSourceIds.USC_s55__b,
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_1_h_2_GainAfterElection", [
        IrsSourceIds.USC_s1__h_2,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b02
      ]),
      ClauseCitation("Clause_1_h_11_D_DividendsAfterElection", [
        IrsSourceIds.USC_s1__h_11_D,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b02
      ]),
      ClauseCitation("Clause_1_h_11_A_NetCapitalGain", [
        IrsSourceIds.USC_s1__h_11_A
      ]),
      ClauseCitation("Clause_1_h_3_AdjustedNetCapitalGain", [
        IrsSourceIds.USC_s1__h_3,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03
      ]),
      ClauseCitation("Clause_1_j_5_B_i_MaximumZeroRateAmount", [
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b02
      ]),
      ClauseCitation("Clause_1_j_5_B_ii_Maximum15PercentAmount", [
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03
      ]),
      ClauseCitation("Clause_1_h_1_A_Below25PercentAmount", [
        IrsSourceIds.USC_s1__h_1_A,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03
      ]),
      ClauseCitation("Clause_1_h_1_A_OrdinaryAmount", [
        IrsSourceIds.USC_s1__h_1_A
      ]),
      ClauseCitation("Clause_1_h_1_B_ZeroRateExcess", [
        IrsSourceIds.USC_s1__h_1_B,
        IrsSourceIds.USC_s1__j_5_A,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b03
      ]),
      ClauseCitation("Clause_1_h_1_C_FifteenRateExcess", [
        IrsSourceIds.USC_s1__h_1_C,
        IrsSourceIds.USC_s1__j_5_A,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b04
      ]),
      ClauseCitation("Clause_55_b_3_Parts", [
        IrsSourceIds.USC_s55__b_3,
        IrsSourceIds.USC_s55__b_3_A,
        IrsSourceIds.USC_s55__b_3_B,
        IrsSourceIds.USC_s55__b_3_C,
        IrsSourceIds.USC_s55__b_3_D,
        IrsSourceIds.USC_s55__b_3_E,
        IrsSourceIds.USC_s55__b_3_cont
      ]),
      ClauseCitation("Clause_55_b_3_LimitForGain", [
        IrsSourceIds.USC_s55__b_3,
        IrsSourceIds.USC_s55__b_3_A,
        IrsSourceIds.USC_s55__b_3_B,
        IrsSourceIds.USC_s55__b_3_C,
        IrsSourceIds.USC_s55__b_3_D,
        IrsSourceIds.USC_s55__b_3_E
      ]),
      ClauseCitation("Clause_55_b_3_TaxBeforeCredit", [
        IrsSourceIds.USC_s55__b_3,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_iii__b05
      ]),
      ClauseCitation("Clause_55_c_1_TaxBeforeForeignCredit", [
        IrsSourceIds.USC_s55__c,
        IrsSourceIds.USC_s26__b,
        IrsSourceIds.USC_s26__b_1,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_10__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_10__b02
      ]),
      ClauseCitation("Clause_55_c_1_RegularTax", [
        IrsSourceIds.USC_s55__c,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_59_a_1_AmtForeignTaxCredit", [
        IrsSourceIds.USC_s59__a_1,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_8_alternative_minimum_tax_foreign_tax__b02
      ]),
      ClauseCitation("Clause_55_b_1_A_TentativeMinimumTax", [
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.USC_s26__c
      ]),
      ClauseCitation("Clause_Form6251_CompletesPartIII", [
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_Form6251_Line9Box", [
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_8_alternative_minimum_tax_foreign_tax__b01,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_55_a_MinimumTax", [
        IrsSourceIds.USC_s55__a
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_055_AMT",
      coveredSections := [IrsSourceIds.SEC_USC_s55, IrsSourceIds.SEC_USC_s56, IrsSourceIds.SEC_USC_s57],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_B, "Clause (iv) only. Not covered: the other adjustments (a different AMT gain on line 2k, for example) also change the net investment income behind line 2c. The engine has no fact for it and leaves it out too."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__b_2, "A corporation's tentative minimum tax. Form 6251 is for individuals."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_A, "The module does not refigure depreciation. The taxpayer states the difference on line 2l, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_B, "Says which property has no depreciation adjustment. It shapes the amount the taxpayer states on line 2l."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_C, "Transition rules for property of 1986 and 1987. They shape the amount the taxpayer states on line 2l."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_D, "A normalization rule for public utility property, which no individual return holds."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_2, "The module does not refigure mining costs. The taxpayer states the difference on line 2q, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_3, "The module does not refigure long-term contracts. The taxpayer states the difference on line 2p, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_5, "The module does not refigure pollution control facilities. The taxpayer states the difference on line 3, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_6, "The module does not refigure basis. The taxpayer states the difference in gain on line 2k, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_E, "Turns off section 68, which has no effect on a 2025 return: the present section 68 begins in 2026."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_A, "The module does not refigure circulation and research costs. The taxpayer states the differences on lines 2o and 2r, and the engine takes the same stated amounts."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_B, "A loss on property with capitalized costs. It shapes the amounts the taxpayer states on lines 2o and 2r."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_C, "The exception for material participation. It shapes the amount the taxpayer states on line 2r."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_3, "The spread of an incentive stock option is an input here. The module IRC_083_422_EquityComp covers how it is figured."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__c, "This subsection is repealed."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_1_B, "How the loss of an earlier year was figured. The taxpayer states the carryover from that year's records, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_2, "How the loss of an earlier year was figured. The taxpayer states the carryover from that year's records, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__e_3, "Debt from before July 1, 1982 is also qualified. It shapes the interest that the taxpayer states as not qualified."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_1, "The module does not refigure depletion. The taxpayer states the difference on line 2d, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_2_B, "Defines the excess drilling costs, which the taxpayer states for each kind of well, as the engine also takes them."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_3, "This paragraph is repealed."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_4, "This paragraph is repealed."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_B, "The fund reports this interest in Form 1099-DIV box 13, and the module takes the box."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_i, "Which bonds count. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_ii, "Which bonds do not count. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_iii, "Which housing bonds do not count. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_cont, "A rule for refunding bonds. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_iv, "A rule for refunding bonds. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_v, "A rule for bonds of August 1986. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_5_C_vi, "A rule for bonds of 2009 and 2010. The payer applies it in Form 1099-INT box 9 and Form 1099-DIV box 13."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_6, "Property placed in service before 1987. The taxpayer states the amount on line 3, and the engine takes the same stated amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__a_7, "The module does not cover line 2h, and the sweep fails a return that prints it. The engine claims no section 1202 exclusion, so it has no such item; IRC_1202_QSBS covers the 7 percent rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s57__b, "How the drilling costs would be recovered. It shapes the excess costs that the taxpayer states.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // The IRS prints the income at which the exemption ends (Exemption Worksheet, note). The
  // exemption is 0 from that amount on. For a separate return it is also the minimum amount that
  // the last sentence of § 55(d)(2) starts from.
  lemma Theorem_ExemptionEndsWhereTheIrsPrintsIt(amti: Dollars)
    ensures amti >= PRINTED_NO_EXEMPTION_NOT_MARRIED.value ==> Clause_55_d_2_ReducedExemption(Single, amti) == 0
    ensures amti >= PRINTED_NO_EXEMPTION_NOT_MARRIED.value ==> Clause_55_d_2_ReducedExemption(HOH, amti) == 0
    ensures amti >= PRINTED_NO_EXEMPTION_JOINT.value ==> Clause_55_d_2_ReducedExemption(MFJ, amti) == 0
    ensures Clause_55_d_2_SeparateNoExemptionFrom() == PRINTED_NO_EXEMPTION_SEPARATE.value
    ensures amti >= PRINTED_NO_EXEMPTION_SEPARATE.value ==> Clause_55_d_2_ReducedExemption(MFS, amti) == 0
  {}

  // Line 4 instructions: "if the amount on line 4 is $920,350, enter $925,350 instead", and from
  // $1,174,350 the increase is the whole exemption.
  lemma Theorem_SeparateReturnExample(amti: Dollars)
    ensures EXAMPLE_LINE_4.value + Clause_55_d_2_SeparateIncrease(MFS, EXAMPLE_LINE_4.value) == EXAMPLE_LINE_4_AFTER.value
    ensures amti >= PRINTED_FULL_INCREASE_FROM.value ==>
              Clause_55_d_2_SeparateIncrease(MFS, amti) == PRINTED_EXEMPTION_SEPARATE.value
  {}

  // Halving the joint amounts gives the amounts that the IRS prints.
  lemma Theorem_HalvesMatchThePrintedAmounts()
    ensures Clause_55_d_1_ExemptionAmount(MFS, TAX_YEAR) == PRINTED_EXEMPTION_SEPARATE.value
    ensures Clause_55_d_2_PhaseoutThreshold(Single, TAX_YEAR) == PRINTED_THRESHOLD_NOT_MARRIED.value
    ensures Clause_55_d_2_PhaseoutThreshold(MFS, TAX_YEAR) == PRINTED_THRESHOLD_NOT_MARRIED.value
    ensures Clause_55_b_1_A_RateStep(MFS, TAX_YEAR) == PRINTED_RATE_STEP_SEPARATE.value
  {}

  // § 55(d)(3)(C) and (d)(4)(B)(iii): each published amount is an increase of the statute's amount
  // and a multiple of $100.
  lemma Theorem_PublishedAmountsFollowInflationRules()
    ensures RATE_STEP_2025.value > RATE_STEP_b1A.value && RATE_STEP_2025.value % ROUNDING_d3C.value == 0
    ensures EXEMPTION_JOINT_2025.value > EXEMPTION_JOINT_d4A.value && EXEMPTION_JOINT_2025.value % ROUNDING_d4B.value == 0
    ensures EXEMPTION_NOT_MARRIED_2025.value > EXEMPTION_NOT_MARRIED_d4A.value && EXEMPTION_NOT_MARRIED_2025.value % ROUNDING_d4B.value == 0
    ensures THRESHOLD_JOINT_2025.value > THRESHOLD_JOINT_d4A.value && THRESHOLD_JOINT_2025.value % ROUNDING_d4B.value == 0
  {}

  // Lines 7, 18 and 39: "multiply line 6 by 28% (0.28) and subtract $4,782 ($2,391 if married
  // filing separately)" is the statute's two-step tax.
  lemma Theorem_FormShortcutIsTheStatute(status: FilingStatus, amount: Dollars)
    requires amount > Clause_55_b_1_A_RateStep(status, TAX_YEAR)
    ensures Clause_55_b_1_A_TaxAtRates(status, amount)
         == RoundRatio(HIGH_RATE_b1Aii.value * amount, PERCENT)
            - (if status == MFS then PRINTED_SUBTRACTION_SEPARATE.value else PRINTED_SUBTRACTION.value)
  {}

  // § 55(b)(3): each dollar of the taxable excess is taxed once.
  lemma Theorem_PartsAddUpToTheTaxableExcess(f: Facts, taxableExcess: Dollars, room: GainRoom)
    requires taxableExcess >= 0
    ensures var p := Clause_55_b_3_Parts(f, taxableExcess, room);
            p.ordinary + p.atZero + p.at15 + p.at20 + p.at25 == taxableExcess
            && p.ordinary >= 0 && p.atZero >= 0 && p.at15 >= 0 && p.at20 >= 0 && p.at25 >= 0
  {}

  // With no net capital gain the limit is the 26/28 percent tax, so it changes nothing.
  lemma Theorem_NoGainNoChange(f: Facts, taxableExcess: Dollars)
    requires taxableExcess >= 0
    requires Clause_1_h_11_A_NetCapitalGain(f) == 0
    ensures Clause_55_b_3_LimitForGain(f, taxableExcess) == Clause_55_b_1_A_TaxAtRates(f.filingStatus, taxableExcess)
  {
    var p := Clause_55_b_3_Parts(f, taxableExcess, ACTIVE_GAIN_ROOM_RULE.chosen);
    assert p.ordinary == taxableExcess;
    assert p.at15 == 0 && p.at20 == 0 && p.at25 == 0;
  }

  // 55B3-GAIN-OVER-TAXABLE-INCOME: the two readings agree while the adjusted net capital gain is
  // within taxable income.
  lemma Theorem_GainRoomReadingsAgreeWithinTaxableIncome(f: Facts, taxableExcess: Dollars)
    requires taxableExcess >= 0
    requires f.taxableIncome >= Clause_1_h_3_AdjustedNetCapitalGain(f)
    ensures Clause_55_b_3_Parts(f, taxableExcess, UpToTheMaximumAmount)
         == Clause_55_b_3_Parts(f, taxableExcess, UpToTaxableIncome)
  {}

  // The example of H. Rept. 108-696, for any amounts of its kind. There a joint return for 2003 has
  // taxable income of $35,000, adjusted net capital gain of $82,000, a taxable excess of $56,100
  // and a maximum amount of $56,800. "Under present law, $35,000 is taxed at five percent"; "Under
  // the provision ... $56,100 is taxed at five percent". (No text in the library prints these 2003
  // amounts, so they cannot be numbers here. sweep055.ts runs the example with them.)
  lemma Theorem_ConferenceReportExample(f: Facts, taxableExcess: Dollars)
    requires 0 <= f.taxableIncome <= taxableExcess
    requires taxableExcess <= Clause_1_h_3_AdjustedNetCapitalGain(f)
    requires taxableExcess <= Clause_1_j_5_B_i_MaximumZeroRateAmount(f.filingStatus)
    ensures Clause_55_b_3_Parts(f, taxableExcess, UpToTheMaximumAmount).atZero == taxableExcess
    ensures Clause_55_b_3_Parts(f, taxableExcess, UpToTaxableIncome).atZero == f.taxableIncome
    ensures Clause_55_b_3_LimitForGain(f, taxableExcess) == 0
  {}

  // § 56(d)(1)(A): the deduction never takes alternative minimum taxable income below zero.
  lemma Theorem_AtnoldWithinIncome(f: Facts)
    ensures 0 <= Clause_56_d_1_A_AlternativeTaxNol(f) <= Clause_860E_a_4_C_AtnoldBase(f)
  {
    var base := Clause_860E_a_4_C_AtnoldBase(f);
    RoundRatioNonNeg(ATNOLD_RATE_56d.value * base, PERCENT);
  }

  // 55-L8-LEFT-BLANK changes the tentative minimum tax and never the minimum tax itself.
  lemma Theorem_NoMinimumTaxWhereLine8IsBlank(f: Facts)
    requires Clause_55_b_3_TaxBeforeCredit(f) <= Clause_55_c_1_RegularTax(f)
    requires Clause_59_a_1_AmtForeignTaxCredit(f) >= 0
    ensures Clause_55_a_MinimumTax(f) == 0
  {}
}
