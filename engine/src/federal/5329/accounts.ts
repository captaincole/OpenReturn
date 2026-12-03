/*
 * Form 5329 Parts II and V to IX for one person, from the facts, and the
 * assembly of every part (Parts III and IV are in iraParts.ts).
 */

import {
  hsaKeysFor,
  makeTaxFavoredAccountsFactKey,
  OTHER_INCOME_KEYS,
  readRothIraFact,
  readSaversCreditFact,
  readTaxFavoredAccountsFact,
  type IraOwner,
  type RetirementDistributionFactValue,
  type TaxFavoredAccountsFactValue,
} from "../../facts/index.js";
import { isUnsupported } from "../../lineAmount.js";
import { atLeast } from "../../money.js";
import { filingStatusOf, num, type ResolverInputs } from "../../resolverInputs.js";
import type { Unsupported } from "../../types.js";
import { resolve8853Info } from "../8853/resolveInfo.js";
import { files8853 } from "../8853/results.js";
import { resolve8889Info } from "../8889/resolveInfo.js";
import { ablePartLines, absorbedIntoDeduction, excessPartLines } from "./excessParts.js";
import type { Form5329Accounts, PartRead } from "./filingInfo.js";
import { form8853PartALines, form8889Lines } from "./healthAccounts.js";
import { withinEveryLimit } from "./iraCompensation.js";
import { partIII, partIV, traditionalContributionsOf } from "./iraParts.js";
import { hasShortfall, partIXLines } from "./partIX.js";

/* irs-5329-inst-2025::sec::line-27::b01: "the smaller of $2,000 or the sum of the maximum amounts". */
export const COVERDELL_LIMIT = 2000;
/* irs-5329-inst-2025::sec::line-50::b01: "may not exceed $19,000 plus" the employed beneficiary's amount. */
export const ABLE_ANNUAL_LIMIT = 19000;

export const EDUCATION_DISTRIBUTION_GAP =
  "A taxable distribution from a Coverdell ESA, a QTP or an ABLE account: the engine reads no Form 1099-Q or 1099-QA and does not figure the taxable earnings (Schedule 1 line 8z or 8q), so Part II is not figured.";
export const SPOUSE_HSA_GAP =
  "The spouse's 2025 HSA room absorbs part of the spouse's prior-year excess, which the spouse's Form 8889 line 13 would take (irs-5329-inst-2025::sec::line-43::b01); the engine adds an absorbed excess to the taxpayer's Form 8889 only, so the spouse's Part VII is not figured.";
export const TWO_MSA_HOLDERS_GAP =
  "Both spouses hold an Archer MSA: the engine figures one Form 8853, so Part VI cannot tell whose contributions are whose.";
export const EMPLOYER_EXCESS_GAP =
  "An employer contributed more than the limit: excess employer contributions are income on the return (irs-8889-inst-2025::sec::excess-employer-contributions::b01; Form 8853's Excess Employer Contributions), which the engine does not add, so line 39 or 47 is not figured.";

export const ARCHER_ABSORBED_GAP =
  "This year's Archer MSA room absorbs part of last year's excess, which Form 8853 line 5 would take too (irs-5329-inst-2025::sec::line-35::b01); the engine's Form 8853 does not add it, so Part VI is not figured.";

type Lines = PartRead<ReturnType<typeof excessPartLines>>;
const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && (value as Unsupported).unsupported === true;

/* Part V: lines 26–33. The limit is $2,000 unless a contributor's modified AGI lowered the sum. */
function partV(answers: TaxFavoredAccountsFactValue | undefined): Lines {
  const prior = answers?.coverdellPriorExcess ?? 0;
  const contributions = answers?.coverdellContributions ?? 0;
  const limit = Math.min(COVERDELL_LIMIT, answers?.coverdellContributorsMaximum ?? COVERDELL_LIMIT);
  const excess2025 = atLeast(0, contributions - limit);
  if (prior <= 0 && excess2025 <= 0) return { kind: "blank" };
  return {
    kind: "lines",
    lines: excessPartLines({
      priorExcess: prior,
      shortfall: limit - contributions,
      distributions: answers?.coverdellDistributions ?? 0,
      excess2025,
      yearEndValue: answers?.coverdellYearEndValue,
    }),
  };
}

