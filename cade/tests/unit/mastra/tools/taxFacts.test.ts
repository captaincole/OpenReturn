import { RequestContext } from "@mastra/core/request-context";
import { describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";
import { MAX_FACTS_PER_CALL, recordTaxFacts } from "../../../../src/mastra/tools/core/taxFacts";

/* The call must stop before any DB access: the filing lookup is a stub. */
vi.mock("../../../../src/mastra/db/filings", () => ({
  resolveOwnerFilingForYear: async () => {
    throw new Error("filing lookup reached (test stub)");
  },
}));

const fact = (index: number) => ({
  category: "identity" as const,
  key: `identity.test_${index}`,
  value: "x",
  sourceNote: "test",
});

/* The user identity userMiddleware would have set; the tool's schema requires it. */
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", "owner-test"],
    ["userEmail", "owner@example.test"],
  ]),
};

const record = (...facts: unknown[]) =>
  (
    recordTaxFacts as unknown as {
      execute: (input: unknown, context: unknown) => Promise<unknown>;
    }
  ).execute({ year: 2025, facts }, context);

const run = (count: number) => record(...Array.from({ length: count }, (_, i) => fact(i)));

/* The cap check runs before any DB access, so these calls write nothing. */
describe("record-tax-facts", () => {
  it.each([0, MAX_FACTS_PER_CALL + 1])("refuses %i facts and records nothing", async (count) => {
    await expect(run(count)).rejects.toThrow(/Nothing was recorded/);
  });

  it("passes the cap check with the maximum number of facts", async () => {
    /* Past the cap check, the next step is the filing lookup (stubbed above). */
    await expect(run(MAX_FACTS_PER_CALL)).rejects.toThrow(/filing lookup reached/);
  });

  const recordSsn = (key: string, value: unknown) =>
    (
      recordTaxFacts as unknown as {
        execute: (input: unknown, context: unknown) => Promise<unknown>;
      }
    ).execute(
      { year: 2025, facts: [{ category: "identity", key, value, sourceNote: "test" }] },
      context,
    );

  it.each(["###-##-####", "123-45-678", ""])(
    "refuses the SSN %j and records nothing",
    async (value) => {
      await expect(recordSsn("identity.ssn", value)).rejects.toThrow(
        /9 digits.*Nothing was recorded/,
      );
    },
  );

  it("refuses a spouse SSN that is not 9 digits", async () => {
    await expect(recordSsn("identity.spouse.ssn", "XXX-XX-1234")).rejects.toThrow(/9 digits/);
  });

  /* 12345678 is 012-34-5678 sent as a number: the user gave 9 digits, so the error must not ask for them. */
  it.each([123456789, 12345678])("refuses the number %j and asks for a string", async (value) => {
    await expect(recordSsn("identity.ssn", value)).rejects.toThrow(
      "identity.ssn must be a string: a number loses a leading zero. Nothing was recorded. Send it again as a string, with every digit the user gave.",
    );
  });

  /* Not a number: the error says nothing of a leading zero. */
  it.each([null, true, { ssn: "123456789" }, ["123456789"]])(
    "refuses the SSN %j and asks for the number",
    async (value) => {
      await expect(recordSsn("identity.ssn", value)).rejects.toThrow(
        "identity.ssn must be a Social Security number of 9 digits. Nothing was recorded. Ask the user for the number;",
      );
    },
  );

  it.each(["123-45-6789", "123456789"])("accepts the SSN %j", async (value) => {
    /* Past the SSN check, the next step is the filing lookup (stubbed above). */
    await expect(recordSsn("identity.ssn", value)).rejects.toThrow(/filing lookup reached/);
  });

  /* A document id written by the model could be made up: only attach-document records one. */
  it("refuses an attachment key and names attach-document", async () => {
    const result = (
      recordTaxFacts as unknown as {
        execute: (input: unknown, context: unknown) => Promise<unknown>;
      }
    ).execute(
      {
        year: 2025,
        facts: [
          fact(0),
          {
            category: "other",
            key: "attachment.schedule-c.inventory-change-explanation.shop",
            value: { documentId: "made-up" },
            sourceNote: "test",
          },
        ],
      },
      context,
    );
    await expect(result).rejects.toThrow(/Nothing was recorded.*attach-document/);
  });

  it("refuses two facts with one key: one of the two would be lost", async () => {
    await expect(record(fact(0), fact(1), fact(0))).rejects.toThrow(
      /same key. Nothing was recorded/,
    );
  });

  it("refuses a call without the user identity before running", async () => {
    const result = await (
      recordTaxFacts as unknown as {
        execute: (input: unknown, context: unknown) => Promise<unknown>;
      }
    ).execute({ year: 2025, facts: [fact(0)] }, undefined);
    expect(result).toMatchObject({ error: true });
    expect((result as { message: string }).message).toMatch(/Request context validation failed/);
  });
});

