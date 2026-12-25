import { existsSync } from "node:fs";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "../../..");
const SCENARIOS = path.join(REPO, "engine/tests/scenarios");
const SCRATCH = path.join(REPO, ".scratch/prior-year-fixtures");

export type PriorYearEvalTier = "smoke" | "politician";

export interface PriorYearEvalExpectations {
  returnYear: number;
  filingStatus?: string;
  itemized?: boolean;
  /** Key Form 1040 numeric lines checked for exact match. */
  form1040Lines?: Record<string, number>;
  /** Key Schedule 1 numeric lines checked for exact match. */
  schedule1Lines?: Record<string, number>;
  /** Key California Form 540 numeric lines checked for exact match. */
  form540Lines?: Record<string, number>;
  /** Key derived engine facts checked after evaluateScenario(). */
  derived2025?: Record<string, unknown>;
  /** Expected dependent first names. */
  dependentFirstNames?: string[];
  /** True when Schedule B Part III line 7a (foreign accounts) is checked Yes. */
  hasForeignAccounts?: boolean;
  /** Form codes that must appear in triage formsDetected. */
  mustDetectForms?: string[];
}

export interface PriorYearEvalCase {
  id: string;
  tier: PriorYearEvalTier;
  description: string;
  /** One PDF, or multiple checked-in golden PDFs merged in memory for packet evals. */
  pdfPaths: string[];
  sourceUrl?: string;
  expected: PriorYearEvalExpectations;
}

const scenarioDoc = (scenario: string, file: string) =>
  path.join(SCENARIOS, scenario, "docs", file);