/*
 * Part VI: lines 34–41, from Form 8853 Section A. Line 35: the limit (the
 * smaller of lines 3 and 4) less line 2 (::line-35::b01); line 36: line 8.
 *
 * DECISION (2026-11-29, by the author, 5329-2): line 39 is "the excess of your
 * contributions ... from Form 8853, line 2 ... over your contribution limit
 * (the smaller of line 3 or line 4 of Form 8853)" (irs-5329-inst-2025::sec::line-39::b01);
 * Form 8853 says "subtract your deductible contributions (line 5) from your
 * actual contributions (line 2)" (irs-8853-inst-2025::sec::excess-contributions-you-make::b01).
 * They differ only when an employer contributed, which bars the deduction
 * (irs-8853-inst-2025::sec::figuring-your-archer-msa-deduction::b02). The
 * engine follows Form 8853: line 39 sends the reader to "the Instructions for
 * Form 8853 for details", and its rule is the one that knows the employer bar.
 */
function partVI(
  inputs: ResolverInputs,
  owner: IraOwner,
  answers: TaxFavoredAccountsFactValue | undefined,
): Lines {
  const prior = answers?.archerMsaPriorExcess ?? 0;
  const info = resolve8853Info(inputs);
  const holders = info.form8853MsaHolders ?? [];
  const holds = files8853(info) && (info.form8853MsaHolder ?? "taxpayer") === owner;
  const lines = holds ? form8853PartALines(info) : undefined;
  if (isGap(lines)) return { kind: "gap", reason: lines.reason };
  // Form 8853 asks for its own answer; with no prior excess the part shows once it has it.
  if (lines === "waits") return prior > 0 ? { kind: "waits", keys: [] } : { kind: "blank" };
  const excess2025 = lines === undefined ? 0 : atLeast(0, lines.line2 - lines.line5);
  if (prior <= 0 && excess2025 <= 0 && (lines?.line1 ?? 0) <= (lines?.limit ?? 0))
    return { kind: "blank" };
  if (holds && holders.length > 1) return { kind: "gap", reason: TWO_MSA_HOLDERS_GAP };
  if (lines !== undefined && lines.line1 > lines.limit)
    return { kind: "gap", reason: EMPLOYER_EXCESS_GAP };
  const part = excessPartLines({
    priorExcess: prior,
    shortfall: lines === undefined || lines.line1 > 0 ? 0 : lines.limit - lines.line2,
    distributions: lines?.line8 ?? 0,
    excess2025,
    yearEndValue: answers?.archerMsaYearEndValue,
  });
  return absorbedIntoDeduction(part) > 0
    ? { kind: "gap", reason: ARCHER_ABSORBED_GAP }
    : { kind: "lines", lines: part };
}

/*
 * Part VII: lines 42–49, from the person's own Form 8889 (one for each spouse
 * with an HSA, irs-8889-inst-2025::sec::specific-instructions::b01). Line 43:
 * line 12 less line 2; line 44: line 16; line 47: line 2 over line 12, and any
 * excess employer contribution (::line-43::b01, ::line-47::b01).
 */
