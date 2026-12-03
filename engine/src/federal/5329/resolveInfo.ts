import {
  makeTaxFavoredAccountsFactKey,
  type IraOwner,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { accountsMissingInputs, accountsNeedForm, accountsOf, accountsWait } from "./accounts.js";
import type {
  EarlyDistributionPerson,
  Form5329Accounts,
  Form5329Filer,
  Form5329FilingInfo,
} from "./filingInfo.js";
import { earlyDistributionTax } from "./lines.js";
import { earlyDistributionPerson, retirementDistributionFacts } from "./partI.js";

const OWNERS: IraOwner[] = ["taxpayer", "spouse"];
const MUST_FILE_KEY = "decisions.scope.must_file_5329";
const BLANK = { kind: "blank" } as const;
const NO_ACCOUNTS: Form5329Accounts = {
  partII: BLANK,
  partIII: BLANK,
  partIV: BLANK,
  partV: BLANK,
  partVI: BLANK,
  partVII: BLANK,
  partVIII: BLANK,
  partIX: BLANK,
};

/* The spouse files a form only on a joint return; on any other return the spouse's answers are not this return's. */
const ownersOnReturn = (inputs: ResolverInputs): IraOwner[] =>
  inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly"
    ? OWNERS
    : ["taxpayer"];

/*
 * MANUAL EDIT: when Form 5329 must file.
 * Part I (irs-5329-inst-2025::sec::who-must-file::b01–b02): a distribution
 * subject to the tax on early distributions, or an exception the 1099-R does
 * not show. "However, if distribution code 1 is correctly shown in box 7 of
 * all your Forms 1099-R and you owe the additional tax on the full amount
 * shown on each Form 1099-R, you don't have to file Form 5329": Schedule 2
 * line 8 then takes 10% of the taxable amount with its box checked
 * (irs-1040-inst-2025::sec::line-8::b01–b02). The form files for a person with
 * a stated exception, exception 12 (59½ or older all year), a code S row, or a
 * case the engine does not figure.
 * Parts II–IX (::who-must-file::b02): a taxable Coverdell ESA, QTP or ABLE
 * distribution; contributions over the limit, or a tax on the 2024 form's
 * line 17, 25, 33, 41 or 49 (a stated prior excess); a minimum required
 * distribution not received. A part that prints lines or has a gap files it
 * (accounts.ts). Roth IRA contributions always file Part IV: the limit turns
 * on the modified AGI, which no resolver sees (QUESTIONS.md).
 * On a joint return a form for one spouse means a form for each spouse with
 * an early distribution or a part (one form per person, ::specific-instructions::b01).
 */
export function resolve5329Info(inputs: ResolverInputs): Form5329FilingInfo {
  const facts = retirementDistributionFacts(inputs);
  const rows: RetirementDistributionFactValue[] = facts.map((fact) => fact.distribution);
  const reads = OWNERS.map((owner) => earlyDistributionPerson(inputs, owner, facts));
  const people = reads.flatMap((read) => (read.person ? [read.person] : []));
  const onReturn = ownersOnReturn(inputs);
  const accounts = OWNERS.map((owner) => ({
    owner,
    accounts: onReturn.includes(owner) ? accountsOf(inputs, owner, rows) : NO_ACCOUNTS,
  }));
  const formNeeded =
    people.some((person) => person.needsForm || person.gap !== undefined) ||
    accounts.some((each) => accountsNeedForm(each.accounts));
  const open =
    !formNeeded &&
    (people.some((person) => person.pending) ||
      accounts.some((each) => accountsWait(each.accounts)));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: open
      ? []
      : [
          {
            rule: "fallback: an early distribution with an exception, exception 12, a SIMPLE IRA in its first 2 years (code S), or a case the engine does not figure (code 1 alone goes on Schedule 2 line 8); or an excess contribution, a prior-year excess, Roth IRA contributions, a taxable education or ABLE distribution, or a minimum required distribution not received",
            value: formNeeded,
            triggeredByFactKeys: [
              ...people.flatMap((person) => person.factKeys),
              ...accounts.map((each) => makeTaxFavoredAccountsFactKey(each.owner)),
            ],
          },
        ],
  });
  const invalid = reads.flatMap((read) => [
    ...read.invalidExceptionKeys,
    ...(read.missingKeys ?? []),
  ]);
  const accountAnswers = Object.assign(
    {},
    ...accounts.map((each) => accountsMissingInputs(inputs, each.owner, each.accounts)),
  );
  return {
    mustFile: { "form-5329": resolution },
    missingInputs: {
      "form-5329": missingInputs({
        ...Object.fromEntries(invalid.map((key) => [key, undefined])),
        ...accountAnswers,
      }),
    },
    earlyDistributionPeople: people,
    form5329Filers: resolution.value === true ? filersOf(people, accounts) : [],
    earlyDistributionTaxWithoutForm:
      resolution.value === false && people.length > 0 && !people.some((person) => person.pending),
  };
}

/* One form per person with Part I or a part that prints, the taxpayer first; a filed form with neither is the taxpayer's. */
function filersOf(
  people: EarlyDistributionPerson[],
  accounts: Array<Pick<Form5329Filer, "owner" | "accounts">>,
): Form5329Filer[] {
  const filers = accounts
    .map((each) => ({ ...each, partI: people.find((person) => person.owner === each.owner) }))
    .filter((filer) => filer.partI !== undefined || accountsNeedForm(filer.accounts));
  return filers.length > 0 ? filers : [{ ...accounts[0], partI: undefined }];
}

/* Whether the early distribution tax files Schedule 2: undefined while an answer is missing. */
export function scheduleTwoNeededForEarlyDistributions(
  inputs: ResolverInputs,
): boolean | undefined {
  const info = resolve5329Info(inputs);
  const people = info.earlyDistributionPeople ?? [];
  if (people.some((person) => person.gap !== undefined)) return true;
  if ((info.form5329Filers ?? []).some((filer) => accountsNeedForm(filer.accounts))) return true;
  const tax = earlyDistributionTax(people);
  return tax === undefined ? undefined : tax > 0;
}
