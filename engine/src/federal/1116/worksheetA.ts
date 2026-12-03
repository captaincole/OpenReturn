/*
 * Worksheet A of the Form 1116 instructions: the U.S. capital loss adjustment
 * of a Schedule D filer's foreign capital gains. "Taxable income from sources
 * outside the United States shall include gain from the sale or exchange of
 * capital assets only to the extent of foreign source capital gain net
 * income" (usc-26-2025::sec::s904::b-2-A), and that is at most capital gain
 * net income (::b-3-A). "You must use Worksheet A, Worksheet B, or the
 * instructions under Capital Gains and Losses in Pub. 514"
 * (irs-1116-inst-2025::sec::schedule-d-filers::b04). Worksheet A applies with
 * no rate adjustment (b05, b06); the rate adjustment needs Worksheet B or Pub.
 * 514, which the engine does not figure (limitation.ts).
 *
 * The engine's foreign capital gains are a fund's capital gain distributions
 * from foreign sources (the foreign income statement): a gain in each
 * category, never a loss. A gain on a sale is U.S. source for a U.S. resident.
 */

import { roundDollars, roundToPlaces, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form1116Category, Form1116FilingInfo } from "./filingInfo.js";
import { RATIO_PLACES } from "./partI.js";
import type { Accessor } from "./returnAmounts.js";
import type { ForeignTaxSource } from "./sources.js";

/* The part of each category's foreign gain that goes on line 1a: line 8 (or 5) over line 1. */
export type CapitalGainShares = Partial<Record<Form1116Category, number>>;

type Gains = Partial<Record<Form1116Category, number>>;

const ELECTED_GAIN_GAP =
  "Form 4952 line 4g includes net capital gain in investment income, and each foreign long-term gain must first be reduced by the part of it elected there (irs-1116-inst-2025::sec::schedule-d-filers::b04); no fact says which gains were elected.";

/*
 * Lines 1 to 8 (irs-1116-inst-2025::sec::specific-instructions::b06 and the
 * line instructions after it): line 2 adds line 1; line 3 is Schedule D line
 * 16 less the net capital gain elected on Form 4952 line 4g, at least 0; line
 * 4 is line 2 less line 3. With line 2 or line 4 zero or less, each positive
 * line 1 goes on line 1a. With one category above 0, line 5 is its gain less
 * line 4; with two, line 6 is each line 1 over line 2 (four places), line 7 is
 * line 4 times line 6, and line 8 is line 1 less line 7.
 */
export function worksheetA(line1: Gains, line3Amount: number): Gains {
  const categories = (Object.keys(line1) as Form1116Category[]).filter(
    (category) => (line1[category] ?? 0) > 0,
  );
  const line2 = sum(...categories.map((category) => line1[category]));
  const line3 = Math.max(0, line3Amount);
  const line4 = line2 - line3;
  if (line2 <= 0 || line4 <= 0) return line1;
  if (categories.length === 1) {
    const [only] = categories;
    return { [only]: (line1[only] ?? 0) - line4 };
  }
  const line8 = (category: Form1116Category) => {
    const gain = line1[category] ?? 0;
    const line6 = roundToPlaces(gain / line2, RATIO_PLACES);
    return gain - roundDollars(line4 * line6);
  };
  return Object.fromEntries(categories.map((category) => [category, line8(category)]));
}

const isPositive = (value: unknown) => typeof value === "number" && value > 0;

/*
 * The net capital gain elected on Form 4952 line 4g. The Schedule D Tax
 * Worksheet takes the election from net capital gain first (its lines 3 to 5),
 * so that part is the smaller of lines 4g and 4e.
 */
function electedNetGain(form: Accessor): number {
  const elected = form["form-4952.0.line.4g_elected_investment_income"];
  const netGain = form["form-4952.0.line.4e_smaller_net_gain_or_capital_gain"];
  return isPositive(elected) && isPositive(netGain)
    ? Math.min(Number(elected), Number(netGain))
    : 0;
}

/*
 * Worksheet A for the return: the share of each category's foreign gain that
 * line 1a takes; undefined with no Schedule D or no foreign gain (line 1a
 * takes the gain as it is), or while Schedule D line 16 waits.
 */
export function capitalGainSharesOf(
  form: Accessor,
  info: Form1116FilingInfo,
  sources: ReadonlyArray<ForeignTaxSource>,
): CapitalGainShares | Unsupported | undefined {
  if (info.mustFile?.["schedule-d"]?.value !== true) return undefined;
  const gainOf = (category: Form1116Category) =>
    sum(
      ...sources
        .filter((source) => source.category === category)
        .map((source) => source.capitalGainDistributions),
    );
  const line1: Gains = { passive: gainOf("passive"), general: gainOf("general") };
  if ((line1.passive ?? 0) <= 0 && (line1.general ?? 0) <= 0) return undefined;
  const line16 = form["schedule-d.1.line.16_combined_gain_loss"];
  if (typeof line16 !== "number") return undefined;
  // Line 3 takes the elected gain off line 16; which foreign gains it reduces is not on file.
  if (electedNetGain(form) > 0) return unsupported(ELECTED_GAIN_GAP);
  const line3 = line16;
  const line8 = worksheetA(line1, line3);
  const share = (category: Form1116Category) => {
    const gain = line1[category] ?? 0;
    return gain > 0 ? (line8[category] ?? gain) / gain : 1;
  };
  return { passive: share("passive"), general: share("general") };
}
