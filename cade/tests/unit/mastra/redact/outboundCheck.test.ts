import { describe, expect, it } from "vitest";
import { heldIdsIn } from "../../../../src/mastra/redact/outboundCheck";

/*
 * The check on a request before it leaves: which numbers of a vault it looks
 * for, and in which spellings. It is stricter than the tokenizer on purpose: it
 * knows no labels, amounts or words, only digits.
 */

const VAULT = [
  "666-12-3456",
  "98-7654321",
  "021000021",
  "666 12 3457",
  "4455667788",
  "12345678",
  /* Not looked for: a short account can equal an amount, and these two are not all digits. */
  "1234567",
  "A1234-56789",
  "4455-6677-99",
].map((value) => ({ value }));

describe("heldIdsIn", () => {
  it.each<[string, unknown, number]>([
    ["an SSN as written", "SSN 666-12-3456", 1],
    ["its digits run together", "666123456", 1],
    ["its digits grouped as an EIN", "66-6123456", 1],
    ["an EIN in all three spellings", "987654321, 98-7654321 and 987-65-4321", 3],
    ["a routing number", "routing 021000021", 1],
    ["a number first written with spaces", "666123457", 1],
    ["nine digits inside a word", "x021000021y and ssn_666-12-3456.pdf", 2],
    ["a longer number that contains one", "1021000021, 0210000219, 666-12-34567", 0],
    ["an account", "acct 4455667788", 1],
    ["an account where the tokenizer reads an amount", "$4455667788.00", 1],
    ["an account inside a file name", "Statement_4455667788_2025.pdf", 1],
    ["an account in other groupings", "4455-6677-88 and 44 5566 7788", 0],
    ["an eight-digit account", "12345678", 1],
    ["an amount with commas", "$12,345,678", 0],
    ["a seven-digit account", "1234567", 0],
    ["an account with letters, and a grouped one", "A1234-56789, 123456789, 4455-6677-99", 0],
    ["tokens", "[SSN-1] paid into [ACCT-2] on 2025-04-15", 0],
    ["a number the provider is sent as digits", { ssn: 666123456, paid: 4455667788 }, 2],
    ["a key", { "w2.ein-987654321": true }, 1],
    [
      "every part of a prompt",
      [
        { role: "system", content: "Spouse 666-12-3456" },
        { role: "tool", content: [{ output: { type: "json", value: ["021000021", 12345678] } }] },
      ],
      3,
    ],
    ["file bytes", { data: new Uint8Array([54, 54, 54, 49, 50, 51, 52, 53, 54]) }, 0],
    ["nothing", null, 0],
  ])("counts %s", (_, request, count) => {
    expect(heldIdsIn(request, VAULT)).toBe(count);
  });

  it("finds nothing when the vault holds no such number", () => {
    expect(heldIdsIn("666-12-3456 and 4455667788", [{ value: "1234567" }])).toBe(0);
  });
});
