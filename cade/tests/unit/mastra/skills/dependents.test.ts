import { DEPENDENT_CARE_KEYS } from "@openreturn/engine/facts";
import { describe, expect, it } from "vitest";
import { dependentsSkill } from "../../../../src/mastra/skills/dependents";

const { instructions } = dependentsSkill.skill;

describe("the dependents skill on child and dependent care", () => {
  it("names every answer that the engine waits for", () => {
    const missing = Object.values(DEPENDENT_CARE_KEYS).filter((key) => !instructions.includes(key));
    expect(missing).toEqual([]);
  });

  /* The engine asks again for costs that do not fit the benefits (Form 2441 lines 28 and 30 over line 16). */
  it("says what the whole cost holds, and why a recorded cost can be pending", () => {
    expect(instructions).toContain(
      "the whole cost of the 2025 care (the part the benefits paid too)",
    );
    expect(instructions).toContain("cannot be more than the whole cost");
    expect(instructions).toContain("including cents");
  });
});
