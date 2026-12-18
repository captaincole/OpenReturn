import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form7220Inputs } from "../7220/creditCheck.js";
import { MUST_FILE_7205_KEY as MUST_FILE_KEY } from "./declined.js";
import { claimantOf, energyEfficientBuildingRows, formGap, unplacedGap } from "./figures.js";
import type { Form7205FilingInfo } from "./filingInfo.js";

/*
 * Who files: "Individuals and business entities that qualify to claim the
 * deduction for energy efficient property (EEP) placed in service during the
 * tax year must file Form 7205 to claim the deduction"
 * (irs-7205-inst-2025::sec::who-must-file::b01). A building fact the return
 * claims files it, and so does a building fact Cade must record again. A
 * building whose percentage is under 25% has no deduction ("STOP; you cannot
 * claim the deduction for this building",
 * irs-7205-inst-2025::sec::part-iv-designer-allocation::b01), so it does not
 * file the form alone. A K-1 holder files none: the partnership or S
 * corporation takes the deduction on its own return. The explicit decision
 * still wins. A row that claims the increased amount and needs a Form 7220
 * (form7220.ts) files the form too: it waits for that Form 7220, and the form
 * lists the fact.
 */
export function resolve7205Info(inputs: ResolverInputs): Form7205FilingInfo {
  const pwa = form7220Inputs(inputs.facts, inputs.decisionByKey);
  const { rows, waiting, malformedKeys } = energyEfficientBuildingRows(inputs.facts, pwa);
  const keys = [...rows.map((row) => row.key), ...waiting.map((row) => row.key), ...malformedKeys];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} energy efficient building fact(s) the return claims (or records again)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed = { mustFile: { "form-7205": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-7205": [] } };
  // A spouse's business or rental is on the return when filing jointly, or while the status is open (as Schedule C reads it).
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const gap = formGap(rows) ?? unplacedGap(rows, inputs.facts, joint);
  return {
    ...filed,
    missingInputs: { "form-7205": [...malformedKeys, ...waiting.map((row) => row.waitsFor)] },
    form7205: { rows, claimant: claimantOf(rows), gap, waits: waiting.length > 0 },
  };
}
