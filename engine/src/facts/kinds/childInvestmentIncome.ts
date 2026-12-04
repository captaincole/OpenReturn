/*
 * Form 8814: one fact per child whose interest and dividends the parents may
 * report on their own return. It holds the totals of the child's Forms 1099-INT
 * and 1099-DIV, and the answers the election needs that no document gives
 * (irs-8814-inst-2025::sec::general-instructions::b01). The key names the
 * child's dependent fact (dependent.<slug>), which holds the name, SSN, date of
 * birth and full-time student status. Category dependents, so no sum of the
 * parents' own investment income counts it. California's FTB 3803 reads the
 * same fact, with the California fields at the end.
 *
 * The accrued-interest, bond-premium and OID adjustments (::line-1a::b01,
 * ::line-2a::b01, ::line-3::b03) have no field: the engine does not model
 * them. The nominee amounts below are read by FTB 3803 only; Form 8814 does
 * not read them yet.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface ChildInvestmentIncomeFactValue {
  /* Line 1a: taxable interest (1099-INT boxes 1 and 3). */
  taxableInterest?: number;
  /* Line 1b: tax-exempt interest (1099-INT box 8, 1099-DIV box 12). */
  taxExemptInterest?: number;
  /* The part of taxExemptInterest from specified private activity bonds (1099-INT box 9, 1099-DIV box 13). */
  privateActivityBondInterest?: number;
  /* Line 2a: ordinary dividends (1099-DIV box 1a), with any Alaska Permanent Fund dividends. */
  ordinaryDividends?: number;
  /* The Alaska Permanent Fund dividends included in ordinaryDividends: not investment income (Pub. 550). */
  alaskaPermanentFundDividends?: number;
  /* Line 2b: qualified dividends (1099-DIV box 1b). */
  qualifiedDividends?: number;
  /* Line 3: capital gain distributions (1099-DIV box 2a). */
  capitalGainDistributions?: number;
  /* The parts of capitalGainDistributions in 1099-DIV boxes 2b, 2c and 2d. */
  unrecapturedSection1250Gain?: number;
  section1202Gain?: number;
  collectiblesGain?: number;
  /* Federal income tax withheld (1099-INT and 1099-DIV box 4). */
  federalTaxWithheld?: number;
  /* Answer: estimated tax paid for 2025 under the child's name and SSN, a 2024 overpayment applied included. */
  estimatedTaxPaid?: boolean;
  /* Answer: the child had income other than interest and dividends (wages, for example). */
  hadOtherIncome?: boolean;
  /*
   * Answer: the parents do not report this child's income on Form 8814 though
   * they elect for another child. "You can make the election for one or more
   * children and not for others" (irs-8814-inst-2025::sec::general-instructions::b02).
   * True: the child files a return. Absent: the return's decision
   * (decisions.scope.must_file_8814) covers this child.
   */
  notElectedOnForm8814?: boolean;
  /*
   * Answer: the filer's taxable income is higher than the other parent's (or
   * the spouse's). Asked on a separate return (::b01, "Parents are married";
   * 26 U.S.C. 1(g)(5)(B)) and when livedWithOtherParent is true. Federal
   * only: California's answer is higherCaliforniaTaxableIncome.
   */
  higherTaxableIncome?: boolean;
  /*
   * Answer, on a joint return when the child lived with the filers half the
   * year or less: the spouse is the child's other parent. A noncustodial
   * parent's joint return with a new spouse cannot make the election
   * (::general-instructions::b03, ::parents-who-don-t-file-a-joint-return::b03).
   */
  spouseIsOtherParent?: boolean;
  /*
   * California (FTB 3803, ca-3803-inst-2025::sec::line-1a::b01, ::line-1b::b01).
   * The part of taxableInterest from U.S. savings bonds and Treasury obligations
   * (1099-INT box 3): California does not tax it, so it moves to FTB 3803 line 1b.
   */
  usObligationInterest?: number;
  /*
   * The part of taxExemptInterest that California taxes: interest on another
   * state's bonds, and exempt-interest dividends California does not exempt
   * (1099-INT box 8 or 1099-DIV box 12 with another state in the state box).
   * It moves to FTB 3803 line 1a.
   */
  taxExemptInterestTaxedByCalifornia?: number;
  /* California tax withheld (1099-INT box 17, 1099-DIV box 16): backup withholding bars FTB 3803. */
  stateTaxWithheld?: number;
  /* Answer: California estimated tax paid for 2025 under the child's name, a 2024 California overpayment applied included. */
  californiaEstimatedTaxPaid?: boolean;
  /*
   * The part of ordinaryDividends that a fund paid from U.S. obligation
   * interest and California exempts (R&TC section 17145; the fund's annual
   * statement gives the share). It moves from FTB 3803 line 2 to line 1b
   * (ca-3803-inst-2025::sec::line-1b::b01).
   */
  usObligationDividends?: number;
  /*
   * The parts of taxableInterest, ordinaryDividends and capitalGainDistributions
   * the child received as a nominee for another person. Both forms leave them
   * out: "Do not include amounts received as a nominee in the total for line
   * 1a" (irs-8814-inst-2025::sec::line-1a::b01, ::line-2a::b01, ::line-3::b03)
   * and "Do not include amounts received by your child as a nominee"
   * (ca-3803-inst-2025::sec::line-1a::b01, ::line-2::b01, ::line-3::b01).
   */
  nomineeInterest?: number;
  nomineeOrdinaryDividends?: number;
  nomineeCapitalGainDistributions?: number;
  /*
   * Answer: the parents elect FTB 3803 for another child but not for this one
   * ("You can make the election for one or more children and not for others",
   * ca-3803-inst-2025::sec::c-how-to-make-the-election::b01). Absent: the
   * election covers this child.
   */
  notElectedOnFtb3803?: boolean;
  /*
   * Answer: the child files a joint return for 2025, which bars both elections
   * ("The child does not file a joint return for 2025",
   * irs-8814-inst-2025::sec::general-instructions::b01; 26 U.S.C. 1(g)(2)(C);
   * "Does not file a joint return for 2025", ca-3803-inst-2025::sec::a-purpose::b01).
   * Asked only for a child who is not the filer's claimed dependent: a
   * dependent required to file has filed no joint return (26 U.S.C. 152(b)(2)).
   */
  filesJointReturn?: boolean;
  /*
   * Answer of an unmarried parent (single, head of household or qualifying
   * surviving spouse) who had custody: the child's other parent, not married to
   * the filer, lived with the filer and the child during the year. Both forms
   * then allow the election only to the parent with the higher taxable income
   * ("If you and the child's other parent were not married but lived together
   * during the year with the child", irs-8814-inst-2025::sec::general-instructions::b03;
   * the same words in ca-3803-inst-2025::sec::b-parents-who-qualify-to-make-the-election::b02).
   */
  livedWithOtherParent?: boolean;
  /*
   * Answer: the filer's California taxable income is higher than the spouse's
   * or RDP's on a separate return, or than the other parent's when unmarried
   * parents lived together with the child (::b-parents-who-qualify-to-make-the-election::b01, ::b02).
   */
  higherCaliforniaTaxableIncome?: boolean;
}

