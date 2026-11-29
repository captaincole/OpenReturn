import {
  getEmployerOwnedLifeInsuranceFacts,
  makeEmployerOwnedLifeInsuranceFactKey,
  type EmployerOwnedLifeInsuranceFact,
} from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8925Copy, Form8925FilingInfo } from "./filingInfo.js";
import { form8925Lines } from "./lines.js";

const FORM_ID = "form-8925";

const TWO_FACTS_ONE_POLICYHOLDER =
  "Two facts name the same policyholder: line 1 counts every employee the policyholder had (irs-8925-form-2025::sec::face-page-1::b01), so one Form 8925 holds them, and the engine does not merge the answers (QUESTIONS.md).";

/*
 * The policyholders on this return. A spouse's contracts are on a joint return
 * only: with any other status the spouse files a separate return, and the
 * spouse's Form 8925 goes with it ("Attach Form 8925 to the policyholder's
 * income tax return", irs-8925-form-2025::sec::when-to-file::b01).
 */
function factsOnReturn(inputs: ResolverInputs): EmployerOwnedLifeInsuranceFact[] {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  return getEmployerOwnedLifeInsuranceFacts(inputs.facts).filter(
    (fact) => joint || fact.value.owner !== "spouse",
  );
}

function copyOf(fact: EmployerOwnedLifeInsuranceFact, shared: boolean): Form8925Copy {
  return {
    owner: fact.value.owner,
    typeOfBusiness: fact.value.typeOfBusiness,
    lines: shared ? TWO_FACTS_ONE_POLICYHOLDER : form8925Lines(fact.value),
  };
}

/*
 * Who files (irs-8925-form-2025::sec::form-8925-rev-9-2017-page-2::b01): "every
 * policyholder owning one or more employer-owned life insurance contracts
 * issued after August 17, 2006, must file Form 8925 for each tax year the
 * contract(s) is owned", attached to the policyholder's return for each year a
 * contract is in force (when-to-file::b01). A policyholder fact on the return
 * files it, one copy per fact. The explicit decision still wins. Filed with no
 * fact, the form waits for the taxpayer's answers.
 */
export function resolve8925Info(inputs: ResolverInputs): Form8925FilingInfo {
  const facts = factsOnReturn(inputs);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8925",
    fallbacks: [
      {
        rule: `fallback: ${facts.length} policyholder(s) with employer-owned life insurance contracts`,
        value: facts.length > 0,
        triggeredByFactKeys: facts.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return filed;
  if (facts.length === 0) {
    return {
      ...filed,
      missingInputs: { [FORM_ID]: [makeEmployerOwnedLifeInsuranceFactKey("taxpayer")] },
    };
  }
  const ownerCount = (owner: string) => facts.filter((fact) => fact.value.owner === owner).length;
  return {
    ...filed,
    form8925Copies: facts.map((fact) => copyOf(fact, ownerCount(fact.value.owner) > 1)),
  };
}
