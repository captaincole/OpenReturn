import { getReportableTransactionFacts } from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8886FilingInfo } from "./filingInfo.js";

const NO_TRANSACTION =
  "Form 8886 files by decision, but no reportable transaction fact states the transaction it discloses.";

/*
 * Who files: "Any taxpayer, including an individual ... that participates in a
 * reportable transaction and is required to file a federal tax return ...
 * must file Form 8886" (irs-8886-inst-2025::sec::who-must-file::b01), one
 * form for each transaction (purpose-of-form::b01). The engine does not judge
 * whether a transaction is reportable: each reportable transaction fact is one
 * the taxpayer states, and it files one form. The return holds the facts of
 * this return only, so a joint return discloses both spouses' transactions.
 * A transaction that is missing an answer files the form and is listed again.
 * The decision still wins, both ways.
 */
export function resolve8886Info(inputs: ResolverInputs): Form8886FilingInfo {
  const transactions = getReportableTransactionFacts(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8886",
    fallbacks: [
      {
        rule: `fallback: ${transactions.length} reportable transaction(s) to disclose`,
        value: transactions.length > 0,
        triggeredByFactKeys: transactions.map((transaction) => transaction.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? transactions.filter((transaction) => transaction.missing.length > 0) : [];
  return {
    mustFile: { "form-8886": mustFile },
    missingInputs: {
      "form-8886": missingInputs(
        Object.fromEntries(waiting.map((transaction) => [transaction.key, undefined])),
      ),
    },
    form8886Transactions: files ? transactions : undefined,
    form8886Gap: files && transactions.length === 0 ? NO_TRANSACTION : undefined,
  };
}
