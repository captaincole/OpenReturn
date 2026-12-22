/*
 * IRC § 199A: the deduction for qualified business income (QBI), for tax year 2025.
 * Forms 8995 and 8995-A, with Schedules A, B, C and D of Form 8995-A.
 *
 * The module takes every trade or business of the taxpayer. It figures, in the order of
 * 26 CFR § 1.199A-1(d)(2):
 *   1. the QBI of each business (§ 199A(c)),
 *   2. the part of a specified service business that counts (§ 199A(d)(3)),
 *   3. the businesses the taxpayer aggregates (26 CFR § 1.199A-4),
 *   4. the losses and the carryforward, set against the businesses with income (§ 199A(c)(2)),
 *   5. the wage and property limit of each business, and its phase-in (§ 199A(b)(2) and (3)),
 *   6. the reduction of a cooperative's patron (§ 199A(b)(7)),
 *   7. REIT dividends and partnership income, the limit of subsection (a), and the deduction a
 *      cooperative passes through (§ 199A(g)(2)).
 *
 * Rounding: each step is a line of the form, in whole dollars. The two percentages (the phase-in
 * and the applicable percentage) stay exact fractions. The form's five decimal places hold them
 * exactly, because the ranges are $50,000 and $100,000.
 *
 * Not covered, and said again where it matters:
 *   - § 199A(c)(4)(A) to (C): the pay of an S corporation's owner, guaranteed payments and other
 *     payments to a partner. Forms W-2 and K-1 keep them out of the statement's QBI.
 *   - The basis of property that counts: the total is an input. A partner's excess § 743(b) amount
 *     (26 CFR § 1.199A-2(a)(3)(iv)) belongs in it, and neither the engine nor the module asks.
 *   - A partnership loss that § 469 holds back from publicly traded partnership income: the engine
 *     reports a gap there, and the input is the part that counts this year.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_199A_QBI {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsections (a) and (b): the rates.
  const INCOME_RATE_a2 := StatuteNumber(20, "an amount equal to 20 percent of the excess", IrsSourceIds.USC_s199a__a)
  const REIT_PTP_RATE_b1B := StatuteNumber(20, "20 percent of the aggregate amount of the qualified REIT dividends", IrsSourceIds.USC_s199a__b_1)
  const QBI_RATE_b2A := StatuteNumber(20, "20 percent of the taxpayer’s qualified business income", IrsSourceIds.USC_s199a__b_2)
  const WAGE_RATE_b2Bi := StatuteNumber(50, "50 percent of the W–2 wages", IrsSourceIds.USC_s199a__b_2)
  const WAGE_RATE_b2Bii := StatuteNumber(25, "the sum of 25 percent of the W–2 wages", IrsSourceIds.USC_s199a__b_2)
  // § 199A(b)(2)(B)(ii) prints "2.5 percent". A whole number cannot hold it, so the rate is the
  // fraction that the regulation prints for "two and one-half percent".
  const UBIA_RATE_TOP := StatuteNumber(250000, "Two and one-half percent of the $10,000,000 UBIA of qualified property is $250,000", IrsSourceIds.CFR_s1_199a_1__d_4_ii)
  const UBIA_RATE_BOTTOM := StatuteNumber(10000000, "Two and one-half percent of the $10,000,000 UBIA of qualified property is $250,000", IrsSourceIds.CFR_s1_199a_1__d_4_ii)
  const PATRON_QBI_RATE_b7A := StatuteNumber(9, "9 percent of so much of the qualified business income", IrsSourceIds.USC_s199a__b_7)
  const PATRON_WAGE_RATE_b7B := StatuteNumber(50, "50 percent of so much of the W–2 wages", IrsSourceIds.USC_s199a__b_7)

  // Subsection (e)(2): the threshold amount.
  const THRESHOLD_e2A := StatuteNumber(157500, "means $157,500", IrsSourceIds.USC_s199a__e_2)
  const JOINT_THRESHOLD_e2A := StatuteNumber(200, "200 percent of such amount in the case of a joint return", IrsSourceIds.USC_s199a__e_2)
  const LAST_YEAR_BEFORE_e2B := StatuteNumber(2018, "beginning after 2018", IrsSourceIds.USC_s199a__e_2)
  const THRESHOLD_2025 := StatuteNumber(197300, "is above $197,300", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01)
  const JOINT_THRESHOLD_2025 := StatuteNumber(394600, "($394,600 if married filing jointly)", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01)

  // Subsections (b)(3)(B) and (d)(3): the range above the threshold. The library's statute prints
  // the amounts of the 2025 Act. The regulation prints the amounts they replaced.
  const RANGE_FIRST_ENACTED := StatuteNumber(50000, "the threshold amount plus $50,000", IrsSourceIds.CFR_s1_199a_1__b_4)
  const JOINT_RANGE_FIRST_ENACTED := StatuteNumber(100000, "(or $100,000 in the case of a joint return)", IrsSourceIds.CFR_s1_199a_1__b_4)
  const RANGE_b3B := StatuteNumber(75000, "the threshold amount plus $75,000", IrsSourceIds.USC_s199a__b_3_B_i)
  const JOINT_RANGE_b3B := StatuteNumber(150000, "($150,000 in the case of a joint return)", IrsSourceIds.USC_s199a__b_3_B_i)
  const RANGE_d3A := StatuteNumber(75000, "the threshold amount plus $75,000", IrsSourceIds.USC_s199a__d_3_A)
  const JOINT_RANGE_d3A := StatuteNumber(150000, "($150,000 in the case of a joint return)", IrsSourceIds.USC_s199a__d_3_A)
  // One section of the Act wrote the wider range and subsection (i), and one effective date covers both
  // (199A-EFFDATE-2026-RANGE quotes it; no block of the library prints it). The $400 of subsection (i)
  // is indexed in years after 2026, so 2026 is the first year that has it, and the wider range too.
  const FIRST_YEAR_OF_2025_ACT := StatuteNumber(2026, "beginning after 2026, the $400 amount in paragraph (1)(B)", IrsSourceIds.USC_s199a__i_3)

  // 26 CFR § 1.199A-3(b)(1)(iv)(A): losses of older years never count.
  const FIRST_QUALIFIED_YEAR := StatuteNumber(2018, "taxable years ending before January 1, 2018", IrsSourceIds.CFR_s1_199a_3__b_1_iv_A)

  // Amounts that only the theorems at the end use: the regulations' own examples.
  const EXC1_QBI := StatuteNumber(100000, "The business's QBI is $100,000", IrsSourceIds.CFR_s1_199a_1__c_3_i)
  const EXC1_TAXABLE_INCOME := StatuteNumber(81000, "total taxable income for 2018 is $81,000", IrsSourceIds.CFR_s1_199a_1__c_3_i)
  const EXC1_DEDUCTION := StatuteNumber(16200, "section 199A deduction for 2018 is equal to $16,200", IrsSourceIds.CFR_s1_199a_1__c_3_i)
  const EXC2_GAIN := StatuteNumber(7000, "$7,000 in net capital gain for 2018", IrsSourceIds.CFR_s1_199a_1__c_3_ii)
  const EXC2_TAXABLE_INCOME := StatuteNumber(74000, "taxable income for 2018 is $74,000", IrsSourceIds.CFR_s1_199a_1__c_3_ii)
  const EXC2_DEDUCTION := StatuteNumber(13400, "section 199A deduction is equal to $13,400", IrsSourceIds.CFR_s1_199a_1__c_3_ii)
  const EXC3_TAXABLE_INCOME := StatuteNumber(270000, "total taxable income for 2018 is $270,000", IrsSourceIds.CFR_s1_199a_1__c_3_iii)
  const EXC3_DEDUCTION := StatuteNumber(20000, "section 199A deduction is equal to $20,000", IrsSourceIds.CFR_s1_199a_1__c_3_iii_p2)
  const EXC4_REIT_AND_PTP := StatuteNumber(1500, "qualified REIT dividends and qualified PTP income ($1,500", IrsSourceIds.CFR_s1_199a_1__c_3_iv)
  const EXC4_TAXABLE_INCOME := StatuteNumber(271500, "increasing taxable income to $271,500", IrsSourceIds.CFR_s1_199a_1__c_3_iv)
  const EXC4_DEDUCTION := StatuteNumber(20300, "section 199A deduction is equal to $20,300", IrsSourceIds.CFR_s1_199a_1__c_3_iv)
  const EX1_QBI := StatuteNumber(1000000, "generates $1,000,000 of QBI in 2018", IrsSourceIds.CFR_s1_199a_1__d_4_i)
  const EX1_TAXABLE_INCOME := StatuteNumber(980000, "total taxable income for 2018 is $980,000", IrsSourceIds.CFR_s1_199a_1__d_4_i)
  const EX2_QBI := StatuteNumber(4000000, "reports $4,000,000 of QBI for 2020", IrsSourceIds.CFR_s1_199a_1__d_4_ii)
  const EX2_TAXABLE_INCOME := StatuteNumber(3980000, "total taxable income for 2020 is $3,980,000", IrsSourceIds.CFR_s1_199a_1__d_4_ii)
  const EX3_QBI := StatuteNumber(900000, "E reports $900,000 of QBI from the LLC", IrsSourceIds.CFR_s1_199a_1__d_4_iii)
  const EX3_WAGES := StatuteNumber(300000, "share of the LLC's wages ($300,000)", IrsSourceIds.CFR_s1_199a_1__d_4_iii)
  const EX3_UBIA := StatuteNumber(30000, "share of UBIA of qualified property ($30,000)", IrsSourceIds.CFR_s1_199a_1__d_4_iii)
  const EX3_TAXABLE_INCOME := StatuteNumber(880000, "taxable income is $880,000", IrsSourceIds.CFR_s1_199a_1__d_4_iii)
  const EX3_DEDUCTION := StatuteNumber(150000, "section 199A deduction is $150,000 for 2018", IrsSourceIds.CFR_s1_199a_1__d_4_iii_p2)
  const EX4_QBI := StatuteNumber(3000000, "F reports $3,000,000 of QBI from Z", IrsSourceIds.CFR_s1_199a_1__d_4_iv)
  const EX4_WAGES := StatuteNumber(1000000, "share of Z's W-2 wages ($1,000,000) or $500,000", IrsSourceIds.CFR_s1_199a_1__d_4_iv)
  const EX4_UBIA := StatuteNumber(100000, "share of UBIA of qualified property ($100,000)", IrsSourceIds.CFR_s1_199a_1__d_4_iv)
  const EX4_PARTNERSHIP_LOSS := StatuteNumber(10000, "deductible qualified net loss from a PTP of ($10,000)", IrsSourceIds.CFR_s1_199a_1__d_4_iv)
  const EX4_TAXABLE_INCOME := StatuteNumber(1880000, "taxable income is $1,880,000", IrsSourceIds.CFR_s1_199a_1__d_4_iv)
  const EX4_DEDUCTION := StatuteNumber(376000, "section 199A deduction is $376,000 for 2018", IrsSourceIds.CFR_s1_199a_1__d_4_iv_p2)
  const EX5_TAXABLE_INCOME := StatuteNumber(375000, "taxable income for 2018 is $375,000", IrsSourceIds.CFR_s1_199a_1__d_4_v)
  const EX5_QBI := StatuteNumber(300000, "B's share of the M's QBI is $300,000", IrsSourceIds.CFR_s1_199a_1__d_4_v)
  const EX5_WAGES := StatuteNumber(40000, "W-2 wages from M in 2018 is $40,000", IrsSourceIds.CFR_s1_199a_1__d_4_v)
  const EX5_DEDUCTION := StatuteNumber(36000, "section 199A deduction is $36,000 for 2018", IrsSourceIds.CFR_s1_199a_1__d_4_v_p054)
  const EX6_QBI := StatuteNumber(120000, "40% =) $120,000", IrsSourceIds.CFR_s1_199a_1__d_4_vi_A)
  const EX6_WAGES := StatuteNumber(16000, "40% =) $16,000", IrsSourceIds.CFR_s1_199a_1__d_4_vi_A)
  const EX6_DEDUCTION := StatuteNumber(14400, "section 199A deduction is $14,400 for 2018", IrsSourceIds.CFR_s1_199a_1__d_4_vi_C)
  const EX7_INCOME := StatuteNumber(1000000, "QBI ($1,000,000 × 20 percent = $200,000)", IrsSourceIds.CFR_s1_199a_1__d_4_vii_B)
  const EX7_WAGES := StatuteNumber(500000, "Business X generates $1 million of QBI and pays $500,000 of W-2 wages", IrsSourceIds.CFR_s1_199a_1__d_4_vii_A)
  const EX7_SMALL_INCOME := StatuteNumber(2000, "Business Z generates $2,000 of QBI", IrsSourceIds.CFR_s1_199a_1__d_4_vii_A)
  const EX7_TAXABLE_INCOME := StatuteNumber(2722000, "taxable income is $2,722,000", IrsSourceIds.CFR_s1_199a_1__d_4_vii_A)
  const EX7_DEDUCTION := StatuteNumber(200400, "section 199A deduction for 2018 is $200,400", IrsSourceIds.CFR_s1_199a_1__d_4_vii_C)
  const EX8_DEDUCTION := StatuteNumber(400400, "section 199A deduction for 2018 is $400,400", IrsSourceIds.CFR_s1_199a_1__d_4_viii)
  const EX9_LOSS := StatuteNumber(600000, "a loss that results in ($600,000) of negative QBI", IrsSourceIds.CFR_s1_199a_1__d_4_ix_A)
  const EX9_TAXABLE_INCOME := StatuteNumber(2120000, "taxable income is $2,120,000", IrsSourceIds.CFR_s1_199a_1__d_4_ix_A)
  const EX9_ADJUSTED := StatuteNumber(700000, "adjusted QBI for each of Business X and Business Y is $700,000", IrsSourceIds.CFR_s1_199a_1__d_4_ix_A)
  const EX9_DEDUCTION := StatuteNumber(140000, "section 199A deduction for 2018 is $140,000", IrsSourceIds.CFR_s1_199a_1__d_4_ix_C)
  const EX10_DEDUCTION := StatuteNumber(280000, "section 199A deduction for 2018 is $280,000", IrsSourceIds.CFR_s1_199a_1__d_4_x)
  const EX11_LOSS := StatuteNumber(2150000, "a loss that results in ($2,150,000) of negative QBI", IrsSourceIds.CFR_s1_199a_1__d_4_xi_A)
  const EX11_CARRYFORWARD := StatuteNumber(150000, "the negative combined QBI of ($150,000) carries forward", IrsSourceIds.CFR_s1_199a_1__d_4_xi_A)
  const EX11_NEXT_INCOME_X := StatuteNumber(200000, "Business X generates $200,000 of net QBI", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_INCOME_Y := StatuteNumber(150000, "Business Y generates $150,000 of net QBI", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_LOSS_Z := StatuteNumber(120000, "a loss that results in ($120,000) of negative QBI", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_NET := StatuteNumber(80000, "F has overall net QBI of $80,000", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_ADJUSTED_X := StatuteNumber(45722, "the adjusted QBI in Business X is $45,722", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B_p2)
  const EX11_NEXT_ADJUSTED_Y := StatuteNumber(34278, "The adjusted QBI in Business Y is $34,278", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B_p2)
  const EX11_NEXT_WAGES_X := StatuteNumber(100000, "pays $100,000 of W-2 wages with respect to the business", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_TAXABLE_INCOME := StatuteNumber(960000, "taxable income is $960,000", IrsSourceIds.CFR_s1_199a_1__d_4_xi_B)
  const EX11_NEXT_DEDUCTION := StatuteNumber(9144, "section 199A deduction for 2019 is $9,144", IrsSourceIds.CFR_s1_199a_1__d_4_xi_D)
  const EX12_NEXT_QBI := StatuteNumber(230000, "F will have QBI of $230,000", IrsSourceIds.CFR_s1_199a_1__d_4_xii_B)
  const EX12_NEXT_WAGES := StatuteNumber(100500, "W-2 wages of $100,500 from the aggregated trade or business", IrsSourceIds.CFR_s1_199a_1__d_4_xii_B)
  const EX12_NEXT_TAXABLE_INCOME := StatuteNumber(960000, "taxable income is $960,000", IrsSourceIds.CFR_s1_199a_1__d_4_xii_B)
  const EX12_NEXT_DEDUCTION := StatuteNumber(16000, "section 199A deduction for 2019 is $16,000", IrsSourceIds.CFR_s1_199a_1__d_4_xii_C)
  // 26 CFR § 1.199A-3(b)(1)(iv)(D): losses that another section suspends.
  const LOSS_EX1_LOSS := StatuteNumber(100000, "share of loss from LLC is $100,000 of which $80,000 is negative QBI", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont)
  const LOSS_EX1_NEGATIVE_QBI := StatuteNumber(80000, "share of loss from LLC is $100,000 of which $80,000 is negative QBI", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont)
  const LOSS_EX1_ALLOWED := StatuteNumber(60000, "$60,000 of the allocable loss is allowed", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont)
  const LOSS_EX1_QBI := StatuteNumber(48000, "A will include $48,000 of the allowed loss in negative QBI", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont)
  const LOSS_EX2_TAXABLE_INCOME := StatuteNumber(177500, "taxable income for 2018 is $177,500", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont_p2)
  const LOSS_EX2_NEGATIVE_QBI := StatuteNumber(100000, "share of negative QBI is also $100,000", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont_p2)
  const LOSS_EX2_COUNTED := StatuteNumber(60000, "B will have $60,000 (60% of $100,000) of negative QBI", IrsSourceIds.CFR_s1_199a_3__b_1_iv_D_cont_p3)
  // 26 CFR § 1.199A-7(g): patrons.
  const PATRON_EX1_TAXABLE_INCOME := StatuteNumber(75000, "taxable income of $75,000 for 2021", IrsSourceIds.CFR_s1_199a_7__g_1_ii)
  const PATRON_EX1_QBI := StatuteNumber(50000, "grain trade or business for 2021 is $50,000", IrsSourceIds.CFR_s1_199a_7__g_1_ii)
  const PATRON_EX1_ALLOCABLE_QBI := StatuteNumber(10000, "received from C during 2021 is $10,000", IrsSourceIds.CFR_s1_199a_7__g_1_iii)
  const PATRON_EX1_ALLOCABLE_WAGES := StatuteNumber(25000, "(including $25,000 of W-2 wages)", IrsSourceIds.CFR_s1_199a_7__g_1_iii)
  const PATRON_EX1_COMBINED := StatuteNumber(9100, "the combined QBI amount is also $9,100", IrsSourceIds.CFR_s1_199a_7__g_1_iv)
  const PATRON_EX1_PASSED_THROUGH := StatuteNumber(1000, "P's deduction passed through from C of $1,000", IrsSourceIds.CFR_s1_199a_7__g_1_v)
  const PATRON_EX1_DEDUCTION := StatuteNumber(10100, "deduction under section 199A for 2021 is $10,100", IrsSourceIds.CFR_s1_199a_7__g_1_v)
  const PATRON_EX2_COMBINED := StatuteNumber(10000, "or $10,000", IrsSourceIds.CFR_s1_199a_7__g_2)
  const PATRON_EX3_TAXABLE_INCOME := StatuteNumber(90000, "P has taxable income of $90,000", IrsSourceIds.CFR_s1_199a_7__g_3_ii)
  const PATRON_EX3_QBI := StatuteNumber(45000, "grain trade or business is $45,000", IrsSourceIds.CFR_s1_199a_7__g_3_ii)
  const PATRON_EX3_ALLOCABLE_QBI := StatuteNumber(25000, "qualified payments received from C is $25,000", IrsSourceIds.CFR_s1_199a_7__g_3_iii)
  const PATRON_EX3_ALLOCABLE_WAGES := StatuteNumber(18000, "(including $18,000 of W-2 wages)", IrsSourceIds.CFR_s1_199a_7__g_3_iii)
  const PATRON_EX3_COMBINED := StatuteNumber(6750, "the combined QBI amount is $6,750", IrsSourceIds.CFR_s1_199a_7__g_3_iv)
  const PATRON_EX5_TAXABLE_INCOME := StatuteNumber(100000, "taxable income of $100,000 for 2021", IrsSourceIds.CFR_s1_199a_7__g_5_i)
  const PATRON_EX5_ALLOCABLE_QBI := StatuteNumber(5000, "received from C during 2021 is $5,000", IrsSourceIds.CFR_s1_199a_7__g_5_iii)
  const PATRON_EX5_ALLOCABLE_WAGES := StatuteNumber(5000, "(including $5,000 of W-2 wages)", IrsSourceIds.CFR_s1_199a_7__g_5_iii)
  const PATRON_EX5_COMBINED := StatuteNumber(9550, "the combined QBI amount is also $9,550", IrsSourceIds.CFR_s1_199a_7__g_5_iv)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // The library prints § 199A(b)(3)(B) and (d)(3) as Pub. L. 119-21, § 70105(a) amended them. Its
  // § 70105(c): "The amendments made by this section shall apply to taxable years beginning after
  // December 31, 2025."
  datatype RangeAmendment = WiderRangeAfter2025 | WiderRangeInEveryYear
  const ACTIVE_RANGE_RULE: RuleChoice<RangeAmendment> := RuleChoice(
    id             := "199A-EFFDATE-2026-RANGE",
    chosen         := WiderRangeAfter2025,
    rejected       := WiderRangeInEveryYear,
    chosenSource   := "Pub. L. 119-21, § 70105(c); 26 CFR § 1.199A-1(b)(4)",
    rejectedSource := IrsSourceIds.USC_s199a__b_3_B_i,
    reason         := "The library's statute already prints the range of $75,000 ($150,000 on a joint return). The Act applies it to taxable years beginning after December 31, 2025, so 2025 keeps $50,000 ($100,000), as the regulation and the 2025 Form 8995-A print."
  )

  // What a business with a loss does to the others.
  datatype LossNetting = LossOffsetsOtherBusinesses | EachBusinessAlone
  const ACTIVE_LOSS_NETTING_RULE: RuleChoice<LossNetting> := RuleChoice(
    id             := "199A-LOSS-NETTING",
    chosen         := LossOffsetsOtherBusinesses,
    rejected       := EachBusinessAlone,
    chosenSource   := "26 CFR § 1.199A-1(d)(2)(iii)(A)",
    rejectedSource := IrsSourceIds.USC_s199a__b_1,
    reason         := "§ 199A(b)(1)(A) adds the amount of each business, and a loss has a negative amount, taken after the wage limit. The regulation sets the losses against the QBI of the businesses with income, in proportion, before the wage limit. The Joint Committee's 2018 explanation (JCS-1-18, Examples 6 to 8) read the statute the first way; T.D. 9847 chose the second and gives its reason. The regulation is final, and the forms follow it."
  )

  // What a net loss from publicly traded partnerships does.
  datatype NegativeReitPtp = ZeroAndCarriedForward | ReducesTheCombinedAmount
  const ACTIVE_NEGATIVE_REIT_PTP_RULE: RuleChoice<NegativeReitPtp> := RuleChoice(
    id             := "199A-NEGATIVE-REIT-PTP",
    chosen         := ZeroAndCarriedForward,
    rejected       := ReducesTheCombinedAmount,
    chosenSource   := "26 CFR § 1.199A-1(d)(3)(iii)",
    rejectedSource := IrsSourceIds.USC_s199a__b_1,
    reason         := "§ 199A(b)(1)(B) adds 20 percent of the aggregate amount, which can be below zero, and the statute has no carryover for it. The regulation makes the component zero for the year and carries the loss to later REIT dividends and partnership income."
  )

  // Whether gains and dividends elected as investment income leave the net capital gain.
  datatype ElectedGain = ElectedGainStillCounts | ElectedGainLeaves
  const ACTIVE_NET_CAPITAL_GAIN_RULE: RuleChoice<ElectedGain> := RuleChoice(
    id             := "199A-NET-CAPITAL-GAIN-ELECTION",
    chosen         := ElectedGainStillCounts,
    rejected       := ElectedGainLeaves,
    chosenSource   := "26 CFR § 1.199A-1(b)(3)",
    rejectedSource := IrsSourceIds.USC_s199a__a,
    reason         := "§ 199A(a)(2)(B) takes the net capital gain as defined in § 1(h). § 1(h)(2) and (11)(D)(i) take out the amounts elected as investment income under § 163(d)(4)(B). The regulation defines the term as § 1222(11) gain plus qualified dividend income, and T.D. 9847 says that the elected amounts are still net capital gain for § 199A."
  )

  // Whether the reduction of a patron can make the amount of a business negative.
  datatype PatronFloor = ReductionInFull | NotBelowZero
  const ACTIVE_PATRON_FLOOR_RULE: RuleChoice<PatronFloor> := RuleChoice(
    id             := "199A-B7-PATRON-FLOOR",
    chosen         := ReductionInFull,
    rejected       := NotBelowZero,
    chosenSource   := IrsSourceIds.USC_s199a__b_7,
    rejectedSource := IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_15__b01,
    reason         := "§ 199A(b)(7) reduces the amount of the business and prints no floor, and (b)(1)(A) adds the amounts. Line 15 of Form 8995-A stops at zero for each business. The reduction is more than the amount when the QBI from the payments is more than the QBI of the whole business, or when other losses are netted. The Joint Committee puts a floor on the sum of the amounts, not on each one. No published source was found for a floor on each business."
  )

  // Whether a patron's wages count when the netting leaves the business no QBI.
  datatype PatronWagesAtZeroQbi = WagesOfTheBusiness | ZeroWithTheQbi
  const ACTIVE_PATRON_WAGES_RULE: RuleChoice<PatronWagesAtZeroQbi> := RuleChoice(
    id             := "199A-B7-WAGES-AT-ZERO-QBI",
    chosen         := WagesOfTheBusiness,
    rejected       := ZeroWithTheQbi,
    chosenSource   := IrsSourceIds.USC_s199a__b_7,
    rejectedSource := IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_4_2__b01,
    reason         := "§ 199A(b)(7)(B) takes 50 percent of the W-2 wages of the business that belong to the payments, with no condition. Line 4 of Schedule D (Form 8995-A) takes them from line 4 of Form 8995-A, which is zero when the QBI on line 2 is zero, so lines 4 to 6 are zero. The instructions for Schedule C give the reason: such wages are not allowed in computing the QBI limitations. The patron reduction is not one of those. The regulation, 26 CFR § 1.199A-1(e)(7), repeats the statute. No published source was found for the form's zero. With 199A-B7-PATRON-FLOOR the choice changes a deduction only when the QBI of the business is exactly zero before the netting, or when rounding makes its share zero."
  )

  // Whether the sum of the amounts of the businesses can be negative.
  datatype SumFloor = SumNotBelowZero | SumAsAdded
  const ACTIVE_SUM_FLOOR_RULE: RuleChoice<SumFloor> := RuleChoice(
    id             := "199A-B1A-SUM-FLOOR",
    chosen         := SumNotBelowZero,
    rejected       := SumAsAdded,
    chosenSource   := "JCS-1-18, note 166",
    rejectedSource := IrsSourceIds.USC_s199a__b_1,
    reason         := "§ 199A(b)(1)(A) prints no floor on the sum of the amounts, so a negative sum would reduce the REIT and partnership component. The Joint Committee says of the sum: this amount cannot be less than zero, and a technical correction may be necessary to reflect this intent."
  )

  // Whether a return can round the percentages that share out the losses.
  datatype ShareRounding = PercentagesMayBeRounded | ExactSharesOnly
  const ACTIVE_SHARE_ROUNDING_RULE: RuleChoice<ShareRounding> := RuleChoice(
    id             := "199A-SHARE-ROUNDING",
    chosen         := PercentagesMayBeRounded,
    rejected       := ExactSharesOnly,
    chosenSource   := IrsSourceIds.CFR_s1_199a_1__d_4_xi_B_p2,
    rejectedSource := IrsSourceIds.CFR_s1_199a_1__d_2_iii_A,
    reason         := "26 CFR § 1.199A-1(d)(2)(iii)(A) shares the losses in proportion to the QBI and names no rounding. Example 11 rounds the percentages to 57.14 and 42.86 and gets $45,722 and $34,278, $8 from the exact shares. So a return can use percentages rounded to two places or more, and must then use them exactly; or it can use the exact shares."
  )

  // What a loss allocable to the qualified payments does.
  datatype PatronLoss = NoReduction | ReductionBelowZero
  const ACTIVE_PATRON_LOSS_RULE: RuleChoice<PatronLoss> := RuleChoice(
    id             := "199A-B7-NEGATIVE-QBI",
    chosen         := NoReduction,
    rejected       := ReductionBelowZero,
    chosenSource   := "T.D. 9947, 86 Fed. Reg. 5544, comments on § 199A(b)(7)",
    rejectedSource := IrsSourceIds.USC_s199a__b_7,
    reason         := "§ 199A(b)(7) takes the lesser of two amounts. With a loss allocable to the payments, 9 percent of it is below zero, and a negative reduction would raise the deduction. T.D. 9947 decides that there is no reduction in that case, and gives an example."
  )

  function ConflictRecord_(
    id: string, kind: string, chosenLabel: string, rejectedLabel: string,
    chosenSource: string, rejectedSource: string, whenScope: string, reason: string
  ): RuleConflictRecord {
    RuleConflictRecord(id, "IRC_199A_QBI", kind, chosenLabel, rejectedLabel, chosenSource, rejectedSource, whenScope, reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecord_(ACTIVE_RANGE_RULE.id, "effective_date",
        "Range of $50,000 ($100,000 joint) for 2025", "Range of $75,000 ($150,000 joint)",
        ACTIVE_RANGE_RULE.chosenSource, ACTIVE_RANGE_RULE.rejectedSource,
        "taxable income above the threshold, in years through 2025", ACTIVE_RANGE_RULE.reason),
      ConflictRecord_(ACTIVE_LOSS_NETTING_RULE.id, "partial_conflict",
        "Losses reduce the other businesses' QBI before the wage limit", "A loss is a negative amount after the wage limit",
        ACTIVE_LOSS_NETTING_RULE.chosenSource, ACTIVE_LOSS_NETTING_RULE.rejectedSource,
        "a loss or a carryforward, another business with income, and income above the threshold", ACTIVE_LOSS_NETTING_RULE.reason),
      ConflictRecord_(ACTIVE_NEGATIVE_REIT_PTP_RULE.id, "partial_conflict",
        "Component of zero, and the loss carries forward", "20% of the loss reduces the combined amount",
        ACTIVE_NEGATIVE_REIT_PTP_RULE.chosenSource, ACTIVE_NEGATIVE_REIT_PTP_RULE.rejectedSource,
        "partnership losses larger than REIT dividends and partnership income", ACTIVE_NEGATIVE_REIT_PTP_RULE.reason),
      ConflictRecord_(ACTIVE_NET_CAPITAL_GAIN_RULE.id, "partial_conflict",
        "Elected gains and dividends stay in net capital gain", "Elected gains and dividends leave net capital gain",
        ACTIVE_NET_CAPITAL_GAIN_RULE.chosenSource, ACTIVE_NET_CAPITAL_GAIN_RULE.rejectedSource,
        "an election on Form 4952 line 4g, and the 20% income limit decides", ACTIVE_NET_CAPITAL_GAIN_RULE.reason),
      ConflictRecord_(ACTIVE_PATRON_FLOOR_RULE.id, "partial_conflict",
        "The patron reduction applies in full (statute)", "The amount of each business stops at zero (form)",
        ACTIVE_PATRON_FLOOR_RULE.chosenSource, ACTIVE_PATRON_FLOOR_RULE.rejectedSource,
        "a patron whose reduction is more than the amount of the business", ACTIVE_PATRON_FLOOR_RULE.reason),
      ConflictRecord_(ACTIVE_PATRON_WAGES_RULE.id, "partial_conflict",
        "The patron's wages count (statute)", "The wages are zero when the QBI is zero (form)",
        ACTIVE_PATRON_WAGES_RULE.chosenSource, ACTIVE_PATRON_WAGES_RULE.rejectedSource,
        "a patron's business with no QBI left after the losses are netted", ACTIVE_PATRON_WAGES_RULE.reason),
      ConflictRecord_(ACTIVE_SUM_FLOOR_RULE.id, "partial_conflict",
        "The sum of the businesses' amounts is not below zero", "A negative sum reduces the combined amount",
        ACTIVE_SUM_FLOOR_RULE.chosenSource, ACTIVE_SUM_FLOOR_RULE.rejectedSource,
        "a patron reduction larger than all the amounts, with REIT dividends or partnership income", ACTIVE_SUM_FLOOR_RULE.reason),
      ConflictRecord_(ACTIVE_SHARE_ROUNDING_RULE.id, "form_mechanics",
        "Percentages rounded to two places or more, or exact shares", "Exact shares only",
        ACTIVE_SHARE_ROUNDING_RULE.chosenSource, ACTIVE_SHARE_ROUNDING_RULE.rejectedSource,
        "losses netted against two or more businesses", ACTIVE_SHARE_ROUNDING_RULE.reason),
      ConflictRecord_(ACTIVE_PATRON_LOSS_RULE.id, "partial_conflict",
        "No reduction when the QBI from the payments is a loss", "A negative reduction raises the amount",
        ACTIVE_PATRON_LOSS_RULE.chosenSource, ACTIVE_PATRON_LOSS_RULE.rejectedSource,
        "a loss allocable to a cooperative's qualified payments", ACTIVE_PATRON_LOSS_RULE.reason)
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the completed return
  // ---------------------------------------------------------------------------

  // A share, such as the applicable percentage. The bottom is above 0.
  datatype Share = Share(top: int, bottom: int)

  // One trade or business, before any aggregation.
  datatype TradeOrBusiness = TradeOrBusiness(
    isSpecifiedService: bool,             // the owner's answer, or the K-1 statement (§ 199A(d)(2))
    aggregation: int,                     // 0: not aggregated; else the number of its aggregation (Schedule B)
    netQualifiedItems: Cents,             // the net of its qualified items: Schedule C line 31, Schedule F line 34,
                                          // Schedule E line 21, Form 4835 or the ordinary part of Form 4797. No sweep
                                          // checks these amounts: the modules of §§ 61, 280A and 1231 run in none. For a
                                          // K-1, the statement's QBI, a scenario fact.
    lossIncurred: Cents,                  // for a loss: the whole loss of the business (the K-1's, or the lines above)
    lossAllowed: Cents,                   // the part allowed this year. Checked: § 1366(d) of an S corporation (Form 7203,
                                          // IRC_1366_704d_PassThroughBasis), § 469 (Form 8582, IRC_469_PassiveLoss) and
                                          // § 461(l) (Form 461). Not checked: §§ 704(d) of a partner and 465.
    ownersSelfEmploymentDeduction: Dollars, // § 164(f) deduction of its owner, checked by IRC_1401_SelfEmployment
    selfEmploymentGrossIncome: Dollars,   // its gross income, when it is on its owner's Schedule SE. Nothing checks it
    ownersSelfEmploymentGrossIncome: Dollars, // the gross income of every business on that Schedule SE
    healthInsuranceDeduction: Cents,      // § 162(l) deduction of its plan. Nothing checks it
    retirementPlanDeduction: Cents,       // § 404 deduction for its owner's own plan (a stated fact)
    deductedTips: Cents,                  // its part of the tips that § 224 deducts. IRC_OBBBA_Schedule1A checks the total
    w2WagesPaid: Dollars,                 // stated, or on the K-1 statement
    wageExpenseCountsInQbi: bool,         // false when § 280E disallows the wages
    ubia: Dollars,                        // stated, or on the K-1 statement (§ 199A(b)(6))
    qbiFromQualifiedPayments: Dollars,    // patron: the QBI allocable to a cooperative's qualified payments, signed
    wagesForQualifiedPayments: Dollars,   // patron: the W-2 wages allocable to them
    cooperativeDeduction: Dollars         // the § 199A(g) deduction the cooperative passed through
  )

  // One earlier year of a suspended loss. A specified service business fixed its percentage in the
  // year of the loss (26 CFR § 1.199A-3(b)(1)(iv)(C)(2)), so `qualified` holds the part that counts.
  datatype LossYear = LossYear(year: int, loss: Cents, qualified: Cents)

  // A suspended loss, its years oldest first, and how much of it is allowed this year.
  datatype CarriedLoss = CarriedLoss(allowedNow: Cents, years: seq<LossYear>)

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    businesses: seq<TradeOrBusiness>,
    adjustedGrossIncome: Dollars,         // Form 1040 line 11a. Nothing checks it: IRC_062_Adjustments leaves it out
    standardOrItemizedDeduction: Dollars, // line 12e. IRC_063_StandardDeduction checks a standard deduction. Of an
                                          // itemized one, the modules of §§ 164, 170 and 213 check parts, none the total
    additionalDeductions: Dollars,        // line 13b, checked by IRC_OBBBA_Schedule1A
    netLongTermGain: Dollars,             // Schedule D line 15 (IRC_1211_1212_CapitalLossLimit), or line 7a without a
                                          // Schedule D, which nothing checks
    netGainOfTheYear: Dollars,            // Schedule D line 16, the same
    qualifiedDividends: Dollars,          // Form 1040 line 3a. Nothing checks it
    gainElectedAsInvestmentIncome: Dollars, // Form 4952 line 4g, a stated choice
    lossCarryforward: Cents,              // last year's net loss (§ 199A(c)(2)), a positive amount
    earlierLossesAllowedNow: seq<CarriedLoss>, // losses that another section suspended in an earlier year and allows now
    reitDividends: Cents,                 // Forms 1099-DIV box 5 and K-1 statements
    partnershipIncome: Cents,             // publicly traded partnerships, not a specified service: the part allowed this year
    serviceDescribedPartnershipIncome: Cents, // publicly traded partnerships in a specified service
    reitPtpCarryforward: Dollars          // last year's loss, a positive amount
  )

  predicate ValidBusiness(b: TradeOrBusiness) {
    && b.aggregation >= 0
    // 26 CFR § 1.199A-4(b)(1)(iv): a specified service business is never aggregated.
    && (b.isSpecifiedService ==> b.aggregation == 0)
    && 0 <= b.lossAllowed <= b.lossIncurred
    && 0 <= b.selfEmploymentGrossIncome <= b.ownersSelfEmploymentGrossIncome
    // With no gross income there is no proportion, and the regulation gives no other rule.
    && (b.ownersSelfEmploymentDeduction > 0 ==> b.ownersSelfEmploymentGrossIncome > 0)
    && b.w2WagesPaid >= 0
    && b.ubia >= 0
    && b.wagesForQualifiedPayments >= 0
    && b.cooperativeDeduction >= 0
  }

  predicate ValidCarriedLoss(carried: CarriedLoss) {
    && carried.allowedNow >= 0
    && (forall i :: 0 <= i < |carried.years| ==> 0 <= carried.years[i].qualified <= carried.years[i].loss)
    && (forall i, j :: 0 <= i < j < |carried.years| ==> carried.years[i].year < carried.years[j].year)
  }

  predicate ValidFacts(f: Facts) {
    && (forall i :: 0 <= i < |f.businesses| ==> ValidBusiness(f.businesses[i]))
    && f.qualifiedDividends >= 0
    && f.gainElectedAsInvestmentIncome >= 0
    && f.lossCarryforward >= 0
    && (forall i :: 0 <= i < |f.earlierLossesAllowedNow| ==> ValidCarriedLoss(f.earlierLossesAllowedNow[i]))
    && f.reitDividends >= 0
    && f.reitPtpCarryforward >= 0
  }

  // The lists hold one amount for each trade or business, or aggregation, that the form lists.
  datatype ReturnSnapshot = ReturnSnapshot(
    usesForm8995: bool,                   // true: Form 8995; false: Form 8995-A
    qbiOfEach: seq<Dollars>,              // Form 8995 line 1(c); Schedule C (Form 8995-A) column (a), else line 2
    adjustedQbiOfEach: seq<Dollars>,      // Form 8995-A line 2; empty on Form 8995
    componentOfEach: seq<Dollars>,        // Form 8995-A line 15; empty on Form 8995
    shares: Shares,                       // how the return shares out the losses it nets
    qbiComponent: Dollars,                // Form 8995 line 5, Form 8995-A line 16
    reitPtpComponent: Dollars,            // Form 8995 line 9, Form 8995-A line 31
    combinedAmount: Dollars,              // Form 8995 line 10, Form 8995-A line 32
    incomeLimit: Dollars,                 // Form 8995 line 14, Form 8995-A line 36
    deduction: Dollars,                   // Form 8995 line 15, Form 8995-A line 37
    cooperativeDeduction: Dollars,        // Form 8995-A line 38
    totalDeduction: Dollars,              // Form 1040 line 13a
    lossCarryforward: Dollars,            // Form 8995 line 16, Schedule C (Form 8995-A) line 6, positive
    reitPtpCarryforward: Dollars,         // Form 8995 line 17, Form 8995-A line 40, positive
    printed: seq<PrintedLine>             // every other amount that the forms print
  )

  // Exact shares, or percentages rounded to 1/scale: 10,000 for two places of a percentage.
  datatype Shares = ExactShares | RoundedShares(scale: int)

  datatype PrintedAmount = Blank | Amount(value: int)
  datatype PrintedLine = PrintedLine(place: string, line: FormLine, business: nat, amount: PrintedAmount)

  // ---------------------------------------------------------------------------
  // Arithmetic
  // ---------------------------------------------------------------------------

  lemma PositiveProduct(a: int, b: int)
    requires a > 0 && b > 0
    ensures a * b > 0
  {}

  // To the nearest dollar by size: a loss of $0.50 is a loss of $1.
  function RoundSigned(top: int, bottom: int): Dollars
    requires bottom > 0
  {
    if top < 0 then -RoundRatio(-top, bottom) else RoundRatio(top, bottom)
  }

  function PartOf(amount: Dollars, share: Share): Dollars
    requires share.bottom > 0
  {
    RoundSigned(amount * share.top, share.bottom)
  }

  function PercentOf(amount: Dollars, rate: StatuteNumber): Dollars {
    RoundSigned(amount * rate.value, PERCENT)
  }

  // ---------------------------------------------------------------------------
  // § 199A(e): taxable income, the threshold and the range
  // ---------------------------------------------------------------------------

  datatype IncomeLimits = IncomeLimits(threshold: Dollars, range: Dollars)

  // § 199A(e)(1): taxable income "without regard to section 68 and without regard to any
  // deduction allowable under this section". It can be below zero.
  function Clause_199A_e_1_TaxableIncome(f: Facts): Dollars {
    f.adjustedGrossIncome - f.standardOrItemizedDeduction - f.additionalDeductions
  }

  // § 199A(e)(2): $157,500, twice that on a joint return, "increased" for years beginning after
  // 2018. The IRS prints the result for TAX_YEAR, and the module holds no other year's.
  predicate HoldsThresholdOf(taxYear: int) {
    taxYear == TAX_YEAR || taxYear <= LAST_YEAR_BEFORE_e2B.value
  }

  function Clause_199A_e_2_Threshold(status: FilingStatus, taxYear: int): Dollars
    requires HoldsThresholdOf(taxYear)
  {
    if taxYear > LAST_YEAR_BEFORE_e2B.value then
      if status == MFJ then JOINT_THRESHOLD_2025.value else THRESHOLD_2025.value
    else if status == MFJ then PercentOf(THRESHOLD_e2A.value, JOINT_THRESHOLD_e2A)
    else THRESHOLD_e2A.value
  }

  function Clause_199A_WiderRangeApplies(taxYear: int): bool {
    match ACTIVE_RANGE_RULE.chosen
    case WiderRangeAfter2025 => taxYear >= FIRST_YEAR_OF_2025_ACT.value
    case WiderRangeInEveryYear => true
  }

  // § 199A(b)(3)(B)(ii)(II): the range in which the wage and property limit phases in.
  function Clause_199A_b_3_B_Range(status: FilingStatus, taxYear: int): Dollars
    ensures Clause_199A_b_3_B_Range(status, taxYear) > 0
  {
    if Clause_199A_WiderRangeApplies(taxYear) then
      if status == MFJ then JOINT_RANGE_b3B.value else RANGE_b3B.value
    else if status == MFJ then JOINT_RANGE_FIRST_ENACTED.value
    else RANGE_FIRST_ENACTED.value
  }

  // § 199A(d)(3)(B)(ii): the range in which a specified service business phases out.
  function Clause_199A_d_3_Range(status: FilingStatus, taxYear: int): Dollars
    ensures Clause_199A_d_3_Range(status, taxYear) > 0
  {
    if Clause_199A_WiderRangeApplies(taxYear) then
      if status == MFJ then JOINT_RANGE_d3A.value else RANGE_d3A.value
    else if status == MFJ then JOINT_RANGE_FIRST_ENACTED.value
    else RANGE_FIRST_ENACTED.value
  }

  // The taxpayer's income against the threshold: what every rule below reads.
  datatype IncomePosition = IncomePosition(
    income: Dollars,
    threshold: Dollars,
    limitRange: Dollars,
    serviceRange: Dollars
  )

  function PositionOf(status: FilingStatus, income: Dollars, taxYear: int): IncomePosition
    requires HoldsThresholdOf(taxYear)
    ensures PositionOf(status, income, taxYear).limitRange > 0
    ensures PositionOf(status, income, taxYear).serviceRange > 0
  {
    IncomePosition(
      income,
      Clause_199A_e_2_Threshold(status, taxYear),
      Clause_199A_b_3_B_Range(status, taxYear),
      Clause_199A_d_3_Range(status, taxYear)
    )
  }

  // ---------------------------------------------------------------------------
  // § 199A(c): the QBI of one business
  // ---------------------------------------------------------------------------

  // § 199A(c)(3)(A)(ii): an item counts to the extent "included or allowed in determining taxable
  // income". 26 CFR § 1.199A-3(b)(1)(iv)(B): of a loss allowed in part, the QBI part is the
  // allowed loss times the share of the whole loss that is QBI.
  function Clause_199A_c_3_A_ii_AllowedPart(b: TradeOrBusiness): Share
    ensures Clause_199A_c_3_A_ii_AllowedPart(b).bottom > 0
  {
    if b.netQualifiedItems < 0 && 0 <= b.lossAllowed < b.lossIncurred
    then Share(b.lossAllowed, b.lossIncurred)
    else Share(1, 1)
  }

  // 26 CFR § 1.199A-3(b)(1)(vi): the deductible part of self-employment tax belongs to each
  // business "on a proportionate basis to the gross income received from the trade or business".
  function Clause_199A_3_b_1_vi_SelfEmploymentPart(b: TradeOrBusiness): Share
    ensures Clause_199A_3_b_1_vi_SelfEmploymentPart(b).bottom > 0
  {
    if b.ownersSelfEmploymentGrossIncome > 0
    then Share(b.selfEmploymentGrossIncome, b.ownersSelfEmploymentGrossIncome)
    else Share(0, 1)
  }

  // § 199A(c)(1): "the net amount of qualified items of income, gain, deduction, and loss",
  // less the deductions of 26 CFR § 1.199A-3(b)(1)(vi) and the tips of § 199A(c)(4)(D). Of (c)(4)
  // only (D) is figured here; the payments of (A) to (C) never reach the net of the items.
  // The health insurance deduction of a shareholder comes off the QBI of the S corporation's K-1
  // too: the IRS says so in its questions and answers on § 199A (answer 39).
  // The amounts keep their cents, and the result is rounded once.
  function Clause_199A_c_1_QualifiedBusinessIncome(b: TradeOrBusiness): Dollars {
    var allowed := Clause_199A_c_3_A_ii_AllowedPart(b);
    var part := Clause_199A_3_b_1_vi_SelfEmploymentPart(b);
    var ownDeductions := b.healthInsuranceDeduction + b.retirementPlanDeduction + b.deductedTips;
    PositiveProduct(allowed.bottom, part.bottom);
    RoundSigned(
      b.netQualifiedItems * allowed.top * part.bottom
        - ownDeductions * allowed.bottom * part.bottom
        - b.ownersSelfEmploymentDeduction * PERCENT * part.top * allowed.bottom,
      PERCENT * (allowed.bottom * part.bottom)
    )
  }

  // § 199A(b)(4)(B): W-2 wages leave out an amount "not properly allocable to qualified business
  // income". 26 CFR § 1.199A-2(b)(4): they count when the wage expense counts in QBI.
  function Clause_199A_b_4_B_Wages(b: TradeOrBusiness): Dollars {
    if b.wageExpenseCountsInQbi then b.w2WagesPaid else 0
  }

  // ---------------------------------------------------------------------------
  // § 199A(d)(3): a specified service business
  // ---------------------------------------------------------------------------

  // § 199A(d)(1)(A): above the range it is not a qualified trade or business. At the top of the
  // range its percentage is zero, and the form still lists it.
  function Clause_199A_d_1_A_IsQualified(b: TradeOrBusiness, at: IncomePosition): bool {
    !b.isSpecifiedService || at.income <= at.threshold + at.serviceRange
  }

  // § 199A(d)(3)(B): "100 percent reduced (not below zero) by" the ratio of the income above the
  // threshold to the range.
  function Clause_199A_d_3_B_ApplicablePercentage(at: IncomePosition): Share
    requires at.serviceRange > 0
    ensures Clause_199A_d_3_B_ApplicablePercentage(at).bottom > 0
    ensures 0 <= Clause_199A_d_3_B_ApplicablePercentage(at).top <= Clause_199A_d_3_B_ApplicablePercentage(at).bottom
  {
    Share(Min(at.serviceRange, Pos(at.serviceRange - Pos(at.income - at.threshold))), at.serviceRange)
  }

  // One line of the form: a trade or business, or an aggregation.
  datatype Listed = Listed(
    qbi: Dollars,
    wages: Dollars,
    ubia: Dollars,
    qbiFromQualifiedPayments: Dollars,
    wagesForQualifiedPayments: Dollars
  )

  // § 199A(d)(3)(A)(ii): "only the applicable percentage" of the items, the wages and the property
  // counts "for purposes of applying this section". So the percentage comes before the losses are
  // netted and carried (26 CFR § 1.199A-1(d)(2)(i)), and a loss shrinks as income does.
  function Clause_199A_d_3_A_ii_CountedPart(b: TradeOrBusiness, at: IncomePosition): Listed
    requires at.serviceRange > 0
  {
    var share := if b.isSpecifiedService then Clause_199A_d_3_B_ApplicablePercentage(at) else Share(1, 1);
    Listed(
      PartOf(Clause_199A_c_1_QualifiedBusinessIncome(b), share),
      PartOf(Clause_199A_b_4_B_Wages(b), share),
      PartOf(b.ubia, share),
      PartOf(b.qbiFromQualifiedPayments, share),
      PartOf(b.wagesForQualifiedPayments, share)
    )
  }

  // ---------------------------------------------------------------------------
  // 26 CFR § 1.199A-4: aggregation
  // ---------------------------------------------------------------------------

  function InAggregation(all: seq<TradeOrBusiness>, number: int): seq<TradeOrBusiness> {
    if |all| == 0 then []
    else (if all[0].aggregation == number then [all[0]] else []) + InAggregation(all[1..], number)
  }

  function NotInAggregation(all: seq<TradeOrBusiness>, number: int): seq<TradeOrBusiness>
    ensures |NotInAggregation(all, number)| <= |all|
  {
    if |all| == 0 then []
    else (if all[0].aggregation != number then [all[0]] else []) + NotInAggregation(all[1..], number)
  }

  // § 1.199A-4(b)(2)(i): "QBI, W-2 wages, and UBIA of qualified property must be combined".
  function Clause_199A_4_b_2_Combined(members: seq<TradeOrBusiness>, at: IncomePosition): Listed
    requires at.serviceRange > 0
  {
    if |members| == 0 then Listed(0, 0, 0, 0, 0)
    else
      var first := Clause_199A_d_3_A_ii_CountedPart(members[0], at);
      var rest := Clause_199A_4_b_2_Combined(members[1..], at);
      Listed(
        first.qbi + rest.qbi,
        first.wages + rest.wages,
        first.ubia + rest.ubia,
        first.qbiFromQualifiedPayments + rest.qbiFromQualifiedPayments,
        first.wagesForQualifiedPayments + rest.wagesForQualifiedPayments
      )
  }

  // The lines of the form, in the order of the businesses. An aggregation takes the place of its
  // first member.
  function ListedBusinesses(all: seq<TradeOrBusiness>, at: IncomePosition): seq<Listed>
    requires at.serviceRange > 0
    decreases |all|
  {
    if |all| == 0 then []
    else if !Clause_199A_d_1_A_IsQualified(all[0], at) then ListedBusinesses(all[1..], at)
    else if all[0].aggregation == 0 then
      [Clause_199A_d_3_A_ii_CountedPart(all[0], at)] + ListedBusinesses(all[1..], at)
    else
      [Clause_199A_4_b_2_Combined(InAggregation(all, all[0].aggregation), at)]
        + ListedBusinesses(NotInAggregation(all[1..], all[0].aggregation), at)
  }

  // ---------------------------------------------------------------------------
  // § 199A(c)(2): losses and the carryforward
  // ---------------------------------------------------------------------------

  function QbiOfEach(listed: seq<Listed>): seq<Dollars>
    ensures |QbiOfEach(listed)| == |listed|
  {
    if |listed| == 0 then [] else [listed[0].qbi] + QbiOfEach(listed[1..])
  }

  function Incomes(amounts: seq<Dollars>): Dollars
    ensures Incomes(amounts) >= 0
  {
    if |amounts| == 0 then 0 else Pos(amounts[0]) + Incomes(amounts[1..])
  }

  function Losses(amounts: seq<Dollars>): Dollars
    ensures Losses(amounts) >= 0
  {
    if |amounts| == 0 then 0 else Pos(-amounts[0]) + Losses(amounts[1..])
  }

  // 26 CFR § 1.199A-3(b)(1)(iv)(A): a suspended loss is used "in order from the oldest to the most
  // recent on a first-in, first-out (FIFO) basis", and one from before 2018 is "not taken into account".
  function Clause_199A_3_b_1_iv_A_OldestFirst(allowed: Cents, years: seq<LossYear>): Cents
    decreases |years|
  {
    if |years| == 0 || allowed <= 0 then 0
    else
      var oldest := years[0];
      var used := Min(allowed, oldest.loss);
      var counts := oldest.year >= FIRST_QUALIFIED_YEAR.value && oldest.loss > 0;
      (if counts then RoundSigned(used * oldest.qualified, oldest.loss) else 0)
        + Clause_199A_3_b_1_iv_A_OldestFirst(allowed - used, years[1..])
  }

  function CarriedLossesCounted(all: seq<CarriedLoss>): Cents {
    if |all| == 0 then 0
    else Clause_199A_3_b_1_iv_A_OldestFirst(all[0].allowedNow, all[0].years) + CarriedLossesCounted(all[1..])
  }

  // § 199A(c)(2): last year's net loss "shall be treated as a loss from a qualified trade or
  // business in the succeeding taxable year". 26 CFR § 1.199A-3(b)(1)(iv)(A): a loss suspended in an
  // earlier year and allowed now is a loss from a separate trade or business too.
  function Clause_199A_c_2_EarlierLosses(f: Facts): Dollars {
    RoundSigned(f.lossCarryforward + CarriedLossesCounted(f.earlierLossesAllowedNow), PERCENT)
  }

  // 26 CFR § 1.199A-1(d)(2)(iii)(A): the losses set against the businesses with income.
  function Clause_199A_1_d_2_iii_LossesNetted(qbi: seq<Dollars>, earlierLosses: Dollars): Dollars {
    match ACTIVE_LOSS_NETTING_RULE.chosen
    case LossOffsetsOtherBusinesses => Min(Losses(qbi) + earlierLosses, Incomes(qbi))
    case EachBusinessAlone => 0
  }

  // § 199A(c)(2): the net loss of the year, which carries to the next year.
  function Clause_199A_c_2_CarryforwardOut(qbi: seq<Dollars>, earlierLosses: Dollars): Dollars {
    Pos(Losses(qbi) + earlierLosses - Incomes(qbi))
  }

  // 26 CFR § 1.199A-1(d)(2)(iii)(A): each business with income bears the losses "in proportion to
  // the relative amounts of net QBI". An exact share is a whole number of dollars less than $1 from
  // the exact fraction. Example 11 rounds the percentages first, so a return can do that too.
  function Clause_199A_1_d_2_iii_ShareConforms(
    qbi: Dollars, adjusted: Dollars, netted: Dollars, incomes: Dollars, shares: Shares
  ): bool {
    if qbi <= 0 then
      adjusted == (match ACTIVE_LOSS_NETTING_RULE.chosen
                   case LossOffsetsOtherBusinesses => 0
                   case EachBusinessAlone => qbi)
    else
      match shares
      case ExactShares =>
        && adjusted <= qbi
        && -incomes < (qbi - adjusted) * incomes - netted * qbi < incomes
      case RoundedShares(scale) =>
        && ACTIVE_SHARE_ROUNDING_RULE.chosen == PercentagesMayBeRounded
        && scale >= PERCENT * PERCENT
        && incomes > 0
        && qbi - adjusted == RoundRatio(netted * RoundRatio(qbi * scale, incomes), scale)
  }

  predicate SharesConform(
    qbi: seq<Dollars>, adjusted: seq<Dollars>, netted: Dollars, incomes: Dollars, shares: Shares
  ) {
    && |qbi| == |adjusted|
    && forall i :: 0 <= i < |qbi| ==>
      Clause_199A_1_d_2_iii_ShareConforms(qbi[i], adjusted[i], netted, incomes, shares)
  }

  // The shares add up to the losses netted.
  function Clause_199A_1_d_2_iii_AdjustedTotal(qbi: seq<Dollars>, netted: Dollars): Dollars {
    match ACTIVE_LOSS_NETTING_RULE.chosen
    case LossOffsetsOtherBusinesses => Incomes(qbi) - netted
    case EachBusinessAlone => Incomes(qbi) - Losses(qbi)
  }

  // ---------------------------------------------------------------------------
  // § 199A(b)(2), (3) and (7): the amount of one business
  // ---------------------------------------------------------------------------

  // § 199A(b)(2)(B): the greater of the two limits.
  function Clause_199A_b_2_B_Limit(wages: Dollars, ubia: Dollars): Dollars {
    Max(
      PercentOf(wages, WAGE_RATE_b2Bi),
      PercentOf(wages, WAGE_RATE_b2Bii) + PartOf(ubia, Share(UBIA_RATE_TOP.value, UBIA_RATE_BOTTOM.value))
    )
  }

  // § 199A(b)(3)(B)(ii) and (iii): the excess amount times the income above the threshold, over
  // the range.
  function Clause_199A_b_3_B_ii_Reduction(excess: Dollars, at: IncomePosition): Dollars
    requires at.limitRange > 0
  {
    PartOf(excess, Share(at.income - at.threshold, at.limitRange))
  }

  // § 199A(b)(2) with (3): 20 percent of the QBI, limited above the threshold.
  function Clause_199A_b_2_Amount(qbi: Dollars, limit: Dollars, at: IncomePosition): Dollars
    requires at.limitRange > 0
  {
    var twenty := PercentOf(qbi, QBI_RATE_b2A);
    if at.income <= at.threshold || twenty <= limit then twenty
    else if at.income <= at.threshold + at.limitRange then
      twenty - Clause_199A_b_3_B_ii_Reduction(twenty - limit, at)
    else limit
  }

  // § 199A(b)(7)(B): "so much of the W-2 wages with respect to such trade or business as are so
  // allocable". 26 CFR § 1.199A-1(d)(2)(iii)(A): the wages of a business with a loss "are not taken into
  // account". Schedule D lines 4, 5 and 6 and the amount of the business all take the wages from here.
  function Clause_199A_b_7_B_PatronWages(each: Listed, adjustedQbi: Dollars): Dollars {
    if each.qbi < 0 then 0
    else match ACTIVE_PATRON_WAGES_RULE.chosen
      case WagesOfTheBusiness => each.wagesForQualifiedPayments
      case ZeroWithTheQbi => if adjustedQbi <= 0 then 0 else each.wagesForQualifiedPayments
  }

  // § 199A(b)(7): "reduced by the lesser of" 9 percent of the QBI and 50 percent of the wages
  // allocable to the qualified payments.
  function Clause_199A_b_7_PatronReduction(qbiFromPayments: Dollars, wagesForPayments: Dollars): Dollars {
    var lesser := Min(PercentOf(qbiFromPayments, PATRON_QBI_RATE_b7A), PercentOf(wagesForPayments, PATRON_WAGE_RATE_b7B));
    match ACTIVE_PATRON_LOSS_RULE.chosen
    case NoReduction => Pos(lesser)
    case ReductionBelowZero => lesser
  }

  function Clause_199A_b_7_AmountAfterReduction(amount: Dollars, reduction: Dollars): Dollars {
    match ACTIVE_PATRON_FLOOR_RULE.chosen
    case ReductionInFull => amount - reduction
    case NotBelowZero => Pos(amount - reduction)
  }

  // The amount of one listed business. 26 CFR § 1.199A-1(d)(2)(iii)(A): the wages and the property
  // of a business with a loss "are not taken into account", so nothing reduces its amount either.
  function Clause_199A_b_1_A_Component(each: Listed, adjustedQbi: Dollars, at: IncomePosition): Dollars
    requires at.limitRange > 0
  {
    if each.qbi < 0 then Clause_199A_b_2_Amount(adjustedQbi, 0, at)
    else
      Clause_199A_b_7_AmountAfterReduction(
        Clause_199A_b_2_Amount(adjustedQbi, Clause_199A_b_2_B_Limit(each.wages, each.ubia), at),
        Clause_199A_b_7_PatronReduction(
          each.qbiFromQualifiedPayments, Clause_199A_b_7_B_PatronWages(each, adjustedQbi))
      )
  }

  function ComponentOfEach(listed: seq<Listed>, adjusted: seq<Dollars>, at: IncomePosition): seq<Dollars>
    requires at.limitRange > 0
    requires |listed| == |adjusted|
    ensures |ComponentOfEach(listed, adjusted, at)| == |listed|
    ensures forall i :: 0 <= i < |listed| ==>
      ComponentOfEach(listed, adjusted, at)[i] == Clause_199A_b_1_A_Component(listed[i], adjusted[i], at)
  {
    if |listed| == 0 then []
    else [Clause_199A_b_1_A_Component(listed[0], adjusted[0], at)] + ComponentOfEach(listed[1..], adjusted[1..], at)
  }

  // § 199A(b)(1)(A): the sum of the amounts of each business.
  function Clause_199A_b_1_A_Sum(components: seq<Dollars>, earlierLosses: Dollars): Dollars {
    var sum := match ACTIVE_LOSS_NETTING_RULE.chosen
               case LossOffsetsOtherBusinesses => SumSeq(components)
               case EachBusinessAlone => SumSeq(components) - PercentOf(earlierLosses, QBI_RATE_b2A);
    match ACTIVE_SUM_FLOOR_RULE.chosen
    case SumNotBelowZero => Pos(sum)
    case SumAsAdded => sum
  }

  // 26 CFR § 1.199A-1(c)(1) and (2)(i): at or below the threshold, 20 percent of the total QBI
  // amount, and zero when the total is a loss. Form 8995 figures it in one step.
  function Clause_199A_1_c_1_SimplifiedComponent(qbi: seq<Dollars>, earlierLosses: Dollars): Dollars {
    PercentOf(Pos(SumSeq(qbi) - earlierLosses), QBI_RATE_b2A)
  }

  // ---------------------------------------------------------------------------
  // § 199A(b)(1)(B): REIT dividends and publicly traded partnerships
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.199A-1(d)(3)(ii): "only the applicable percentage" of the partnership income of a
  // specified service business counts, and none above the range. Schedule A (Form 8995-A) Part II.
  function Clause_199A_1_d_3_ii_ServicePartnershipIncome(f: Facts, at: IncomePosition): Dollars
    requires at.serviceRange > 0
  {
    PartOf(RoundSigned(f.serviceDescribedPartnershipIncome, PERCENT), Clause_199A_d_3_B_ApplicablePercentage(at))
  }

  // The dividends and the partnership income of the year, less last year's loss.
  function Clause_199A_1_d_3_i_CombinedReitPtp(f: Facts, at: IncomePosition): Dollars
    requires at.serviceRange > 0
  {
    RoundSigned(f.reitDividends + f.partnershipIncome, PERCENT)
      + Clause_199A_1_d_3_ii_ServicePartnershipIncome(f, at)
      - f.reitPtpCarryforward
  }

  function Clause_199A_b_1_B_ReitPtpComponent(combined: Dollars): Dollars {
    match ACTIVE_NEGATIVE_REIT_PTP_RULE.chosen
    case ZeroAndCarriedForward => PercentOf(Pos(combined), REIT_PTP_RATE_b1B)
    case ReducesTheCombinedAmount => PercentOf(combined, REIT_PTP_RATE_b1B)
  }

  function Clause_199A_1_d_3_iii_ReitPtpCarryforward(combined: Dollars): Dollars {
    match ACTIVE_NEGATIVE_REIT_PTP_RULE.chosen
    case ZeroAndCarriedForward => Pos(-combined)
    case ReducesTheCombinedAmount => 0
  }

  // ---------------------------------------------------------------------------
  // § 199A(a) and (g)(2): the deduction
  // ---------------------------------------------------------------------------

  // § 1222(11): the net long-term gain over the net short-term loss.
  function Clause_1222_11_NetCapitalGain(f: Facts): Dollars {
    Pos(Min(f.netLongTermGain, f.netGainOfTheYear))
  }

  // 26 CFR § 1.199A-1(b)(3): that gain "plus any qualified dividend income".
  function Clause_199A_1_b_3_NetCapitalGain(f: Facts): Dollars {
    var gain := Clause_1222_11_NetCapitalGain(f) + f.qualifiedDividends;
    match ACTIVE_NET_CAPITAL_GAIN_RULE.chosen
    case ElectedGainStillCounts => gain
    case ElectedGainLeaves => Pos(gain - f.gainElectedAsInvestmentIncome)
  }

  // § 199A(a)(2): 20 percent of the excess, if any, of taxable income over net capital gain.
  function Clause_199A_a_2_IncomeLimit(f: Facts): Dollars {
    PercentOf(Pos(Clause_199A_e_1_TaxableIncome(f) - Clause_199A_1_b_3_NetCapitalGain(f)), INCOME_RATE_a2)
  }

  // § 199A(a): the lesser of the combined amount and the limit. A deduction is never negative.
  function Clause_199A_a_Deduction(combined: Dollars, limit: Dollars): Dollars {
    Pos(Min(combined, limit))
  }

  function CooperativeDeductions(all: seq<TradeOrBusiness>): Dollars {
    if |all| == 0 then 0 else all[0].cooperativeDeduction + CooperativeDeductions(all[1..])
  }

  // § 199A(g)(2)(A) and (B): the deduction a cooperative passes through, at most the taxable income
  // left "after taking into account any deduction allowed to the taxpayer under subsection (a)".
  function Clause_199A_g_2_CooperativeDeduction(f: Facts, deduction: Dollars): Dollars {
    Min(CooperativeDeductions(f.businesses), Pos(Clause_199A_e_1_TaxableIncome(f) - deduction))
  }

  // ---------------------------------------------------------------------------
  // Which form
  // ---------------------------------------------------------------------------

  predicate IsPatron(b: TradeOrBusiness) {
    b.qbiFromQualifiedPayments != 0 || b.cooperativeDeduction > 0
  }

  // Form 8995: "if your taxable income ... is at or below" the threshold "and you aren't a patron of
  // an agricultural or horticultural cooperative". Form 8995-A is right at any income.
  function Clause_Form8995_MayBeUsed(f: Facts, at: IncomePosition): bool {
    at.income <= at.threshold && forall i :: 0 <= i < |f.businesses| ==> !IsPatron(f.businesses[i])
  }

  // ---------------------------------------------------------------------------
  // The return obeys § 199A, and the check that proves it
  // ---------------------------------------------------------------------------

  function PositionOfReturn(f: Facts): IncomePosition
    ensures PositionOfReturn(f).limitRange > 0
    ensures PositionOfReturn(f).serviceRange > 0
  {
    PositionOf(f.filingStatus, Clause_199A_e_1_TaxableIncome(f), TAX_YEAR)
  }

  // ---------------------------------------------------------------------------
  // Every other amount the forms print
  // ---------------------------------------------------------------------------

  // What a printed line holds. One amount can stand on several lines; the sweep names them.
  datatype FormLine =
    // One amount for the return.
    | TotalQbi                  // Form 8995 line 2
    | EarlierLosses             // Form 8995 line 3, Schedule C line 2
    | QbiAfterLosses            // Form 8995 line 4
    | ReitPtpOfTheYear          // Form 8995 line 6, Form 8995-A line 28
    | ReitPtpCarriedIn          // Form 8995 line 7, Form 8995-A line 29
    | ReitPtpCombined           // Form 8995 line 8, Form 8995-A line 30
    | TaxableIncome             // Form 8995 line 11, Schedule A line 5
    | TaxableIncomeNotBelowZero // Form 8995-A line 33
    | NetCapitalGain            // Form 8995 line 12, Form 8995-A line 34
    | IncomeLessGain            // Form 8995 line 13, Form 8995-A line 35
    | SumOfComponents           // Form 8995-A line 16
    | BothDeductions            // Form 8995-A line 39
    | Threshold                 // Schedule A line 6
    | IncomeOverThreshold       // Schedule A line 7
    | PhaseInRange              // Schedule A line 8
    | PhaseInShare              // Schedule A line 9, in millionths
    | ApplicableShare           // Schedule A line 10, in millionths
    | TotalLosses               // Schedule C line 3
    | TotalIncomes              // Schedule C line 4
    | LossesNetted              // Schedule C line 5
    | OnPartIII(line: FormLine) // Form 8995-A lines 20 to 24: only when a business completes Part III
    // One amount for each listed business.
    | TwentyPercent             // Form 8995-A line 3
    | Wages                     // line 4
    | HalfOfWages               // line 5
    | QuarterOfWages            // line 6
    | Property                  // line 7
    | PartOfProperty            // line 8
    | WagesAndProperty          // line 9
    | GreaterLimit              // line 10
    | LesserAmount              // line 11
    | AmountPhasedIn            // lines 12 and 26
    | AmountBeforePatron        // line 13
    | PatronReduction           // line 14, Schedule D line 6
    | PartIIITwentyPercent      // line 17
    | PartIIILimit              // line 18
    | PartIIIExcess             // line 19
    | PartIIIReduction          // line 25
    | LossesOfOthers            // Schedule C column (b)
    | AdjustedQbi               // Schedule C column (c)
    | PatronQbi                 // Schedule D line 2
    | PatronQbiPart             // Schedule D line 3
    | PatronWages               // Schedule D line 4
    | PatronWagesPart           // Schedule D line 5
    // One amount for each specified service business.
    | ServiceQbi                // Schedule A line 2
    | ServiceWages              // Schedule A line 3
    | ServiceProperty           // Schedule A line 4
    | CountedQbi                // Schedule A line 11
    | CountedWages              // Schedule A line 12
    | CountedProperty           // Schedule A line 13

  function InMillionths(share: Share): int
    requires share.bottom > 0
  {
    RoundRatio(share.top * PERCENT * PERCENT * PERCENT, share.bottom)
  }

  function ServiceBusinesses(all: seq<TradeOrBusiness>): seq<TradeOrBusiness> {
    if |all| == 0 then []
    else (if all[0].isSpecifiedService then [all[0]] else []) + ServiceBusinesses(all[1..])
  }

  // Part III of Form 8995-A: income in the range, and line 10 less than line 3.
  predicate CompletesPartIII(each: Listed, adjusted: Dollars, at: IncomePosition) {
    && at.threshold < at.income <= at.threshold + at.limitRange
    && LimitOf(each, adjusted) < PercentOf(adjusted, QBI_RATE_b2A)
  }

  // The instructions for lines 4 and 7: the wages and the property are zero when line 2 is zero.
  function LimitOf(each: Listed, adjusted: Dollars): Dollars {
    if adjusted <= 0 then 0 else Clause_199A_b_2_B_Limit(each.wages, each.ubia)
  }

  // A line of one listed business, from its adjusted QBI on the return.
  function Clause_Form8995A_BusinessLine(each: Listed, adjusted: Dollars, at: IncomePosition, line: FormLine): int
    requires at.limitRange > 0
  {
    var wages := if adjusted <= 0 then 0 else each.wages;
    var property := if adjusted <= 0 then 0 else each.ubia;
    var patronWages := Clause_199A_b_7_B_PatronWages(each, adjusted);
    var twenty := PercentOf(adjusted, QBI_RATE_b2A);
    var limit := LimitOf(each, adjusted);
    var phased := CompletesPartIII(each, adjusted, at);
    var reduction := if phased then Clause_199A_b_3_B_ii_Reduction(twenty - limit, at) else 0;
    var ofProperty := PartOf(property, Share(UBIA_RATE_TOP.value, UBIA_RATE_BOTTOM.value));
    match line
    case TwentyPercent => twenty
    case Wages => wages
    case HalfOfWages => PercentOf(wages, WAGE_RATE_b2Bi)
    case QuarterOfWages => PercentOf(wages, WAGE_RATE_b2Bii)
    case Property => property
    case PartOfProperty => ofProperty
    case WagesAndProperty => PercentOf(wages, WAGE_RATE_b2Bii) + ofProperty
    case GreaterLimit => limit
    case LesserAmount => Min(twenty, limit)
    case AmountPhasedIn => if phased then twenty - reduction else 0
    case AmountBeforePatron => Clause_199A_b_2_Amount(adjusted, limit, at)
    case PatronReduction => Clause_199A_b_7_PatronReduction(each.qbiFromQualifiedPayments, patronWages)
    case PartIIITwentyPercent => if phased then twenty else 0
    case PartIIILimit => if phased then limit else 0
    case PartIIIExcess => if phased then twenty - limit else 0
    case PartIIIReduction => reduction
    case LossesOfOthers => if each.qbi > 0 then each.qbi - adjusted else 0
    case AdjustedQbi => adjusted
    case PatronQbi => each.qbiFromQualifiedPayments
    case PatronQbiPart => PercentOf(each.qbiFromQualifiedPayments, PATRON_QBI_RATE_b7A)
    case PatronWages => patronWages
    case PatronWagesPart => PercentOf(patronWages, PATRON_WAGE_RATE_b7B)
    case _ => 0
  }

  // Schedule A Part I: a specified service business before and after its percentage.
  function Clause_ScheduleA_Line(b: TradeOrBusiness, at: IncomePosition, line: FormLine): int
    requires at.serviceRange > 0
  {
    var counted := Clause_199A_d_3_A_ii_CountedPart(b, at);
    match line
    case ServiceQbi => Clause_199A_c_1_QualifiedBusinessIncome(b)
    case ServiceWages => Clause_199A_b_4_B_Wages(b)
    case ServiceProperty => b.ubia
    case CountedQbi => counted.qbi
    case CountedWages => counted.wages
    case CountedProperty => counted.ubia
    case _ => 0
  }

  // A line that has one amount for the return.
  function Clause_Form8995_ReturnLine(f: Facts, r: ReturnSnapshot, line: FormLine): int {
    var at := PositionOfReturn(f);
    var qbi := QbiOfEach(ListedBusinesses(f.businesses, at));
    var earlier := Clause_199A_c_2_EarlierLosses(f);
    var reitPtp := Clause_199A_1_d_3_i_CombinedReitPtp(f, at);
    var income := Clause_199A_e_1_TaxableIncome(f);
    var gain := Clause_199A_1_b_3_NetCapitalGain(f);
    match line
    case TotalQbi => SumSeq(qbi)
    case EarlierLosses => earlier
    case QbiAfterLosses => Pos(SumSeq(qbi) - earlier)
    case ReitPtpOfTheYear => reitPtp + f.reitPtpCarryforward
    case ReitPtpCarriedIn => f.reitPtpCarryforward
    case ReitPtpCombined => Pos(reitPtp)
    case TaxableIncome => income
    case TaxableIncomeNotBelowZero => Pos(income)
    case NetCapitalGain => gain
    case IncomeLessGain => Pos(income - gain)
    case SumOfComponents => r.qbiComponent
    case BothDeductions => r.deduction + r.cooperativeDeduction
    case Threshold => at.threshold
    case IncomeOverThreshold => income - at.threshold
    case PhaseInRange => at.limitRange
    case PhaseInShare => InMillionths(Share(income - at.threshold, at.limitRange))
    case ApplicableShare => InMillionths(Clause_199A_d_3_B_ApplicablePercentage(at))
    case TotalLosses => Losses(qbi) + earlier
    case TotalIncomes => Incomes(qbi)
    case LossesNetted => Clause_199A_1_d_2_iii_LossesNetted(qbi, earlier)
    case _ => 0
  }

  predicate AnyCompletesPartIII(f: Facts, r: ReturnSnapshot) {
    var at := PositionOfReturn(f);
    var listed := ListedBusinesses(f.businesses, at);
    exists i :: 0 <= i < |listed| && i < |r.adjustedQbiOfEach| && CompletesPartIII(listed[i], r.adjustedQbiOfEach[i], at)
  }

  function ExpectedOn(f: Facts, r: ReturnSnapshot, one: PrintedLine): int {
    var at := PositionOfReturn(f);
    var listed := ListedBusinesses(f.businesses, at);
    var service := ServiceBusinesses(f.businesses);
    match one.line
    case OnPartIII(inner) => if AnyCompletesPartIII(f, r) then Clause_Form8995_ReturnLine(f, r, inner) else 0
    case ServiceQbi | ServiceWages | ServiceProperty | CountedQbi | CountedWages | CountedProperty =>
      if one.business < |service| then Clause_ScheduleA_Line(service[one.business], at, one.line) else 0
    case TotalQbi | EarlierLosses | QbiAfterLosses | ReitPtpOfTheYear | ReitPtpCarriedIn | ReitPtpCombined
      | TaxableIncome | TaxableIncomeNotBelowZero | NetCapitalGain | IncomeLessGain | SumOfComponents
      | BothDeductions | Threshold | IncomeOverThreshold | PhaseInRange | PhaseInShare | ApplicableShare
      | TotalLosses | TotalIncomes | LossesNetted => Clause_Form8995_ReturnLine(f, r, one.line)
    case _ =>
      if one.business < |listed| && one.business < |r.adjustedQbiOfEach|
      then Clause_Form8995A_BusinessLine(listed[one.business], r.adjustedQbiOfEach[one.business], at, one.line)
      else 0
  }

  // Form 8995-A line 3: "If your taxable income is $197,300 or less ..., skip lines 4 through 12".
  predicate MayBeSkipped(f: Facts, line: FormLine) {
    var at := PositionOfReturn(f);
    at.income <= at.threshold
    && (line.Wages? || line.HalfOfWages? || line.QuarterOfWages? || line.Property? || line.PartOfProperty?
        || line.WagesAndProperty? || line.GreaterLimit? || line.LesserAmount?)
  }

  // A blank line is right when its amount is zero, or when the form says to skip it.
  predicate PrintedLineObeys(f: Facts, r: ReturnSnapshot, one: PrintedLine) {
    match one.amount
    case Amount(value) => value == ExpectedOn(f, r, one)
    case Blank => ExpectedOn(f, r, one) == 0 || MayBeSkipped(f, one.line)
  }

  function CheckPrinted(f: Facts, r: ReturnSnapshot, lines: seq<PrintedLine>): seq<ClauseViolation>
    ensures |CheckPrinted(f, r, lines)| == 0 ==> forall i :: 0 <= i < |lines| ==> PrintedLineObeys(f, r, lines[i])
  {
    if |lines| == 0 then []
    else
      (if PrintedLineObeys(f, r, lines[0]) then []
       else [ClauseViolation("IRC 199A", lines[0].place, "A printed line", ExpectedOn(f, r, lines[0]),
         match lines[0].amount case Amount(value) => value case Blank => 0)])
      + CheckPrinted(f, r, lines[1..])
  }

  // Parts I to III of Form 8995-A, with its schedules.
  predicate BusinessLinesObey(f: Facts, r: ReturnSnapshot) {
    var at := PositionOfReturn(f);
    var listed := ListedBusinesses(f.businesses, at);
    var qbi := QbiOfEach(listed);
    var earlierLosses := Clause_199A_c_2_EarlierLosses(f);
    var netted := Clause_199A_1_d_2_iii_LossesNetted(qbi, earlierLosses);
    && SharesConform(qbi, r.adjustedQbiOfEach, netted, Incomes(qbi), r.shares)
    && SumSeq(r.adjustedQbiOfEach) == Clause_199A_1_d_2_iii_AdjustedTotal(qbi, netted)
    && r.componentOfEach == ComponentOfEach(listed, r.adjustedQbiOfEach, at)
    && r.qbiComponent == Clause_199A_b_1_A_Sum(r.componentOfEach, earlierLosses)
  }

  predicate ReturnObeys_IRC_199A(f: Facts, r: ReturnSnapshot) {
    var at := PositionOfReturn(f);
    var qbi := QbiOfEach(ListedBusinesses(f.businesses, at));
    var earlierLosses := Clause_199A_c_2_EarlierLosses(f);
    var reitPtp := Clause_199A_1_d_3_i_CombinedReitPtp(f, at);
    && (r.usesForm8995 ==> Clause_Form8995_MayBeUsed(f, at))
    && r.qbiOfEach == qbi
    && (if r.usesForm8995
        then r.qbiComponent == Clause_199A_1_c_1_SimplifiedComponent(qbi, earlierLosses)
        else BusinessLinesObey(f, r))
    && r.lossCarryforward == Clause_199A_c_2_CarryforwardOut(qbi, earlierLosses)
    && r.reitPtpComponent == Clause_199A_b_1_B_ReitPtpComponent(reitPtp)
    && r.reitPtpCarryforward == Clause_199A_1_d_3_iii_ReitPtpCarryforward(reitPtp)
    && r.combinedAmount == r.qbiComponent + r.reitPtpComponent
    && r.incomeLimit == Clause_199A_a_2_IncomeLimit(f)
    && r.deduction == Clause_199A_a_Deduction(r.combinedAmount, r.incomeLimit)
    && r.cooperativeDeduction == Clause_199A_g_2_CooperativeDeduction(f, r.deduction)
    && r.totalDeduction == r.deduction + r.cooperativeDeduction
    && (forall i :: 0 <= i < |r.printed| ==> PrintedLineObeys(f, r, r.printed[i]))
  }

  function CheckAmount(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckAmount(clause, reason, expected, actual)| == 0 ==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC 199A", clause, reason, expected, actual)]
  }

  // One violation for each amount that differs, and one when the lists have different lengths.
  function CheckEach(clause: string, reason: string, expected: seq<Dollars>, actual: seq<Dollars>): seq<ClauseViolation>
    ensures |CheckEach(clause, reason, expected, actual)| == 0 ==> expected == actual
  {
    if |expected| == 0 || |actual| == 0 then
      CheckAmount(clause, "The form lists another number of businesses", |expected|, |actual|)
    else
      CheckAmount(clause, reason, expected[0], actual[0]) + CheckEach(clause, reason, expected[1..], actual[1..])
  }

  function CheckShares(
    qbi: seq<Dollars>, adjusted: seq<Dollars>, netted: Dollars, incomes: Dollars, shares: Shares
  ): seq<ClauseViolation>
    ensures |CheckShares(qbi, adjusted, netted, incomes, shares)| == 0 ==> SharesConform(qbi, adjusted, netted, incomes, shares)
  {
    if |qbi| == 0 || |adjusted| == 0 then
      CheckAmount("1.199A-1(d)(2)(iii)", "The form lists another number of businesses", |qbi|, |adjusted|)
    else
      (if Clause_199A_1_d_2_iii_ShareConforms(qbi[0], adjusted[0], netted, incomes, shares) then []
       else [ClauseViolation("IRC 199A", "1.199A-1(d)(2)(iii)", "Not this business's share of the losses",
         qbi[0] - (if qbi[0] > 0 && incomes > 0 then RoundRatio(netted * qbi[0], incomes) else qbi[0]), adjusted[0])])
      + CheckShares(qbi[1..], adjusted[1..], netted, incomes, shares)
  }

  function CheckBusinessLines(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |CheckBusinessLines(f, r)| == 0 ==> BusinessLinesObey(f, r)
  {
    var at := PositionOfReturn(f);
    var listed := ListedBusinesses(f.businesses, at);
    var qbi := QbiOfEach(listed);
    var earlierLosses := Clause_199A_c_2_EarlierLosses(f);
    var netted := Clause_199A_1_d_2_iii_LossesNetted(qbi, earlierLosses);
    CheckShares(qbi, r.adjustedQbiOfEach, netted, Incomes(qbi), r.shares)
    + CheckAmount("1.199A-1(d)(2)(iii)/total", "The adjusted QBI does not add up",
        Clause_199A_1_d_2_iii_AdjustedTotal(qbi, netted), SumSeq(r.adjustedQbiOfEach))
    + (if |listed| != |r.adjustedQbiOfEach| then []
       else CheckEach("199A(b)(2)", "The amount of a business",
         ComponentOfEach(listed, r.adjustedQbiOfEach, at), r.componentOfEach))
    + CheckAmount("199A(b)(1)(A)", "The sum of the amounts of the businesses",
        Clause_199A_b_1_A_Sum(r.componentOfEach, earlierLosses), r.qbiComponent)
  }

  function CheckFacts(f: Facts): seq<ClauseViolation>
    ensures |CheckFacts(f)| == 0 <==> ValidFacts(f)
  {
    if ValidFacts(f) then []
    else [ClauseViolation("IRC 199A", "facts", "An amount in the facts is below 0, or two facts do not fit together", 1, 0)]
  }

  function Check_IRC_199A(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_199A(f, r)| == 0 ==> ValidFacts(f) && ReturnObeys_IRC_199A(f, r)
  {
    var at := PositionOfReturn(f);
    var qbi := QbiOfEach(ListedBusinesses(f.businesses, at));
    var earlierLosses := Clause_199A_c_2_EarlierLosses(f);
    var reitPtp := Clause_199A_1_d_3_i_CombinedReitPtp(f, at);
    CheckFacts(f)
    + (if r.usesForm8995 && !Clause_Form8995_MayBeUsed(f, at)
     then [ClauseViolation("IRC 199A", "Form 8995", "The return needs Form 8995-A", 0, 1)] else [])
    + CheckEach("199A(c)(1)", "The QBI of a business", qbi, r.qbiOfEach)
    + (if r.usesForm8995
       then CheckAmount("1.199A-1(c)(1)", "20 percent of the total QBI amount",
         Clause_199A_1_c_1_SimplifiedComponent(qbi, earlierLosses), r.qbiComponent)
       else CheckBusinessLines(f, r))
    + CheckAmount("199A(c)(2)", "The loss carried to the next year",
        Clause_199A_c_2_CarryforwardOut(qbi, earlierLosses), r.lossCarryforward)
    + CheckAmount("199A(b)(1)(B)", "The REIT and partnership component",
        Clause_199A_b_1_B_ReitPtpComponent(reitPtp), r.reitPtpComponent)
    + CheckAmount("1.199A-1(d)(3)(iii)", "The REIT and partnership loss carried to the next year",
        Clause_199A_1_d_3_iii_ReitPtpCarryforward(reitPtp), r.reitPtpCarryforward)
    + CheckAmount("199A(b)(1)", "The combined amount", r.qbiComponent + r.reitPtpComponent, r.combinedAmount)
    + CheckAmount("199A(a)(2)", "The limit by taxable income", Clause_199A_a_2_IncomeLimit(f), r.incomeLimit)
    + CheckAmount("199A(a)", "The deduction", Clause_199A_a_Deduction(r.combinedAmount, r.incomeLimit), r.deduction)
    + CheckAmount("199A(g)(2)", "The deduction a cooperative passes through",
        Clause_199A_g_2_CooperativeDeduction(f, r.deduction), r.cooperativeDeduction)
    + CheckAmount("199A(a)/total", "The deduction on Form 1040", r.deduction + r.cooperativeDeduction, r.totalDeduction)
    + CheckPrinted(f, r, r.printed)
  }

  // ---------------------------------------------------------------------------
  // Where each clause comes from, and what the module leaves out
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_199A_e_1_TaxableIncome", [IrsSourceIds.USC_s199a__e_1, IrsSourceIds.CORPUS_irs_8995a_inst_2025__specific_instructions__b01]),
      ClauseCitation("Clause_199A_e_2_Threshold", [IrsSourceIds.USC_s199a__e_2, IrsSourceIds.CFR_s1_199a_1__b_12, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01]),
      ClauseCitation("Clause_199A_WiderRangeApplies", [IrsSourceIds.USC_s199a__b_3_B_i, IrsSourceIds.USC_s199a__i_3]),
      ClauseCitation("Clause_199A_b_3_B_Range", [IrsSourceIds.USC_s199a__b_3_B_i, IrsSourceIds.USC_s199a__b_3_B_ii, IrsSourceIds.CFR_s1_199a_1__b_4, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_199A_d_3_Range", [IrsSourceIds.USC_s199a__d_3_A, IrsSourceIds.USC_s199a__d_3_B, IrsSourceIds.CFR_s1_199a_1__b_2, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_199A_c_3_A_ii_AllowedPart", [IrsSourceIds.USC_s199a__c_3_A, IrsSourceIds.CFR_s1_199a_3__b_1_iv_B]),
      ClauseCitation("Clause_199A_3_b_1_vi_SelfEmploymentPart", [IrsSourceIds.CFR_s1_199a_3__b_1_vi]),
      ClauseCitation("Clause_199A_c_1_QualifiedBusinessIncome", [IrsSourceIds.USC_s199a__c_1, IrsSourceIds.USC_s199a__c_4, IrsSourceIds.CFR_s1_199a_3__b_1_vi]),
      ClauseCitation("Clause_199A_b_4_B_Wages", [IrsSourceIds.USC_s199a__b_4, IrsSourceIds.CFR_s1_199a_2__b_4]),
      ClauseCitation("Clause_199A_d_1_A_IsQualified", [IrsSourceIds.USC_s199a__d_1, IrsSourceIds.USC_s199a__d_3_A, IrsSourceIds.CFR_s1_199a_1__d_2_i]),
      ClauseCitation("Clause_199A_d_3_B_ApplicablePercentage", [IrsSourceIds.USC_s199a__d_3_B, IrsSourceIds.CFR_s1_199a_1__b_2, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_199A_d_3_A_ii_CountedPart", [IrsSourceIds.USC_s199a__d_3_A, IrsSourceIds.CFR_s1_199a_1__d_2_i, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_199A_4_b_2_Combined", [IrsSourceIds.CFR_s1_199a_4__b_2_i, IrsSourceIds.CFR_s1_199a_1__d_2_ii, IrsSourceIds.CORPUS_irs_8995a_schb_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_Form8995A_BusinessLine", [IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_8995a_schc_face_2025__face_page_1__b01, IrsSourceIds.CORPUS_irs_8995a_schd_face_2025__face_page_1__b01]),
      ClauseCitation("Clause_ScheduleA_Line", [IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_Form8995_ReturnLine", [IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01, IrsSourceIds.CORPUS_irs_8995a_schc_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_199A_3_b_1_iv_A_OldestFirst", [IrsSourceIds.CFR_s1_199a_3__b_1_iv_A]),
      ClauseCitation("Clause_199A_c_2_EarlierLosses", [IrsSourceIds.USC_s199a__c_2, IrsSourceIds.CFR_s1_199a_3__b_1_iv_A, IrsSourceIds.CFR_s1_199a_3__b_1_iv_C_2, IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_2__b01, IrsSourceIds.CORPUS_irs_8995a_inst_2025__determining_your_qbi_deduction__b19]),
      ClauseCitation("Clause_199A_1_d_2_iii_LossesNetted", [IrsSourceIds.CFR_s1_199a_1__d_2_iii_A, IrsSourceIds.CORPUS_irs_8995a_schc_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_199A_c_2_CarryforwardOut", [IrsSourceIds.USC_s199a__c_2, IrsSourceIds.CFR_s1_199a_1__d_2_iii_B, IrsSourceIds.CFR_s1_199a_1__c_2, IrsSourceIds.CORPUS_irs_8995a_schc_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_199A_1_d_2_iii_ShareConforms", [IrsSourceIds.CFR_s1_199a_1__d_2_iii_A, IrsSourceIds.CORPUS_irs_8995a_inst_2025__schedule_c_form_8995_a_loss_netting_and__b01]),
      ClauseCitation("Clause_199A_1_d_2_iii_AdjustedTotal", [IrsSourceIds.CFR_s1_199a_1__d_2_iii_A, IrsSourceIds.CORPUS_irs_8995a_schc_face_2025__face_page_1__b01]),
      ClauseCitation("Clause_199A_b_2_B_Limit", [IrsSourceIds.USC_s199a__b_2, IrsSourceIds.CFR_s1_199a_1__d_2_iv_A, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_199A_b_3_B_ii_Reduction", [IrsSourceIds.USC_s199a__b_3_B_ii, IrsSourceIds.USC_s199a__b_3_B_iii, IrsSourceIds.CFR_s1_199a_1__b_9, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_199A_b_2_Amount", [IrsSourceIds.USC_s199a__b_2, IrsSourceIds.USC_s199a__b_3_A, IrsSourceIds.USC_s199a__b_3_B_i, IrsSourceIds.USC_s199a__b_3_B_cont, IrsSourceIds.CFR_s1_199a_1__d_2_iv_B]),
      ClauseCitation("Clause_199A_b_7_PatronReduction", [IrsSourceIds.USC_s199a__b_7, IrsSourceIds.CFR_s1_199a_1__e_7, IrsSourceIds.CORPUS_irs_8995a_schd_face_2025__face_page_1__b01]),
      ClauseCitation("Clause_199A_b_7_B_PatronWages", [IrsSourceIds.USC_s199a__b_7, IrsSourceIds.CFR_s1_199a_1__d_2_iii_A, IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_4_2__b01, IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_4_3__b01]),
      ClauseCitation("Clause_199A_b_7_AmountAfterReduction", [IrsSourceIds.USC_s199a__b_7, IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_15__b01]),
      ClauseCitation("Clause_199A_b_1_A_Component", [IrsSourceIds.USC_s199a__b_1, IrsSourceIds.CFR_s1_199a_1__d_2_iii_A, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_199A_b_1_A_Sum", [IrsSourceIds.USC_s199a__b_1, IrsSourceIds.CFR_s1_199a_1__d_2_iv_A, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_199A_1_c_1_SimplifiedComponent", [IrsSourceIds.USC_s199a__b_3_A, IrsSourceIds.CFR_s1_199a_1__c_1, IrsSourceIds.CFR_s1_199a_1__c_2, IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_199A_1_d_3_ii_ServicePartnershipIncome", [IrsSourceIds.CFR_s1_199a_1__d_3_ii, IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_199A_1_d_3_i_CombinedReitPtp", [IrsSourceIds.CFR_s1_199a_1__d_3_i, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_199A_b_1_B_ReitPtpComponent", [IrsSourceIds.USC_s199a__b_1, IrsSourceIds.CFR_s1_199a_1__d_3_iii, IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_199A_1_d_3_iii_ReitPtpCarryforward", [IrsSourceIds.CFR_s1_199a_1__d_3_iii, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b02, IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b03]),
      ClauseCitation("Clause_1222_11_NetCapitalGain", [IrsSourceIds.CFR_s1_199a_1__b_3, IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_34__b01]),
      ClauseCitation("Clause_199A_1_b_3_NetCapitalGain", [IrsSourceIds.USC_s199a__a, IrsSourceIds.CFR_s1_199a_1__b_3]),
      ClauseCitation("Clause_199A_a_2_IncomeLimit", [IrsSourceIds.USC_s199a__a, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_199A_a_Deduction", [IrsSourceIds.USC_s199a__a, IrsSourceIds.CFR_s1_199a_1__d_1]),
      ClauseCitation("Clause_199A_g_2_CooperativeDeduction", [IrsSourceIds.USC_s199a__g_2_A, IrsSourceIds.USC_s199a__g_2_B, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_Form8995_MayBeUsed", [IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b01])
    ]
  }

  const HEADING := "A heading. Its paragraphs are cited one by one."
  const ITEM_CHARACTER := "Decides whether one item counts. The module takes the net of the items that do, as the business's schedule or the K-1 statement gives it. The engine leaves these items out where each one is reported."
  const COOPERATIVE_ITSELF := "Figures the deduction of the cooperative itself, on its own return. An individual reads only the part passed through, from Form 1099-PATR."

  function OutOfScope(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b, HEADING),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b_5, "Splits the wages of a business bought or sold in the year, and of a short year. Not covered: the owner states the wages, and the engine does not ask about a sale either."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b_6, "Defines the property that counts. The owner or the K-1 states the total basis, which is an input to the engine too. A partner's excess § 743(b) amount is not asked."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c, HEADING),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3, HEADING),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_i, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_ii, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iii, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iv, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_v, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vi, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vii, ITEM_CHARACTER),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__d, HEADING),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__d_2, "Says which businesses are a specified service. The owner's answer or the K-1 statement decides it, and it is an input to the engine too."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e, HEADING),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e_3, "Defines the REIT dividends that count. Form 1099-DIV box 5 and the K-1 statement report them."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e_4, "Defines the partnership income that counts. The K-1 statement reports it. The engine reports a gap when a limit holds back part of a partnership's loss."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A, "The deduction is figured by the partner or shareholder, as this module does."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_i, "The deduction is figured by the partner or shareholder, as this module does."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_ii, "The entity figures each owner's share and prints it on the K-1 statement."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_iii, "The entity figures each owner's share and prints it on the K-1 statement."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_cont, "The entity figures each owner's share and prints it on the K-1 statement."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_B, "Shares the wages and property of a trust or estate. The engine reports a gap for the QBI of a trust's K-1."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_C, "A business in Puerto Rico. Not covered. The engine reports a gap for the QBI of a person whose Form 2555 reports a business abroad, and has no rule for Puerto Rico."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_2, "The alternative minimum tax takes the same deduction. IRC_055_AMT starts from the taxable income that holds it."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_3, "The deduction does not reduce self-employment tax or other taxes outside chapter 1. Their modules do not read it."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_4, "Gives the Secretary the power to write the regulations that this module cites."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_A, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_B, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_C, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_C, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_D, "An individual is always an eligible taxpayer."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_E, "Defines a qualified payment. Form 1099-PATR box 7 reports it."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_A, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_B, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_C, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_i, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_ii, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_4, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_A, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_B, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_C, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_D, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_E, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_6, COOPERATIVE_ITSELF),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__h, "Rules for the basis of property from related parties and exchanges. The stated total basis already follows them."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__i_1, "The $400 minimum deduction applies to taxable years beginning after December 31, 2025 (Pub. L. 119-21, § 70105(c))."),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__i_2, "The $400 minimum deduction applies to taxable years beginning after December 31, 2025 (Pub. L. 119-21, § 70105(c)).")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_199A_QBI",
      coveredSections := [IrsSourceIds.SEC_USC_s199a],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScope()
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // § 199A(e)(2)(A): the indexed joint threshold is still 200 percent of the other one.
  lemma Theorem_JointThresholdIsDouble()
    ensures JOINT_THRESHOLD_2025.value == PercentOf(THRESHOLD_2025.value, JOINT_THRESHOLD_e2A)
  {}

  lemma IncomesLessLossesIsTheSum(amounts: seq<Dollars>)
    ensures Incomes(amounts) - Losses(amounts) == SumSeq(amounts)
  {
    if |amounts| > 0 { IncomesLessLossesIsTheSum(amounts[1..]); }
  }

  // Nothing is lost: on Form 8995-A the QBI of the year less the earlier losses is the QBI that the
  // limits are applied to, less the loss carried forward.
  lemma Theorem_LossesAreUsedOrCarried(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_199A(f, r) && !r.usesForm8995
    ensures SumSeq(r.qbiOfEach) - Clause_199A_c_2_EarlierLosses(f)
      == SumSeq(r.adjustedQbiOfEach) - r.lossCarryforward
  {
    IncomesLessLossesIsTheSum(r.qbiOfEach);
  }

  // § 199A(d)(1)(A): above the range a specified service business gives no deduction, uses no
  // carryforward, and its loss is not carried.
  lemma Theorem_ServiceBusinessAboveTheRangeDoesNotCount(f: Facts, r: ReturnSnapshot, b: TradeOrBusiness)
    requires ReturnObeys_IRC_199A(f, r) && f.businesses == [b] && b.isSpecifiedService
    requires Clause_199A_e_1_TaxableIncome(f) > PositionOfReturn(f).threshold + PositionOfReturn(f).serviceRange
    ensures r.qbiOfEach == []
    ensures r.qbiComponent == 0
    ensures r.lossCarryforward == Pos(Clause_199A_c_2_EarlierLosses(f))
  {
    var at := PositionOfReturn(f);
    assert f.businesses[1..] == [];
    assert ListedBusinesses(f.businesses, at) == [];
    assert !r.usesForm8995;
    assert r.adjustedQbiOfEach == [];
  }

  // § 199A(a)(2): the deduction is never negative and never more than the limit.
  lemma Theorem_DeductionBounds(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_199A(f, r)
    ensures 0 <= r.deduction <= r.incomeLimit
  {
    RoundRatioNonNeg(
      Pos(Clause_199A_e_1_TaxableIncome(f) - Clause_199A_1_b_3_NetCapitalGain(f)) * INCOME_RATE_a2.value, PERCENT);
  }

  // The regulations' examples. Each business has only the amounts the example gives.
  function ExampleBusiness(isService: bool, aggregation: int, qbi: Dollars, wages: Dollars): TradeOrBusiness {
    TradeOrBusiness(isService, aggregation, qbi * PERCENT, 0, 0, 0, 0, 0, 0, 0, 0, wages, true, 0, 0, 0, 0)
  }

  // The two parts of a business in the examples: its QBI and its wages, when it counts in full.
  lemma ExampleCountsInFull(aggregation: int, qbi: Dollars, wages: Dollars, at: IncomePosition)
    requires at.serviceRange > 0
    ensures Clause_199A_d_3_A_ii_CountedPart(ExampleBusiness(false, aggregation, qbi, wages), at)
      == Listed(qbi, wages, 0, 0, 0)
  {
    var b := ExampleBusiness(false, aggregation, qbi, wages);
    assert Clause_199A_c_1_QualifiedBusinessIncome(b) == RoundSigned(qbi * PERCENT, PERCENT);
    assert RoundSigned(qbi * PERCENT, PERCENT) == qbi;
    assert PartOf(qbi, Share(1, 1)) == qbi && PartOf(wages, Share(1, 1)) == wages;
  }

  // A business of an example that is not a specified service, with no loss to net.
  function ExampleComponent(qbi: Dollars, wages: Dollars, ubia: Dollars, at: IncomePosition): Dollars
    requires at.limitRange > 0
  {
    Clause_199A_b_1_A_Component(Listed(qbi, wages, ubia, 0, 0), qbi, at)
  }

  function ExampleIncomeLimit(taxableIncome: Dollars, netCapitalGain: Dollars): Dollars {
    PercentOf(Pos(taxableIncome - netCapitalGain), INCOME_RATE_a2)
  }

  // Examples 1 to 4 of 26 CFR § 1.199A-1(c)(3): income at or below the threshold.
  lemma Theorem_RegulationExamplesBelowTheThreshold()
    ensures Clause_199A_a_Deduction(Clause_199A_1_c_1_SimplifiedComponent([EXC1_QBI.value], 0),
      ExampleIncomeLimit(EXC1_TAXABLE_INCOME.value, 0)) == EXC1_DEDUCTION.value
    ensures Clause_199A_a_Deduction(Clause_199A_1_c_1_SimplifiedComponent([EXC1_QBI.value], 0),
      ExampleIncomeLimit(EXC2_TAXABLE_INCOME.value, EXC2_GAIN.value)) == EXC2_DEDUCTION.value
    ensures Clause_199A_a_Deduction(Clause_199A_1_c_1_SimplifiedComponent([EXC1_QBI.value], 0),
      ExampleIncomeLimit(EXC3_TAXABLE_INCOME.value, 0)) == EXC3_DEDUCTION.value
    ensures Clause_199A_a_Deduction(
      Clause_199A_1_c_1_SimplifiedComponent([EXC1_QBI.value], 0)
        + Clause_199A_b_1_B_ReitPtpComponent(EXC4_REIT_AND_PTP.value),
      ExampleIncomeLimit(EXC4_TAXABLE_INCOME.value, 0)) == EXC4_DEDUCTION.value
  {
    assert [EXC1_QBI.value][1..] == [];
    assert SumSeq([EXC1_QBI.value]) == EXC1_QBI.value;
  }

  // Examples 1 and 2 of 26 CFR § 1.199A-1(d)(4): a business with no wages and no property gives no
  // deduction, and one with property gives 2.5 percent of its basis.
  lemma Theorem_RegulationExamples1And2()
    ensures Clause_199A_a_Deduction(ExampleComponent(EX1_QBI.value, 0, 0, Example7Position(EX1_TAXABLE_INCOME.value)),
      ExampleIncomeLimit(EX1_TAXABLE_INCOME.value, 0)) == 0
    ensures Clause_199A_a_Deduction(
      ExampleComponent(EX2_QBI.value, 0, UBIA_RATE_BOTTOM.value, Example7Position(EX2_TAXABLE_INCOME.value)),
      ExampleIncomeLimit(EX2_TAXABLE_INCOME.value, 0)) == UBIA_RATE_TOP.value
  {}

  // Example 3: a partner's share of the income, the wages and the property.
  lemma Theorem_RegulationExample3()
    ensures Clause_199A_a_Deduction(
      ExampleComponent(EX3_QBI.value, EX3_WAGES.value, EX3_UBIA.value, Example7Position(EX3_TAXABLE_INCOME.value)),
      ExampleIncomeLimit(EX3_TAXABLE_INCOME.value, 0)) == EX3_DEDUCTION.value
  {}

  // Example 4: the loss of a publicly traded partnership does not reduce the QBI component. It
  // carries forward.
  lemma Theorem_RegulationExample4()
    ensures Clause_199A_a_Deduction(
      ExampleComponent(EX4_QBI.value, EX4_WAGES.value, EX4_UBIA.value, Example7Position(EX4_TAXABLE_INCOME.value))
        + Clause_199A_b_1_B_ReitPtpComponent(-EX4_PARTNERSHIP_LOSS.value),
      ExampleIncomeLimit(EX4_TAXABLE_INCOME.value, 0)) == EX4_DEDUCTION.value
    ensures Clause_199A_1_d_3_iii_ReitPtpCarryforward(-EX4_PARTNERSHIP_LOSS.value) == EX4_PARTNERSHIP_LOSS.value
  {}

  // The position of Examples 5 and 6: 60 percent through the range of a joint return in 2018.
  function Example5Position(): IncomePosition
    ensures Example5Position().limitRange > 0 && Example5Position().serviceRange > 0
  {
    PositionOf(MFJ, EX5_TAXABLE_INCOME.value, LAST_YEAR_BEFORE_e2B.value)
  }

  // Example 5 of 26 CFR § 1.199A-1(d)(4): the wage limit phases in.
  lemma Theorem_RegulationExample5()
    ensures Clause_199A_b_1_A_Component(Listed(EX5_QBI.value, EX5_WAGES.value, 0, 0, 0), EX5_QBI.value, Example5Position())
      == EX5_DEDUCTION.value
  {}

  // Example 6: the same business as a specified service counts at 40 percent.
  lemma Theorem_RegulationExample6()
    ensures
      var b := ExampleBusiness(true, 0, EX5_QBI.value, EX5_WAGES.value);
      var service := Clause_199A_d_3_A_ii_CountedPart(b, Example5Position());
      && service == Listed(EX6_QBI.value, EX6_WAGES.value, 0, 0, 0)
      && Clause_199A_b_1_A_Component(service, service.qbi, Example5Position()) == EX6_DEDUCTION.value
  {
    var b := ExampleBusiness(true, 0, EX5_QBI.value, EX5_WAGES.value);
    assert Clause_199A_c_1_QualifiedBusinessIncome(b) == RoundSigned(EX5_QBI.value * PERCENT, PERCENT);
    assert RoundSigned(EX5_QBI.value * PERCENT, PERCENT) == EX5_QBI.value;
    var share := Clause_199A_d_3_B_ApplicablePercentage(Example5Position());
    assert PartOf(EX5_QBI.value, share) == EX6_QBI.value;
    assert PartOf(EX5_WAGES.value, share) == EX6_WAGES.value;
    assert Clause_199A_d_3_A_ii_CountedPart(b, Example5Position()) == Listed(EX6_QBI.value, EX6_WAGES.value, 0, 0, 0);
    assert Clause_199A_b_1_A_Component(Listed(EX6_QBI.value, EX6_WAGES.value, 0, 0, 0), EX6_QBI.value, Example5Position())
      == EX6_DEDUCTION.value;
  }

  // Examples 7 to 11: a single person in 2018, far above the range.
  function Example7Position(income: Dollars): IncomePosition
    ensures Example7Position(income).limitRange > 0 && Example7Position(income).serviceRange > 0
  {
    PositionOf(Single, income, LAST_YEAR_BEFORE_e2B.value)
  }

  // Three businesses in one aggregation: their amounts are added.
  lemma ExampleAggregation(first: Dollars, second: Dollars, third: Dollars, wages1: Dollars, wages3: Dollars, at: IncomePosition)
    requires at.serviceRange > 0
    ensures Clause_199A_4_b_2_Combined([
        ExampleBusiness(false, 1, first, wages1),
        ExampleBusiness(false, 1, second, 0),
        ExampleBusiness(false, 1, third, wages3)], at)
      == Listed(first + second + third, wages1 + wages3, 0, 0, 0)
  {
    var x := ExampleBusiness(false, 1, first, wages1);
    var y := ExampleBusiness(false, 1, second, 0);
    var z := ExampleBusiness(false, 1, third, wages3);
    ExampleCountsInFull(1, first, wages1, at);
    ExampleCountsInFull(1, second, 0, at);
    ExampleCountsInFull(1, third, wages3, at);
    assert [x, y, z][1..] == [y, z];
    assert [y, z][1..] == [z];
    assert [z][1..] == [];
    assert Clause_199A_4_b_2_Combined([z], at) == Listed(third, wages3, 0, 0, 0);
    assert Clause_199A_4_b_2_Combined([y, z], at) == Listed(second + third, wages3, 0, 0, 0);
  }

  // Example 7: each business takes its own wage limit, so the one with no wages gives nothing.
  lemma Theorem_RegulationExample7()
    ensures
      var at := Example7Position(EX7_TAXABLE_INCOME.value);
      Clause_199A_b_1_A_Component(Listed(EX7_INCOME.value, EX7_WAGES.value, 0, 0, 0), EX7_INCOME.value, at)
        + Clause_199A_b_1_A_Component(Listed(EX7_INCOME.value, 0, 0, 0, 0), EX7_INCOME.value, at)
        + Clause_199A_b_1_A_Component(Listed(EX7_SMALL_INCOME.value, EX7_WAGES.value, 0, 0, 0), EX7_SMALL_INCOME.value, at)
        == EX7_DEDUCTION.value
  {}

  // Example 8: the same three, aggregated.
  lemma Theorem_RegulationExample8()
    ensures
      var at := Example7Position(EX7_TAXABLE_INCOME.value);
      var all := Clause_199A_4_b_2_Combined([
        ExampleBusiness(false, 1, EX7_INCOME.value, EX7_WAGES.value),
        ExampleBusiness(false, 1, EX7_INCOME.value, 0),
        ExampleBusiness(false, 1, EX7_SMALL_INCOME.value, EX7_WAGES.value)], at);
      Clause_199A_b_1_A_Component(all, all.qbi, at) == EX8_DEDUCTION.value
  {
    ExampleAggregation(EX7_INCOME.value, EX7_INCOME.value, EX7_SMALL_INCOME.value,
      EX7_WAGES.value, EX7_WAGES.value, Example7Position(EX7_TAXABLE_INCOME.value));
  }

  lemma IncomesAndLossesOfThree(first: Dollars, second: Dollars, third: Dollars)
    ensures Incomes([first, second, third]) == Pos(first) + Pos(second) + Pos(third)
    ensures Losses([first, second, third]) == Pos(-first) + Pos(-second) + Pos(-third)
  {
    assert [first, second, third][1..] == [second, third];
    assert [second, third][1..] == [third];
    assert [third][1..] == [];
    assert Incomes([third]) == Pos(third) && Losses([third]) == Pos(-third);
    assert Incomes([second, third]) == Pos(second) + Pos(third);
    assert Losses([second, third]) == Pos(-second) + Pos(-third);
  }

  // Example 9: the loss of one business falls on the other two in proportion. No other whole-dollar
  // shares conform. The wage limit then applies to what is left.
  lemma Theorem_RegulationExample9(adjustedX: Dollars, adjustedY: Dollars)
    requires
      var qbi := [EX7_INCOME.value, EX7_INCOME.value, -EX9_LOSS.value];
      SharesConform(qbi, [adjustedX, adjustedY, 0], Clause_199A_1_d_2_iii_LossesNetted(qbi, 0), Incomes(qbi), ExactShares)
    ensures adjustedX == EX9_ADJUSTED.value && adjustedY == EX9_ADJUSTED.value
    ensures
      var at := Example7Position(EX9_TAXABLE_INCOME.value);
      Clause_199A_b_1_A_Component(Listed(EX7_INCOME.value, EX7_WAGES.value, 0, 0, 0), adjustedX, at)
        + Clause_199A_b_1_A_Component(Listed(EX7_INCOME.value, 0, 0, 0, 0), adjustedY, at)
        + Clause_199A_b_1_A_Component(Listed(-EX9_LOSS.value, EX7_WAGES.value, 0, 0, 0), 0, at)
        == EX9_DEDUCTION.value
  {
    var qbi := [EX7_INCOME.value, EX7_INCOME.value, -EX9_LOSS.value];
    var adjusted := [adjustedX, adjustedY, 0];
    IncomesAndLossesOfThree(EX7_INCOME.value, EX7_INCOME.value, -EX9_LOSS.value);
    var incomes := EX7_INCOME.value + EX7_INCOME.value;
    assert Clause_199A_1_d_2_iii_LossesNetted(qbi, 0) == EX9_LOSS.value;
    assert Clause_199A_1_d_2_iii_ShareConforms(qbi[0], adjusted[0], EX9_LOSS.value, incomes, ExactShares);
    assert Clause_199A_1_d_2_iii_ShareConforms(qbi[1], adjusted[1], EX9_LOSS.value, incomes, ExactShares);
  }

  // Example 10: the three businesses of Example 9, aggregated. The loss lowers the QBI, and the wages
  // of the business with the loss count.
  lemma Theorem_RegulationExample10()
    ensures
      var at := Example7Position(EX9_TAXABLE_INCOME.value);
      var all := Clause_199A_4_b_2_Combined([
        ExampleBusiness(false, 1, EX7_INCOME.value, EX7_WAGES.value),
        ExampleBusiness(false, 1, EX7_INCOME.value, 0),
        ExampleBusiness(false, 1, -EX9_LOSS.value, EX7_WAGES.value)], at);
      Clause_199A_b_1_A_Component(all, all.qbi, at) == EX10_DEDUCTION.value
  {
    ExampleAggregation(EX7_INCOME.value, EX7_INCOME.value, -EX9_LOSS.value,
      EX7_WAGES.value, EX7_WAGES.value, Example7Position(EX9_TAXABLE_INCOME.value));
  }

  // Example 11: a loss larger than the incomes carries its rest to the next year.
  lemma Theorem_RegulationExample11()
    ensures Clause_199A_c_2_CarryforwardOut([EX7_INCOME.value, EX7_INCOME.value, -EX11_LOSS.value], 0)
      == EX11_CARRYFORWARD.value
  {
    IncomesAndLossesOfThree(EX7_INCOME.value, EX7_INCOME.value, -EX11_LOSS.value);
  }

  // The second year of Example 11: the loss of the year and the carryforward both reduce the incomes,
  // by percentages rounded to two places. Business Y has no wages, so only Business X gives an amount.
  lemma Theorem_RegulationExample11NextYear()
    ensures
      var qbi := [EX11_NEXT_INCOME_X.value, EX11_NEXT_INCOME_Y.value, -EX11_NEXT_LOSS_Z.value];
      var adjusted := [EX11_NEXT_ADJUSTED_X.value, EX11_NEXT_ADJUSTED_Y.value, 0];
      var netted := Clause_199A_1_d_2_iii_LossesNetted(qbi, EX11_CARRYFORWARD.value);
      && SharesConform(qbi, adjusted, netted, Incomes(qbi), RoundedShares(PERCENT * PERCENT))
      && EX11_NEXT_ADJUSTED_X.value + EX11_NEXT_ADJUSTED_Y.value == EX11_NEXT_NET.value
      && Clause_199A_1_d_2_iii_AdjustedTotal(qbi, netted) == EX11_NEXT_NET.value
      && Clause_199A_c_2_CarryforwardOut(qbi, EX11_CARRYFORWARD.value) == 0
  {
    IncomesAndLossesOfThree(EX11_NEXT_INCOME_X.value, EX11_NEXT_INCOME_Y.value, -EX11_NEXT_LOSS_Z.value);
    var netted := EX11_NEXT_LOSS_Z.value + EX11_CARRYFORWARD.value;
    var incomes := EX11_NEXT_INCOME_X.value + EX11_NEXT_INCOME_Y.value;
    assert Clause_199A_1_d_2_iii_ShareConforms(
      EX11_NEXT_INCOME_X.value, EX11_NEXT_ADJUSTED_X.value, netted, incomes, RoundedShares(PERCENT * PERCENT));
    assert Clause_199A_1_d_2_iii_ShareConforms(
      EX11_NEXT_INCOME_Y.value, EX11_NEXT_ADJUSTED_Y.value, netted, incomes, RoundedShares(PERCENT * PERCENT));
  }

  lemma Theorem_RegulationExample11NextYearDeduction()
    ensures
      var at := Example7Position(EX11_NEXT_TAXABLE_INCOME.value);
      Clause_199A_a_Deduction(
        Clause_199A_b_1_A_Component(Listed(EX11_NEXT_INCOME_X.value, EX11_NEXT_WAGES_X.value, 0, 0, 0), EX11_NEXT_ADJUSTED_X.value, at)
          + Clause_199A_b_1_A_Component(Listed(EX11_NEXT_INCOME_Y.value, 0, 0, 0, 0), EX11_NEXT_ADJUSTED_Y.value, at),
        ExampleIncomeLimit(EX11_NEXT_TAXABLE_INCOME.value, 0)) == EX11_NEXT_DEDUCTION.value
  {}

  // The second year of Example 12: the carryforward reduces the aggregated business.
  lemma Theorem_RegulationExample12NextYear(adjusted: Dollars)
    requires
      var qbi := [EX12_NEXT_QBI.value];
      SharesConform(qbi, [adjusted], Clause_199A_1_d_2_iii_LossesNetted(qbi, EX11_CARRYFORWARD.value), Incomes(qbi), ExactShares)
    ensures adjusted == EX11_NEXT_NET.value
    ensures Clause_199A_b_1_A_Component(Listed(EX12_NEXT_QBI.value, EX12_NEXT_WAGES.value, 0, 0, 0), adjusted,
      Example7Position(EX12_NEXT_TAXABLE_INCOME.value)) == EX12_NEXT_DEDUCTION.value
  {
    var qbi := [EX12_NEXT_QBI.value];
    assert qbi[1..] == [];
    assert Incomes(qbi) == EX12_NEXT_QBI.value && Losses(qbi) == 0;
    assert Clause_199A_1_d_2_iii_LossesNetted(qbi, EX11_CARRYFORWARD.value) == EX11_CARRYFORWARD.value;
    assert Clause_199A_1_d_2_iii_ShareConforms(qbi[0], [adjusted][0], EX11_CARRYFORWARD.value, EX12_NEXT_QBI.value, ExactShares);
  }

  // Example 1 of 26 CFR § 1.199A-3(b)(1)(iv)(D): § 465 allows 60 percent of a loss, so 60 percent of
  // its negative QBI counts.
  lemma Theorem_SuspendedLossExample1()
    ensures
      var b := ExampleBusiness(false, 0, -LOSS_EX1_NEGATIVE_QBI.value, 0)
        .(lossIncurred := LOSS_EX1_LOSS.value * PERCENT, lossAllowed := LOSS_EX1_ALLOWED.value * PERCENT);
      Clause_199A_c_1_QualifiedBusinessIncome(b) == -LOSS_EX1_QBI.value
  {}

  // Example 2 there: a specified service business at 60 percent, in the year of the loss.
  lemma Theorem_SuspendedLossExample2()
    ensures PartOf(-LOSS_EX2_NEGATIVE_QBI.value,
      Clause_199A_d_3_B_ApplicablePercentage(Example7Position(LOSS_EX2_TAXABLE_INCOME.value))) == -LOSS_EX2_COUNTED.value
  {}

  // The examples of 26 CFR § 1.199A-7(g): patrons below the threshold on a joint return.
  function PatronExampleAmount(qbi: Dollars, qbiFromPayments: Dollars, wagesForPayments: Dollars, income: Dollars): Dollars {
    Clause_199A_b_1_A_Component(Listed(qbi, 0, 0, qbiFromPayments, wagesForPayments), qbi, PositionOf(MFJ, income, TAX_YEAR))
  }

  lemma Theorem_PatronExamples()
    ensures PatronExampleAmount(PATRON_EX1_QBI.value, PATRON_EX1_ALLOCABLE_QBI.value, PATRON_EX1_ALLOCABLE_WAGES.value,
      PATRON_EX1_TAXABLE_INCOME.value) == PATRON_EX1_COMBINED.value
    ensures PATRON_EX1_COMBINED.value + PATRON_EX1_PASSED_THROUGH.value == PATRON_EX1_DEDUCTION.value
    // Example 2: with no wages there is no reduction.
    ensures PatronExampleAmount(PATRON_EX1_QBI.value, PATRON_EX1_ALLOCABLE_QBI.value, 0,
      PATRON_EX1_TAXABLE_INCOME.value) == PATRON_EX2_COMBINED.value
    ensures PatronExampleAmount(PATRON_EX3_QBI.value, PATRON_EX3_ALLOCABLE_QBI.value, PATRON_EX3_ALLOCABLE_WAGES.value,
      PATRON_EX3_TAXABLE_INCOME.value) == PATRON_EX3_COMBINED.value
    ensures PatronExampleAmount(PATRON_EX1_QBI.value, PATRON_EX5_ALLOCABLE_QBI.value, PATRON_EX5_ALLOCABLE_WAGES.value,
      PATRON_EX5_TAXABLE_INCOME.value) == PATRON_EX5_COMBINED.value
  {}
}
