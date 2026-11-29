/*
 * The foreign corporation fact kind (facts/kinds/foreignCorporation.ts): one
 * main fact per corporation, and the part facts that the separate Form 5471
 * schedules attach to the same slug.
 */

import { describe, expect, it } from "vitest";
import {
  foreignCorporationSlugOf,
  getForeignCorporationFacts,
  getForeignCorporationPartFacts,
  isForeignCorporationFactKey,
  isForeignCorporationPartFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
} from "../../src/facts/index.js";

const row = (key: string, value: unknown, category = "foreign") => ({ key, value, category });

describe("foreign corporation keys", () => {
  it("the main key and a part key share the slug", () => {
    const main = makeForeignCorporationFactKey("corrib");
    const part = makeForeignCorporationPartFactKey("corrib", "schedule_j");
    expect(main).toBe("foreign_corporation.corrib");
    expect(part).toBe("foreign_corporation.corrib.schedule_j");
    expect(foreignCorporationSlugOf(main)).toBe("corrib");
    expect(foreignCorporationSlugOf(part)).toBe("corrib");
    expect(isForeignCorporationFactKey(main)).toBe(true);
    expect(isForeignCorporationFactKey(part)).toBe(false);
    expect(isForeignCorporationPartFactKey(part)).toBe(true);
  });

  it("another key or an empty slug is not a foreign corporation key", () => {
    expect(isForeignCorporationFactKey("foreign_corporation.")).toBe(false);
    expect(isForeignCorporationFactKey("account.corrib.dividends")).toBe(false);
    expect(foreignCorporationSlugOf("foreign_partnership.corrib")).toBeUndefined();
  });

  it("the getters read main facts and one schedule's part facts, in the order recorded", () => {
    const facts = [
      row("foreign_corporation.b", { name: "B" }),
      row("foreign_corporation.a", { name: "A" }),
      row("foreign_corporation.a.schedule_j", { j: 1 }),
      row("foreign_corporation.a.schedule_p", { p: 1 }),
      row("foreign_corporation.c", { name: "C" }, "other"),
    ];
    expect(getForeignCorporationFacts(facts).map((fact) => fact.slug)).toEqual(["b", "a"]);
    expect(getForeignCorporationPartFacts(facts, "schedule_j")).toEqual([
      { key: "foreign_corporation.a.schedule_j", slug: "a", value: { j: 1 } },
    ]);
  });
});
