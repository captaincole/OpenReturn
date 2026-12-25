import { createTool } from "@mastra/core/tools";
import type { BaseFormField, EngineDerivation, EvaluatedForm } from "@openreturn/engine";
import {
  getFormSpec,
  pendingInputs,
  readyToFile,
  rentersCreditAgiLimit,
  type EvaluatedScenario,
} from "@openreturn/engine";
import { z } from "zod";
import { loadAndEvaluateScenario } from "../../loadScenario";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { attachmentForCade } from "./attachments";
import { requireUserContext } from "./userContext";

type EvaluatedFormSummary = {
  formId: string;
  jurisdiction: string;
  displayName: string;
  title: string;
  mustFile:
    | { ok: true; value: boolean; rationale: string }
    | { ok: false; reason: string; missingDecisionKey: string | null };
  mustFileDerivation: EngineDerivation | null;
  missingInputs: string[];
  fieldCount: number;
  blockedFieldCount: number;
  unsupportedFieldCount: number;
  blockers: Array<{
    fieldId: string;
    reason: string;
    missingDecisionKey: string | null;
    missingFactKeys: string[] | null;
  }>;
};

/*
 * Null when the line is blank, never 0: a real $0 must stay distinct from blank.
 * Withholding is Form 1040 line 25d, "Add lines 25a through 25c". The refund is
 * the part of the overpayment refunded (line 35a, Form 540 line 115), not the
 * overpayment: the rest goes to next year's estimated tax (line 36, line 98).
 * Form 540's amount owed is line 114, "your total amount due".
 */
function extractMoney(
  form1040: EvaluatedForm<BaseFormField>,
  form540: EvaluatedForm<BaseFormField>,
) {
  return {
    totalWages: numericField(form1040.fields, "form-1040.line.1z"),
    federalAgi: numericField(form1040.fields, "form-1040.line.11a"),
    federalTaxableIncome: numericField(form1040.fields, "form-1040.line.15"),
    federalTax: numericField(form1040.fields, "form-1040.line.24"),
    federalWithholding: numericField(form1040.fields, "form-1040.line.25d"),
    federalRefund: numericField(form1040.fields, "form-1040.line.35a"),
    federalAppliedToNextYear: numericField(form1040.fields, "form-1040.line.36"),
    federalOwed: numericField(form1040.fields, "form-1040.line.37"),
    stateTax: numericField(form540.fields, "form-540.line.64_total_tax"),
    stateWithholding: numericField(form540.fields, "form-540.line.71_ca_income_tax_withheld"),
    stateRefund: numericField(form540.fields, "form-540.line.115_refund_or_no_amount_due"),
    stateAppliedToNextYear: numericField(
      form540.fields,
      "form-540.line.98_applied_to_2026_estimated_tax",
    ),
    stateOwed: numericField(form540.fields, "form-540.line.114_total_amount_due"),
  };
}

/*
 * California's renter's credit rests on rent, which no document shows, and the
 * engine does not ask for it: a resolver cannot know Form 540 line 17 before the
 * return is figured (engine/src/state/ca/540/QUESTIONS.md, item 4). Here it is
 * figured, so Cade asks only a taxpayer whose tax the answer can change: line 17
 * is within the credit's limit, and line 48 has tax left for the credit to
 * reduce. An answer that the engine can read, yes or no, ends it. Both lines are
 * blank when Form 540 does not file.
 */
function rentCanLowerTax(
  { filingInfo }: EvaluatedScenario,
  form540: EvaluatedForm<BaseFormField>,
): boolean {
  const status = filingInfo.californiaFilingStatus;
  const agi = numericField(form540.fields, "form-540.line.17_ca_agi");
  const taxLeft = numericField(form540.fields, "form-540.line.48_tax_after_credits");
  if (status === undefined || agi === null || taxLeft === null) return false;
  // A follow-up such as the homeowner's exemption does not answer the rent question.
  const answered = typeof filingInfo.form540Answers?.rentersRecord?.paidRentHalfYear === "boolean";
  return !answered && agi <= rentersCreditAgiLimit(status) && taxLeft > 0;
}

