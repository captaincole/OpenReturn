import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

/*
 * Addresses through the real tools: the model has a token for the street, the unit,
 * the city and the ZIP code, the tool stores what they stand for, letter for letter,
 * and what it gives back holds tokens again, also in a key that is built from a street.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-places-tools-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { listFacts } = await import("../../../../src/mastra/db/taxFacts");
const { tokenizedPages } = await import("../../../../src/mastra/documents/forModel");
const { labelFromKey } = await import("../../../../src/mastra/redact/idFields");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");
const { fieldKind } = await import("../../../../src/mastra/redact/kinds");
const { withIdTokens } = await import("../../../../src/mastra/redact/withIdTokens");
const { recordTaxFacts } = await import("../../../../src/mastra/tools/core/taxFacts");
const { ingestTools } = await import("../../../../src/mastra/tools/ingest/ingestTools");

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

type Scope = { userId: string; filingId: string };
async function newFiling(): Promise<Scope> {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
}

type Tool = { id: string; inputSchema?: unknown; execute?: (...args: never[]) => unknown };
const registry = ingestTools as unknown as Record<string, Tool>;
/* As Mastra calls it: the schema first, on the tokens. */
async function call(tool: Tool, scope: Scope, input: unknown) {
  const execute = withIdTokens(tool).execute as (...args: unknown[]) => Promise<unknown>;
  const parsed = (tool.inputSchema as z.ZodType).parse(input);
  const requestContext = new RequestContext([
    ["userId", scope.userId],
    ["userEmail", "owner@example.test"],
  ]);
  return await execute(parsed, { requestContext });
}
/* The table only grows, newest row first: the last one set is the newest. */
const factsOf = async (scope: Scope) => {
  const rows = await listFacts(scope, { filingId: scope.filingId });
  return new Map(rows.reverse().map((row) => [row.key, row.value]));
};

const HOME = "2847 Stuart Street, Apt 3B, Denver, CO 80212";

