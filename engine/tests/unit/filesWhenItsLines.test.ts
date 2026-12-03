/*
 * filesWhenItsLines: a form that files when its own lines say so. When no fact or
 * decision files it, its lines are figured on the settled return and the form's
 * test reads them; the return runs once more, with every form that files, has a
 * gap or waits on an answer only it asks. The tests use real forms and made-up
 * tests: the mechanism, not Form 6251's rule (federal/6251/whoFilesByLines.test.ts).
 */

import { describe, expect, it } from "vitest";
import { evaluateAllForms } from "../../src/engine.js";
import type { AIDecisionRow } from "../../src/facts/rows.js";
import {
  probeDecisions,
  withFormsFiledByTheirLines,
  type FiledByItsLines,
  type FormsRun,
  type LinesVerdict,
} from "../../src/filesWhenItsLines.js";
import { resolveFilingInfo } from "../../src/filingInfo.js";
import { catalog, FORMS, registerAllForms } from "../../src/registry.js";
import { makeDecisionsView, makeFactsView, type DerivationContext } from "../../src/types.js";
import { alexScenario as alex } from "../scenarios/alex/index.js";

const FORM_IDS = FORMS.filter((spec) => spec.register).map((spec) => spec.formId);
const AMT = "form-6251";
const PRIOR_YEAR_AMT_CREDIT = "form-8801";

/* Alex's return, with the forms in `added` filed by their lines; each call is recorded. */
function runner(decisions: AIDecisionRow[] = alex.decisions, ownAnswers: string[] = []) {
  registerAllForms();
  const calls: Array<readonly string[]> = [];
  const run = (added: readonly string[]): FormsRun => {
    calls.push(added);
    const filingInfo = resolveFilingInfo({
      facts: alex.facts.map((fact) => ({
        key: fact.key,
        value: fact.value,
        category: fact.category,
      })),
      decisions: [
        ...decisions.map((row) => ({ decisionKey: row.decisionKey, decision: row.decision })),
        ...probeDecisions(added),
      ],
    });
    const withAnswers = {
      ...filingInfo,
      missingInputs: { ...filingInfo.missingInputs, [AMT]: ownAnswers },
    };
    const ctx: DerivationContext = {
      taxYear: alex.taxYear,
      facts: makeFactsView(alex.facts),
      decisions: makeDecisionsView(decisions),
      filingInfo: withAnswers,
    };
    return { filingInfo: withAnswers, ctx, forms: evaluateAllForms(FORM_IDS, ctx, catalog).forms };
  };
  return { run, calls };
}

const spec = (formId: string, verdict: LinesVerdict): FiledByItsLines => ({
  formId,
  filesWhenItsLines: () => verdict,
});
const files = (result: FormsRun, formId: string) => result.forms.get(formId)?.mustFile;

describe("withFormsFiledByTheirLines", () => {
  it("runs once when the lines do not file the form", () => {
    const { run, calls } = runner();
    const result = withFormsFiledByTheirLines(run, catalog, [spec(AMT, "does_not_file")]);
    expect(calls).toEqual([[]]);
    expect(files(result, AMT)).toMatchObject({ ok: true, value: false });
  });

  it("runs again with the form when its lines file it", () => {
    const { run, calls } = runner();
    const result = withFormsFiledByTheirLines(run, catalog, [spec(AMT, "files")]);
    expect(calls).toEqual([[], [AMT]]);
    expect(files(result, AMT)).toMatchObject({ ok: true, value: true });
  });

  it("files the form when the lines that decide have a gap", () => {
    const { run, calls } = runner();
    withFormsFiledByTheirLines(run, catalog, [spec(AMT, "gap")]);
    expect(calls).toEqual([[], [AMT]]);
  });

  it("files a form whose lines wait only on an answer it alone asks", () => {
    const shared = runner();
    withFormsFiledByTheirLines(shared.run, catalog, [spec(AMT, "waits")]);
    expect(shared.calls).toEqual([[]]);
    const own = runner(alex.decisions, ["investment_interest.amt_disallowed_carryover"]);
    withFormsFiledByTheirLines(own.run, catalog, [spec(AMT, "waits")]);
    expect(own.calls).toEqual([[], [AMT]]);
  });

  it("gives the test the form's own lines, figured on the settled return", () => {
    const { run } = runner();
    let line7: unknown;
    withFormsFiledByTheirLines(run, catalog, [
      {
        formId: AMT,
        filesWhenItsLines: (lines) => {
          line7 = lines("form-6251.0.line.7_tax_on_line_6");
          return "does_not_file";
        },
      },
    ]);
    // Alex's AMTI is below the exemption: line 6 and line 7 are 0.
    expect(line7).toMatchObject({ ok: true, value: 0 });
  });

  it("never tests a form an explicit decision settled", () => {
    const decided: AIDecisionRow = {
      ...alex.decisions[0]!,
      id: "dec-6251",
      decisionKey: "decisions.scope.must_file_6251",
      decision: false,
    };
    const { run, calls } = runner([...alex.decisions, decided]);
    let tested = false;
    withFormsFiledByTheirLines(run, catalog, [
      {
        formId: AMT,
        filesWhenItsLines: () => {
          tested = true;
          return "files";
        },
      },
    ]);
    expect(tested).toBe(false);
    expect(calls).toEqual([[]]);
  });

  it("adds every form whose lines file it in one further pass", () => {
    const { run, calls } = runner();
    withFormsFiledByTheirLines(run, catalog, [
      spec(AMT, "files"),
      spec(PRIOR_YEAR_AMT_CREDIT, "does_not_file"),
    ]);
    expect(calls).toEqual([[], [AMT]]);
    const both = runner();
    withFormsFiledByTheirLines(both.run, catalog, [
      spec(AMT, "files"),
      spec(PRIOR_YEAR_AMT_CREDIT, "files"),
    ]);
    expect(both.calls).toEqual([[], [AMT, PRIOR_YEAR_AMT_CREDIT]]);
  });
});

describe("a form that declares filesWhenItsLines", () => {
  it("files on the pass that adds it (its resolver lists filesByItsLinesFallback)", () => {
    const declared = FORMS.filter((form) => form.filesWhenItsLines !== undefined);
    expect(declared.map((form) => form.formId)).toContain(AMT);
    for (const form of declared) {
      const info = resolveFilingInfo({ facts: [], decisions: probeDecisions([form.formId]) });
      expect(info.mustFile?.[form.formId]?.value, form.formId).toBe(true);
    }
  });
});
