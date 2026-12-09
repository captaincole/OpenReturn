import { nineDigitsOf, type CfcTestedItemValue } from "../../facts/index.js";

/*
 * Whether a CFC's answer holds what its row needs. An answer that does not
 * waits: its key goes in missingInputs, so Cade asks for it again.
 */

/* Column (b) must not hold these "in lieu of" an EIN or a reference ID (irs-8992-inst-2025::sec::schedule-a::b02, ::b03). */
const REFUSED_IDENTIFIERS: ReadonlySet<string> = new Set(["APPLIED FOR", "FOREIGNUS"]);

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isShare = (value: unknown): boolean => isAmount(value) && value >= 0;

const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

/* An EIN must be nine digits; with none, a reference ID that is not a refused word. */
function hasIdentifier(value: CfcTestedItemValue): boolean {
  if (value.ein !== undefined) return nineDigitsOf(value.ein) !== undefined;
  return (
    hasText(value.referenceId) && !REFUSED_IDENTIFIERS.has(value.referenceId.trim().toUpperCase())
  );
}

/*
 * The pro rata share: required with tested income or a tested loss, and never
 * more than the CFC's own amount (Regulations section 1.951A-1(d), ::b03).
 */
function hasShare(value: CfcTestedItemValue): boolean {
  const line6 = value.testedIncomeOrLoss ?? 0;
  if (line6 === 0) return value.proRataShare === undefined || value.proRataShare === 0;
  return isShare(value.proRataShare) && (value.proRataShare as number) <= Math.abs(line6);
}

/*
 * Column (g) is for a tested income CFC only ("If you have a tested loss for a
 * particular CFC, no entry should be made", ::b04); column (h) for a tested
 * loss CFC only ("the tested loss QBAI amount of any tested loss CFC", ::b04;
 * under 26 CFR § 1.951A-2(b)(2), a CFC without tested income, line 6 <= 0, is
 * a tested loss CFC).
 */
function hasQbaiInItsColumn(value: CfcTestedItemValue): boolean {
  const { proRataShareOfQbai: qbai, proRataShareOfTestedLossQbai: lossQbai } = value;
  const line6 = value.testedIncomeOrLoss ?? 0;
  const qbaiFits = qbai === undefined || (isShare(qbai) && line6 > 0);
  const lossQbaiFits = lossQbai === undefined || (isShare(lossQbai) && line6 <= 0);
  return qbaiFits && lossQbaiFits;
}

const optionalShare = (value: number | undefined): boolean => value === undefined || isShare(value);

/* A row with every field it needs: the name and line 6 are known. */
export type ScheduleARowValue = CfcTestedItemValue & { name: string; testedIncomeOrLoss: number };

export function isCfcRowComplete(
  value: CfcTestedItemValue | undefined,
  jointReturn: boolean,
): value is ScheduleARowValue {
  if (value === undefined || value === null) return false;
  const owner = value.owner ?? "taxpayer";
  return (
    hasText(value.name) &&
    (value.priorNames ?? []).every(hasText) &&
    hasIdentifier(value) &&
    (owner === "taxpayer" || (owner === "spouse" && jointReturn)) &&
    isAmount(value.testedIncomeOrLoss) &&
    hasShare(value) &&
    hasQbaiInItsColumn(value) &&
    optionalShare(value.proRataShareOfTestedInterestIncome) &&
    optionalShare(value.proRataShareOfTestedInterestExpense)
  );
}
