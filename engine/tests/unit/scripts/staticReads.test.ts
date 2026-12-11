import { beforeAll, describe, expect, it } from "vitest";
import { jurisdictionOf } from "../../../scripts/coverage/report.js";
import { formIdOf, type FormInput } from "../../../scripts/formGraph/graph.js";
import { sectionOf } from "../../../scripts/formGraph/sections.js";
import {
  analyzeStaticDependencies,
  type StaticAnalysisResult,
} from "../../../scripts/formGraph/staticReads.js";
import { FORM_LISTS, tier1Folders } from "../../../scripts/formLists/index.js";
import { loadFromFixtures } from "../../../src/catalog.js";
import { bindingKind } from "../../../src/engine.js";
import { FORMS, registerAllForms } from "../../../src/registry.js";
import { catalogPath, catalogTaxYear } from "../../helpers/formPaths.js";

describe("analyzeStaticDependencies", () => {
  let forms: FormInput[] = [];
  let result: StaticAnalysisResult = { fieldReads: [], formLinks: [] };

  const readersOf = (sourceFormId: string): Set<string> => {
    const out = new Set<string>();
    for (const read of result.fieldReads) {
      if (formIdOf(read.fieldId) === sourceFormId && read.readerFormId !== sourceFormId) {
        out.add(read.readerFormId);
      }
    }
    for (const link of result.formLinks) {
      if (link.sourceFormId === sourceFormId) out.add(link.readerFormId);
    }
    return out;
  };

  const sourcesOf = (readerFormId: string): Set<string> => {
    const out = new Set<string>();
    for (const read of result.fieldReads) {
      const source = formIdOf(read.fieldId);
      if (read.readerFormId === readerFormId && source !== readerFormId) out.add(source);
    }
    for (const link of result.formLinks) {
      if (link.readerFormId === readerFormId) out.add(link.sourceFormId);
    }
    return out;
  };

  beforeAll(async () => {
    registerAllForms();
    const catalog = await loadFromFixtures(FORMS.map(catalogPath));
    const tier1 = tier1Folders(FORM_LISTS);
    forms = FORMS.map((spec) => ({
      formId: spec.formId,
      displayName: spec.displayName,
      jurisdiction: jurisdictionOf(spec.relativeDir, catalogTaxYear(spec)).name,
      ...sectionOf(spec.formId),
      tier1: tier1.includes(spec.relativeDir),
      fields: catalog.getFields(spec.formId).map((field) => ({
        fieldId: field.fieldId,
        label: field.label,
        kind: bindingKind(field.fieldId),
      })),
    }));
    result = analyzeStaticDependencies(forms);
  }, 60_000);

  it("connects every Tier 1 form in the dependency graph", () => {
    const connected = new Set<string>();
    for (const read of result.fieldReads) {
      const source = formIdOf(read.fieldId);
      if (source !== read.readerFormId) {
        connected.add(read.readerFormId);
        connected.add(source);
      }
    }
    for (const link of result.formLinks) {
      connected.add(link.readerFormId);
      connected.add(link.sourceFormId);
    }
    const isolatedTier1 = forms
      .filter((form) => form.tier1 && !connected.has(form.formId))
      .map((form) => form.formId);
    expect(isolatedTier1).toEqual([]);
  });

  it("captures FilingInfo, domain-helper, and wrapped-binding dependencies", () => {
    expect(sourcesOf("schedule-d").has("form-8949")).toBe(true);
    expect(sourcesOf("schedule-1").has("form-8889")).toBe(true);
    expect(sourcesOf("schedule-c").has("form-4562")).toBe(true);
    expect(sourcesOf("schedule-e").has("form-4562")).toBe(true);
    expect(sourcesOf("schedule-a").has("form-8283")).toBe(true);
    expect(sourcesOf("schedule-e").has("form-7203")).toBe(true);
    expect(sourcesOf("form-540").has("form-3805p")).toBe(true);
    expect(sourcesOf("schedule-ca").has("form-1040")).toBe(true);
    expect(sourcesOf("schedule-ca").has("schedule-1")).toBe(true);
    expect(sourcesOf("schedule-ca").has("schedule-a")).toBe(true);
  });

  it("excludes pure utility imports, Layer 5 K-1 routing fan-out, and raw-fact slots", () => {
    /* 8978 imports only utcDate/compoundedInterest from 8621/interest.ts. */
    expect(sourcesOf("form-8978").has("form-8621")).toBe(false);
    /* Schedule B reading K-1 interest through passThrough/receipts.ts does not read Schedule C/E/F. */
    expect(sourcesOf("schedule-b").has("schedule-c")).toBe(false);
    expect(sourcesOf("schedule-b").has("schedule-e")).toBe(false);
    expect(sourcesOf("schedule-b").has("schedule-f")).toBe(false);
    /* Raw taxpayer facts (dependents, dependentCount) do not link Form 540 to Form 8962 or Schedule 8812. */
    expect(sourcesOf("form-540").has("form-8962")).toBe(false);
    expect(sourcesOf("form-540").has("schedule-8812")).toBe(false);
    /* Schedule C owns businesses; reading info.businesses must not link Schedule C to Form 1116. */
    expect(sourcesOf("schedule-c").has("form-1116")).toBe(false);
    /* Form 4562 feeds depreciation consumers only, not every form reading business facts. */
    expect(readersOf("form-4562").size).toBeLessThan(20);
  });
});