describe("addresses through the tools", () => {
  it("a W-2 as read from its PDF fills the five parts of the address, letter for letter", async () => {
    const scope = await newFiling();
    const pdf = path.resolve(
      import.meta.dirname,
      "../../../fixtures/halvorsen_ng_2024/pdfs/fw2.pdf",
    );
    const read = await tokenizedPages(await createTokenizer(scope), readFileSync(pdf));
    const text = "pages" in read ? read.pages[0].text : "";
    const tokens = (kind: string) => text.match(new RegExp(`\\[${kind}-\\d+\\]`, "g")) ?? [];
    expect(text).not.toMatch(/Greenwood|Stuart|80111|80212/);
    const [streets, cities, zips] = ["ADDR", "CITY", "ZIP"].map(tokens);
    const at = (index: number) => ({
      line1: streets[index],
      city: cities[index],
      state: "CO",
      zip: zips[index],
    });
    const output = await call(registry["ingest-w2-structured"], scope, {
      year: 2025,
      employer: { name: "Pinnacle", ein: tokens("EIN")[0], address: at(0) },
      employee: { firstName: "Magnus", lastName: "H", ssn: tokens("SSN")[0], address: at(1) },
      box1: 148500,
      box2: 22847,
      box3: 148500,
      box4: 9207,
      box5: 148500,
      box6: 2153,
      box15: "CO",
      box16: 148500,
      box17: 6385,
    });
    expect(JSON.stringify(output)).not.toMatch(/Greenwood|Stuart|80111|80212/);
    const facts = await factsOf(scope);
    expect(facts.get("identity.address.street")).toBe("2847 Stuart Street");
    expect(facts.get("identity.address.city")).toBe("Denver");
    expect(facts.get("identity.address.state")).toBe("CO");
    expect(facts.get("identity.address.zip")).toBe("80212");
    expect(JSON.stringify([...facts.values()])).toContain(
      `{"line1":"12500 Greenwood Plaza Boulevard","city":"Greenwood Village","state":"CO","zip":"80111"}`,
    );
  });

  it("a rental's slug is another spelling of its street, and leads back to the same property", async () => {
    const scope = await newFiling();
    const tokenizer = await createTokenizer(scope);
    const said = await tokenizer.text("I rent out 418 Camino del Monte Sol, Santa Fe, NM 87505.");
    expect(said).toBe("I rent out [ADDR-1], [CITY-1], NM [ZIP-1].");
    const rental = {
      year: 2025,
      propertyType: "single_family",
      address: { street: "[ADDR-1]", city: "[CITY-1]", state: "NM", zip: "[ZIP-1]" },
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 24000,
    };
    const first = (await call(registry["record-rental"], scope, rental)) as Record<string, string>;
    expect(first).toMatchObject({ propertyId: "[ADDR-1b]" });
    expect(first.factKey).toContain("[ADDR-1b]");
    /* The model corrects the property by the id it was given. */
    const again = await call(registry["record-rental"], scope, {
      ...rental,
      rentsReceived: 25000,
      propertyId: first.propertyId,
    });
    expect(again).toEqual(first);
    const facts = await factsOf(scope);
    const keys = [...facts.keys()].filter((key) => key.includes("camino"));
    expect(keys).toHaveLength(1);
    expect(keys[0]).toContain("418-camino-del-monte-sol");
    expect((await resolveDeep(scope, first)).value.factKey).toBe(keys[0]);
    expect(facts.get(keys[0])).toMatchObject({
      rentsReceived: 25000,
      address: {
        street: "418 Camino del Monte Sol",
        city: "Santa Fe",
        state: "NM",
        zip: "87505",
      },
    });
  });

  it("the parts said in chat are recorded as facts, and a sentence with tokens as it was", async () => {
    const scope = await newFiling();
    const tokenizer = await createTokenizer(scope);
    expect(await tokenizer.text(HOME, "What's your home address?")).toBe(
      "[ADDR-1], [ADDR-2], [CITY-1], CO [ZIP-1]",
    );
    const fact = (key: string, value: string) => ({
      category: "identity",
      key: `identity.address.${key}`,
      value,
      sourceNote: "lives at [ADDR-1], [CITY-1]",
    });
    await call(recordTaxFacts, scope, {
      year: 2025,
      facts: [
        fact("street", "[ADDR-1]"),
        fact("apt", "[ADDR-2]"),
        fact("city", "[CITY-1]"),
        fact("zip", "[ZIP-1]"),
      ],
    });
    const facts = await factsOf(scope);
    expect(facts.get("identity.address.street")).toBe("2847 Stuart Street");
    expect(facts.get("identity.address.apt")).toBe("Apt 3B");
    expect(facts.get("identity.address.city")).toBe("Denver");
    expect(facts.get("identity.address.zip")).toBe("80212");
    const [row] = await listFacts(scope, { filingId: scope.filingId });
    expect(row.sourceNote).toBe("lives at 2847 Stuart Street, Denver");
  });

  it("refuses a part in the field of another, and one the filing never had", async () => {
    const scope = await newFiling();
    await (await createTokenizer(scope)).text(HOME);
    const swap = (field: string, value: string) => resolveDeep(scope, { [field]: value });
    await expect(swap("zip", "[ADDR-1]")).rejects.toThrow("was given as a street address");
    await expect(swap("city", "[ZIP-1]")).rejects.toThrow("was given as a ZIP code");
    await expect(swap("street", "[ADDR-9]")).rejects.toThrow("Unknown ID token");
    await expect(swap("zip", "ZIP-1")).rejects.toThrow("not a token from this conversation");
    /* A town and a street may share a name. */
    expect((await swap("street", "[CITY-1]")).value).toEqual({ street: "Denver" });
    /* One field may hold the whole of an address. */
    const all = { homeAddress: "[ADDR-1] [ADDR-2], [CITY-1], CO [ZIP-1]" };
    expect((await resolveDeep(scope, all)).value).toEqual({
      homeAddress: "2847 Stuart Street Apt 3B, Denver, CO 80212",
    });
  });
});

