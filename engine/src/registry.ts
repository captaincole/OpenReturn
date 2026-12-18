/*
 * Federal comes first: state forms read federal results, so the fixpoint
 * converges in fewer passes. Order affects pass count, never correctness.
 */

import { buildCatalogFromFixtures, type Catalog } from "./catalog.js";
import { registerCatalogFieldIds } from "./catalogFieldIds.js";
import { bindingRegistryEpoch } from "./engine.js";
import { FEDERAL_CATALOGS, FEDERAL_FORMS } from "./federal/index.js";
import type { FormSpec } from "./formSpec.js";
import { STATE_CATALOGS, STATE_FORMS } from "./state/index.js";

export { makeFormSpec, type FormSpec } from "./formSpec.js";

export const FORMS: FormSpec[] = [...FEDERAL_FORMS, ...STATE_FORMS];

export function getFormSpec(formId: string): FormSpec {
  const spec = FORMS.find((candidate) => candidate.formId === formId);
  if (!spec) {
    throw new Error(
      `No FormSpec registered for formId "${formId}". ` +
        `Known formIds: ${FORMS.map((form) => form.formId).join(", ")}. ` +
        `Add an entry to the form's jurisdiction registry ` +
        `(src/federal/index.ts or src/state/<st>/index.ts) to support it.`,
    );
  }
  return spec;
}

let registeredEpoch = -1;

/*
 * Static form bindings are registered once per binding-registry epoch (re-run
 * only if a test resets the registry). Re-registering all 250+ forms on every
 * evaluation re-validates tens of thousands of static field bindings for no
 * change in behavior.
 */
export function registerAllForms(): void {
  const epoch = bindingRegistryEpoch();
  if (registeredEpoch === epoch) return;
  for (const spec of FORMS) spec.register?.();
  registeredEpoch = epoch;
}

const CATALOGS = [...FEDERAL_CATALOGS, ...STATE_CATALOGS];

export const catalog: Catalog = buildCatalogFromFixtures(CATALOGS);

registerCatalogFieldIds(
  CATALOGS.flatMap((fixture) => fixture.fields.map((field) => field.fieldId)),
);
