/*
 * Law audit findings of Form 8829 (docs/law-audit/forms/8829.md).
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import type { BusinessFactValue } from "../../../../src/facts/index.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { berishaScenario as base } from "../../../scenarios/synthetic/berisha/index.js";

const spec = getFormSpec("form-8829");
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

/* Form 8829 of the base, with the filing info changed. */
function form8829(change: (info: Record<string, unknown>) => Record<string, unknown>) {
  const filingInfo = resolveFilingInfo({
    facts: base.facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  const form = evaluateForm(
    spec.formId,
    {
      taxYear: base.taxYear,
      facts: makeFactsView(base.facts),
      decisions: makeDecisionsView(base.decisions),
      filingInfo: change(
        (spec.copies?.select(filingInfo, 0) ?? filingInfo) as unknown as Record<string, unknown>,
      ) as unknown as typeof filingInfo,
    },
    catalog,
  );
  return new Map(
    form.fields.map((each) => [each.fieldId, each.result.ok ? each.result.value : undefined]),
  );
}

describe("8829-F4: the header of a spouse's business on a joint return", () => {
  /*
   * "Name(s) of proprietor(s)" and "Your social security number"
   * (irs-8829-face-2025::sec::face-header::b01): the copy goes with the
   * spouse's Schedule C, so it names the spouse, as Schedule C does.
   */
  it("names the spouse who owns the business", () => {
    const form = form8829((info) => {
      const businesses = info.form8829Businesses as BusinessFactValue[];
      return {
        ...info,
        spouseFirstName: "Mira",
        spouseLastName: "Berisha",
        spouseSSN: "400008829",
        form8829Businesses: businesses.map((each) => ({ ...each, owner: "spouse" })),
      };
    });
    expect(form.get("form-8829.0.header.name")).toBe("Mira Berisha");
    expect(form.get("form-8829.0.header.ssn")).toBe("400-00-8829");
  });
});
