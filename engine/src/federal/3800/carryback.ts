/*
 * The carryback period of a Part IV carryback (3800-F11): "In general, unused
 * general business credits may be carried back 1 year ... Unused marginal oil
 * and gas well production credits may be carried back 5 years ... Unused
 * credits listed in section 6417(b) may be carried back 3 years"
 * (irs-3800-inst-2025::sec::carryback-and-carryforward-of::b02;
 * usc-26-2025::sec::s39::a-1, ::a-3, ::a-4). A credit that arose after the last
 * year its period reaches cannot be carried back to 2025.
 */

import { TAX_YEAR } from "./credits.js";

/* Line 1bb, the marginal oil and gas well production credit (Form 8904). */
const MARGINAL_WELLS_LINE = "1bb";
const MARGINAL_WELLS_YEARS = 5;
const GENERAL_YEARS = 1;
const APPLICABLE_CREDIT_YEARS = 3;

/*
 * The lines of the applicable credits of section 6417(b): 30C (1s), 45V (1g),
 * 45U (1u), 45W (1aa), 45X (1b), 45Y (1gg), 45Z (1q), 48 (4a), 48C (1d), 48E
 * (1v), and 45 and 45Q (1f, 4e, 1x) for facilities placed in service after
 * 2022 (usc-26-2025::sec::s6417::b). Section 48D (line 1o) is not one.
 */
// prettier-ignore
const APPLICABLE_CREDIT_LINES: ReadonlyArray<string> = [
  "1s", "1g", "1u", "1aa", "1b", "1gg", "1q", "4a", "1d", "1v",
];
/* Sections 45 and 45Q: an applicable credit only for a facility or equipment placed in service after 2022 (s6417::b-2, ::b-3). */
const PLACED_AFTER_2022_LINES: ReadonlyArray<string> = ["1f", "4e", "1x"];

/* Why a carryback from originYear on the line is past its carryback period; undefined when it is within it. */
export function carrybackGap(line: string, originYear: number): string | undefined {
  const yearsBack = originYear - TAX_YEAR;
  if (yearsBack <= GENERAL_YEARS) return undefined;
  if (line === MARGINAL_WELLS_LINE) {
    return yearsBack <= MARGINAL_WELLS_YEARS
      ? undefined
      : `A marginal oil and gas well credit from ${originYear} is past its 5-year carryback period (carryback-and-carryforward-of::b02).`;
  }
  if (APPLICABLE_CREDIT_LINES.includes(line) && yearsBack <= APPLICABLE_CREDIT_YEARS)
    return undefined;
  if (PLACED_AFTER_2022_LINES.includes(line) && yearsBack <= APPLICABLE_CREDIT_YEARS) {
    return `A line ${line} credit from ${originYear} is carried back 3 years only from a facility placed in service after 2022 (section 6417(b)), else 1 year, and the carryover fact does not say which (carryback-and-carryforward-of::b02).`;
  }
  return `A line ${line} credit from ${originYear} is past its carryback period (carryback-and-carryforward-of::b02: 1 year in general, 3 years for a section 6417(b) credit, 5 years for line 1bb).`;
}
