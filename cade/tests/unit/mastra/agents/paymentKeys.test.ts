import {
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  makeEstimatedTaxPaymentFactKey,
} from "@openreturn/engine/facts";
import { expect, it } from "vitest";
import { cadeInstructions } from "../../../../src/mastra/agents/cade.instructions";

/* A key the prompt leaves out or spells wrong is an amount the return never sees. */
it.each([
  makeEstimatedTaxPaymentFactKey("<slug>"),
  ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied,
  ESTIMATED_TAX_KEYS.extensionPayment,
  CA_PAYMENT_KEYS.estimatedTax,
  CA_PAYMENT_KEYS.priorYearOverpaymentApplied,
  CA_PAYMENT_KEYS.extensionPayment,
])("Cade's instructions name %s", (key) => {
  expect(cadeInstructions).toContain(`\`${key}\``);
});
