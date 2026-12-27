/*
 * Stage 2 — Per-Form-Group Vision Extraction: slices each group's 1–6 pages
 * at full readability (native sub-PDF for cloud models, 1.5x PNG for local
 * models) and runs one stateless structured-output vision judge per group.
 * Multi-chunk groups merge cleanly via mergeBundle.ts.
 */

import type { z } from "zod";
import { stopIfFilesRemain } from "../../redact/attachments";
import { formYearText, type FormYearText } from "./formYears";
import { mergeIntoBundle, type ExtractedGroupBundle } from "./mergeBundle";
import { EXTRACT_RENDER_SCALE, pageParts } from "./pdfPages";
import type { ReaderTools } from "./readerTools";
import {
  californiaCoreExtractSchema,
  federalAmtCarryoversExtractSchema,
  federalCapitalGainsExtractSchema,
  federalCoreExtractSchema,
  federalEntitiesExtractSchema,
  federalItemizedExtractSchema,
  federalSchedule1ExtractSchema,
} from "./schemas";
import type { ExtractionGroup, ExtractionGroupKind } from "./triage";

export type { ExtractedGroupBundle } from "./mergeBundle";

const SHARED_VISION_RULES = `Rules:
- Read ONLY values visibly printed on the pages. Never compute totals or guess missing lines.
- If a string field is blank or redacted with a black box, return "" (empty string — NEVER invent placeholders like 000-00-0000 or fake addresses).
- For tri-state boolean fields, return "yes", "no", or "unknown".
- For line arrays ({ line, amount }[]), include ONLY lines that have a printed non-zero number; omit blank/empty lines.
- Preserve signs: numbers in parentheses like (3,000) or angle brackets like <3,000> MUST be returned as negative (-3000).
- Use plain numbers for dollar amounts (481105, not "$481,105").
- NEVER extract bank routing/account numbers, IP PINs, or preparer PTINs.`;

const promptsFor = (text: FormYearText): Record<ExtractionGroupKind, string> => ({
  federal_core: `Extract the prior-year Federal Form 1040 (pages 1–2) and attached Schedule 2 / Schedule 3 lines.
Pay close attention to checked boxes: filing status, age 65+/blind checkboxes ("Were born before..." / "Is blind"), spouse itemizes separate, and digital assets Yes/No.
Set itemized = "no" if Form 1040 ${text.deductionLine} equals ${text.standardDeduction}, even if a Schedule A is also attached for comparison.
${text.movedLines}Read line 36 (amount of overpayment applied to next year's estimated tax) and every non-zero Schedule 2 line (lines 4, 9, 11, 12, 17a–z, 21) carefully.
${SHARED_VISION_RULES}`,

  federal_schedule_1: `Extract the prior-year Federal Schedule 1 (Form 1040) Part I (Additional Income) and Part II (Adjustments to Income):
- Part I: line1 (state/local tax refund), line2a (alimony), line3 (Schedule C business), line4 (Form 4797), line5 (Schedule E rentals/royalties/K-1s), line6 (farm), line7 (unemployment), line8z (line 8z or line 9 total other income), line10 (total additional income).
- Part II: line13 (HSA), line15 (deductible SE tax), line16 (SEP/SIMPLE), line17 (SE health insurance), line20 (IRA), line21 (student loan interest), line26 (total adjustments).
${SHARED_VISION_RULES}`,

  federal_itemized: `Extract ${text.year}Schedule A, Form 4952 line 7 (disallowed investment interest carryover), and any charitable contribution carryover schedule shown on these pages.
Check Schedule A box 5a carefully: set electedGeneralSalesTax = "yes" ONLY if the box next to line 5a ("general sales taxes") is checked.
${SHARED_VISION_RULES}`,

  federal_capital_gains: `Extract ${text.year}Schedule D lines (6, 7, 14, 15, 16, 18, 19, 21) AND any printed Capital Loss Carryover Worksheet (short-term carryover to ${text.nextYear}, long-term carryover to ${text.nextYear}).
Losses printed in parentheses (e.g. (3,000)) must be negative on Schedule D lines 7, 15, 16, 21; carryover amounts in printedShortTermCarryover/printedLongTermCarryover should be positive numbers.
${SHARED_VISION_RULES}`,

  federal_amt_carryovers: `Extract prior-year carryover and AMT forms present on these pages:
- Form 6251 (lines 1, 2a–2e, 2g, 2h, 8, 10, 11)
- Form 8801 line 26 (minimum tax credit carryforward)
- Form 8606 line 14 (IRA basis, by taxpayer/spouse)
- Form 8995 (lines 16 & 17) or Form 8995-A (Schedule C line 6 & line 40) QBI loss carryforwards (positive numbers)
- Form 1116 foreign tax carryovers
- Form 172 / NOL carryover schedule
Only populate forms actually shown on these pages; leave absent forms null or empty.
${SHARED_VISION_RULES}`,

  federal_entities: `Extract recurring payers and activity-scoped carryovers shown on these pages (Schedule B, C, E, H, Form 2441, Form 4562, Form 7203, Form 8582, Form 8829, Partner Basis Worksheets):
- k1s: each partnership/S-corp/trust listed on Schedule E Part II, Form 7203, Partner Basis Worksheet, or Form 8582 (name, EIN if not redacted, ending basis, suspended basis/at-risk/passive losses)
- rentals: each Schedule E Part I property (description, address if not redacted, property type, UBIA, Form 8582 suspended passive loss, depreciation)
- businesses: each Schedule C business (name, principal business, code, Form 8829 line 43/44 carryovers, depreciation)
- interestPayers & dividendPayers: payer names listed on Schedule B
- childcareProviders: provider names on Form 2441
- hasHouseholdEmployee: "yes" if Schedule H is present
- hasForeignAccounts: "yes" if Schedule B Part III line 7a is Yes
${SHARED_VISION_RULES}`,

  california_core: `Extract the prior-year California Form 540 / 540NR and any California carryover forms on these pages:
- Form 540 / 540NR lines (17 CA AGI, 19 taxable income, 31, 34 lump-sum tax, 48, 61 AMT, 62 Mental Health, 63, 64 total tax, 71 & 73 withholding, 97, 98 applied to ${text.nextYear} estimated tax, 100)
- Schedule D (540) California capital loss carryover to ${text.nextYear} (positive)
- FTB 3526 line 7 (CA investment interest carryover)
- Schedule P (540) AMT (Part II line 26) and AMT credit carryover (Part III line 10 col d)
- FTB 3805V Part III NOL carryover rows
${SHARED_VISION_RULES}`,
});

