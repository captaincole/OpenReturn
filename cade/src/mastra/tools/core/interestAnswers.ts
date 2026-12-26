import {
  caCaliforniaAmountKey,
  caScheduleCaAdditionKey,
  type CaInterestAnswer,
} from "@openreturn/engine/facts";
import type { Scope } from "../../db/appDb";
import type { TaxFact } from "../../db/taxFacts";
import { loadAndEvaluateScenario } from "../../loadScenario";

/*
 * The user supplies one number. The engine supplies the tax-exempt total
 * behind it, so a correction or removal through any path reopens the ask.
 * The same message may give both the addition and the California share.
 * The desktop app's Ledger binds the number a person types there too.
 */
export async function bindInterestAnswers(
  scope: Scope,
  year: number,
  rows: Pick<TaxFact, "category" | "key" | "value">[],
): Promise<void> {
  const columnC = caScheduleCaAdditionKey("2b");
  const columnE = caCaliforniaAmountKey("2b");
  const answers = rows.filter(
    (row) => row.category === "state_local_tax" && (row.key === columnC || row.key === columnE),
  );
  if (answers.length === 0) return;
  const { filingInfo, facts } = await loadAndEvaluateScenario(scope, {
    id: scope.filingId,
    taxYear: year,
  });
  const taxExemptInterest = filingInfo.caExemptInterestTotal ?? 0;
  // No bond question: ordinary 540NR interest keeps its plain numeric value.
  if (taxExemptInterest <= 0 && !facts.some((fact) => fact.key === columnC)) return;
  const stated = answers.find((row) => row.key === columnC)?.value;
  const addition =
    typeof stated === "number" ? stated : (filingInfo.caStatedAmounts?.additions["2b"] ?? 0);
  for (const row of answers) {
    if (typeof row.value !== "number") continue;
    const answer: CaInterestAnswer = { amount: row.value, taxExemptInterest };
    if (row.key === columnE) answer.addition = addition;
    row.value = answer;
  }
}
