/*
 * Employer adoption benefits from an S corporation the taxpayer owns more
 * than 2% of. "You can't exclude employer-provided adoption benefits if your
 * employer is an S corporation in which you own more than 2% of the stock or
 * stock with more than 2% of the voting power"
 * (irs-8839-inst-2025::sec::general-instructions::b03); section 1372(a) treats
 * such a shareholder as a partner for the fringe benefit rules, so section
 * 137(a) does not reach the benefits (usc-26-2025::sec::s1372::a).
 *
 * The employer is that S corporation when a W-2's employer EIN is the EIN of a
 * Schedule K-1 (Form 1120-S) on the return; Part II item G of the K-1 is the
 * shareholder's percentage. The engine reads the K-1's allocation percentage
 * only; stock owned through family members (section 1372(b), section 318) is
 * not seen.
 */

import { isW2FactKey, readK1Facts, type W2FactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";
import { ein } from "../../values.js";

/* W-2 box 12 code T: employer adoption benefits. */
const ADOPTION_BENEFITS_CODE = "T";

/* "more than 2% of the stock" (general-instructions::b03). */
export const SHAREHOLDER_LIMIT_PERCENT = 2;

/* An EIN's nine digits; undefined when it is not nine digits. */
function einDigits(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  try {
    return ein(raw);
  } catch {
    return undefined;
  }
}

const codeTOf = (w2: W2FactValue) =>
  sum(
    ...(w2.box12 ?? [])
      .filter((entry) => entry.code.toUpperCase() === ADOPTION_BENEFITS_CODE)
      .map((entry) => entry.amount),
  );

/* The code T benefits that cannot be excluded, and the K-1s whose percentage is missing. */
export interface ShareholderBenefits {
  amount: number;
  missingKeys: string[];
}

/* Code T on the W-2s of S corporations whose K-1 shows more than 2%. */
export function shareholderBenefits(inputs: ResolverInputs): ShareholderBenefits {
  const sCorporations = readK1Facts(inputs.facts).k1s.flatMap(({ key, value }) =>
    value.form === "1120-S" ? [{ key, ein: einDigits(value.entityEin), value }] : [],
  );
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => codeTOf(w2) > 0);
  const employerOf = (w2: W2FactValue) => {
    const digits = einDigits(w2.employerEin);
    return sCorporations.find((each) => digits !== undefined && each.ein === digits);
  };
  const matched = w2s.flatMap((w2) => {
    const employer = employerOf(w2);
    return employer === undefined ? [] : [{ w2, employer }];
  });
  const missingKeys = matched
    .filter(({ employer }) => employer.value.allocationPercent === undefined)
    .map(({ employer }) => employer.key);
  const over = matched.filter(
    ({ employer }) => (employer.value.allocationPercent ?? 0) > SHAREHOLDER_LIMIT_PERCENT,
  );
  return {
    amount: sum(...over.map(({ w2 }) => codeTOf(w2))),
    missingKeys: [...new Set(missingKeys)],
  };
}
