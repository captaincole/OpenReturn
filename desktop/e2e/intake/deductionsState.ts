/* The deductions state the window shows: the return's rows, evaluated by the app's engine worker. */
import { browser } from "@wdio/globals";
import type { DeductionsState } from "./madisonChecks.ts";

export async function deductionsState(filing: string): Promise<DeductionsState> {
  const answer = (await browser.executeAsync((id: string, done: (value: unknown) => void) => {
    void (async () => {
      const paths = {
        store: "/src/core/filingStore.ts",
        kernel: "/src/kernel/tauriKernel.ts",
        engine: "/src/engine/engineClient.ts",
      };
      const { FilingStore } = await import(paths.store);
      const { createTauriKernel } = await import(paths.kernel);
      const { ProtectedEngineClient } = await import(paths.engine);
      const store = new FilingStore(createTauriKernel());
      const page = window as unknown as { e2eEngine?: { evaluate: (input: unknown) => unknown } };
      page.e2eEngine ??= new ProtectedEngineClient() as NonNullable<typeof page.e2eEngine>;
      const [facts, assumptions, decisions] = await Promise.all([
        store.listFacts(id),
        store.listAssumptions(id),
        store.listDecisions(id),
      ]);
      const summary = (await page.e2eEngine.evaluate({
        filing: { id, taxYear: 2025 },
        facts,
        assumptions,
        decisions,
      })) as { deductions: unknown };
      done({ deductions: summary.deductions });
    })().catch((err: unknown) => done({ error: String(err) }));
  }, filing)) as { deductions?: DeductionsState; error?: string };
  if (!answer.deductions)
    throw new Error(`The engine did not evaluate the return: ${answer.error}`);
  return answer.deductions;
}
