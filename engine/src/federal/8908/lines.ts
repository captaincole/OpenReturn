/*
 * Form 8908's arithmetic (Rev. December 2025), pure. Each block id is in
 * irs-8908-inst-2025 unless it names another document. Lines 1 to 6 are one
 * rule applied to six rows of data: count the homes of the row, and multiply
 * by the row's amount.
 */

import type {
  EnergyEfficientHomeFactValue,
  EnergyStarProgram,
  HomeCertification,
} from "../../facts/kinds/energyEfficientHome.js";
import { sum, sumOrBlank } from "../../money.js";

export type CreditLine = "1" | "2" | "3" | "4" | "5" | "6";

/* The answers that place a home on one of lines 1 to 6. */
export type HomeTerms = Pick<
  EnergyEfficientHomeFactValue,
  "program" | "certification" | "prevailingWage"
>;

type ProgramGroup = "single_family" | "multifamily";

export interface CreditRow {
  line: CreditLine;
  group: ProgramGroup;
  certification: HomeCertification;
  /* The multifamily lines split by the prevailing wage answer; the single-family lines do not ask it. */
  prevailingWage?: boolean;
  /* The amount for each home, printed on the line ("Multiply line 1a by $2,500"). */
  perHome: number;
}

/*
 * The six rows (irs-8908-face-2025::sec::face-page-1::b02 to b04 and
 * face-page-2::b01; usc-26-2025::sec::s45l::a-2 and ::g-1):
 * - 1: single-family requirements, not zero energy ready, $2,500 (part-i-information-about-your::b01).
 * - 2: zero energy ready, $5,000 (line-2::b01).
 * - 3: multifamily, prevailing wage, not zero energy ready, $2,500 (line-3::b01).
 * - 4: multifamily, prevailing wage, zero energy ready, $5,000 (line-4::b01).
 * - 5: multifamily, no prevailing wage, not zero energy ready, $500 (line-5::b01).
 * - 6: multifamily, no prevailing wage, zero energy ready, $1,000 (line-6::b01).
 */
export const CREDIT_ROWS: ReadonlyArray<CreditRow> = [
  { line: "1", group: "single_family", certification: "energy_star", perHome: 2500 },
  { line: "2", group: "single_family", certification: "zero_energy_ready", perHome: 5000 },
  {
    line: "3",
    group: "multifamily",
    certification: "energy_star",
    prevailingWage: true,
    perHome: 2500,
  },
  {
    line: "4",
    group: "multifamily",
    certification: "zero_energy_ready",
    prevailingWage: true,
    perHome: 5000,
  },
  {
    line: "5",
    group: "multifamily",
    certification: "energy_star",
    prevailingWage: false,
    perHome: 500,
  },
  {
    line: "6",
    group: "multifamily",
    certification: "zero_energy_ready",
    prevailingWage: false,
    perHome: 1000,
  },
];

/*
 * Lines 1 and 2 take a home "eligible to participate in the Energy Star
 * Residential New Construction Program or the Energy Star Manufactured New
 * Homes Program"; lines 3 to 6 the Energy Star Multifamily New Construction
 * Program (energy-saving-requirements::b01).
 */
const GROUP_OF: Readonly<Record<EnergyStarProgram, ProgramGroup>> = {
  residential_new_construction: "single_family",
  manufactured_new_homes: "single_family",
  multifamily_new_construction: "multifamily",
};

/* A multifamily home waits on its prevailing wage answer; every other home has its row. */
export const waitsOnPrevailingWage = (home: HomeTerms) =>
  GROUP_OF[home.program] === "multifamily" && home.prevailingWage === undefined;

/* The row of one home; undefined while it waits on the prevailing wage answer. */
export function rowOfHome(home: HomeTerms): CreditRow | undefined {
  if (waitsOnPrevailingWage(home)) return undefined;
  const group = GROUP_OF[home.program];
  return CREDIT_ROWS.find(
    (row) =>
      row.group === group &&
      row.certification === home.certification &&
      (group === "single_family" || row.prevailingWage === home.prevailingWage),
  );
}

/* One home's credit: the amount of its row. It is also what the home's basis goes down by. */
export const creditOfHome = (home: HomeTerms): number | undefined => rowOfHome(home)?.perHome;

export interface CreditRowResult {
  line: CreditLine;
  /* Line "a": the homes of the row; blank with none. */
  homes?: number;
  /* Line "b": line "a" times the row's amount; blank with no homes. */
  credit?: number;
}

/* Lines 1a to 6b, one function for every row: the homes of the row times its amount. */
export function creditRowOf(row: CreditRow, homes: ReadonlyArray<HomeTerms>): CreditRowResult {
  const count = homes.filter((home) => rowOfHome(home) === row).length;
  if (count === 0) return { line: row.line };
  return { line: row.line, homes: count, credit: count * row.perHome };
}

export const partIRows = (homes: ReadonlyArray<HomeTerms>): CreditRowResult[] =>
  CREDIT_ROWS.map((row) => creditRowOf(row, homes));

/* Line 8: "Add lines 1b, 2b, 3b, 4b, 5b, 6b, and 7" (irs-8908-face-2025::sec::face-page-2::b01); blank when all are blank. */
export function line8Of(rows: ReadonlyArray<CreditRowResult>, line7: number | undefined) {
  return sumOrBlank(...rows.map((row) => row.credit), line7);
}

