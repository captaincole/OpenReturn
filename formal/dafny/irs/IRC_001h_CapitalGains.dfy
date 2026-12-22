/*
 * Section 1(h): the most that an individual pays on net capital gain and qualified dividends, for tax
 * year 2025. Checks Form 1040 lines 3a and 16 and Schedule D lines 18 and 19.
 *
 * Section 1(h)(1) divides taxable income among six rates: the ordinary ones, and 0, 15, 20, 25 and 28
 * percent on gain. The tax "shall not exceed" the sum. The tax at the ordinary rates comes from
 * IRC_001j_RateSchedule, which has the rates of section 1(j) and the Tax Table of section 3. The Qualified
 * Dividends and Capital Gain Tax Worksheet and the Schedule D Tax Worksheet do the same sum in lines. Two
 * lemmas prove that both give the statute's amounts.
 *
 * `TaxWithGains` is the tax of section 1 on any amount of income with gains. The modules of sections 55
 * and 911 can call it. Line 16 has two lawful amounts, and the check takes both and no other: the tax
 * rounded once, and each worksheet line rounded (1H-ROUND-ONCE).
 *
 * What the module does not cover:
 *   - The other taxes that Form 1040 line 16 adds: Form 8814 (section 1(g)(7)), Form 4972 (a lump-sum
 *     distribution), Form 8621 (section 1291), Form 8978 (section 6226), section 962, section 965(i), and the
 *     recapture of an education credit. The check is for the tax on taxable income without them.
 *   - Which dividends qualify, section 1(h)(11)(B) and (C): Form 1099-DIV and Schedule K-1 say it.
 *   - A loss on stock after an extraordinary dividend, which section 1(h)(11)(D)(ii) makes a long-term loss.
 *     The engine has no fact for such a dividend.
 *   - The part of a gain on a partnership interest that belongs to collectibles or to depreciated real
 *     property (section 1(h)(5)(B), 26 CFR 1.1(h)-1). The engine has no fact for such a sale.
 *   - The note on Form 4952 line 4e: a filer can take more of the investment income election from dividends
 *     and less from gain. The engine has no fact for it.
 *   - A long-term loss that an estate or a trust passes on in its last year (Schedule K-1 of Form 1041, box 11
 *     code D). The two gain worksheets add it to the carryover of Schedule D line 14. The engine reports a gap
 *     for such a Schedule K-1.
 *   - The capital gain excess with Form 2555, section 911(f)(2): IRC_911_ForeignEarnedIncome.
 *
 * Where two texts differ, `ConflictRecords()` lists both readings. CONFLICT_ADJUDICATIONS.md has the
 * evidence for each.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"
include "IRC_001j_RateSchedule.dfy"

module IRC_001h_CapitalGains {
  import opened TaxCore
  import IrsSourceIds
  import Rates = IRC_001j_RateSchedule

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 1(h)(1): the rates on gain.
  const RATE_h1C := StatuteNumber(15, "15 percent of the lesser of", IrsSourceIds.USC_s1__h_1_C)
  const RATE_h1D := StatuteNumber(20, "20 percent of the adjusted net capital gain", IrsSourceIds.USC_s1__h_1_D)
  const RATE_h1E := StatuteNumber(25, "25 percent of the excess (if any)", IrsSourceIds.USC_s1__h_1_E)
  const RATE_h1F := StatuteNumber(28, "28 percent of the amount of taxable income", IrsSourceIds.USC_s1__h_1_F)

  // § 1(j)(5)(B): where the 0 and 15 percent rates end in 2018.
  const ZERO_END_JOINT := StatuteNumber(77200, "in the case of a joint return or surviving spouse, $77,200", IrsSourceIds.USC_s1__j_5_B)
  const ZERO_END_HEAD := StatuteNumber(51700, "in the case of an individual who is a head of household (as defined in section 2(b)), $51,700", IrsSourceIds.USC_s1__j_5_B)
  const FIFTEEN_END_JOINT := StatuteNumber(479000, "in the case of a joint return or surviving spouse, $479,000", IrsSourceIds.USC_s1__j_5_B)
  const FIFTEEN_END_HEAD := StatuteNumber(452400, "in the case of an individual who is the head of a household (as defined in section 2(b)), $452,400", IrsSourceIds.USC_s1__j_5_B)
  const FIFTEEN_END_OTHER := StatuteNumber(425800, "in the case of any other individual (other than an estate or trust), $425,800", IrsSourceIds.USC_s1__j_5_B)
  const LAST_YEAR_BEFORE_j5C := StatuteNumber(2018, "any taxable year beginning after 2018", IrsSourceIds.USC_s1__j_5_C)
  const ROUNDING_j5C := StatuteNumber(50, "rounded to the next lowest multiple of $50", IrsSourceIds.USC_s1__j_5_C)

  // The same ends for 2025, as the worksheet prints them (Rev. Proc. 2024-40, section 2.03).
  const ZERO_END_JOINT_2025 := StatuteNumber(96700, "$96,700 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const ZERO_END_HEAD_2025 := StatuteNumber(64750, "$64,750 if head of household", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const FIFTEEN_END_JOINT_2025 := StatuteNumber(600050, "$600,050 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const FIFTEEN_END_SEPARATE_2025 := StatuteNumber(300000, "$300,000 if married filing separately", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const FIFTEEN_END_HEAD_2025 := StatuteNumber(566700, "$566,700 if head of household", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const FIFTEEN_END_SINGLE_2025 := StatuteNumber(533400, "$533,400 if single", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)

  // § 1202(a): the parts of a gain on small business stock that can be excluded.
  const EXCLUDED_a1 := StatuteNumber(50, "50 percent of any gain from the sale or exchange of qualified small business stock", IrsSourceIds.USC_s1202__a_1)
  const EXCLUDED_a2 := StatuteNumber(60, "substituting “60 percent” for “50 percent”", IrsSourceIds.USC_s1202__a_2)
  const EXCLUDED_a3 := StatuteNumber(75, "substituting “75 percent” for “50 percent”", IrsSourceIds.USC_s1202__a_3)
  const EXCLUDED_a4 := StatuteNumber(100, "substituting “100 percent” for “50 percent”", IrsSourceIds.USC_s1202__a_4)

  // What the worksheets print, for the lemmas at the end only.
  const PRINTED_ZERO_END_OTHER := StatuteNumber(48350, "$48,350 if single or married filing separately", IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02)
  const PRINTED_BELOW_25_JOINT := StatuteNumber(394600, "$394,600 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)
  const PRINTED_BELOW_25_OTHER := StatuteNumber(197300, "$197,300 if single or married filing separately", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)
  const PRINTED_BELOW_25_HEAD := StatuteNumber(197300, "$197,300 if head of household", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03)

  const CENTS_PER_DOLLAR: int := PERCENT
  const HALVES: int := 1 + 1

  // ---------------------------------------------------------------------------
  // Places where the texts differ. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  datatype WholeDollars = RoundTheTaxOnce | RoundEachWorksheetLine
  const ACTIVE_ROUNDING_RULE: RuleChoice<WholeDollars> := RuleChoice(
    id := "1H-ROUND-ONCE",
    chosen := RoundTheTaxOnce,
    rejected := RoundEachWorksheetLine,
    chosenSource := IrsSourceIds.USC_s6102__c,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__rounding_off_to_whole__b01,
    reason := "Section 6102(c) and 26 CFR 301.6102-1(c) round only the amount that a form must show, and keep the cents of the items that go into it. Form 1040 line 16 is on the form. The two tax worksheets are not: the filer keeps them. So the better reading keeps the tax at each rate in cents and rounds line 16 once. The other method is lawful too, and the check accepts it: 26 CFR 301.6102-1(a) leaves the extent of rounding to the instructions, which tell a filer who rounds to round all amounts, and the IRS filled in this worksheet in whole dollars, line by line (Pub. 929 for 2004 and 2006). No other amount passes. The two differ by $1 or $2 when two or more parts of the tax have cents: $100,000 or more of ordinary income with gain, or gain at two rates on any income."
  )

  datatype SeparateReturnEnd = HalfThenIndexed | IndexedThenHalf
  const ACTIVE_SEPARATE_END_RULE: RuleChoice<SeparateReturnEnd> := RuleChoice(
    id := "1J5-SEPARATE-15-PERCENT",
    chosen := HalfThenIndexed,
    rejected := IndexedThenHalf,
    chosenSource := IrsSourceIds.USC_s1__j_5_C,
    rejectedSource := IrsSourceIds.USC_s1__j_5_B,
    reason := "Subsection (j)(5)(B)(ii)(I) gives a separate return half of $479,000, and (C) raises each of the dollar amounts and rounds the increase down to $50. Half of $479,000 raised by itself is $300,000. Half of the raised joint amount, $600,050, is $300,025. The Secretary prints $300,000 in Rev. Proc. 2024-40, section 2.03, and the worksheets follow it. For the zero rate the statute says in words half of the amount in effect for the taxable year, and here it does not. For 2019 the Secretary read it the other way (Rev. Proc. 2018-57). The tax differs by $1.25 at most, and so line 16 by $1 or $2. Open for a tax professional."
  )

  function RecordOf<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, whenScope: string): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_001h_CapitalGains", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, whenScope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RecordOf(ACTIVE_ROUNDING_RULE, "partial_conflict", "RoundTheTaxOnce", "RoundEachWorksheetLine",
        "Two or more of the six parts of the tax have cents"),
      RecordOf(ACTIVE_SEPARATE_END_RULE, "choice", "HalfThenIndexed", "IndexedThenHalf",
        "A separate return with gain and taxable income over $300,000")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the return
  // ---------------------------------------------------------------------------

  // An exclusion for small business stock, with the percentage of the gain that it is (§ 1202).
  datatype SmallBusinessStock = SmallBusinessStock(excluded: Dollars, percentage: int)

  // A building sold at a gain and held for more than one year, on Form 4797 Part III
  // (IRC_1231_1245_1250_BusinessSales).
  datatype SoldBuilding = SoldBuilding(
    depreciation: Dollars,          // line 22
    gain: Dollars,                  // line 24
    ordinaryIncome: Dollars         // line 26g, § 1250(a)
  )

  // Where the gain at 25 percent comes from.
  datatype DepreciatedRealProperty = DepreciatedRealProperty(
    buildings: seq<SoldBuilding>,           // worksheet lines 1 to 3
    otherBusinessProperty: Dollars,         // lines 4 and 5: installments (Form 6252), partnerships and S corporations
    netSection1231Gain: Dollars,            // Form 4797 line 7, § 1231(c)(3): a loss is negative
    recapturedAsOrdinaryIncome: Dollars,    // Form 4797 line 8, § 1231(c)
    otherProperty: Dollars                  // lines 11 and 12: funds, estates and trusts, and property of no business
  )

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    taxableIncome: Dollars,                 // § 63, Form 1040 line 15. Nothing checks the line as a whole
    qualifiedDividends: Cents,              // Form 1099-DIV box 1b, Schedules K-1, and Form 8814 line 9
    netCapitalGain: Dollars,                // § 1222(11): the smaller of Schedule D lines 15 and 16, or Form 1040 line 7a
                                            // (IRC_1211_1212_CapitalLossLimit)
    electedAsInvestmentIncome: Dollars,     // § 163(d)(4)(B), Form 4952 line 4g
    gainFromInvestmentProperty: Dollars,    // § 163(d)(4)(B)(ii)(II), Form 4952 line 4e
    collectibles: Dollars,                  // § 1(h)(5): the gain, less the loss, on collectibles held for more than one year
    smallBusinessStock: seq<SmallBusinessStock>,
    netShortTermLoss: Dollars,              // Schedule D line 7 (IRC_1211_1212_CapitalLossLimit)
    longTermLossCarryover: Dollars,         // § 1212(b)(1)(B), Schedule D line 14 (IRC_1211_1212_CapitalLossLimit)
    realProperty: DepreciatedRealProperty
  )

  // § 1202(a) has these percentages and no other.
  predicate ValidStock(s: SmallBusinessStock) {
    && s.excluded >= 0
    && (s.percentage == EXCLUDED_a1.value || s.percentage == EXCLUDED_a2.value
        || s.percentage == EXCLUDED_a3.value || s.percentage == EXCLUDED_a4.value)
  }

  predicate ValidBuilding(b: SoldBuilding) {
    b.depreciation >= 0 && b.gain >= 0 && b.ordinaryIncome >= 0
  }

  predicate ValidFacts(f: Facts) {
    && f.taxYear == TAX_YEAR
    && f.taxableIncome >= 0 && f.qualifiedDividends >= 0 && f.netCapitalGain >= 0
    && f.gainFromInvestmentProperty >= 0
    // § 163(d)(4)(B): the election is for this gain and for qualified dividends, and for no more.
    && 0 <= f.electedAsInvestmentIncome <= f.gainFromInvestmentProperty + Clause_1_h_11_B_QualifiedDividends(f)
    && f.netShortTermLoss >= 0 && f.longTermLossCarryover >= 0
    && (forall i :: 0 <= i < |f.smallBusinessStock| ==> ValidStock(f.smallBusinessStock[i]))
    && (forall i :: 0 <= i < |f.realProperty.buildings| ==> ValidBuilding(f.realProperty.buildings[i]))
    && f.realProperty.otherBusinessProperty >= 0 && f.realProperty.recapturedAsOrdinaryIncome >= 0
    && f.realProperty.otherProperty >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    form1040Line3a: Dollars,
    scheduleDLine18: Dollars,   // the 28% Rate Gain Worksheet, 0 when blank
    scheduleDLine19: Dollars,   // the Unrecaptured Section 1250 Gain Worksheet, 0 when blank
    tax: Dollars                // Form 1040 line 16, without the taxes of other sections that it adds
  )

  // ---------------------------------------------------------------------------
  // § 1(h)(11) and (2): dividends, and the election of § 163(d)(4)(B)
  // ---------------------------------------------------------------------------

  // § 1(h)(11)(B): the dividends that the payers report as qualified, added with their cents.
  function Clause_1_h_11_B_QualifiedDividends(f: Facts): Dollars {
    RoundRatio(f.qualifiedDividends, CENTS_PER_DOLLAR)
  }

  // § 1(h)(2): net capital gain "shall be reduced (but not below zero) by the amount which the taxpayer
  // takes into account as investment income". Form 4952 line 4g takes the election from gain first.
  function Clause_1_h_2_GainAfterElection(f: Facts): Dollars {
    Pos(f.netCapitalGain - Min(f.electedAsInvestmentIncome, f.gainFromInvestmentProperty))
  }

  // § 1(h)(11)(D)(i): "Qualified dividend income shall not include any amount which the taxpayer takes
  // into account as investment income".
  function Clause_1_h_11_D_DividendsAfterElection(f: Facts): Dollars {
    Pos(Clause_1_h_11_B_QualifiedDividends(f) - Pos(f.electedAsInvestmentIncome - f.gainFromInvestmentProperty))
  }

  // ---------------------------------------------------------------------------
  // § 1(h)(4) to (8): the gains at 28 and 25 percent
  // ---------------------------------------------------------------------------

  // § 1(h)(7): "the gain which would be excluded ... but for the percentage limitation" of § 1202(a),
  // over the gain excluded. An exclusion of 50 percent leaves as much, and one of 100 percent leaves nothing.
  // The three percentages multiplied keep the sum exact.
  const COMMON: int := EXCLUDED_a1.value * EXCLUDED_a2.value * EXCLUDED_a3.value

  function Section1202GainTimesCommon(stock: seq<SmallBusinessStock>): int
    requires forall i :: 0 <= i < |stock| ==> ValidStock(stock[i])
  {
    if |stock| == 0 then 0
    else
      assert ValidStock(stock[0]);
      stock[0].excluded * (PERCENT - stock[0].percentage) * (COMMON / stock[0].percentage)
      + Section1202GainTimesCommon(stock[1..])
  }

  function Clause_1_h_7_Section1202Gain(f: Facts): Dollars
    requires ValidFacts(f)
  {
    RoundRatio(Section1202GainTimesCommon(f.smallBusinessStock), COMMON)
  }

  // § 1(h)(4)(A) and (B)(i): collectibles gain and section 1202 gain, less the collectibles loss.
  function Clause_1_h_4_A_Gains(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.collectibles + Clause_1_h_7_Section1202Gain(f)
  }

  // § 1(h)(4)(B)(ii) and (iii): "the net short-term capital loss" and the long-term loss carried to the year.
  function Clause_1_h_4_B_Losses(f: Facts): Dollars {
    f.netShortTermLoss + f.longTermLossCarryover
  }

  // § 1(h)(4): "the excess (if any)". Schedule D line 18.
  function Clause_1_h_4_Rate28Gain(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(Clause_1_h_4_A_Gains(f) - Clause_1_h_4_B_Losses(f))
  }

  // § 1(h)(6)(A)(i): the gain "(not otherwise treated as ordinary income) which would be treated as
  // ordinary income if" § 1250 counted all depreciation.
  function Clause_1_h_6_A_i_Buildings(buildings: seq<SoldBuilding>): Dollars {
    if |buildings| == 0 then 0
    else Pos(Min(buildings[0].depreciation, buildings[0].gain) - buildings[0].ordinaryIncome)
         + Clause_1_h_6_A_i_Buildings(buildings[1..])
  }

  // § 1(h)(6)(B): the gain from property of a business "shall not exceed the net section 1231 gain".
  function Clause_1_h_6_B_BusinessProperty(p: DepreciatedRealProperty): Dollars {
    Min(Clause_1_h_6_A_i_Buildings(p.buildings) + p.otherBusinessProperty, Pos(p.netSection1231Gain))
  }

  // § 1(h)(8): what § 1231(c) turns into ordinary income "shall be allocated ... in such manner as the
  // Secretary may by forms or regulations prescribe". Worksheet line 8 takes it from this gain first.
  function Clause_1_h_8_AfterRecapture(p: DepreciatedRealProperty): Dollars {
    Pos(Clause_1_h_6_B_BusinessProperty(p) - p.recapturedAsOrdinaryIncome)
  }

  // § 1(h)(6)(A): the excess of (i) over the losses of (4)(B) that the gains of (4)(A) leave. Schedule D line 19.
  function Clause_1_h_6_Unrecaptured1250Gain(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(Clause_1_h_8_AfterRecapture(f.realProperty) + f.realProperty.otherProperty
        - Pos(Clause_1_h_4_B_Losses(f) - Clause_1_h_4_A_Gains(f)))
  }

  // ---------------------------------------------------------------------------
  // § 1(h)(1): the tax
  // ---------------------------------------------------------------------------

  // The gains that the lower rates can take, after the election of § 163(d)(4)(B).
  datatype Gains = Gains(
    dividends: Dollars,             // qualified dividend income
    gain: Dollars,                  // net capital gain without it
    rate28: Dollars,                // 28-percent rate gain, before the limit to `gain`
    unrecaptured1250: Dollars       // the same
  )

  predicate ValidGains(g: Gains) {
    g.dividends >= 0 && g.gain >= 0 && g.rate28 >= 0 && g.unrecaptured1250 >= 0
  }

  // § 1(h)(11)(A): net capital gain "increased by qualified dividend income".
  function Clause_1_h_11_A_NetCapitalGain(g: Gains): Dollars {
    g.gain + g.dividends
  }

  // § 1(h)(3): net capital gain without dividends, "reduced (but not below zero)" by the gains at 25 and
  // 28 percent, plus the dividends.
  function Clause_1_h_3_AdjustedNetCapitalGain(g: Gains): Dollars {
    Pos(g.gain - (g.unrecaptured1250 + g.rate28)) + g.dividends
  }

  // The years whose amounts the library prints: 2018, and TAX_YEAR.
  predicate HasAmounts(taxYear: int) {
    taxYear == LAST_YEAR_BEFORE_j5C.value || taxYear == TAX_YEAR
  }

  // § 1(j)(5)(B)(i), indexed by (C) "in the case of any taxable year beginning after 2018". Any other
  // individual has "½ of the amount in effect for the taxable year" for a joint return.
  function Clause_1_j_5_B_i_MaximumZeroRateAmount(status: FilingStatus, taxYear: int): Dollars
    requires HasAmounts(taxYear)
  {
    var joint := if taxYear > LAST_YEAR_BEFORE_j5C.value then ZERO_END_JOINT_2025.value else ZERO_END_JOINT.value;
    match status
    case MFJ => joint
    case QSS => joint
    case HOH => if taxYear > LAST_YEAR_BEFORE_j5C.value then ZERO_END_HEAD_2025.value else ZERO_END_HEAD.value
    case _ => joint / HALVES
  }

  // § 1(j)(5)(B)(ii), indexed the same way.
  function Clause_1_j_5_B_ii_Maximum15PercentAmount(status: FilingStatus, taxYear: int): Dollars
    requires HasAmounts(taxYear)
  {
    var joint := if taxYear > LAST_YEAR_BEFORE_j5C.value then FIFTEEN_END_JOINT_2025.value else FIFTEEN_END_JOINT.value;
    match status
    case MFJ => joint
    case QSS => joint
    case HOH => if taxYear > LAST_YEAR_BEFORE_j5C.value then FIFTEEN_END_HEAD_2025.value else FIFTEEN_END_HEAD.value
    case Single => if taxYear > LAST_YEAR_BEFORE_j5C.value then FIFTEEN_END_SINGLE_2025.value else FIFTEEN_END_OTHER.value
    case MFS =>
      if taxYear > LAST_YEAR_BEFORE_j5C.value && ACTIVE_SEPARATE_END_RULE.chosen == HalfThenIndexed
      then FIFTEEN_END_SEPARATE_2025.value
      else joint / HALVES
  }

  // § 1(h)(1)(A)(ii)(I): "the amount of taxable income taxed at a rate below 25 percent": the brackets of
  // 10, 12, 22 and 24 percent. § 1(j)(5) leaves these words as they are.
  function Clause_1_h_1_A_ii_I_TaxedBelow25Percent(status: FilingStatus, income: Dollars): Dollars {
    Min(income, Rates.Clause_1_j_3_TableFor(status, TAX_YEAR).end4)
  }

  // How the rates divide taxable income.
  datatype Parts = Parts(ordinary: Dollars, atZero: Dollars, at15: Dollars, at20: Dollars, at25: Dollars, at28: Dollars)

  // § 1(h)(1)(A) to (F), in order.
  function Clause_1_h_1_Parts(status: FilingStatus, income: Dollars, g: Gains): Parts
    requires income >= 0 && ValidGains(g)
  {
    var netGain := Clause_1_h_11_A_NetCapitalGain(g);
    var adjusted := Clause_1_h_3_AdjustedNetCapitalGain(g);
    // (A): "the greater of— (i) taxable income reduced by the net capital gain; or (ii) the lesser of" the
    // income taxed below 25 percent and "taxable income reduced by the adjusted net capital gain".
    var ordinary := Max(
      Pos(income - netGain),
      Min(Clause_1_h_1_A_ii_I_TaxedBelow25Percent(status, income), Pos(income - adjusted)));
    // "so much of the adjusted net capital gain (or, if less, taxable income)".
    var gain := Min(adjusted, income);
    // (B), with § 1(j)(5)(A)(i): the taxable income "below the maximum zero rate amount, over (ii) the
    // taxable income reduced by the adjusted net capital gain".
    var atZero := Min(gain, Pos(
      Min(income, Clause_1_j_5_B_i_MaximumZeroRateAmount(status, TAX_YEAR)) - Pos(income - adjusted)));
    // (C), with § 1(j)(5)(A)(ii): the lesser of what (B) leaves, and the taxable income "below the maximum
    // 15-percent rate amount" over the amounts of (A) and (B).
    var at15 := Min(gain - atZero, Pos(
      Min(income, Clause_1_j_5_B_ii_Maximum15PercentAmount(status, TAX_YEAR)) - (ordinary + atZero)));
    // (D): the adjusted net capital gain "in excess of the sum of the amounts" of (B) and (C).
    var at20 := gain - atZero - at15;
    // (E): "the unrecaptured section 1250 gain (or, if less, the net capital gain (determined without
    // regard to paragraph (11)))" over the excess of the amount of (A) and the net gain over taxable income.
    var at25 := Pos(Min(g.unrecaptured1250, g.gain) - Pos(ordinary + netGain - income));
    // (F): "the amount of taxable income in excess of the sum of the amounts" before.
    Parts(ordinary, atZero, at15, at20, at25, income - ordinary - atZero - at15 - at20 - at25)
  }

  // An amount on a worksheet line. By § 6102(c) it keeps its cents. By the instructions a filer who rounds
  // rounds it.
  function Clause_6102_c_WorksheetLine(amount: Cents, way: WholeDollars): Cents {
    match way
    case RoundTheTaxOnce => amount
    case RoundEachWorksheetLine => CENTS_PER_DOLLAR * RoundRatio(amount, CENTS_PER_DOLLAR)
  }

  // The sum of § 1(h)(1)(A) to (F), in cents. (A) is "a tax computed at the rates and in the same manner
  // as if this subsection had not been enacted", so on less than $100,000 it is the Tax Table's. The 0
  // percent of (B) adds nothing.
  function Clause_1_h_1_SumCents(status: FilingStatus, p: Parts, way: WholeDollars): Cents
    requires p.ordinary >= 0
  {
    Clause_6102_c_WorksheetLine(Rates.Clause_3_c_TaxCents(p.ordinary, status), way)
    + Clause_6102_c_WorksheetLine(RATE_h1C.value * p.at15, way)
    + Clause_6102_c_WorksheetLine(RATE_h1D.value * p.at20, way)
    + Clause_6102_c_WorksheetLine(RATE_h1E.value * p.at25, way)
    + Clause_6102_c_WorksheetLine(RATE_h1F.value * p.at28, way)
  }

  // § 1(h)(1): "the tax imposed by this section for such taxable year shall not exceed the sum". The
  // text asks for a net capital gain. With none, all income is in (A), and the two amounts are the same.
  function Clause_1_h_1_TaxCents(status: FilingStatus, income: Dollars, g: Gains, way: WholeDollars): Cents
    requires income >= 0 && ValidGains(g)
  {
    Min(Clause_6102_c_WorksheetLine(Rates.Clause_3_c_TaxCents(income, status), way),
        Clause_1_h_1_SumCents(status, Clause_1_h_1_Parts(status, income, g), way))
  }

  // § 6102(a)(2): half a dollar or more goes up.
  function Clause_6102_a_WholeDollars(tax: Cents): Dollars {
    RoundRatio(tax, CENTS_PER_DOLLAR)
  }

  function TaxByMethod(status: FilingStatus, income: Dollars, g: Gains, way: WholeDollars): Dollars
    requires income >= 0 && ValidGains(g)
  {
    Clause_6102_a_WholeDollars(Clause_1_h_1_TaxCents(status, income, g, way))
  }

  // The tax of §§ 1 and 3 on an amount of taxable income with these gains, as line 16 shows it.
  function TaxWithGains(status: FilingStatus, income: Dollars, g: Gains): Dollars
    requires income >= 0 && ValidGains(g)
  {
    TaxByMethod(status, income, g, ACTIVE_ROUNDING_RULE.chosen)
  }

  // 26 CFR § 301.6102-1(a): "The extent to which, and the conditions under which, such whole dollar amounts
  // shall be entered on any form will be set forth in the instructions". So each method is lawful.
  predicate IsLawfulTax(status: FilingStatus, income: Dollars, g: Gains, tax: Dollars)
    requires income >= 0 && ValidGains(g)
  {
    || tax == TaxByMethod(status, income, g, ACTIVE_ROUNDING_RULE.chosen)
    || tax == TaxByMethod(status, income, g, ACTIVE_ROUNDING_RULE.rejected)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function GainsOf(f: Facts): Gains
    requires ValidFacts(f)
    ensures ValidGains(GainsOf(f))
  {
    Gains(Clause_1_h_11_D_DividendsAfterElection(f), Clause_1_h_2_GainAfterElection(f),
          ScheduleDLine(f, Clause_1_h_4_Rate28Gain(f)), ScheduleDLine(f, Clause_1_h_6_Unrecaptured1250Gain(f)))
  }

  // Schedule D asks for lines 18 and 19 only when lines 15 and 16 are both gains (line 17), which is when
  // there is a net capital gain. The tax is the same without this: with no gain, no gain is taxed at 25 or 28.
  function ScheduleDLine(f: Facts, amount: Dollars): Dollars {
    if f.netCapitalGain > 0 then amount else 0
  }

  // The three lines, and one of the two lawful amounts of the tax.
  predicate ReturnObeys_IRC_001h(f: Facts, r: ReturnSnapshot) {
    && ValidFacts(f)
    && r.form1040Line3a == Clause_1_h_11_B_QualifiedDividends(f)
    && r.scheduleDLine18 == GainsOf(f).rate28
    && r.scheduleDLine19 == GainsOf(f).unrecaptured1250
    && IsLawfulTax(f.filingStatus, f.taxableIncome, GainsOf(f), r.tax)
  }

  function CheckLine(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckLine(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC § 1(h)", clause, reason, expected, actual)]
  }

  function Check_IRC_001h(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_001h(f, r)| == 0 <==> ReturnObeys_IRC_001h(f, r)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC § 1(h)", "001h facts", "The facts are not those of a 2025 return", TAX_YEAR, f.taxYear)]
    else
      var g := GainsOf(f);
      CheckLine("1(h)(11)(B)/1040 line 3a", "Qualified dividends", Clause_1_h_11_B_QualifiedDividends(f), r.form1040Line3a)
      + CheckLine("1(h)(4)/Schedule D line 18", "28-percent rate gain", g.rate28, r.scheduleDLine18)
      + CheckLine("1(h)(6)/Schedule D line 19", "Unrecaptured section 1250 gain", g.unrecaptured1250, r.scheduleDLine19)
      + (if IsLawfulTax(f.filingStatus, f.taxableIncome, g, r.tax) then []
         else CheckLine("1(h)(1)/1040 line 16", "Tax on taxable income", TaxWithGains(f.filingStatus, f.taxableIncome, g), r.tax))
  }

  // ---------------------------------------------------------------------------
  // What the text means
  // ---------------------------------------------------------------------------

  // Each dollar of taxable income is taxed at one rate, and at only one.
  lemma EachDollarHasOneRate(status: FilingStatus, income: Dollars, g: Gains)
    requires income >= 0 && ValidGains(g)
    ensures var p := Clause_1_h_1_Parts(status, income, g);
            && p.ordinary >= 0 && p.atZero >= 0 && p.at15 >= 0 && p.at20 >= 0 && p.at25 >= 0 && p.at28 >= 0
            && p.ordinary + p.atZero + p.at15 + p.at20 + p.at25 + p.at28 == income
  {}

  // The gain at 28 percent is never more than the 28-percent rate gain, nor the gain at 25 percent more
  // than the unrecaptured section 1250 gain. Income over the 24 percent bracket can only move out of them.
  lemma TheHigherRatesTakeOnlyTheirGain(status: FilingStatus, income: Dollars, g: Gains)
    requires income >= 0 && ValidGains(g)
    ensures Clause_1_h_1_Parts(status, income, g).at25 <= g.unrecaptured1250
    ensures Clause_1_h_1_Parts(status, income, g).at28 <= g.rate28
  {}

  // The subsection can only lower the tax, by either method.
  lemma NeverMoreThanTheOrdinaryTax(status: FilingStatus, income: Dollars, g: Gains, way: WholeDollars)
    requires income >= 0 && ValidGains(g)
    ensures TaxByMethod(status, income, g, way) <= Rates.TaxOn(income, status)
  {
    var ordinary := Rates.Clause_3_c_TaxCents(income, status);
    LinesStayWhole(ordinary, way);
    RoundRatioMonotone(Clause_1_h_1_TaxCents(status, income, g, way), Clause_6102_c_WorksheetLine(ordinary, way), CENTS_PER_DOLLAR);
  }

  // Rounding a line and then the total is rounding once.
  lemma LinesStayWhole(amount: Cents, way: WholeDollars)
    ensures RoundRatio(Clause_6102_c_WorksheetLine(amount, way), CENTS_PER_DOLLAR) == RoundRatio(amount, CENTS_PER_DOLLAR)
  {}

  lemma NoGainIsAllOrdinary(status: FilingStatus, income: Dollars, rate28: Dollars, unrecaptured1250: Dollars)
    requires income >= 0 && rate28 >= 0 && unrecaptured1250 >= 0
    ensures Clause_1_h_1_Parts(status, income, Gains(0, 0, rate28, unrecaptured1250)) == Parts(income, 0, 0, 0, 0, 0)
  {}

  // With no gain and no dividends the tax is that of the rates or the table, by either method.
  lemma NoGainNoChange(status: FilingStatus, income: Dollars, rate28: Dollars, unrecaptured1250: Dollars, way: WholeDollars)
    requires income >= 0 && rate28 >= 0 && unrecaptured1250 >= 0
    ensures TaxByMethod(status, income, Gains(0, 0, rate28, unrecaptured1250), way) == Rates.TaxOn(income, status)
  {
    NoGainIsAllOrdinary(status, income, rate28, unrecaptured1250);
    LinesStayWhole(Rates.Clause_3_c_TaxCents(income, status), way);
    ZeroStaysZero(way);
    hide *;
    reveal TaxByMethod(), Clause_1_h_1_TaxCents(), Clause_1_h_1_SumCents(), Clause_6102_a_WholeDollars(), Rates.TaxOn();
    reveal CENTS_PER_DOLLAR, Rates.CENTS_PER_DOLLAR, ValidGains(), Min();
  }

  lemma ZeroStaysZero(way: WholeDollars)
    ensures Clause_6102_c_WorksheetLine(0, way) == 0
  {}

  // A rounded line is whole dollars, and at most 50 cents from the amount.
  lemma RoundedLine(amount: Cents) returns (dollars: Dollars)
    ensures Clause_6102_c_WorksheetLine(amount, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * dollars
    ensures -PERCENT <= HALVES * (CENTS_PER_DOLLAR * dollars - amount) <= PERCENT
  {
    dollars := RoundRatio(amount, CENTS_PER_DOLLAR);
  }

  // 20 percent of whole dollars ends in 0, 20, 40, 60 or 80 cents, so its rounding moves less than 50 cents.
  lemma RoundedLineAt20Percent(gain: Dollars) returns (dollars: Dollars)
    ensures Clause_6102_c_WorksheetLine(RATE_h1D.value * gain, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * dollars
    ensures -PERCENT < HALVES * (CENTS_PER_DOLLAR * dollars - RATE_h1D.value * gain) < PERCENT
  {
    dollars := RoundRatio(RATE_h1D.value * gain, CENTS_PER_DOLLAR);
  }

  const TWO_DOLLARS_AND_A_HALF: Cents := (HALVES + HALVES + 1) * PERCENT / HALVES

  lemma SumsAreNear(status: FilingStatus, p: Parts) returns (dollars: Dollars)
    requires p.ordinary >= 0
    ensures Clause_1_h_1_SumCents(status, p, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * dollars
    ensures -TWO_DOLLARS_AND_A_HALF < CENTS_PER_DOLLAR * dollars - Clause_1_h_1_SumCents(status, p, RoundTheTaxOnce) < TWO_DOLLARS_AND_A_HALF
  {
    var ordinary := RoundedLine(Rates.Clause_3_c_TaxCents(p.ordinary, status));
    var at15 := RoundedLine(RATE_h1C.value * p.at15);
    var at20 := RoundedLineAt20Percent(p.at20);
    var at25 := RoundedLine(RATE_h1E.value * p.at25);
    var at28 := RoundedLine(RATE_h1F.value * p.at28);
    dollars := ordinary + at15 + at20 + at25 + at28;
    hide *;
    reveal Clause_1_h_1_SumCents(), Clause_6102_c_WorksheetLine(), HALVES, PERCENT, CENTS_PER_DOLLAR, TWO_DOLLARS_AND_A_HALF;
  }

  // The two lawful amounts are never more than $2 apart.
  lemma TheTwoMethodsAreNear(status: FilingStatus, income: Dollars, g: Gains)
    requires income >= 0 && ValidGains(g)
    ensures -HALVES <= TaxByMethod(status, income, g, RoundEachWorksheetLine) - TaxByMethod(status, income, g, RoundTheTaxOnce) <= HALVES
  {
    hide *;
    reveal ValidGains();
    EachDollarHasOneRate(status, income, g);
    var sum := SumsAreNear(status, Clause_1_h_1_Parts(status, income, g));
    var ordinary := RoundedLine(Rates.Clause_3_c_TaxCents(income, status));
    var dollars := Min(ordinary, sum);
    var once := Clause_1_h_1_TaxCents(status, income, g, RoundTheTaxOnce);
    reveal HALVES, PERCENT, CENTS_PER_DOLLAR, TWO_DOLLARS_AND_A_HALF;
    MinOfSums(status, income, g, ordinary, sum);
    Near(dollars, once);
    reveal TaxByMethod(), Clause_6102_a_WholeDollars();
  }

  // The smaller of two amounts moves no more than the two do.
  lemma MinOfSums(status: FilingStatus, income: Dollars, g: Gains, ordinary: Dollars, sum: Dollars)
    requires income >= 0 && ValidGains(g)
    requires Clause_1_h_1_Parts(status, income, g).ordinary >= 0
    requires var tax := Rates.Clause_3_c_TaxCents(income, status);
             && Clause_6102_c_WorksheetLine(tax, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * ordinary
             && -PERCENT <= HALVES * (CENTS_PER_DOLLAR * ordinary - tax) <= PERCENT
    requires var p := Clause_1_h_1_Parts(status, income, g);
             && Clause_1_h_1_SumCents(status, p, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * sum
             && -TWO_DOLLARS_AND_A_HALF < CENTS_PER_DOLLAR * sum - Clause_1_h_1_SumCents(status, p, RoundTheTaxOnce) < TWO_DOLLARS_AND_A_HALF
    ensures Clause_1_h_1_TaxCents(status, income, g, RoundEachWorksheetLine) == CENTS_PER_DOLLAR * Min(ordinary, sum)
    ensures -TWO_DOLLARS_AND_A_HALF < CENTS_PER_DOLLAR * Min(ordinary, sum) - Clause_1_h_1_TaxCents(status, income, g, RoundTheTaxOnce) < TWO_DOLLARS_AND_A_HALF
  {
    hide *;
    reveal Clause_1_h_1_TaxCents(), Clause_6102_c_WorksheetLine(), Min();
    reveal HALVES, PERCENT, CENTS_PER_DOLLAR, TWO_DOLLARS_AND_A_HALF;
  }

  lemma Near(dollars: Dollars, once: Cents)
    requires -TWO_DOLLARS_AND_A_HALF < CENTS_PER_DOLLAR * dollars - once < TWO_DOLLARS_AND_A_HALF
    ensures -HALVES <= RoundRatio(CENTS_PER_DOLLAR * dollars, CENTS_PER_DOLLAR) - RoundRatio(once, CENTS_PER_DOLLAR) <= HALVES
  {}

  // The losses of § 1(h)(4)(B) use up the gain at 28 percent first, then the gain at 25 percent, and each
  // dollar of loss counts once.
  lemma LossesTakeTheHighestRateFirst(f: Facts)
    requires ValidFacts(f) && Clause_1_h_4_A_Gains(f) >= 0
    ensures var at25 := Clause_1_h_8_AfterRecapture(f.realProperty) + f.realProperty.otherProperty;
            && Clause_1_h_4_Rate28Gain(f) + Clause_1_h_6_Unrecaptured1250Gain(f)
               == Pos(Clause_1_h_4_A_Gains(f) + at25 - Clause_1_h_4_B_Losses(f))
            && (Clause_1_h_4_Rate28Gain(f) > 0 ==> Clause_1_h_6_Unrecaptured1250Gain(f) == at25)
  {
    BuildingsAreNotNegative(f.realProperty.buildings);
  }

  lemma BuildingsAreNotNegative(buildings: seq<SoldBuilding>)
    ensures Clause_1_h_6_A_i_Buildings(buildings) >= 0
  {}

  // The instructions of worksheet line 2: an exclusion of 50 percent counts in full, one of 60 percent for
  // two thirds, one of 75 percent for one third, and one of 100 percent not at all.
  lemma Section1202AsTheWorksheetSaysIt(excluded: Dollars)
    requires excluded >= 0
    ensures Section1202GainTimesCommon([SmallBusinessStock(excluded, EXCLUDED_a1.value)]) == COMMON * excluded
    ensures (1 + 1 + 1) * Section1202GainTimesCommon([SmallBusinessStock(excluded, EXCLUDED_a2.value)]) == (1 + 1) * COMMON * excluded
    ensures (1 + 1 + 1) * Section1202GainTimesCommon([SmallBusinessStock(excluded, EXCLUDED_a3.value)]) == COMMON * excluded
    ensures Section1202GainTimesCommon([SmallBusinessStock(excluded, EXCLUDED_a4.value)]) == 0
  {}

  // The Qualified Dividends and Capital Gain Tax Worksheet, lines 4 to 22. `line4` is lines 2 and 3 added.
  function QualifiedDividendsWorksheet(status: FilingStatus, line1: Dollars, line4: Dollars): Parts {
    var line5 := Pos(line1 - line4);
    var line6 := Clause_1_j_5_B_i_MaximumZeroRateAmount(status, TAX_YEAR);
    var line7 := Min(line1, line6);
    var line8 := Min(line5, line7);
    var line9 := line7 - line8;
    var line10 := Min(line1, line4);
    var line11 := line9;
    var line12 := line10 - line11;
    var line13 := Clause_1_j_5_B_ii_Maximum15PercentAmount(status, TAX_YEAR);
    var line14 := Min(line1, line13);
    var line15 := line5 + line9;
    var line16 := Pos(line14 - line15);
    var line17 := Min(line12, line16);
    var line19 := line9 + line17;
    var line20 := line10 - line19;
    Parts(line5, line9, line17, line20, 0, 0)
  }

  // With no gain at 25 or 28 percent the worksheet gives the statute's amounts, on every return.
  lemma TheQualifiedDividendsWorksheetIsRight(status: FilingStatus, income: Dollars, dividends: Dollars, gain: Dollars)
    requires income >= 0 && dividends >= 0 && gain >= 0
    ensures QualifiedDividendsWorksheet(status, income, dividends + gain)
            == Clause_1_h_1_Parts(status, income, Gains(dividends, gain, 0, 0))
  {}

  // The Schedule D Tax Worksheet, lines 9 to 42, with its three skips. `line6` and `line9` are the
  // dividends and the gain after the election, `line18` and `line19` those of Schedule D.
  function ScheduleDTaxWorksheet(status: FilingStatus, line1: Dollars, line6: Dollars, line9: Dollars, scheduleD18: Dollars, scheduleD19: Dollars): Parts {
    var line10 := line6 + line9;
    var line11 := scheduleD18 + scheduleD19;
    var line12 := Min(line9, line11);
    var line13 := line10 - line12;
    var line14 := Pos(line1 - line13);
    var line15 := Clause_1_j_5_B_i_MaximumZeroRateAmount(status, TAX_YEAR);
    var line16 := Min(line1, line15);
    var line17 := Min(line14, line16);
    var line18 := Pos(line1 - line10);
    var line19 := Clause_1_h_1_A_ii_I_TaxedBelow25Percent(status, line1);
    var line20 := Min(line14, line19);
    var line21 := Max(line18, line20);
    var line22 := line16 - line17;
    // "If lines 1 and 16 are the same, skip lines 23 through 43".
    if line1 == line16 then Parts(line21, line22, 0, 0, 0, 0) else
    var line23 := Min(line1, line13);
    var line25 := Pos(line23 - line22);
    var line26 := Clause_1_j_5_B_ii_Maximum15PercentAmount(status, TAX_YEAR);
    var line27 := Min(line1, line26);
    var line28 := line21 + line22;
    var line29 := Pos(line27 - line28);
    var line30 := Min(line25, line29);
    var line32 := line22 + line30;
    // "If lines 1 and 32 are the same, skip lines 33 through 43".
    if line1 == line32 then Parts(line21, line22, line30, 0, 0, 0) else
    var line33 := line23 - line32;
    var line35 := Min(line9, scheduleD19);
    var line36 := line10 + line21;
    var line38 := Pos(line36 - line1);
    // "If Schedule D, line 19, is zero or blank, skip lines 35 through 40".
    var line39 := if scheduleD19 == 0 then 0 else Pos(line35 - line38);
    var line41 := line21 + line22 + line30 + line33 + line39;
    // "If Schedule D, line 18, is zero or blank, skip lines 41 through 43".
    var line42 := if scheduleD18 == 0 then 0 else line1 - line41;
    Parts(line21, line22, line30, line33, line39, line42)
  }

  // The worksheet gives the statute's amounts, on every return. So no skip leaves income without a tax.
  lemma TheScheduleDTaxWorksheetIsRight(status: FilingStatus, income: Dollars, g: Gains)
    requires income >= 0 && ValidGains(g)
    ensures ScheduleDTaxWorksheet(status, income, g.dividends, g.gain, g.rate28, g.unrecaptured1250)
            == Clause_1_h_1_Parts(status, income, g)
  {}

  // The amounts that the statute derives are those that the worksheets print.
  lemma TheDerivedAmountsAreThePrintedOnes()
    ensures Clause_1_j_5_B_i_MaximumZeroRateAmount(Single, TAX_YEAR) == PRINTED_ZERO_END_OTHER.value
    ensures Clause_1_j_5_B_i_MaximumZeroRateAmount(MFS, TAX_YEAR) == PRINTED_ZERO_END_OTHER.value
    ensures Rates.Clause_1_j_3_TableFor(MFJ, TAX_YEAR).end4 == PRINTED_BELOW_25_JOINT.value
    ensures Rates.Clause_1_j_3_TableFor(QSS, TAX_YEAR).end4 == PRINTED_BELOW_25_JOINT.value
    ensures Rates.Clause_1_j_3_TableFor(Single, TAX_YEAR).end4 == PRINTED_BELOW_25_OTHER.value
    ensures Rates.Clause_1_j_3_TableFor(MFS, TAX_YEAR).end4 == PRINTED_BELOW_25_OTHER.value
    ensures Rates.Clause_1_j_3_TableFor(HOH, TAX_YEAR).end4 == PRINTED_BELOW_25_HEAD.value
  {}

  // The brackets that end where the 24 percent ends are those below 25 percent, and the next one is not.
  lemma TheFourthRateIsTheLastBelow25Percent()
    ensures Rates.RATE_4.value < RATE_h1E.value <= Rates.RATE_5.value
  {}

  function IndexedAmount(base: Dollars, now: Dollars): Rates.Indexed {
    Rates.Indexed(base, now, ROUNDING_j5C.value)
  }

  // § 1(j)(5)(C) indexes these amounts from 2017, as § 1(j)(3)(B)(i) did all brackets of 2025. One
  // adjustment gives all of them, and half of $479,000 raised by itself is among them.
  lemma TheAmountsOf2025AreTheIndexedOnes()
    ensures Rates.AllFromOneAdjustment(
      [IndexedAmount(ZERO_END_JOINT.value, ZERO_END_JOINT_2025.value),
       IndexedAmount(ZERO_END_HEAD.value, ZERO_END_HEAD_2025.value),
       IndexedAmount(FIFTEEN_END_JOINT.value, FIFTEEN_END_JOINT_2025.value),
       IndexedAmount(FIFTEEN_END_HEAD.value, FIFTEEN_END_HEAD_2025.value),
       IndexedAmount(FIFTEEN_END_OTHER.value, FIFTEEN_END_SINGLE_2025.value),
       IndexedAmount(FIFTEEN_END_JOINT.value / HALVES, FIFTEEN_END_SEPARATE_2025.value)]
      + Rates.IndexedEnds(MFJ) + Rates.IndexedEnds(HOH) + Rates.IndexedEnds(Single) + Rates.IndexedEnds(MFS))
  {}

  // ---------------------------------------------------------------------------
  // Sources of each clause, and the subdivisions that are not here
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1_h_11_B_QualifiedDividends", [
        IrsSourceIds.USC_s1__h_11_B,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_3a__b01,
        IrsSourceIds.CFR_s301_6102_1__c
      ]),
      ClauseCitation("Clause_1_h_2_GainAfterElection", [
        IrsSourceIds.USC_s1__h_2,
        IrsSourceIds.CORPUS_irs_4952_form_2025__line_4g__b03,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b02
      ]),
      ClauseCitation("Clause_1_h_11_D_DividendsAfterElection", [
        IrsSourceIds.USC_s1__h_11_D,
        IrsSourceIds.CORPUS_irs_4952_form_2025__line_4g__b03,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b02
      ]),
      ClauseCitation("Clause_1_h_7_Section1202Gain", [
        IrsSourceIds.USC_s1__h_7,
        IrsSourceIds.USC_s1202__a_1,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_18__b02
      ]),
      ClauseCitation("Clause_1_h_4_A_Gains", [
        IrsSourceIds.USC_s1__h_4,
        IrsSourceIds.USC_s1__h_5,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_18__b01
      ]),
      ClauseCitation("Clause_1_h_4_B_Losses", [
        IrsSourceIds.USC_s1__h_4,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_18__b03
      ]),
      ClauseCitation("Clause_1_h_4_Rate28Gain", [
        IrsSourceIds.USC_s1__h_4,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_18__b03
      ]),
      ClauseCitation("Clause_1_h_6_A_i_Buildings", [
        IrsSourceIds.USC_s1__h_6,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__unrecaptured_section_1250_gain_worksheet_line_19__b01
      ]),
      ClauseCitation("Clause_1_h_6_B_BusinessProperty", [
        IrsSourceIds.USC_s1__h_6,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__unrecaptured_section_1250_gain_worksheet_line_19__b02
      ]),
      ClauseCitation("Clause_1_h_8_AfterRecapture", [
        IrsSourceIds.USC_s1__h_8,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__unrecaptured_section_1250_gain_worksheet_line_19__b02
      ]),
      ClauseCitation("Clause_1_h_6_Unrecaptured1250Gain", [
        IrsSourceIds.USC_s1__h_6,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__unrecaptured_section_1250_gain_worksheet_line_19__b03,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__unrecaptured_section_1250_gain_worksheet_line_19__b04
      ]),
      ClauseCitation("Clause_1_h_11_A_NetCapitalGain", [
        IrsSourceIds.USC_s1__h_11_A
      ]),
      ClauseCitation("Clause_1_h_3_AdjustedNetCapitalGain", [
        IrsSourceIds.USC_s1__h_3
      ]),
      ClauseCitation("Clause_1_j_5_B_i_MaximumZeroRateAmount", [
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1_j_5_B_ii_Maximum15PercentAmount", [
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1_h_1_A_ii_I_TaxedBelow25Percent", [
        IrsSourceIds.USC_s1__h_1_A,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet__b03
      ]),
      ClauseCitation("Clause_1_h_1_Parts", [
        IrsSourceIds.USC_s1__h_1_A,
        IrsSourceIds.USC_s1__h_1_B,
        IrsSourceIds.USC_s1__h_1_C,
        IrsSourceIds.USC_s1__h_1_D,
        IrsSourceIds.USC_s1__h_1_E,
        IrsSourceIds.USC_s1__h_1_F,
        IrsSourceIds.USC_s1__j_5_A
      ]),
      ClauseCitation("Clause_1_h_1_SumCents", [
        IrsSourceIds.USC_s1__h_1_A,
        IrsSourceIds.USC_s1__h_1_C,
        IrsSourceIds.USC_s1__h_1_D,
        IrsSourceIds.USC_s1__h_1_E,
        IrsSourceIds.USC_s1__h_1_F,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b03,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet_continued_keep_for_your_records__b02
      ]),
      ClauseCitation("Clause_1_h_1_TaxCents", [
        IrsSourceIds.USC_s1__h_1,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b04,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__schedule_d_tax_worksheet_continued_keep_for_your_records__b03
      ]),
      ClauseCitation("Clause_6102_c_WorksheetLine", [
        IrsSourceIds.USC_s6102__c,
        IrsSourceIds.CFR_s301_6102_1__c,
        IrsSourceIds.CFR_s301_6102_1__a,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__rounding_off_to_whole__b01
      ]),
      ClauseCitation("Clause_6102_a_WholeDollars", [
        IrsSourceIds.USC_s6102__a
      ])
    ]
  }

  const ORDINARY_RATES: string := "The rates on ordinary income: IRC_001j_RateSchedule, which this module calls"
  const INDEXING: string := "How prices give the cost-of-living adjustment. The amounts for 2025 are taken as printed, and a lemma checks that one adjustment gives them all"
  const KIDDIE_TAX: string := "The tax of a child with unearned income, and the parent's election on Form 8814 (IRC_001g_KiddieTax). The engine computes both. No module here covers them"
  const WHICH_DIVIDENDS: string := "Which dividends qualify. The payer decides it and reports the amount (Form 1099-DIV box 1b, Schedule K-1). The holding period of the shareholder, which a payer cannot know in full, is not checked here, and the engine has no fact for it"
  const NOT_AFTER_2017: string := "Subsection (j)(1)(A): subsection (i) shall not apply after 2017"
  const ESTATES: string := "The tax of an estate or a trust. The module is for an individual's return"

  // What Form 1040 line 16 adds to the tax on taxable income.
  const OTHER_TAXES_1: string := "Form 1040 line 16 adds the taxes of Forms 8814 and 4972, of section 962, of an education credit recapture and of section 1291 (Form 8621). The module gives the tax on taxable income only. The sweep takes each of them off line 16 and prints its amount"
  const OTHER_TAXES_2: string := "Form 1040 line 16 also adds the tax of Form 8978 (section 6226). The sweep takes it off and prints its amount"
  const OTHER_TAXES_3: string := "Form 1040 line 16 also adds a tax triggered under section 965(i). No scenario has one"

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_001h_CapitalGains",
      coveredSections := [IrsSourceIds.SEC_USC_s1],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b01, OTHER_TAXES_1),
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b02, OTHER_TAXES_2),
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__single_1__b02, OTHER_TAXES_3),
        OutOfScopeBlock(IrsSourceIds.USC_s1__a, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__b, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__c, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__d, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__e, ESTATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_1, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_2, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_3, INDEXING),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_4, INDEXING),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_5, INDEXING),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_6, INDEXING),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_7, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_8, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_1, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_2, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_3, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_A, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_B, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_C, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_5, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_6, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_A, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_B, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_C, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_9, "Authority to write regulations on gains that a fund, a partnership or another entity passes on. Their amounts are inputs here"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_10, "Which entities pass gains on, for the regulations of paragraph (9). It has no amount"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_i, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_ii, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_iii, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_i, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_ii, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iii, WHICH_DIVIDENDS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iv, "The limit of the foreign tax credit with dividends at the lower rates (Form 1116). No module here covers it"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_A, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_B, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_C, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_2, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_A, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_B, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_C, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_4, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_1, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_A, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_B, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_C, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_D, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_E, ESTATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_F, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_3, ORDINARY_RATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_4, "Repealed by Pub. L. 116-94. It has no text"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_6, "No blend of two years' rates under section 15. No rate changes in 2025")
      ]
    )
  }
}
