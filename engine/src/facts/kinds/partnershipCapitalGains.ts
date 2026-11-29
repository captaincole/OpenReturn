/*
 * Schedule D (Form 1065): a partnership's own capital gains and losses, as the
 * partnership states them for its own return (Form 1065 or Form 8865). One fact
 * per partnership, category other. The engine never prepares the partnership's
 * return: these are the partnership's totals, stated answers, so that its
 * Schedule D prints when the decision decisions.scope.must_file_1065_schedule_d
 * files it. They are never the individual's own sales: Form 8949, Schedule D
 * (Form 1040) and the 1099-B facts never read this fact, and a partner's share
 * reaches Form 1040 only through the Schedule K-1 facts.
 *
 * Each amount is optional: absent means the partnership has none, and its line
 * prints blank. Amounts keep their cents; the schedule rounds them.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * One totals row (lines 1a to 3, 8a to 10): the column (d), (e) and (g) totals
 * of the partnership's Forms 8949 with that box checked
 * (irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b05), or, on
 * lines 1a and 8a, of the Form 1099-B and 1099-DA sales with basis reported and
 * no adjustments that the partnership chose not to list on Form 8949 (b01–b02).
 */
export interface PartnershipSalesTotals {
  /* Column (d), proceeds (sales price). */
  proceeds: number;
  /* Column (e), cost or other basis. */
  cost: number;
  /* Column (g), the adjustments from Form 8949 column (g), signed. Never on lines 1a and 8a. */
  adjustments?: number;
}

/* Part I or Part II amounts other than the totals rows. */
interface PartnershipTermItems {
  /* Line 4 or 11: the gain from installment sales, Form 6252 line 26 or 37. A gain, never a loss. */
  installmentSaleGain?: number;
  /* Line 5 or 12: the gain or (loss) from like-kind exchanges, Form 8824. */
  likeKindExchange?: number;
  /*
   * Line 6 or 13: the partnership's share of the net gain or (loss) of other
   * partnerships, estates and trusts, specially allocated amounts included, from
   * their Schedules K-1 (irs-1065-schd-inst-2025::sec::lines-6-and-13-capital-gains-losses-from::b01).
   */
  otherPartnershipsShare?: number;
}

/* Part I: short-term, generally held one year or less. */
export interface PartnershipShortTerm extends PartnershipTermItems {
  /* Line 1a: Forms 1099-B and 1099-DA with basis reported, no adjustments, not on Form 8949. */
  basisReported?: PartnershipSalesTotals;
  /* Line 1b: Forms 8949 with box A or G checked. */
  boxAOrG?: PartnershipSalesTotals;
  /* Line 2: Forms 8949 with box B or H checked. */
  boxBOrH?: PartnershipSalesTotals;
  /* Line 3: Forms 8949 with box C or I checked. */
  boxCOrI?: PartnershipSalesTotals;
}

/* Part II: long-term, generally held more than one year. */
export interface PartnershipLongTerm extends PartnershipTermItems {
  /* Line 8a: Forms 1099-B and 1099-DA with basis reported, no adjustments, not on Form 8949. */
  basisReported?: PartnershipSalesTotals;
  /* Line 8b: Forms 8949 with box D or J checked. */
  boxDOrJ?: PartnershipSalesTotals;
  /* Line 9: Forms 8949 with box E or K checked. */
  boxEOrK?: PartnershipSalesTotals;
  /* Line 10: Forms 8949 with box F or L checked. */
  boxFOrL?: PartnershipSalesTotals;
  /*
   * Line 14: "the total capital gain distributions paid to the partnership
   * during the year" (irs-1065-schd-inst-2025::sec::line-14-capital-gain-distributions::b01).
   */
  capitalGainDistributions?: number;
}

export interface PartnershipCapitalGainsFactValue {
  /* "Name of partnership" (irs-1065-schd-face-2025::sec::face-header::b01). */
  partnershipName: string;
  /* The partnership's employer identification number, "00-0000000". */
  ein: string;
  /*
   * "Did the partnership dispose of any investment(s) in a qualified opportunity
   * fund during the tax year?" (face-header::b01). The form asks it of every
   * partnership, so the fact always states it.
   */
  disposedQofInvestment: boolean;
  shortTerm: PartnershipShortTerm;
  longTerm: PartnershipLongTerm;
}

export interface PartnershipCapitalGainsFact {
  key: string;
  value: PartnershipCapitalGainsFactValue;
}

const PARTNERSHIP_GAINS_CATEGORY = "other";
const PARTNERSHIP_GAINS_PREFIX = "partnership_capital_gains.";

export function makePartnershipCapitalGainsFactKey(partnershipSlug: string): string {
  return `${PARTNERSHIP_GAINS_PREFIX}${partnershipSlug}`;
}

export function isPartnershipCapitalGainsFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PARTNERSHIP_GAINS_PREFIX && parts[1] !== "";
}

/* Every partnership's totals, in the order recorded: the order of the printed copies. */
export function getPartnershipCapitalGainsFacts(
  facts: ReadonlyArray<FactRow>,
): PartnershipCapitalGainsFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PARTNERSHIP_GAINS_CATEGORY && isPartnershipCapitalGainsFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as PartnershipCapitalGainsFactValue }));
}