const SCHEMAS: Record<ExtractionGroupKind, z.ZodType> = {
  federal_core: federalCoreExtractSchema,
  federal_schedule_1: federalSchedule1ExtractSchema,
  federal_itemized: federalItemizedExtractSchema,
  federal_capital_gains: federalCapitalGainsExtractSchema,
  federal_amt_carryovers: federalAmtCarryoversExtractSchema,
  federal_entities: federalEntitiesExtractSchema,
  california_core: californiaCoreExtractSchema,
};

export async function extractFormGroup(
  tools: ReaderTools,
  group: ExtractionGroup,
  bytes: Uint8Array,
  taxYear: number | undefined,
): Promise<{
  kind: ExtractionGroupKind;
  data: unknown;
  inputTokens: number;
  outputTokens: number;
}> {
  const year = taxYear ? `tax year ${taxYear} ` : "";
  const prompt = `Extract from ${year}forms (${group.formCodes.join(", ")}) on pages ${group.pages.join(", ")}.`;
  const pages = await pageParts(tools, bytes, group.pages, {
    scale: EXTRACT_RENDER_SCALE,
    asPdf: tools.readsPdf,
  });
  stopIfFilesRemain([{ content: pages }]);
  const judged = await tools.ask({
    name: `prior-year-${group.id}`,
    instructions: promptsFor(formYearText(taxYear))[group.kind],
    parts: [{ type: "text", text: prompt }, ...pages],
    schema: SCHEMAS[group.kind],
  });
  return {
    kind: group.kind,
    data: judged.output,
    inputTokens: judged.inputTokens,
    outputTokens: judged.outputTokens,
  };
}

export async function extractAllGroups(
  tools: ReaderTools,
  groups: readonly ExtractionGroup[],
  bytes: Uint8Array,
  taxYear: number | undefined,
  onGroupDone?: (completed: number) => void,
): Promise<ExtractedGroupBundle> {
  const bundle: ExtractedGroupBundle = {
    federalEntities: [],
    tokens: { input: 0, output: 0 },
  };
  let completed = 0;
  for (const group of groups) {
    const res = await extractFormGroup(tools, group, bytes, taxYear);
    bundle.tokens.input += res.inputTokens;
    bundle.tokens.output += res.outputTokens;
    mergeIntoBundle(bundle, res.kind, res.data);
    completed += 1;
    onGroupDone?.(completed);
  }
  return bundle;
}
