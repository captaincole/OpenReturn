import { existsSync } from "node:fs";
import path from "node:path";

const REPO = path.resolve(__dirname, "../../..");

export interface PriorYearEvalExpectations {
  returnYear: number;
  filingStatus?: string;
  itemized?: boolean;
  /** Key 2024 Form 1040 numeric lines checked for exact match. */
  form1040Lines?: Record<string, number>;
  /** Key derived 2025 engine facts checked after evaluateScenario(). */
  derived2025?: Record<string, unknown>;
  /** Expected dependent first names (e.g. tcb-us-010). */
  dependentFirstNames?: string[];
  /** Form codes that must appear in triage formsDetected. */
  mustDetectForms?: string[];
}

export interface PriorYearEvalCase {
  id: string;
  pdfPath: string;
  sourceUrl?: string;
  expected: PriorYearEvalExpectations;
}

const ALL_CASES: PriorYearEvalCase[] = [
  {
    id: "tcb-us-010-2024",
    pdfPath: path.join(REPO, "engine/tests/scenarios/tcb-us-010/docs/04-form-1040-2024.pdf"),
    expected: {
      returnYear: 2024,
      dependentFirstNames: ["Jason"],
      mustDetectForms: ["form_1040"],
    },
  },
  {
    id: "becerra-2024",
    pdfPath: path.join(REPO, ".scratch/prior-year-fixtures/becerra-2024.pdf"),
    sourceUrl: "https://elections.cdn.sos.ca.gov/statewide-elections/2026-primary/becerra-2024.pdf",
    expected: {
      returnYear: 2024,
      filingStatus: "married_filing_jointly",
      itemized: false,
      form1040Lines: {
        line1z: 210_563,
        line2b: 1_872,
        line3a: 1_686,
        line3b: 5_297,
        line7: 9_384,
        line8: 263_048,
        line9: 490_164,
        line10: 9_059,
        line11: 481_105,
        line12: 32_300,
        line13: 16_392,
        line15: 432_413,
        line16: 91_864,
        line20: 28,
        line22: 91_836,
        line23: 24_186,
        line24: 116_022,
        line25d: 26_883,
        line26: 102_800,
        line34: 13_661,
        line36: 13_661,
      },
      derived2025: {
        "prior_year.federal_agi": 481_105,
        "prior_year.filed_joint_return": true,
        "estimated_tax.prior_year_overpayment_applied": 13_661,
        "state_refund.deducted_income_taxes_2024": false,
        "state_refund.boxes_checked_2024": 2,
      },
      mustDetectForms: ["form_1040"],
    },
  },
  {
    id: "hilton-2024",
    pdfPath: path.join(REPO, ".scratch/prior-year-fixtures/hilton-2024.pdf"),
    sourceUrl: "https://elections.cdn.sos.ca.gov/statewide-elections/2026-primary/hilton-2024.pdf",
    expected: {
      returnYear: 2024,
      mustDetectForms: ["form_1040"],
    },
  },
];

export function loadPriorYearCases(filter?: string): PriorYearEvalCase[] {
  return ALL_CASES.filter((item) => {
    if (filter && !item.id.includes(filter)) return false;
    return existsSync(item.pdfPath);
  });
}
