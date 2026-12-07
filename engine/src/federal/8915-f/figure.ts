/*
 * One Form 8915-F from its fact and the 1099-R facts, before Form 8606: Part I,
 * Part II, Part III up to line 17, Part IV and the worksheets. Pure; it reads
 * no other form, so Forms 1040, 5329 and 8606 can call it.
 */

import {
  DATE_OF_DEATH_KEYS,
  DISASTER_YEARS_FOR_2025,
  getDisasterRetirementFacts,
  readDateOfDeath,
  readTraditionalIraFact,
  type DisasterRetirementFact,
  type IraOwner,
  type QualifiedDisaster,
  type RetirementDistributionFact,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  FORM_YEAR,
  columnA,
  costShare,
  distributionsByKey,
  isRothOnForm8606,
  namedParts,
  namedPieces,
  overNamedGap,
  ownerOf,
  type NamedPiece,
} from "./designations.js";
import {
  QUALIFIED_DISASTER_LIMIT,
  allocateInDateOrder,
  line1,
  needsWorksheet1B,
  partIColumns,
  worksheet1B,
  type LimitDisaster,
  type Line1,
  type PartIColumns,
} from "./lines.js";
import { partIILines, partIVLines, type PartIILines, type PartIVLines } from "./parts.js";
import {
  distributionPeriodEnd,
  inDistributionPeriod,
  inHomePurchaseWindow,
  isQualifiedDisaster,
  repaymentPeriodEnd,
} from "./periods.js";
import {
  priorYearIncome,
  totalRepayment,
  type PriorYearIncome,
  type TotalRepayment,
} from "./worksheets.js";

export interface PartIFigure {
  disasters: QualifiedDisaster[];
  /* The pieces dated in a Part I disaster's period, and the qualified amount of each. */
  pieces: NamedPiece[];
  qualified: number[];
  /* Undefined with Worksheet 1B: "leave lines 1a through 1e blank" (worksheet-1b::b01). */
  line1?: Line1;
  worksheet1B: boolean;
  columns: PartIColumns;
}

export interface PartIVFigure {
  disasters: QualifiedDisaster[];
  pieces: NamedPiece[];
  lines: PartIVLines;
}

export interface Form8915FFigure {
  key: string;
  owner: IraOwner;
  disasterYear: number;
  disasters: QualifiedDisaster[];
  electNotToSpread: boolean;
  partI?: PartIFigure;
  partII: PartIILines;
  partIV?: PartIVFigure;
  worksheet2: PriorYearIncome;
  worksheet3: TotalRepayment;
  worksheet4: PriorYearIncome;
  worksheet5: TotalRepayment;
  /* Who files (who-must-file::b01): a distribution this year, income spread from earlier years, or a repayment. */
  files: boolean;
}

/* A fact, figured; or why it cannot be. */
export type FigureResult =
  { figure: Form8915FFigure } | { key: string; owner: IraOwner; gap: string };

const YEAR_GAP =
  "Item B is not a year a 2025 Form 8915-F can check: 2020 disasters have no 2025 lines (Appendix A), and a later year than 2026 cannot have a 2025 distribution.";
const DECEASED_SPREAD_GAP =
  "A taxpayer who died before the end of a 3-year spread period must report all remaining qualified disaster distribution income on their final return (IRC § 408A(d)(3)(E)(ii); qualified-disaster-distribution::b01), which the engine does not figure without prior-year lines 10/21 or line 13/24 acceleration.";

export const SAME_YEAR_GAP =
  "Two Form 8915-F facts for one person and one item B year: the disasters of a year go on one form.";
export const TWO_PART_I_GAP =
  "One person completes Part I, or Parts I and IV, on more than one Form 8915-F: the later form's available distributions are what the earlier form leaves (section-601-of-the-secure-2-0-act-of-2022::b02–b03, line-7::b02–b03), which the engine does not figure.";
export const FORM_8606_GAP =
  "Lines 18 and 19 read Form 8606, and the engine figures them for one Form 8915-F on the return whose owner has the first Form 8606.";
export const HOME_PURCHASE_8606_GAP =
  "A Part IV distribution from an IRA reported on Form 8606: Form 8606 leaves out the part repaid (irs-8606-inst-2025::sec::line-7::b02, line-19::b02), which the engine does not do.";
export const INDIRECT_ROLLOVER_GAP =
  "A traditional IRA qualified disaster distribution next to an indirect rollover of the same person: the engine does not tell which distribution was rolled over.";

const limitDisaster = (disaster: QualifiedDisaster): LimitDisaster => {
  const earlier = roundDollars(disaster.earlierQualifiedDisasterDistributions ?? 0);
  return {
    onEarlierForm: disaster.onEarlierForm8915F === true || earlier > 0,
    earlier,
    periodStart: disaster.beginningDate,
    periodEnd: distributionPeriodEnd(disaster),
  };
};