const ALL_CASES: PriorYearEvalCase[] = [
  {
    id: "alex-smoke",
    tier: "smoke",
    description: "Clean 4-page digital Federal 1040 + California 540 smoke test (Single, W-2 only)",
    pdfPaths: [
      scenarioDoc("alex", "Alex-1040-Golden.pdf"),
      scenarioDoc("alex", "Alex-CA540-Golden.pdf"),
    ],
    expected: {
      returnYear: 2025,
      filingStatus: "single",
      itemized: false,
      form1040Lines: {
        line1z: 79_000,
        line9: 79_000,
        line11: 79_000,
        line12: 15_750,
        line15: 63_250,
        line16: 8_835,
        line22: 8_835,
        line24: 8_835,
        line25d: 9_420,
        line34: 585,
      },
      form540Lines: {
        line17: 79_000,
        line19: 73_294,
        line31: 3_256,
        line48: 3_103,
        line64: 3_103,
        line71: 3_100,
        line100: 3,
      },
      derived2025: {
        "prior_year.federal_agi": 79_000,
        "prior_year.federal_tax": 8_835,
        "prior_year.filed_joint_return": false,
        "prior_year.ca_agi": 79_000,
        "prior_year.ca_tax": 3_103,
        "prior_year.ca_withholding": 3_100,
      },
      mustDetectForms: ["form_1040", "form_540"],
    },
  },
  {
    id: "tcb-us-010-2024",
    tier: "smoke",
    description: "Minimal 2-page digital 2024 Form 1040 (blank-line non-hallucination + dependent)",
    pdfPaths: [scenarioDoc("tcb-us-010", "04-form-1040-2024.pdf")],
    expected: {
      returnYear: 2024,
      dependentFirstNames: ["Jason"],
      mustDetectForms: ["form_1040"],
    },
  },
  {
    id: "porter-politician",
    tier: "politician",
    description:
      "Katie Porter federal return packet (HOH, itemized Sched A, Sched C + SEP, excess SS tax)",
    pdfPaths: [
      scenarioDoc("porter", "Porter-1040-Golden.pdf"),
      scenarioDoc("porter", "Porter-Schedule1-Golden.pdf"),
      scenarioDoc("porter", "Porter-Schedule2-Golden.pdf"),
      scenarioDoc("porter", "Porter-Schedule3-Golden.pdf"),
      scenarioDoc("porter", "Porter-ScheduleA-Golden.pdf"),
      scenarioDoc("porter", "Porter-ScheduleC-Golden.pdf"),
    ],
    expected: {
      returnYear: 2025,
      filingStatus: "head_of_household",
      itemized: true,
      form1040Lines: {
        line1z: 297_168,
        line2b: 215,
        line8: 3_543,
        line9: 300_926,
        line10: 747,
        line11: 300_179,
        line12: 46_925,
        line15: 253_254,
        line16: 56_448,
        line22: 56_448,
        line23: 1_217,
        line24: 57_665,
        line25d: 61_568,
        line31: 1_047,
        line34: 4_950,
      },
      schedule1Lines: {
        line3: 3_543,
        line10: 3_543,
        line15: 48,
        line16: 699,
        line26: 747,
      },
      derived2025: {
        "prior_year.federal_agi": 300_179,
        "prior_year.federal_tax": 57_665,
        "prior_year.filed_joint_return": false,
        "state_refund.deducted_income_taxes_2024": true,
        "state_refund.schedule_a_line_5d_2024": 35_413,
        "state_refund.schedule_a_line_5e_2024": 35_413,
        "state_refund.schedule_a_line_17_2024": 46_925,
      },
      mustDetectForms: ["form_1040", "schedule_1", "schedule_2", "schedule_3", "schedule_a"],
    },
  },
  {
    id: "mahan-politician",
    tier: "politician",
    description:
      "Matt Mahan federal return packet (MFJ, itemized Sched A, Sched B/C/E/H, Form 2441, applied overpayment)",
    pdfPaths: [
      scenarioDoc("mahan", "Mahan-1040-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-Schedule1-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-Schedule2-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-Schedule3-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-ScheduleA-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-ScheduleB-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-ScheduleC-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-ScheduleE-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-ScheduleH-Golden.pdf"),
      scenarioDoc("mahan", "Mahan-Form2441-Golden.pdf"),
    ],
    expected: {
      returnYear: 2025,
      filingStatus: "married_filing_jointly",
      itemized: true,
      form1040Lines: {
        line1z: 493_350,
        line2b: 9_097,
        line3a: 739,
        line3b: 1_160,
        line8: 4_060,
        line9: 507_667,
        line10: 311,
        line11: 507_356,
        line12: 65_292,
        line15: 442_042,
        line16: 95_454,
        line20: 1_242,
        line22: 94_212,
        line23: 4_607,
        line24: 98_819,
        line25d: 87_573,
        line26: 16_000,
        line34: 4_754,
        line36: 4_754,
      },
      schedule1Lines: {
        line3: 4_400,
        line5: -340,
        line10: 4_060,
        line15: 311,
        line26: 311,
      },
      derived2025: {
        "prior_year.federal_agi": 507_356,
        "prior_year.federal_tax": 98_819,
        "prior_year.filed_joint_return": true,
        "estimated_tax.prior_year_overpayment_applied": 4_754,
        "state_refund.deducted_income_taxes_2024": true,
        "state_refund.schedule_a_line_5d_2024": 79_891,
        "state_refund.schedule_a_line_5e_2024": 37_793,
        "state_refund.schedule_a_line_17_2024": 65_292,
      },
      mustDetectForms: [
        "form_1040",
        "schedule_1",
        "schedule_2",
        "schedule_3",
        "schedule_a",
        "schedule_b",
        "schedule_h",
      ],
    },
  },
  {
    id: "becerra-2024",
    tier: "politician",
    description:
      "Xavier Becerra 34-page scanned CA SOS 2024 return (MFJ, Std w/ comparison Sched A, Sched C + 4 Rentals)",
    pdfPaths: [path.join(SCRATCH, "becerra-2024.pdf")],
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
      schedule1Lines: {
        line1: 1_443,
        line3: 151_711,
        line5: 109_894,
        line10: 263_048,
        line15: 9_059,
        line26: 9_059,
      },
      derived2025: {
        "prior_year.federal_agi": 481_105,
        "prior_year.federal_tax": 116_022,
        "prior_year.filed_joint_return": true,
        "estimated_tax.prior_year_overpayment_applied": 13_661,
        "state_refund.deducted_income_taxes_2024": false,
        "state_refund.boxes_checked_2024": 2,
      },
      mustDetectForms: ["form_1040", "schedule_1", "schedule_2"],
    },
  },
  {
    id: "hilton-2024",
    tier: "politician",
    description:
      "Steve Hilton 113-page scanned CA SOS 2024 stress test ($7.54M AGI, Sched D loss carryover, Form 2210 §1291 exclusion, Sched H, foreign accounts)",
    pdfPaths: [path.join(SCRATCH, "hilton-2024.pdf")],
    sourceUrl: "https://elections.cdn.sos.ca.gov/statewide-elections/2026-primary/hilton-2024.pdf",
    expected: {
      returnYear: 2024,
      filingStatus: "married_filing_jointly",
      itemized: true,
      form1040Lines: {
        line1z: 6_992_767,
        line2b: 48_827,
        line3a: 488_103,
        line3b: 628_577,
        line7: -3_000,
        line8: -129_734,
        line9: 7_537_437,
        line11: 7_537_437,
        line12: 55_695,
        line15: 7_481_742,
        line16: 2_614_767,
        line22: 2_614_767,
        line23: 155_467,
        line24: 2_770_234,
        line25d: 2_515_394,
        line26: 148_297,
        line31: 265_000,
        line34: 158_457,
        line36: 158_457,
      },
      schedule1Lines: {
        line3: -226_563,
        line8z: 96_829,
        line10: -129_734,
      },
      derived2025: {
        "prior_year.federal_agi": 7_537_437,
        /* Form 2210 line 8 excludes Schedule 2 line 17p ($412 Form 8621 interest) from line 24 ($2,770,234). */
        "prior_year.federal_tax": 2_769_822,
        "prior_year.filed_joint_return": true,
        "estimated_tax.prior_year_overpayment_applied": 158_457,
        "capital_gains.short_term_loss_carryover": 344_675,
        "capital_gains.long_term_loss_carryover": 28_588,
        "state_refund.deducted_income_taxes_2024": true,
        "state_refund.schedule_a_line_5d_2024": 1_183_528,
        "state_refund.schedule_a_line_5e_2024": 10_000,
        "state_refund.schedule_a_line_17_2024": 55_695,
      },
      hasForeignAccounts: true,
      mustDetectForms: [
        "form_1040",
        "schedule_1",
        "schedule_2",
        "schedule_3",
        "schedule_a",
        "schedule_b",
        "schedule_d",
      ],
    },
  },
];

/** The returns to read, and those whose PDF is not on this computer (fixtures/ says where they are from). */
export function loadPriorYearCases(
  opts: {
    caseFilter?: string;
    tier?: PriorYearEvalTier | "all";
  } = {},
): { cases: PriorYearEvalCase[]; missing: string[] } {
  const { caseFilter, tier = "all" } = opts;
  const wanted = ALL_CASES.filter(
    (item) =>
      (tier === "all" || item.tier === tier) && (!caseFilter || item.id.includes(caseFilter)),
  );
  const isHere = (item: PriorYearEvalCase) => item.pdfPaths.every((file) => existsSync(file));
  return {
    cases: wanted.filter(isHere),
    missing: wanted.filter((item) => !isHere(item)).map((item) => item.id),
  };
}