/*
 * The child's own interest, ordinary dividends and capital gain distributions:
 * the totals less what the child received as a nominee, which both Form 8814
 * and FTB 3803 leave out (nomineeInterest above). Cents kept; undefined when
 * the total is.
 */
export function lessNomineeAmounts(income: ChildInvestmentIncomeFactValue): {
  taxableInterest?: number;
  ordinaryDividends?: number;
  capitalGainDistributions?: number;
} {
  const less = (total: number | undefined, nominee: number | undefined) =>
    total === undefined ? undefined : total - (nominee ?? 0);
  return {
    taxableInterest: less(income.taxableInterest, income.nomineeInterest),
    ordinaryDividends: less(income.ordinaryDividends, income.nomineeOrdinaryDividends),
    capitalGainDistributions: less(
      income.capitalGainDistributions,
      income.nomineeCapitalGainDistributions,
    ),
  };
}

export interface ChildInvestmentIncomeFact {
  dependentSlug: string;
  income: ChildInvestmentIncomeFactValue;
  factKey: string;
}

const CHILD_INCOME_CATEGORY = "dependents";
const KEY_START = "dependent.";
const KEY_END = ".investment_income";

export function makeChildInvestmentIncomeFactKey(dependentSlug: string): string {
  return `${KEY_START}${dependentSlug}${KEY_END}`;
}

/* The dependent slug between the key's start and end, with no dot; undefined for any other key. */
function dependentSlugOf(key: string): string | undefined {
  if (!key.startsWith(KEY_START) || !key.endsWith(KEY_END)) return undefined;
  const slug = key.slice(KEY_START.length, key.length - KEY_END.length);
  return slug === "" || slug.includes(".") ? undefined : slug;
}

export function isChildInvestmentIncomeFactKey(key: string): boolean {
  return dependentSlugOf(key) !== undefined;
}

/* Every child's investment income fact, in the order recorded: the order of the Forms 8814. */
export function getChildInvestmentIncomeFacts(
  facts: ReadonlyArray<FactRow>,
): ChildInvestmentIncomeFact[] {
  return facts.flatMap((row) => {
    const slug = dependentSlugOf(row.key);
    return row.category === CHILD_INCOME_CATEGORY && slug !== undefined
      ? [
          {
            dependentSlug: slug,
            income: row.value as ChildInvestmentIncomeFactValue,
            factKey: row.key,
          },
        ]
      : [];
  });
}