const payment = (value: unknown) => ({
  category: "estimated_payments",
  key: "estimated_tax.payment.q1",
  value,
  sourceNote: "test",
});

/*
 * A form counts a payment it cannot read as none, so the amount would leave the
 * return with no word. Past the checks, the next step is the filing lookup
 * (stubbed above).
 */
describe("record-tax-facts: tax payments", () => {
  it.each<[string, unknown]>([
    ["text", "1,000"],
    ["no amount", { date: "2025-04-15" }],
    ["an amount in text", { date: "2025-04-15", amount: "1000" }],
    ["a negative amount", { date: "2025-04-15", amount: -1000 }],
    ["a date as printed", { date: "04/15/2025", amount: 1000 }],
    ["a day no month has", { date: "2025-06-31", amount: 1000 }],
    ["another tax year", { date: "2025-02-01", amount: 1000, taxYear: 2024 }],
    ["another tax year and no day", { amount: 1000, taxYear: 2024 }],
    ["nothing known", null],
    ["no for an amount", false],
    ["an empty text", ""],
  ])("refuses a payment with %s and says what to record", async (_, value) => {
    await expect(record(payment(value))).rejects.toThrow(
      /^Nothing was recorded\. "estimated_tax\.payment\.q1" holds a payment for 2025: \{ date/,
    );
  });

  it.each<[string, unknown]>([
    ["a day and an amount", { date: "2026-01-15", amount: 1000 }],
    ["the amount alone", 1000],
    ["0 to take it back", 0],
  ])("takes a payment with %s", async (_, value) => {
    await expect(record(payment(value))).rejects.toThrow(/filing lookup reached/);
  });

  it.each(["2024-04-15", "2025-01-15", "2026-01-16", "2026-04-15"])(
    "asks which year a payment of %s was for, and takes it for 2025",
    async (date) => {
      await expect(record(payment({ date, amount: 1000 }))).rejects.toThrow(
        /^Nothing was recorded\..*which tax year.*taxYear: 2025/,
      );
      await expect(record(payment({ date, amount: 1000, taxYear: 2025 }))).rejects.toThrow(
        /filing lookup reached/,
      );
    },
  );

  it.each(["estimated_tax.q1", "estimated_payments.q1", "ca_payments.payment.q1"])(
    "refuses the key %s that no form reads, and names the ones a form reads",
    async (key) => {
      const result = record({ ...payment(1000), key });
      await expect(result).rejects.toThrow(`No form reads "${key}"`);
      await expect(result).rejects.toThrow(
        /estimated_tax\.payment\.<slug>.*ca_payments\.estimated/,
      );
    },
  );

  it.each([
    ["estimated_tax.extension_payment", "2,000"],
    ["estimated_tax.prior_year_overpayment_applied", null],
    ["ca_payments.extension_payment", false],
    ["state_local_tax.estimated_payments", -5],
    ["ca_payments.estimated_tax", { date: "2025-04-15", amount: 1000 }],
  ])("refuses %s = %j", async (key, value) => {
    const result = record({ ...payment(value), key });
    await expect(result).rejects.toThrow(`Nothing was recorded. "${key}" holds one total`);
  });

  it.each([
    ["estimated_tax.prior_year_overpayment_paid_on", "2025-08-01"],
    ["estimated_tax_penalty.waiver_request", "none"],
    ["ca_estimated_tax_penalty.uneven_withholding", null],
  ])("takes %s = %j: no payment", async (key, value) => {
    await expect(record({ ...payment(value), key })).rejects.toThrow(/filing lookup reached/);
  });
});