/* The disasters with a named piece in their period, and those pieces. */
function withPieces(disasters: readonly QualifiedDisaster[], named: readonly NamedPiece[]) {
  const listed = disasters.filter((disaster) =>
    named.some((piece) => inDistributionPeriod(disaster, piece.date)),
  );
  const pieces = named.filter((piece) =>
    listed.some((disaster) => inDistributionPeriod(disaster, piece.date)),
  );
  return { listed, pieces };
}

/*
 * The Part I disasters: those "for which qualified disaster distributions have
 * been made to you this year" (part-i-total-distributions-from-all::b01), where
 * the main home and loss requirements are met.
 *
 * DECISION (2026-11-25, by the author): does a disaster whose $22,000 was used
 * in earlier years stay in the Part I table? Text A, the form, line 1e: "If the
 * amount on line 1e is zero, complete lines 2 through 4 in column (a), skip
 * line 5, enter -0- on line 6" (irs-8915f-face-2025::sec::face-part-i-2::b03).
 * Text B, Worksheet 1B: "If the amount on line 1 of this worksheet is $22,000
 * or more for a disaster ... Remove that disaster from the list at the top of
 * Part I" (irs-8915f-inst-2025::sec::worksheet-1b::b10). The engine keeps it
 * on the form's path (line 1e is then 0 and line 7 shows the distributions as
 * taxable) and removes it when Worksheet 1B is required, because each text is
 * written for its own path and line 1e is 0 only with such a disaster listed.
 */
function partIFigure(
  disasters: readonly QualifiedDisaster[],
  named: readonly NamedPiece[],
  columns: Record<"plan" | "traditional" | "roth", number>,
  line28: number,
): PartIFigure | undefined {
  const eligible = disasters.filter((disaster) => disaster.mainHomeInAreaWithLoss === true);
  let { listed: partIDisasters, pieces } = withPieces(eligible, named);
  if (needsWorksheet1B(partIDisasters.map(limitDisaster), pieces)) {
    const open = eligible.filter(
      (disaster) => limitDisaster(disaster).earlier < QUALIFIED_DISASTER_LIMIT,
    );
    ({ listed: partIDisasters, pieces } = withPieces(open, named));
  }
  if (pieces.length === 0) return undefined;
  const limits = partIDisasters.map(limitDisaster);
  const usesWorksheet = needsWorksheet1B(limits, pieces);
  const limit = usesWorksheet ? undefined : line1(limits);
  const qualified = usesWorksheet
    ? worksheet1B(limits, pieces)
    : allocateInDateOrder(pieces, limit?.line1e ?? 0);
  return {
    disasters: partIDisasters,
    pieces,
    qualified,
    line1: limit,
    worksheet1B: usesWorksheet,
    columns: partIColumns({ columnA: columns, pieces, qualified, line1e: limit?.line1e, line28 }),
  };
}

/*
 * A Part IV repayment counts only if it can be (and, when repaymentDate is
 * given, was) made during a matching disaster's qualified distribution
 * repayment period (qualified-distribution-repayment-period::b01; IRC § 72(t)(8)(F)(iii)).
 */
function timelyPartIVRepayment(
  disasters: readonly QualifiedDisaster[],
  piece: NamedPiece,
): boolean {
  return disasters.some((disaster) => {
    if (!inHomePurchaseWindow(disaster, piece.date)) return false;
    const end = repaymentPeriodEnd(disaster);
    if (piece.date > end) return false;
    if (piece.repaymentDate === undefined) return true;
    return (
      piece.repaymentDate >= piece.date &&
      piece.repaymentDate >= disaster.beginningDate &&
      piece.repaymentDate <= end
    );
  });
}

/* Part IV: the home purchase pieces received in a disaster's window (qualified-distribution-requirements::b02–b03). */
function partIVFigure(
  disasters: readonly QualifiedDisaster[],
  named: readonly NamedPiece[],
): PartIVFigure | undefined {
  const partIVDisasters = disasters.filter((disaster) =>
    named.some((piece) => inHomePurchaseWindow(disaster, piece.date)),
  );
  const rawPieces = named.filter((piece) =>
    partIVDisasters.some((disaster) => inHomePurchaseWindow(disaster, piece.date)),
  );
  if (rawPieces.length === 0) return undefined;
  const pieces = rawPieces.map((piece) =>
    piece.repaid > 0 && !timelyPartIVRepayment(partIVDisasters, piece)
      ? { ...piece, repaid: 0 }
      : piece,
  );
  const lines = partIVLines(
    pieces.map((piece) => ({
      amount: piece.amount,
      cost: costShare(piece.row, piece.amount),
      repaid: piece.repaid,
      fromIra: piece.line !== "plan",
    })),
  );
  return { disasters: partIVDisasters, pieces, lines };
}

