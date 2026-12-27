/*
 * What the reader's prompts say that changes with the tax year: the standard deduction, and the
 * lines that the IRS renamed. The fields of the answer keep the 2024 names (line11, line12).
 */
export interface FormYearText {
  /** "2024 ", or empty when the year is not known. */
  year: string;
  nextYear: string;
  /** The line of Form 1040 with the standard or itemized deduction. */
  deductionLine: string;
  standardDeduction: string;
  /** Which 2024 field takes a renamed line; empty when nothing moved. */
  movedLines: string;
}

/* The lines that Form 1040 (2025) prints under a new number, by the field that holds them. */
const RENAMED_LINES: Record<number, Record<string, string>> = {
  2025: { line7: "7a", line11: "11a", line12: "12e", line13: "13a", line27: "27a" },
};

/** "line7 is line 7a, line11 is line 11a": empty when the form and the fields agree. */
export const renamedLines = (taxYear: number): string =>
  Object.entries(RENAMED_LINES[taxYear] ?? {})
    .map(([field, printed]) => `${field} is line ${printed}`)
    .join(", ");

const KNOWN_YEARS: Record<number, Omit<FormYearText, "year" | "nextYear">> = {
  2024: {
    deductionLine: "line 12",
    standardDeduction:
      "the 2024 standard deduction ($14,600 single/MFS, $29,200 MFJ/QSS, $21,900 HOH, plus $1,550 per age/blind box for married or $1,950 for single/HOH — e.g. MFJ with 2 boxes = $32,300)",
    movedLines: "",
  },
  2025: {
    deductionLine: "line 12e",
    standardDeduction:
      "the 2025 standard deduction ($15,750 single/MFS, $31,500 MFJ/QSS, $23,625 HOH, plus $1,600 per age/blind box for married or $2,000 for single/HOH — e.g. MFJ with 2 boxes = $34,700)",
    movedLines: `The 2025 form renamed some lines. In the answer, ${renamedLines(2025)}.\n`,
  },
};

const ANY_YEAR: FormYearText = {
  year: "",
  nextYear: "the next year",
  deductionLine: "line 12",
  standardDeduction: "the standard deduction that the form prints for the filing status",
  movedLines: "",
};

export function formYearText(taxYear: number | undefined): FormYearText {
  if (!taxYear) return ANY_YEAR;
  const known = KNOWN_YEARS[taxYear] ?? ANY_YEAR;
  return { ...known, year: `${taxYear} `, nextYear: String(taxYear + 1) };
}
