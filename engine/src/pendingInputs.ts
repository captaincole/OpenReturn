import type { FilingInfo } from "./filingInfo.js";
import type { BaseFormField, EvaluatedForm } from "./types.js";

export interface PendingInputs {
  pendingDecisions: string[];
  pendingFacts: string[];
  /** Keys of the assumptions in use: each needs its fact before the return is ready to file. */
  pendingAssumptions: string[];
}

export function pendingInputs(scenario: {
  forms: ReadonlyMap<string, EvaluatedForm<BaseFormField>>;
  filingInfo: FilingInfo;
  assumptionsInUse: ReadonlyArray<{ key: string }>;
  /* Foreign-currency income facts that lack a rate (incomeInDollars.ts). */
  factsWaitingForRate?: ReadonlyArray<string>;
  /* Last year's joint amounts with no stated share for this filer (worksheets/priorYear). */
  jointAmountsToDivide?: ReadonlyArray<{ key: string }>;
}): PendingInputs {
  const forms = Array.from(scenario.forms.values());
  const { pendingDecisions, pendingFacts } = collectPending(
    forms.filter((form) => !asksNothingYet(form)),
  );
  addPendingIdentityFacts(scenario.filingInfo, pendingFacts);
  scenario.factsWaitingForRate?.forEach((key) => pendingFacts.add(key));
  scenario.jointAmountsToDivide?.forEach(({ key }) => pendingFacts.add(key));
  if (pendingDecisions.size + pendingFacts.size === 0) {
    collectPending(forms.filter(asksNothingYet)).pendingFacts.forEach((key) =>
      pendingFacts.add(key),
    );
  }
  return {
    pendingDecisions: Array.from(pendingDecisions).sort(),
    pendingFacts: Array.from(pendingFacts).sort(),
    pendingAssumptions: scenario.assumptionsInUse.map((assumption) => assumption.key).sort(),
  };
}

/* Nothing pending: no decision, no fact and no assumption in use. A CPA still reviews. */
export function readyToFile(pending: PendingInputs): boolean {
  return (
    pending.pendingDecisions.length === 0 &&
    pending.pendingFacts.length === 0 &&
    pending.pendingAssumptions.length === 0
  );
}

/*
 * The tax still to pay after withholding. Under $1,000 there is no penalty and no form,
 * whatever the 2024 return says (2210/outcome.ts, linesBefore2024).
 */
const LINE_BEFORE_2024: Readonly<Record<string, string>> = {
  "form-2210": "form-2210.0.line.7_tax_less_withholding",
  "form-2210-f": "form-2210-f.0.line.9_tax_less_withholding",
};

/*
 * A penalty form asks about 2024 only once that line is known: most returns turn out
 * not to need the answer. Until then it asks last, when nothing else is pending.
 */
export function asksNothingYet({ formId, fields }: EvaluatedForm<BaseFormField>): boolean {
  const line = LINE_BEFORE_2024[formId];
  return line !== undefined && !fields.some(({ fieldId, result }) => fieldId === line && result.ok);
}

function collectPending(forms: Iterable<EvaluatedForm<BaseFormField>>): {
  pendingDecisions: Set<string>;
  pendingFacts: Set<string>;
} {
  const pendingDecisions = new Set<string>();
  const pendingFacts = new Set<string>();
  const add = (key: string) =>
    (key.startsWith("decisions.") ? pendingDecisions : pendingFacts).add(key);
  for (const form of forms) {
    if (!form.mustFile.ok) {
      if (form.mustFile.missingDecisionKey) add(form.mustFile.missingDecisionKey);
      continue;
    }
    if (!form.mustFile.value) continue;
    form.missingInputs.forEach(add);
    for (const field of form.fields) {
      if (field.result.ok || field.result.unsupported) continue;
      if (field.result.missingDecisionKey) add(field.result.missingDecisionKey);
      field.result.missingFactKeys?.forEach(add);
    }
  }
  return { pendingDecisions, pendingFacts };
}

/*
 * Check the resolved filingInfo slot, not raw fact presence: a fact with
 * the wrong value shape is still pending. identity.email is left out on
 * purpose: Cade fills it from authEmail.
 */
function addPendingIdentityFacts(filingInfo: FilingInfo, pendingFacts: Set<string>): void {
  const requiredSlots: Array<[string, unknown]> = [
    ["identity.name.first", filingInfo.taxpayerFirstName],
    ["identity.name.last", filingInfo.taxpayerLastName],
    ["identity.ssn", filingInfo.taxpayerSSN],
    ["identity.dob", filingInfo.taxpayerDateOfBirth],
    ["identity.address.street", filingInfo.homeAddressLine1],
    ["identity.address.city", filingInfo.homeAddressCity],
    ["identity.address.state", filingInfo.homeAddressState],
    ["identity.address.zip", filingInfo.homeAddressZip],
    ["identity.occupation", filingInfo.taxpayerOccupation],
    ["identity.phone", filingInfo.taxpayerPhone],
  ];
  for (const [key, value] of requiredSlots) {
    if (!value) pendingFacts.add(key);
  }
}