/* Line 9: the cost share of each plan piece's qualified amount, rounded once (line-9::b01). */
function line9Cost(partI: PartIFigure | undefined): number {
  if (!partI) return 0;
  return sum(
    ...partI.pieces.map((piece, index) =>
      piece.line === "plan" ? costShare(piece.row, partI.qualified[index]) : 0,
    ),
  );
}

/*
 * DECISION (2026-11-25, by the author): with line 1e at 0, does the income
 * spread from an earlier year still go on lines 12 and 23? Text A, the form,
 * line 1e: "If the amount on line 1e is zero, ... do NOT include, in Part II
 * or III later, amounts for disasters listed in the Part I Disaster Table"
 * (irs-8915f-face-2025::sec::face-part-i-2::b03). Text B, Appendix A: "Complete
 * lines 12 through 15 if ... On an earlier Form 8915-F, you did not check the
 * box on line 11 ... you must report income from those distributions"
 * (irs-8915f-inst-2025::sec::part-ii::b01), with Worksheets 2 and 4 taking the
 * earlier lines 11 and 22 (worksheet-2-for-line-12-total-income-from-oth::b03).
 * The engine keeps the earlier years' income: Text A speaks of this year's
 * distributions, and reading it literally would leave that income on no line.
 */
function worksheets(fact: DisasterRetirementFact) {
  const { value } = fact;
  const common = { disasterYear: value.disasterYear, taxYear: FORM_YEAR };
  const earlier = { lastYear: value.lastYearForm, twoYearsAgo: value.formTwoYearsAgo };
  const repaid = {
    lastYear: value.lastYearForm,
    carriedBack: value.excessRepaymentCarriedBack,
    thisYear: value.repaymentsThisYear,
  };
  return {
    worksheet2: priorYearIncome({ ...common, ...earlier, part: "plan" }),
    worksheet3: totalRepayment({ ...repaid, part: "plan" }),
    worksheet4: priorYearIncome({ ...common, ...earlier, part: "ira" }),
    worksheet5: totalRepayment({ ...repaid, part: "ira" }),
  };
}

export function figureForm(
  inputs: ResolverInputs,
  rows: ReadonlyMap<string, RetirementDistributionFact>,
  fact: DisasterRetirementFact,
): FigureResult {
  const { value } = fact;
  const owner = ownerOf(value);
  const years: readonly number[] = DISASTER_YEARS_FOR_2025;
  if (!years.includes(value.disasterYear)) return { key: fact.key, owner, gap: YEAR_GAP };
  const parts = namedParts(value);
  const partIPieces = namedPieces(inputs, rows, owner, parts.partI);
  const partIVPieces = namedPieces(inputs, rows, owner, parts.partIV);
  const gap =
    (typeof partIPieces === "string" ? partIPieces : undefined) ??
    (typeof partIVPieces === "string" ? partIVPieces : undefined);
  if (gap || typeof partIPieces === "string" || typeof partIVPieces === "string")
    return { key: fact.key, owner, gap: gap as string };
  const overNamed = overNamedGap([...partIPieces, ...partIVPieces]);
  if (overNamed) return { key: fact.key, owner, gap: overNamed };
  const disasters = value.disasters.filter(isQualifiedDisaster);
  const partIV = partIVFigure(disasters, partIVPieces);
  const partI = partIFigure(
    disasters,
    partIPieces,
    columnA(rows, owner),
    partIV?.lines.line28 ?? 0,
  );
  const sheets = worksheets(fact);
  const electNotToSpread = value.electNotToSpread === true;
  const death = readDateOfDeath(inputs.factByKey.get(DATE_OF_DEATH_KEYS[owner]));
  if (
    death !== undefined &&
    death.year <= FORM_YEAR &&
    ((partI !== undefined && partI.columns.line6 > 0 && !electNotToSpread) ||
      sheets.worksheet2.line1 > 0 ||
      sheets.worksheet4.line1 > 0)
  ) {
    return { key: fact.key, owner, gap: DECEASED_SPREAD_GAP };
  }
  const partII = partIILines({
    partICompleted: partI !== undefined,
    line2ColumnB: partI?.columns.columnB?.plan,
    cost: line9Cost(partI),
    electNotToSpread,
    priorYearIncome: sheets.worksheet2.line3,
    totalRepayment: sheets.worksheet3.line5,
  });
  const files =
    partI !== undefined ||
    partIV !== undefined ||
    [
      sheets.worksheet2.line3,
      sheets.worksheet3.line5,
      sheets.worksheet4.line3,
      sheets.worksheet5.line5,
    ].some((amount) => amount > 0);
  const figure: Form8915FFigure = {
    key: fact.key,
    owner,
    disasterYear: value.disasterYear,
    disasters,
    electNotToSpread,
    partI,
    partII,
    partIV,
    ...sheets,
    files,
  };
  return { figure };
}

