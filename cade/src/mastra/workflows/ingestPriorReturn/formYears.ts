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

/* 2025: Form 1040 (2025), lines 7a to 27a; its instructions, "Standard Deduction Chart". */
const LINES_OF_2025 = `The 2025 form renamed some lines. Give line 7a as line7, line 11a as line11, line 12e as line12, line 13a as line13 and line 27a as line27.
`;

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
    movedLines: LINES_OF_2025,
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
