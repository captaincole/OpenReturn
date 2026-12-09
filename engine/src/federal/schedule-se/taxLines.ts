/*
 * Lines 6 to 13 and Part II's lines 15 to 17 of one person's Schedule SE,
 * from Part I and the person's wages. Pure arithmetic: the resolver figures
 * every copy with it (person.ts), and the bindings print the copy being
 * evaluated.
 */

import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { MIN_NET_EARNINGS } from "./lines.js";
import type { OptionalMethods } from "./optionalMethods.js";

/* Line 7 (printed): the 2025 social security wage base. */
export const SOCIAL_SECURITY_WAGE_BASE = 176100;
/* Line 10: the social security portion of SE tax. */
const SOCIAL_SECURITY_RATE = 0.124;
/* Line 11: the Medicare portion of SE tax. */
const MEDICARE_RATE = 0.029;
/* Line 13: one-half of SE tax is deductible. */
const DEDUCTIBLE_SHARE = 0.5;

/* What lines 8a to 8c read: the person's W-2s, Form 4137 line 10 and Form 8919 line 10. */
export interface WageAmounts {
  /*
   * Line 8a: the person's W-2 boxes 3 and 7 and railroad retirement (tier 1)
   * compensation, cents kept; undefined with none.
   */
  socialSecurityWages: number | undefined;
  /*
   * Line 8a waits: a W-2 cannot be placed on a joint return, or a railroad
   * W-2 of the person has no "RRTA compensation" entry. Lines 8a, 8d, 9, 10,
   * 12 and 13 are blank until it is answered.
   */
  line8aWaits: boolean;
  /* The person's railroad W-2s with no "RRTA compensation" entry (Cade asks about them). */
  unreadRailroadW2Keys: string[];
  /* Line 8b: line 10 of the person's Form 4137; undefined with no such form. */
  form4137Line10: number | undefined;
  /* Line 8c: line 10 of the person's Form 8919; undefined with no such form. */
  form8919Line10: number | undefined;
}

export interface TaxLines {
  line6?: number;
  line8a?: number;
  line8b?: number;
  line8c?: number;
  line8d?: number;
  line9?: number;
  line10?: number;
  line11?: number;
  line12?: number;
  line13?: number;
}

/*
 * Line 4c of $400 or more, or line 4c entered as -0- with church employee
 * income: "If less than $400, stop; you don't owe self-employment tax.
 * Exception: If less than $400 and you had church employee income, enter -0-
 * and continue" (irs-1040sse-face-2025::sec::face-part-i::b02).
 */
export function owesTax(line4c: unknown, line5a: number | undefined): boolean {
  const amount = numberOrBlank(line4c);
  if (amount === undefined) return false;
  return amount >= MIN_NET_EARNINGS || line5a !== undefined;
}

/*
 * Lines 8a to 9. Line 8a of $176,100 or more skips lines 8b through 10. Lines
 * 8b and 8c are the person's own Form 4137 and Form 8919 (the SE person's).
 * A blank line 8a (no W-2) counts as 0: line 8c still reduces line 9
 * (irs-pub-560-2025::sec::omb-no-1545-0074::b03). Railroad retirement (tier 1)
 * compensation is in line 8a (resolveInfo.ts wageSources).
 */
function wageBaseLines(
  wages: WageAmounts,
): Pick<TaxLines, "line8a" | "line8b" | "line8c" | "line8d" | "line9"> {
  const line8a = roundDollars(wages.socialSecurityWages);
  if ((line8a ?? 0) >= SOCIAL_SECURITY_WAGE_BASE) return { line8a };
  const line8b = numberOrBlank(wages.form4137Line10);
  const line8c = numberOrBlank(wages.form8919Line10);
  const line8d = sumOrBlank(line8a, line8b, line8c);
  return {
    line8a,
    line8b,
    line8c,
    line8d,
    line9: atLeast(0, SOCIAL_SECURITY_WAGE_BASE - sum(line8d)),
  };
}

/* Lines 6 to 13: blank unless the person owes the tax (owesTax); line 11 reads line 6 alone. */
export function taxLines(
  line4c: unknown,
  line5a: number | undefined,
  line5b: number | undefined,
  wages: WageAmounts,
): TaxLines {
  if (!owesTax(line4c, line5a)) return {};
  const line6 = sum(line4c, line5b);
  const base = wageBaseLines(wages);
  const line10 =
    base.line9 === undefined
      ? undefined
      : roundDollars(Math.min(line6, base.line9) * SOCIAL_SECURITY_RATE);
  const line11 = roundDollars(line6 * MEDICARE_RATE);
  const line12 = sum(line10, line11);
  return {
    line6,
    ...base,
    line10,
    line11,
    line12,
    line13: roundDollars(line12 * DEDUCTIBLE_SHARE),
  };
}

/* Part II, line 15: the farm optional method's net earnings; blank when it is not used. */
export function line15Of(methods: OptionalMethods): number | Unsupported | undefined {
  const farm = methods.farm;
  if (farm.kind === "gap") return unsupported(farm.reason);
  return farm.kind === "applied" ? farm.line15 : undefined;
}

/* Part II, lines 16 and 17: the nonfarm optional method; blank when it is not used. */
export function nonfarmLineOf(
  methods: OptionalMethods,
  line: "line16" | "line17",
): number | Unsupported | undefined {
  const nonfarm = methods.nonfarm;
  if (nonfarm.kind === "gap") return unsupported(nonfarm.reason);
  return nonfarm.kind === "applied" ? nonfarm[line] : undefined;
}
