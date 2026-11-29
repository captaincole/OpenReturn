/*
 * FTB 3870 line 1: one credit the $5,000,000 business credit limitation
 * disallowed and that the taxpayer elects to have refunded in later years
 * (ca-3870-inst-2025::sec::a-purpose::b01). The election itself is
 * CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY (caPrisonInmateLabor.ts): one
 * answer for the return.
 *
 * The limit applies to the total of all business credits, and the taxpayer
 * chooses the order of the credits in Schedule P (540) Section B2
 * (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01), so the
 * engine does not split the disallowed amount among the credits. The
 * taxpayer states the amount each credit form shows on its line "Credit
 * amount to be elected as refundable in future years"
 * (ca-3870-inst-2025::sec::line-1::b01). FTB 3870 uses a stated amount only
 * where the engine does not figure that line itself (FTB 3507 line 6c is
 * figured). No document comes with it: it is a line of the taxpayer's own
 * credit form.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface CaRefundableCreditElectionFactValue {
  /*
   * Column (b): the credit code from the Credit Table of Schedule P (540)
   * (ca-540-sched-p-inst-2025::sec::credit-table::b01), three digits ("213").
   */
  creditCode: string;
  /*
   * Column (c): the amount on the credit form's line "Credit amount to be
   * elected as refundable in future years", as stated, with cents. 0 says the
   * limit disallowed none of this credit.
   */
  amount: number;
  /*
   * The credit was assigned to the taxpayer and claimed on FTB 3544, Part B:
   * "List credits that were assigned to you ... separately"
   * (ca-3870-inst-2025::sec::line-1::b01). Absent: the taxpayer generated it,
   * carried it over or received it from a pass-through entity.
   */
  assignedOnFtb3544?: boolean;
}

export interface CaRefundableCreditElectionFact {
  key: string;
  value: CaRefundableCreditElectionFactValue;
}

const ELECTION_CATEGORY = "state_local_tax";
const ELECTION_PREFIX = "ca_refundable_credit_election.";

export function makeCaRefundableCreditElectionFactKey(slug: string): string {
  return `${ELECTION_PREFIX}${slug}`;
}

export function isCaRefundableCreditElectionFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === ELECTION_PREFIX && parts[1] !== "";
}

/* Every stated credit, in the order recorded. */
export function getCaRefundableCreditElectionFacts(
  facts: ReadonlyArray<FactRow>,
): CaRefundableCreditElectionFact[] {
  return facts
    .filter(
      (row) => row.category === ELECTION_CATEGORY && isCaRefundableCreditElectionFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaRefundableCreditElectionFactValue }));
}