/*
 * Item E: "the total number of home certifications reported in Part II,
 * column (c). This entry must equal the sum of lines 1a, 2a, 3a, 4a, 5a, and
 * 6a" (irs-8908-face-2025::sec::face-page-1::b02).
 */
export const homesOnPartI = (rows: ReadonlyArray<CreditRowResult>) =>
  sum(...rows.map((row) => row.homes));

/* "A qualified new energy efficient home is a dwelling unit located in the United States ... The term 'United States' includes all 50 states and the District of Columbia. The term does not include U.S. territories" (qualified-new-energy-efficient-home::b01). */
export const UNITED_STATES: ReadonlySet<string> = new Set([
  ..."AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD".split(" "),
  ..."MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC".split(" "),
  ..."SD TN TX UT VT VA WA WV WI WY DC".split(" "),
]);

/* "whose construction is substantially completed after August 8, 2005" (qualified-new-energy-efficient-home::b01; usc-26-2025::sec::s45l::b-2-B). */
export const SUBSTANTIALLY_COMPLETED_AFTER = "2005-08-08";

/*
 * "You can't claim the credit for qualified new energy efficient homes
 * acquired after June 30, 2026" (what-s-new::b01; usc-26-2025::sec::s45l::h).
 * A home of a 2025 return is acquired in 2025, before this date; the check
 * stays so a later tax year's dates meet it.
 */
export const LAST_ACQUISITION_DATE = "2026-06-30";

/* "sold or leased to another person for use as a residence during the tax year" (lines 1a to 6a). */
export const TAX_YEAR_FIRST_DAY = "2025-01-01";
export const TAX_YEAR_LAST_DAY = "2025-12-31";

/* ISO dates compare as text. */
export const acquiredDuringTaxYear = (date: string) =>
  date >= TAX_YEAR_FIRST_DAY && date <= TAX_YEAR_LAST_DAY;

export type ItemAnswers = Pick<
  EnergyEfficientHomeFactValue,
  "eligibleContractor" | "basisDuringConstruction" | "certifiedBeforeAcquisition"
>;

export type Item = "A" | "B" | "C";

/*
 * The answer of one home to items A to C, with the definitions the items
 * point to:
 * - A: an eligible contractor that "built or produced a qualified new energy
 *   efficient home" (specific-instructions::b01): a home in the United States,
 *   substantially completed after August 8, 2005, and acquired on or before
 *   June 30, 2026 (qualified-new-energy-efficient-home::b01).
 * - B: a basis "before it was acquired by a person for use as a residence
 *   during the tax year" (specific-instructions::b01): acquired in 2025.
 * - C: the certification came before the home was acquired.
 */
export function itemAnswersOf(
  home: ItemAnswers &
    Pick<EnergyEfficientHomeFactValue, "address" | "substantiallyCompletedOn" | "acquiredOn">,
) {
  const qualified =
    UNITED_STATES.has(home.address.state) &&
    home.substantiallyCompletedOn > SUBSTANTIALLY_COMPLETED_AFTER &&
    home.acquiredOn <= LAST_ACQUISITION_DATE;
  return {
    A: home.eligibleContractor && qualified,
    B: home.basisDuringConstruction && acquiredDuringTaxYear(home.acquiredOn),
    C: home.certifiedBeforeAcquisition,
  } satisfies Record<Item, boolean>;
}

/* Part II holds 38 certifiers and Part III 20 homes (irs-8908-face-2025::sec::face-page-2, face-page-3). */
export const PART_II_ROWS = 38;
export const PART_III_ROWS = 20;

export interface CertifierRow {
  /* Column (a). */
  name: string;
  /* Column (b). */
  state: string;
  /* Column (c): "the total number of homes certified by this certifier". */
  homes: number;
  /* Column (d): "the number of certifications that were modified from the original certification". */
  modified: number;
}

type CertifiedHome = Pick<EnergyEfficientHomeFactValue, "certifier" | "certificationModified">;

/*
 * Part II: one row for each certifier, in the order its first home was
 * recorded (part-ii-certifier-information::b01). A certifier is its name and
 * its state.
 */
export function certifierRowsOf(homes: ReadonlyArray<CertifiedHome>): CertifierRow[] {
  return homes.reduce<CertifierRow[]>((rows, { certifier, certificationModified }) => {
    const modified = certificationModified === true ? 1 : 0;
    const at = rows.findIndex(
      (row) => row.name === certifier.name && row.state === certifier.state,
    );
    if (at < 0) return [...rows, { ...certifier, homes: 1, modified }];
    return rows.map((row, index) =>
      index === at ? { ...row, homes: row.homes + 1, modified: row.modified + modified } : row,
    );
  }, []);
}

/* Item D: "the total number of different certifiers shown in Part II, lines 1 through 38, column (a)" (specific-instructions::b01). */
export const differentCertifiers = (rows: ReadonlyArray<CertifierRow>) =>
  new Set(rows.map((row) => row.name)).size;

/* Item E from Part II: the total of column (c). */
export const certificationsOnPartII = (rows: ReadonlyArray<CertifierRow>) =>
  sum(...rows.map((row) => row.homes));