/* Every Form 8915-F fact, figured. */
export function figureForms(inputs: ResolverInputs): FigureResult[] {
  const facts = getDisasterRetirementFacts(inputs.facts);
  if (facts.length === 0) return [];
  const rows = distributionsByKey(inputs);
  return facts.map((fact) => figureForm(inputs, rows, fact));
}

export const MUST_FILE_8915_F_KEY = "decisions.scope.must_file_8915_f";

/*
 * Cross-form checks for one owner that do not depend on Form 8606: duplicate
 * item B year, multiple Part I / mixed Part I+IV copies, cross-form 1099-R
 * over-naming (face-part-iv-2::b02), and indirect IRA rollover split. Shared by
 * resolveInfo.ts and qualifiedDisasterIra so Form 8606 sees every gap without
 * creating an import cycle.
 */
export function ownerReturnGap(
  inputs: ResolverInputs,
  owner: IraOwner,
  own: readonly Form8915FFigure[],
): string | undefined {
  const years = new Set(own.map((figure) => figure.disasterYear));
  if (years.size < own.length) return SAME_YEAR_GAP;
  const withPartI = own.filter((figure) => figure.partI !== undefined);
  const withPartIV = own.filter((figure) => figure.partIV !== undefined);
  const mixed = withPartI.some((figure) => withPartIV.some((other) => other !== figure));
  if (withPartI.length > 1 || mixed) return TWO_PART_I_GAP;
  const crossFormOverNamed = overNamedGap(
    own.flatMap((figure) => [...(figure.partI?.pieces ?? []), ...(figure.partIV?.pieces ?? [])]),
  );
  if (crossFormOverNamed) return crossFormOverNamed;
  const hasTraditional = own.some(
    (figure) => figure.partI?.pieces.some((piece) => piece.line === "traditional") === true,
  );
  const rolledOver = readTraditionalIraFact(inputs.factByKey, owner)?.rolledOver ?? 0;
  return hasTraditional && rolledOver > 0 ? INDIRECT_ROLLOVER_GAP : undefined;
}

export interface QualifiedDisasterIraResult {
  traditional?: number;
  roth?: number;
  gap?: string;
}

/*
 * Part I column (b) of the person's IRAs: traditional, and the Roth IRAs Form
 * 8606 Part III takes. With the decision that Form 8915-F does not file, there
 * are none: the form "must be filed with the relevant original or amended
 * return" for a distribution to count
 * (irs-8915f-inst-2025::sec::qualified-disaster-distribution-requirements::b01),
 * so Form 8606 lines 15b and 25b are 0 (irs-8606-inst-2025::sec::line-15b::b01).
 * Any Form 8915-F gap for the owner propagates as `gap` so Form 8606 lines 15b,
 * 15c, 25b and 25c report unsupported instead of reading unguarded totals.
 */
export function qualifiedDisasterIra(
  inputs: ResolverInputs,
  owner: IraOwner,
  options: { partI?: boolean } = {},
): QualifiedDisasterIraResult {
  if (inputs.decisionByKey.get(MUST_FILE_8915_F_KEY) === false) return {};
  const results = figureForms(inputs);
  const filed = results.filter((result) => !("figure" in result) || result.figure.files);
  const ownFiled = filed.filter(
    (result) => ("figure" in result ? result.figure.owner : result.owner) === owner,
  );
  if (ownFiled.length === 0) return {};
  const factGap = ownFiled.find((result) => !("figure" in result));
  if (factGap && "gap" in factGap) return { gap: factGap.gap };
  const ownFigures = ownFiled.flatMap((result) => ("figure" in result ? [result.figure] : []));
  const gap =
    ownerReturnGap(inputs, owner, ownFigures) ??
    ownFigures
      .map((figure) => {
        const homeIra = figure.partIV?.pieces.filter((piece) => piece.line !== "plan") ?? [];
        return homeIra.some((piece) => piece.line === "roth" || options.partI === true)
          ? HOME_PURCHASE_8606_GAP
          : undefined;
      })
      .find(Boolean);
  if (gap) return { gap };
  const figured = ownFigures.flatMap((figure) => (figure.partI ? [figure.partI] : []));
  const total = (pick: (piece: NamedPiece) => boolean) => {
    const amounts = figured.flatMap((partI) =>
      partI.pieces.map((piece, index) => (pick(piece) ? partI.qualified[index] : 0)),
    );
    const amount = sum(...amounts);
    return amount > 0 ? amount : undefined;
  };
  const traditional = total((piece) => piece.line === "traditional");
  const roth = total(isRothOnForm8606);
  const reads8606 = (options.partI === true && traditional !== undefined) || roth !== undefined;
  if (reads8606 && filed.length > 1) return { gap: FORM_8606_GAP };
  return { traditional, roth };
}
