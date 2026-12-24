/*
 * Cade tools for reading the consolidated prior-year workpaper and confirming
 * mutable 2024 fields (filing status, address, occupation, dependents) into 2025.
 * Raw prior-year PDF pages never enter Cade's chat context.
 */

import { createTool } from "@mastra/core/tools";
import {
  makeDependentFactKey,
  PRIOR_YEAR_RETURN_KEYS,
  type DependentFactValue,
  type PriorYearForm1040FactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { listDecisions } from "../../db/aiDecisions";
import type { Scope } from "../../db/appDb";
import { listPriorYearRuns } from "../../db/priorYearIngestRuns";
import { listFacts, recordFacts, type TaxFact } from "../../db/taxFacts";
import { loadAndEvaluateScenario } from "../../loadScenario";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { workpaperOf } from "../../workflows/ingestPriorReturn/workpaper";
import { recordAndReview } from "../core/aiDecisions";
import { requireUserContext } from "../core/userContext";
import { slugify } from "./ingestShared";

const CARRYFORWARD_FIELDS = [
  "filing_status",
  "address",
  "taxpayer_occupation",
  "spouse_occupation",
  "taxpayer_name",
  "spouse_name",
  "dependents",
] as const;

type CarryforwardField = (typeof CARRYFORWARD_FIELDS)[number];

interface ConfirmState {
  scope: Scope;
  year: number;
  sourceNote: string;
  overwrite: boolean;
  existingFactKeys: Set<string>;
  existingDecisionKeys: Set<string>;
  existingDependentNames: Set<string>;
  factsToWrite: TaxFact[];
  recorded: string[];
  skipped: Array<{ key: string; reason: string }>;
}

function queueFact(state: ConfirmState, category: string, key: string, value: unknown): void {
  if (value === undefined || value === null || value === "") return;
  if (!state.overwrite && state.existingFactKeys.has(key)) {
    state.skipped.push({ key, reason: "already recorded for current year" });
    return;
  }
  state.factsToWrite.push({
    id: crypto.randomUUID(),
    userId: state.scope.userId,
    filingId: state.scope.filingId,
    taxYear: state.year,
    category,
    key,
    value,
    sourceNote: state.sourceNote,
  });
  state.existingFactKeys.add(key);
  state.recorded.push(key);
}

function queueAddress(state: ConfirmState, form1040: PriorYearForm1040FactValue): void {
  const addr = form1040.address;
  if (!addr) {
    state.skipped.push({ key: "identity.address", reason: "not present on prior-year return" });
    return;
  }
  queueFact(state, "identity", "identity.address.street", addr.street);
  if (addr.apt) queueFact(state, "identity", "identity.address.apt", addr.apt);
  queueFact(state, "identity", "identity.address.city", addr.city);
  queueFact(state, "identity", "identity.address.state", addr.state);
  queueFact(state, "identity", "identity.address.zip", addr.zip);
}

function queueDependents(state: ConfirmState, form1040: PriorYearForm1040FactValue): void {
  const dependents = form1040.dependents ?? [];
  if (dependents.length === 0) {
    state.skipped.push({ key: "dependents", reason: "none listed on prior-year return" });
    return;
  }
  for (const dep of dependents) {
    if (!dep.firstName || !dep.lastName || !dep.relationship) continue;
    const norm = `${dep.firstName.trim().toLowerCase()}|${dep.lastName.trim().toLowerCase()}`;
    const key = makeDependentFactKey(slugify(`${dep.firstName} ${dep.lastName}`) || "dependent");
    if (
      !state.overwrite &&
      (state.existingDependentNames.has(norm) || state.existingFactKeys.has(key))
    ) {
      state.skipped.push({ key, reason: "dependent already recorded for current year" });
      continue;
    }
    const value: DependentFactValue = {
      firstName: dep.firstName,
      lastName: dep.lastName,
      relationship: dep.relationship,
    };
    queueFact(state, "dependents", key, value);
    state.existingDependentNames.add(norm);
  }
}

async function applyCarryforwardField(
  state: ConfirmState,
  field: CarryforwardField,
  form1040: PriorYearForm1040FactValue,
): Promise<void> {
  if (field === "filing_status") {
    const key = "decisions.scope.filing_status";
    if (!form1040.filingStatus) {
      state.skipped.push({ key, reason: "not present on prior-year return" });
      return;
    }
    if (!state.overwrite && state.existingDecisionKeys.has(key)) {
      state.skipped.push({ key, reason: "already recorded for current year" });
      return;
    }
    await recordAndReview(state.scope, {
      id: crypto.randomUUID(),
      userId: state.scope.userId,
      filingId: state.scope.filingId,
      taxYear: state.year,
      decisionKey: key,
      decision: form1040.filingStatus,
      rationale: "Taxpayer confirmed prior-year Form 1040 filing status is unchanged.",
      supportingFactKeys: [PRIOR_YEAR_RETURN_KEYS.form1040],
      confidence: "high",
      sourceNote: state.sourceNote,
    });
    state.recorded.push(key);
    return;
  }
  if (field === "address") return queueAddress(state, form1040);
  if (field === "dependents") return queueDependents(state, form1040);
  if (field === "taxpayer_occupation") {
    queueFact(state, "identity", "identity.occupation", form1040.taxpayer?.occupation);
    return;
  }
  if (field === "spouse_occupation") {
    queueFact(state, "identity", "identity.spouse.occupation", form1040.spouse?.occupation);
    return;
  }
  if (field === "taxpayer_name") {
    queueFact(state, "identity", "identity.name.first", form1040.taxpayer?.firstName);
    queueFact(state, "identity", "identity.name.last", form1040.taxpayer?.lastName);
    return;
  }
  if (field === "spouse_name") {
    queueFact(state, "identity", "identity.spouse.name.first", form1040.spouse?.firstName);
    queueFact(state, "identity", "identity.spouse.name.last", form1040.spouse?.lastName);
  }
}

function collectExistingDependentNames(
  facts: readonly { key: string; value: unknown }[],
): Set<string> {
  const names = new Set<string>();
  for (const fact of facts) {
    if (!fact.key.startsWith("dependent.")) continue;
    const val = fact.value as Partial<DependentFactValue> | null;
    if (val?.firstName && val?.lastName) {
      names.add(`${val.firstName.trim().toLowerCase()}|${val.lastName.trim().toLowerCase()}`);
    }
  }
  return names;
}

export const getPriorYearSummary = createTool({
  id: "get-prior-year-summary",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Read the consolidated Prior-Year Workpaper built from the ingested prior-year tax return: headline 2024 lines, derived 2025 facts already feeding the engine, mutable 2024→2025 carryforward candidates (with diff status), entity carryovers, recurring 2024 payers, warnings, and latest ingest run status.",
  inputSchema: z.object({
    year: z.number().int().describe("Current filing tax year (e.g. 2025)"),
  }),
  outputSchema: z.object({
    workpaper: z.any(),
    latestRun: z.any().nullable(),
  }),
  execute: async (_input, context) => {
    const { scope, filingId, taxYear, authEmail } = await requireUserContext(context);
    const [scenario, runs] = await Promise.all([
      loadAndEvaluateScenario(scope, { id: filingId, taxYear }, authEmail),
      listPriorYearRuns(scope, 5),
    ]);
    return {
      workpaper: workpaperOf(scenario, runs),
      latestRun: runs[0] ?? null,
    };
  },
});

export const confirmPriorYearCarryforward = createTool({
  id: "confirm-prior-year-carryforward",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Copy user-confirmed unchanged fields from the ingested prior-year Form 1040 into the current year's tax facts / filing-status decision. Never overwrites an already-recorded current-year fact unless overwrite is explicitly set to true.",
  inputSchema: z.object({
    year: z.number().int().describe("Current filing tax year (e.g. 2025)"),
    fields: z
      .array(z.enum(CARRYFORWARD_FIELDS))
      .min(1)
      .describe("Which mutable prior-year fields the taxpayer confirmed are unchanged"),
    overwrite: z
      .boolean()
      .optional()
      .default(false)
      .describe("Replace an existing current-year fact (leave false unless user asked to replace)"),
    sourceNote: z
      .string()
      .optional()
      .describe("Optional citation note; defaults to prior-year Form 1040 confirmation"),
  }),
  outputSchema: z.object({
    recorded: z.array(z.string()),
    skipped: z.array(z.object({ key: z.string(), reason: z.string() })),
  }),
  execute: async (input, context) => {
    const { scope, filingId } = await requireUserContext(context);
    const [facts, decisions] = await Promise.all([
      listFacts(scope, { filingId, limit: 2000 }),
      listDecisions(scope, { filingId, limit: 500 }),
    ]);
    const priorRow = facts.find((fact) => fact.key === PRIOR_YEAR_RETURN_KEYS.form1040);
    if (!priorRow) {
      throw new Error("No prior-year Form 1040 has been ingested for this filing yet.");
    }
    const form1040 = priorRow.value as PriorYearForm1040FactValue;
    const state: ConfirmState = {
      scope,
      year: input.year,
      sourceNote:
        input.sourceNote ??
        `from ${form1040.returnYear} Form 1040, confirmed unchanged for ${input.year}`,
      overwrite: input.overwrite ?? false,
      existingFactKeys: new Set(facts.map((fact) => fact.key)),
      existingDecisionKeys: new Set(decisions.map((dec) => dec.decisionKey)),
      existingDependentNames: collectExistingDependentNames(facts),
      factsToWrite: [],
      recorded: [],
      skipped: [],
    };
    for (const field of input.fields) {
      await applyCarryforwardField(state, field, form1040);
    }
    if (state.factsToWrite.length > 0) {
      await recordFacts(scope, state.factsToWrite);
    }
    return { recorded: state.recorded, skipped: state.skipped };
  },
});