/* Every string field under a tool's input that is named for a part of an address. */
type Schema = Record<string, unknown> & { properties?: Record<string, Schema> };
const NAMED = /street|address|^city$|^zip$|^apt$|^line[12]$/i;
function addressFields(schema: unknown, name = ""): Array<[string, Schema]> {
  if (Array.isArray(schema)) return schema.flatMap((each) => addressFields(each, name));
  if (schema === null || typeof schema !== "object") return [];
  const { properties, ...rest } = schema as Schema;
  if (properties)
    return Object.entries(properties).flatMap(([key, each]) => addressFields(each, key));
  if (rest.type === "string") return NAMED.test(name) ? [[name, rest]] : [];
  return [rest.anyOf, rest.items].flatMap((each) => addressFields(each, name));
}

it("every address field of an ingest tool is known as one and takes a token", () => {
  const fields = Object.entries(registry).flatMap(([id, tool]) =>
    addressFields(
      z.toJSONSchema(tool.inputSchema as z.ZodType, { unrepresentable: "any", io: "input" }),
    ).map(([name, schema]) => ({ field: `${id}: ${name}`, name, schema })),
  );
  expect(fields.length).toBeGreaterThan(60);
  const unknown = fields.filter(({ name }) => !fieldKind(labelFromKey(name)));
  expect(unknown.map(({ field }) => field)).toEqual([]);
  const strict = fields.filter(({ schema }) => schema.pattern || schema.maxLength || schema.format);
  expect(strict.map(({ field }) => field)).toEqual([]);
});

describe("an address on file", () => {
  const known = async () => {
    const scope = await newFiling();
    const tokenizer = await createTokenizer(scope);
    await tokenizer.text(HOME);
    return { scope, tokenizer };
  };

  it("is found again in capitals, shortened, across a line, as a slug and without its number", async () => {
    const { scope, tokenizer } = await known();
    const texts = [
      "2847 STUART ST",
      "the Stuart Street rental",
      "mail to 2847\nStuart Street",
      "rental.2847-stuart-street.rents",
      "DENVER, CO",
      "Denver 80212",
    ];
    const shown = await Promise.all(texts.map((text) => tokenizer.text(text)));
    for (const text of shown) expect(text).not.toMatch(/stuart|denver|80212/i);
    expect(shown[0]).toMatch(/^\[ADDR-1[a-z]\]$/);
    const onOneLine = texts.map((text) => text.replace("\n", " "));
    expect((await resolveDeep(scope, shown)).value).toEqual(onOneLine);
  });

  it("leaves the same words where they are something else", async () => {
    const { tokenizer } = await known();
    for (const text of [
      "wages 80212, state tax 3000",
      "Denver Water bonds",
      "Suite 3B of the form, apt choice",
      "2847 shares",
      "a stuart chair",
    ]) {
      expect(await tokenizer.text(text)).toBe(text);
    }
  });

  it("keeps an ordinary word that is also a city, but for a city's own places", async () => {
    const scope = await newFiling();
    const tokenizer = await createTokenizer(scope);
    expect(
      await tokenizer.deep({ address: { city: "Mobile", state: "AL", zip: "36602" } }),
    ).toEqual({ address: { city: "[CITY-1]", state: "AL", zip: "[ZIP-1]" } });
    expect(await tokenizer.text("Mobile phone, or Mobile or Orange")).toBe(
      "Mobile phone, or Mobile or Orange",
    );
    expect(await tokenizer.text("a home in Mobile, AL")).toBe("a home in [CITY-1], AL");
  });

  it("gives one place one number, however it is written", async () => {
    const { scope, tokenizer } = await known();
    await tokenizer.text("2847 Stuart St., Denver, CO 80212-4410 and 2849 Stuart Street");
    const entries = await allValues(scope);
    const token = (value: string) => entries.find((each) => each.value === value)?.token;
    expect(token("2847 Stuart St.") ?? token("2847 Stuart St")).toBe("[ADDR-1b]");
    expect(token("80212-4410")).toBe("[ZIP-1b]");
    expect(token("2849 Stuart Street")).toMatch(/^\[ADDR-[3-9]\]$/);
  });
});