function partVII(
  inputs: ResolverInputs,
  owner: IraOwner,
  answers: TaxFavoredAccountsFactValue | undefined,
): Lines {
  const prior = answers?.hsaPriorExcess ?? 0;
  const info = { ...resolve8853Info(inputs), ...resolve8889Info(inputs) };
  const files = info.mustFile?.["form-8889"]?.value === true;
  const keys = hsaKeysFor(owner);
  // Stated HSA contributions with no coverage answer: the limit (line 12) is not known yet.
  if (!files && inputs.factByKey.has(keys.ownContributions))
    return { kind: "waits", keys: [keys.coverageType] };
  const figured = files ? form8889Lines(info, owner) : "none";
  if (figured === "waits") {
    // Lines 2, 8 or 12 of Form 8889 wait: Part VII waits for the same answers.
    const waiting = [...(info.missingInputs?.["form-8889"] ?? [])];
    return prior > 0 || waiting.length > 0 ? { kind: "waits", keys: waiting } : { kind: "blank" };
  }
  if (isUnsupported(figured)) return { kind: "gap", reason: figured.reason };
  const lines = figured === "none" ? undefined : figured;
  const excess2025 = lines === undefined ? 0 : atLeast(0, lines.line2 - lines.line12);
  const employerExcess = lines !== undefined && lines.line9 > lines.line8;
  if (employerExcess) return { kind: "gap", reason: EMPLOYER_EXCESS_GAP };
  if (prior <= 0 && excess2025 <= 0) return { kind: "blank" };
  const part = excessPartLines({
    priorExcess: prior,
    shortfall: lines === undefined ? 0 : lines.line12 - lines.line2,
    distributions: lines?.line16 ?? 0,
    excess2025,
    yearEndValue: answers?.hsaYearEndValue,
  });
  return owner === "spouse" && absorbedIntoDeduction(part) > 0
    ? { kind: "gap", reason: SPOUSE_HSA_GAP }
    : { kind: "lines", lines: part };
}

/* Part VIII: lines 50 and 51. */
function partVIII(answers: TaxFavoredAccountsFactValue | undefined) {
  const limit = ABLE_ANNUAL_LIMIT + (answers?.ableEmployedBeneficiaryAmount ?? 0);
  const excess = atLeast(0, (answers?.ableContributions ?? 0) - limit);
  if (excess <= 0) return { kind: "blank" } as const;
  return { kind: "lines", lines: ablePartLines(excess, answers?.ableYearEndValue) } as const;
}

/* Part IX: lines 52a–55, from the stated minimum required distributions. */
function partIX(answers: TaxFavoredAccountsFactValue | undefined) {
  const inputs = {
    minimumRequiredCorrected: answers?.minimumRequiredCorrected ?? 0,
    minimumRequiredOther: answers?.minimumRequiredOther ?? 0,
    distributedCorrected: answers?.distributedCorrected ?? 0,
    distributedOther: answers?.distributedOther ?? 0,
    waivedCorrected: answers?.waivedCorrected ?? 0,
    waivedOther: answers?.waivedOther ?? 0,
  };
  if (!hasShortfall(inputs)) return { kind: "blank" } as const;
  return { kind: "lines", lines: partIXLines(inputs) } as const;
}

/*
 * Roth IRA contributions stated only for the saver's credit can pass a limit:
 * with the traditional ones, more than the smallest age or compensation limit;
 * or on a separate return, where the limit phases out from $0 of modified AGI
 * (irs-5329-inst-2025::sec::line-19::b01). On any other return the phase-out
 * starts at $150,000 ($236,000 joint), above every Form 8880 income limit, so
 * such contributions within the limits do not file Form 5329 ("exceed your
 * maximum contribution limit", ::who-must-file::b02).
 */
function saverRothMayExceed(inputs: ResolverInputs, owner: IraOwner, roth: number): boolean {
  if (roth <= 0) return false;
  if (filingStatusOf(inputs) === "married_filing_separately") return true;
  return !withinEveryLimit(inputs, owner, roth + traditionalContributionsOf(inputs, owner));
}

/*
 * The person's Form 5329 answers, with the Roth IRA and ABLE contributions
 * stated for the saver's credit when these answers state none (law audit
 * 5329-F16, 5329-F19). Form 8880 line 1 takes "Roth IRA contributions for
 * 2025, not rollovers or conversions" and the person's own ABLE contributions;
 * Form 5329 lines 23 and 50 take the same Roth amount and every contribution to
 * the ABLE account. A part over the limit then asks for these answers (its
 * year-end value), where the whole ABLE amount is stated. Part VIII prints only
 * an ABLE excess; the Roth amount counts only when it may pass a limit.
 */