export function buildCaseStateForScenario(scenario: EvaluatedScenario) {
  const { forms, facts, assumptionsInUse, decisions, filingInfo, authEmail } = scenario;
  const form1040 = forms.get("form-1040")!;
  const form540 = forms.get("form-540")!;

  const summaries: EvaluatedFormSummary[] = [summarizeForm(form1040), summarizeForm(form540)];

  const pending = pendingInputs(scenario);
  const { pendingDecisions, pendingFacts, pendingAssumptions } = pending;
  /*
   * A missing input gives a wrong but plausible number, so nothing reads the
   * amounts while a decision or fact is pending. Assumptions do not stop them:
   * their numbers are the taxpayer's.
   */
  const amountsFinal = pendingDecisions.length === 0 && pendingFacts.length === 0;

  return {
    summaries,
    pendingDecisions,
    pendingFacts,
    pendingAssumptions,
    /* Each assumption the return rests on, with the taxpayer's words: Cade follows up on each. */
    assumptionsInUse: assumptionsInUse.map(({ key, value, sourceNote }) => ({
      key,
      value,
      sourceNote,
    })),
    readyToFile: readyToFile(pending),
    /* The documents the return must include; the model never sees a document id. */
    attachments: scenario.attachments.map(attachmentForCade),
    askAboutRent: amountsFinal && rentCanLowerTax(scenario, form540),
    money: amountsFinal ? extractMoney(form1040, form540) : null,
    factCount: facts.length,
    hasPriorYearReturn: facts.some((fact) => fact.key.startsWith("prior_year_return.")),
    decisionRows: decisions,
    authEmail,
    filingInfo,
    evaluatedForms: [form1040, form540],
  };
}

function summarizeForm(form: EvaluatedForm<BaseFormField>): EvaluatedFormSummary {
  /*
   * Unsupported fields are engine gaps, not user-input gaps: they are not
   * blockers. Nor is a line blank behind a gap: its gap is named at its root.
   */
  const blockers = form.fields
    .filter((field) => !field.result.ok && !field.result.unsupported && !field.result.behindGap)
    .map((field) => {
      const blocked = field.result as Extract<typeof field.result, { ok: false }>;
      return {
        fieldId: field.fieldId,
        reason: blocked.reason,
        missingDecisionKey: blocked.missingDecisionKey ?? null,
        missingFactKeys: blocked.missingFactKeys ?? null,
      };
    });
  const unsupportedFieldCount = form.fields.filter(
    (field) => !field.result.ok && field.result.unsupported,
  ).length;
  return {
    formId: form.formId,
    jurisdiction: form.jurisdiction,
    displayName: getFormSpec(form.formId).displayName,
    title: form.title,
    mustFile: form.mustFile.ok
      ? { ok: true, value: form.mustFile.value, rationale: form.mustFile.rationale }
      : {
          ok: false,
          reason: form.mustFile.reason,
          missingDecisionKey: form.mustFile.missingDecisionKey ?? null,
        },
    mustFileDerivation: form.mustFileDerivation ?? null,
    missingInputs: form.missingInputs,
    fieldCount: form.fields.length,
    blockedFieldCount: blockers.length,
    unsupportedFieldCount,
    blockers,
  };
}

export function numericField(fields: readonly BaseFormField[], fieldId: string): number | null {
  const field = fields.find((candidate) => candidate.fieldId === fieldId);
  if (!field || !field.result.ok) return null;
  const value = field.result.value;
  return typeof value === "number" ? value : null;
}

const attachmentsField = z
  .array(
    z.object({
      key: z.string(),
      formId: z.string(),
      title: z.string(),
      about: z.string().nullable(),
      kind: z.enum(["taxpayer_statement", "from_another_person"]),
      supplied: z.boolean(),
    }),
  )
  .describe(
    "Documents the return must include that are not tax forms. Each one with supplied false is a document the return must include and does not have yet: its key is also in pendingFacts. Ask for it with request-document-upload, with the key as documentType and the title in the card title. After the taxpayer uploads it, call attach-document with the key; never record it with record-tax-facts. kind taxpayer_statement is a statement the taxpayer writes; kind from_another_person is a document another person signed (an appraiser, for example). about names the business or the item it is for.",
  );

