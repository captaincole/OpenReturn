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
 * Nominee amounts and the accrued-interest, bond-premium and OID adjustments
 * (::line-1a::b01, ::line-2a::b01, ::line-3::b03) have no field: the engine
 * does not model them.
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
   * Answer: the child files a joint return for 2025, which bars the election
   * (::general-instructions::b01; 26 U.S.C. 1(g)(2)(C)). Asked only when the
   * child is not on this return's Dependents table: a dependent who must file
   * has filed no joint return (26 U.S.C. 152(b)(2)).
   */
  filesJointReturn?: boolean;
  /*
   * Answer, of an unmarried parent the child lived with: the child's other
   * parent, not married to the filer, lived with the filer and the child all
   * year (::parents-who-don-t-file-a-joint-return::b03, "Parents never married").
   */
  livedWithOtherParent?: boolean;
  /*
   * Answer: the filer's taxable income is higher than the other parent's (or
   * the spouse's). Asked on a separate return (::b01, "Parents are married";
   * 26 U.S.C. 1(g)(5)(B)) and when livedWithOtherParent is true.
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