export function accountAnswersOf(
  inputs: ResolverInputs,
  owner: IraOwner,
): TaxFavoredAccountsFactValue | undefined {
  const answers = readTaxFavoredAccountsFact(inputs.factByKey, owner);
  const saver = readSaversCreditFact(inputs.factByKey, owner);
  const saverRoth = saver?.rothIraContributions ?? 0;
  const fromSaver = saverRothMayExceed(inputs, owner, saverRoth) ? saverRoth : undefined;
  const roth = answers?.rothIraContributions ?? fromSaver;
  const able = answers?.ableContributions ?? saver?.ableContributions;
  if (answers === undefined && roth === undefined && able === undefined) return undefined;
  return { ...answers, rothIraContributions: roth, ableContributions: able };
}

/* Every part of Parts II–IX for the person. */
export function accountsOf(
  inputs: ResolverInputs,
  owner: IraOwner,
  rows: RetirementDistributionFactValue[],
): Form5329Accounts {
  const answers = accountAnswersOf(inputs, owner);
  const notOnLine19 = readRothIraFact(inputs.factByKey, owner)?.notOnLine19 ?? 0;
  /*
   * MANUAL EDIT: a taxable ABLE distribution stated for Schedule 1 line 8q files Part II too, on the taxpayer's form:
   * "You received taxable distributions from Coverdell ESAs, QTPs, or ABLE accounts" (irs-5329-inst-2025::sec::who-must-file::b02).
   */
  const ableOnLine8q =
    owner === "taxpayer" && (num(inputs, OTHER_INCOME_KEYS.ableTaxableDistributions) ?? 0) > 0;
  return {
    partII:
      answers?.taxableEducationOrAbleDistribution === true || ableOnLine8q
        ? { kind: "gap", reason: EDUCATION_DISTRIBUTION_GAP }
        : { kind: "blank" },
    partIII: partIII(inputs, owner, answers, rows),
    partIV: partIV(inputs, owner, answers, rows, notOnLine19),
    partV: partV(answers),
    partVI: partVI(inputs, owner, answers),
    partVII: partVII(inputs, owner, answers),
    partVIII: partVIII(answers),
    partIX: partIX(answers),
  };
}

const PARTS: Array<keyof Form5329Accounts> = [
  "partII",
  "partIII",
  "partIV",
  "partV",
  "partVI",
  "partVII",
  "partVIII",
  "partIX",
];

/* A part prints or has a gap: the person files Form 5329 for it. */
export const accountsNeedForm = (accounts: Form5329Accounts): boolean =>
  PARTS.some((part) => accounts[part].kind === "lines" || accounts[part].kind === "gap");

/* A part waits for an answer, so who files is still open. */
export const accountsWait = (accounts: Form5329Accounts): boolean =>
  PARTS.some((part) => accounts[part].kind === "waits");

/*
 * The answers the parts read: each key a waiting part names, and the fact
 * again while a part with an excess has no year-end value, a waiver has no
 * statement of explanation (::lines-54a-and-54b::b02), or a field is unreadable.
 */
export function accountsMissingInputs(
  inputs: ResolverInputs,
  owner: IraOwner,
  accounts: Form5329Accounts,
): Record<string, unknown> {
  const key = makeTaxFavoredAccountsFactKey(owner);
  const answers = readTaxFavoredAccountsFact(inputs.factByKey, owner);
  const out: Record<string, unknown> = {};
  for (const part of PARTS) {
    const read = accounts[part];
    if (read.kind === "waits") for (const each of read.keys) out[each] = undefined;
    if (read.kind === "lines" && needsYearEndValue(part, read.lines)) out[key] = undefined;
  }
  const waived = (answers?.waivedCorrected ?? 0) + (answers?.waivedOther ?? 0);
  if (waived > 0 && !answers?.waiverExplanation) out[key] = undefined;
  if (inputs.factByKey.has(key) && answers === undefined) out[key] = undefined;
  return out;
}

/* A part whose tax waits for the year-end value; Part IV asks while it has contributions or a prior excess. */
function needsYearEndValue(part: keyof Form5329Accounts, lines: unknown): boolean {
  if (part === "partIV") return (lines as { yearEndValue?: number }).yearEndValue === undefined;
  return (lines as { tax?: number }).tax === undefined && part !== "partIX";
}
