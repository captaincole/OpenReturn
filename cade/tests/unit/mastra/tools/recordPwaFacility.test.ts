import {
  getPwaFacilityFacts,
  isPwaFacilityFactKey,
  makePwaFacilityFactKey,
  type PwaFacilityFactValue,
} from "@openreturn/engine/facts";
import { describe, expect, it } from "vitest";
import { topicSkills } from "../../../../src/mastra/skills";
import { pwaVerificationSkill } from "../../../../src/mastra/skills/pwaVerification.js";
import {
  recordPwaFacility,
  pwaFacilityInput as schema,
} from "../../../../src/mastra/tools/entities/recordPwaFacility.js";

const EMPLOYER = {
  employer: "Mesa Electric LLC",
  ein: "00-0072201",
  classification: "Electrician",
};

/* A facility with every part of the form, as the engine's fact kind holds it. */
const FACILITY: PwaFacilityFactValue = {
  claimedOn: "3468_part_vi",
  registrationNumber: "ABC123456789",
  description: "Rooftop solar array",
  address: "12 Mesa Road, Marfa, TX 79843",
  coordinates: { latitude: 30.31, longitude: -104.02 },
  constructionBegan: "2024-05-06",
  placedInService: "2025-09-15",
  projectLaborAgreement: true,
  correctionsPaidByClaimDate: true,
  alterationsOrRepairs: false,
  wages: [{ ...EMPLOYER, workers: 13, hours: 9200, wages: 346_400, fringeBenefits: 77_041 }],
  apprentices: [
    {
      ...EMPLOYER,
      apprentices: 2,
      hours: 1340,
      wages: 29_280,
      fringeBenefits: 6600,
      hoursShort: 40,
    },
  ],
  corrections: [{ ...EMPLOYER, workersWithPenalty: 1, correctionPayments: 1840, interest: 96 }],
  goodFaithRequests: [
    { ...EMPLOYER, apprenticesRequested: 2, hoursNeeded: 400, hoursDenied: 40, response: "denied" },
  ],
};

const KEY = makePwaFacilityFactKey("mesa-solar");

describe("record-pwa-facility", () => {
  it("takes every field of the engine's Form 7220 fact and changes none", () => {
    const parsed = schema.parse({ year: 2025, pendingKey: KEY, ...FACILITY });
    const { year: _year, pendingKey, sourceNote: _note, ...value } = parsed;
    expect(value).toEqual(FACILITY);
    const [read] = getPwaFacilityFacts([{ key: pendingKey, value, category: "other" }]);
    expect(read?.value).toEqual(FACILITY);
  });

  it("refuses a line 6 form the engine does not know, and a row with no hours short", () => {
    const base = { year: 2025, pendingKey: KEY, ...FACILITY };
    expect(schema.safeParse({ ...base, claimedOn: "8936" }).success).toBe(false);
    const { hoursShort: _dropped, ...row } = FACILITY.apprentices![0]!;
    expect(schema.safeParse({ ...base, apprentices: [row] }).success).toBe(false);
  });

  it("keeps the key shape the engine waits for", () => {
    expect(isPwaFacilityFactKey(KEY)).toBe(true);
    expect(isPwaFacilityFactKey("pwa.facility.")).toBe(false);
    expect(isPwaFacilityFactKey("investment_credit.property.mesa-solar")).toBe(false);
  });
});

describe("the Form 7220 skill", () => {
  it("is registered, names its trigger key and loads its tool", () => {
    expect(topicSkills).toContain(pwaVerificationSkill);
    expect(pwaVerificationSkill.skill.description).toContain("pwa.facility.");
    expect(pwaVerificationSkill.skill.instructions).toContain(`"${recordPwaFacility.id}"`);
  });
});