const moneyLine = z
  .number()
  .nullable()
  .describe("null = blank on the form. Never read null as $0.");

export const getCaseState = createTool({
  id: "get-case-state",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Returns live case state: per-form summaries (must-file + line count + blockers), aggregated pending decisions and missing facts across all forms, the assumptions the return rests on, the documents the return must include (attachments), whether it is ready to file, and money convenience fields (wages, AGI, tax, withholding, refund/owed). Call at the start of every turn to know what's required, what's blocked, and what to ask next. The user is identified automatically — pass only the tax year.",
  inputSchema: z.object({
    year: z.number().int().describe("Tax year (e.g. 2025)"),
  }),
  outputSchema: z.object({
    forms: z.array(z.any()),
    pendingDecisions: z.array(z.string()),
    pendingFacts: z.array(z.string()),
    pendingAssumptions: z
      .array(z.string())
      .describe("Keys of the assumptions in use: each needs its fact before the return can file."),
    assumptionsInUse: z.array(
      z.object({ key: z.string(), value: z.any(), sourceNote: z.string().nullable() }),
    ),
    readyToFile: z
      .boolean()
      .describe("False while any decision, fact or assumption is pending. A CPA still reviews."),
    askAboutRent: z
      .boolean()
      .describe(
        "True when California's renter's credit could lower the tax and no answer about rent is on file: ask once, before the hand-off. It is not in pendingFacts and does not hold back readyToFile.",
      ),
    attachments: attachmentsField,
    money: z
      .object({
        totalWages: moneyLine,
        federalAgi: moneyLine,
        federalTaxableIncome: moneyLine,
        federalTax: moneyLine,
        federalWithholding: moneyLine,
        federalRefund: moneyLine,
        federalAppliedToNextYear: moneyLine,
        federalOwed: moneyLine,
        stateTax: moneyLine,
        stateWithholding: moneyLine,
        stateRefund: moneyLine,
        stateAppliedToNextYear: moneyLine,
        stateOwed: moneyLine,
      })
      .nullable()
      .describe(
        "null while pendingDecisions or pendingFacts has entries: the values are not final. With assumptions in use, the values rest on the taxpayer's rough amounts.",
      ),
    factCount: z.number(),
    hasPriorYearReturn: z
      .boolean()
      .describe(
        "True when a prior-year return has been ingested; load the prior-year-return skill to read its workpaper.",
      ),
    authEmail: z.string().nullable(),
    aiDecisions: z.array(
      z.object({
        id: z.string(),
        decisionKey: z.string(),
        decision: z.any(),
        rationale: z.string(),
        supportingFactKeys: z.array(z.string()),
        confidence: z.string(),
        dissentingConsiderations: z.string().nullable(),
        authorityCitations: z.any().nullable(),
        createdAt: z.string(),
      }),
    ),
  }),
  execute: async (_input, context) => {
    const { scope, filingId, taxYear, authEmail: jwtEmail } = await requireUserContext(context);
    const scenario = await loadAndEvaluateScenario(scope, { id: filingId, taxYear }, jwtEmail);
    const state = buildCaseStateForScenario(scenario);
    const { summaries, pendingDecisions, pendingFacts, money, factCount, decisionRows } = state;

    return {
      forms: summaries,
      pendingDecisions,
      pendingFacts,
      pendingAssumptions: state.pendingAssumptions,
      assumptionsInUse: state.assumptionsInUse,
      readyToFile: state.readyToFile,
      askAboutRent: state.askAboutRent,
      attachments: state.attachments,
      money,
      factCount,
      hasPriorYearReturn: state.hasPriorYearReturn,
      authEmail: state.authEmail,
      aiDecisions: decisionRows.map((row) => ({
        id: row.id,
        decisionKey: row.decisionKey,
        decision: row.decision,
        rationale: row.rationale,
        supportingFactKeys: row.supportingFactKeys,
        confidence: row.confidence,
        dissentingConsiderations: row.dissentingConsiderations,
        authorityCitations: row.authorityCitations,
        createdAt: row.createdAt,
      })),
    };
  },
});
