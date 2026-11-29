/*
 * Part III, the annual statement of a person who expatriated before 2025
 * (irs-8854-inst-2025::sec::part-iii-annual-expatriation::b01): property whose
 * tax was deferred (line 1), eligible deferred compensation distributions
 * (line 2) and nongrantor trust distributions (line 3).
 */

import type {
  DeferredPropertyRow,
  ExpatriateDistribution,
  ExpatriationAnnualValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { printedDate } from "../4797/dates.js";
import type { Form8854Figures } from "./filingInfo.js";
import { DISTRIBUTION_ROWS, PROPERTY_ROWS } from "./gaps.js";
import { figuresLine, noBox, rowLine, yesBox, type Bindings, type Value } from "./printed.js";

const annualGap = (figures: Form8854Figures) => figures.annualGap;
const propertiesOf = (figures: Form8854Figures) => figures.annual?.deferredProperties;

/*
 * Line 1 (line-1-5::b01): columns (a) to (c) from the earlier Form 8854 for
 * each property whose tax was deferred, and column (d) for a 2025 disposition.
 */
const PROPERTY_COLUMNS: Record<string, (row: DeferredPropertyRow) => Value> = {
  col_a_property_description: (row) => row.description,
  col_b_prior_mtm_gain_loss: (row) => roundDollars(row.priorGainOrLoss),
  col_c_prior_tax_deferred: (row) => roundDollars(row.priorTaxDeferred),
  col_d_disposition_date: (row) =>
    row.dispositionDate === undefined ? undefined : printedDate(row.dispositionDate),
};

function line1Rows(): Bindings {
  const bindings: Record<string, unknown> = {};
  for (let index = 0; index < PROPERTY_ROWS; index += 1) {
    for (const [column, cell] of Object.entries(PROPERTY_COLUMNS)) {
      bindings[`3.part3.1_row${index + 1}_${column}`] = rowLine(
        propertiesOf,
        annualGap,
        index,
        cell,
      );
    }
  }
  return bindings as Bindings;
}

interface DistributionTable {
  /* Whether the line applies: an item reported on an earlier Form 8854. */
  applies: (annual: ExpatriationAnnualValue) => boolean;
  rows: (annual: ExpatriationAnnualValue) => ExpatriateDistribution[] | undefined;
}

/*
 * Lines 2 and 3 (line-2-5::b01, line-3-4::b01): Yes with any 2025 distribution,
 * No with none; asked of a person who has such an item ("If you have an item of
 * eligible deferred compensation, complete line 2", "If you are a beneficiary
 * of a nongrantor trust, complete line 3", the face). Each row is the amount
 * and the tax withheld at source.
 */
function distributionBindings(line: 2 | 3, table: DistributionTable): Bindings {
  const received = (figures: Form8854Figures) => {
    const { annual } = figures;
    if (annual === undefined || !table.applies(annual)) return undefined;
    return (table.rows(annual) ?? []).length > 0;
  };
  const prefix = line === 2 ? "4.part3.2" : "4.part3.3";
  const answer = line === 2 ? "eligible_deferred_comp" : "nongrantor_trust";
  const rowsOf = (figures: Form8854Figures) =>
    figures.annual && table.applies(figures.annual) ? table.rows(figures.annual) : undefined;
  const bindings: Record<string, unknown> = {
    [`${prefix}_${answer}_yes`]: figuresLine((figures) => yesBox(received(figures))),
    [`${prefix}_${answer}_no`]: figuresLine((figures) => noBox(received(figures))),
  };
  for (let index = 0; index < DISTRIBUTION_ROWS; index += 1) {
    bindings[`${prefix}_row${index + 1}_distribution`] = rowLine(
      rowsOf,
      annualGap,
      index,
      (row: ExpatriateDistribution) => roundDollars(row.amount),
    );
    bindings[`${prefix}_row${index + 1}_withheld`] = rowLine(
      rowsOf,
      annualGap,
      index,
      (row: ExpatriateDistribution) => roundDollars(row.withheld),
    );
  }
  return bindings as Bindings;
}

export const partIIIBindings: Bindings = {
  ...line1Rows(),
  ...distributionBindings(2, {
    applies: (annual) => annual.hasEligibleDeferredCompensation,
    rows: (annual) => annual.eligibleDeferredCompensationDistributions,
  }),
  ...distributionBindings(3, {
    applies: (annual) => annual.isNongrantorTrustBeneficiary,
    rows: (annual) => annual.nongrantorTrustDistributions,
  }),
};
