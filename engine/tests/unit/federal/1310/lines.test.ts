/*
 * Form 1310's pure rules: which Part I line, Part II, the header's name, city
 * line and dates. The instructions' examples name their source.
 */

import { describe, expect, it } from "vitest";
import { readDateOfDeath } from "../../../../src/facts/index.js";
import {
  cityLineOf,
  dateOfDeathText,
  dayOf,
  fullNameOf,
  monthOf,
  noBoxOf,
  partOneLineOf,
  partTwoOf,
  yearOf,
} from "../../../../src/federal/1310/lines.js";

describe("Form 1310 Part I (irs-1310-form-2025::sec::who-must-file::b01)", () => {
  it("Line C example: a sole survivor, no will, no court-appointed representative (line-c::b01)", () => {
    expect(partOneLineOf({ claimantRole: "other_person" }, false)).toBe("C");
    expect(
      partTwoOf({
        leftWill: false,
        courtAppointedRepresentative: false,
        representativeWillBeAppointed: false,
        payOutUnderStateLaw: true,
      }),
    ).toEqual({ line1: false, line2a: false, line2b: false, line3: true });
  });

  it("Mr. Green example: a representative files the original Form 1040 with the certificate, no Form 1310", () => {
    expect(partOneLineOf({ claimantRole: "personal_representative" }, false)).toBeUndefined();
    expect(
      partOneLineOf({ claimantRole: "personal_representative", claimOn: "original_return" }, true),
    ).toBeUndefined();
  });

  it("Pub. 559 E. Green example: the same on Form 1040 with a refund due", () => {
    const claim = { claimantRole: "personal_representative", claimOn: "original_return" } as const;
    expect(partOneLineOf(claim, false)).toBeUndefined();
  });

  it("a representative claiming on Form 1040-X or Form 843 checks line B (line-b::b01)", () => {
    expect(
      partOneLineOf({ claimantRole: "personal_representative", claimOn: "form_1040x" }, false),
    ).toBe("B");
    expect(
      partOneLineOf({ claimantRole: "personal_representative", claimOn: "form_843" }, true),
    ).toBe("B");
  });

  it("a surviving spouse on a joint return files none, unless a joint-name check is reissued (line A)", () => {
    expect(partOneLineOf({ claimantRole: "surviving_spouse" }, true)).toBeUndefined();
    expect(
      partOneLineOf({ claimantRole: "surviving_spouse", jointNameCheckReceived: false }, true),
    ).toBeUndefined();
    expect(
      partOneLineOf({ claimantRole: "surviving_spouse", jointNameCheckReceived: true }, true),
    ).toBe("A");
  });

  it("Pub. 559 filing reminders 5c: a surviving spouse not on a joint return checks line C", () => {
    expect(partOneLineOf({ claimantRole: "surviving_spouse" }, false)).toBe("C");
  });

  it("a joint-name check is line A on any return (line-a::b01; law audit 1310-F3)", () => {
    expect(
      partOneLineOf({ claimantRole: "surviving_spouse", jointNameCheckReceived: true }, false),
    ).toBe("A");
  });

  it("checks exactly one line for every claim that files", () => {
    const roles = ["surviving_spouse", "personal_representative", "other_person"] as const;
    const forms = [undefined, "original_return", "form_1040x", "form_843"] as const;
    for (const claimantRole of roles)
      for (const claimOn of forms)
        for (const jointNameCheckReceived of [undefined, true, false])
          for (const joint of [true, false]) {
            const line = partOneLineOf({ claimantRole, claimOn, jointNameCheckReceived }, joint);
            expect([undefined, "A", "B", "C"]).toContain(line);
          }
  });
});

describe("Form 1310 Part II (lines-1-3::b01)", () => {
  const answered = {
    leftWill: true,
    courtAppointedRepresentative: false,
    representativeWillBeAppointed: true,
    payOutUnderStateLaw: false,
  };

  it("takes each answer", () => {
    expect(partTwoOf(answered)).toEqual({ line1: true, line2a: false, line2b: true, line3: false });
  });

  it("asks line 2b only when line 2a is No", () => {
    const appointed = { ...answered, courtAppointedRepresentative: true };
    expect(partTwoOf({ ...appointed, representativeWillBeAppointed: undefined })?.line2b).toBe(
      "not_asked",
    );
  });

  it("waits for each answer the form asks", () => {
    expect(partTwoOf({ ...answered, leftWill: undefined })).toBeUndefined();
    expect(partTwoOf({ ...answered, courtAppointedRepresentative: undefined })).toBeUndefined();
    expect(partTwoOf({ ...answered, representativeWillBeAppointed: undefined })).toBeUndefined();
    expect(partTwoOf({ ...answered, payOutUnderStateLaw: undefined })).toBeUndefined();
  });

  it("a Yes box and its No box: one checked, both blank when not asked", () => {
    expect(noBoxOf(true)).toBe(false);
    expect(noBoxOf(false)).toBe(true);
    expect(noBoxOf("not_asked")).toBeUndefined();
    expect(noBoxOf(undefined)).toBeUndefined();
  });
});

describe("Form 1310 header", () => {
  it("prints the name with its middle initial", () => {
    expect(fullNameOf("Saria", "J", "Pike")).toBe("Saria J Pike");
    expect(fullNameOf("Saria", undefined, "Pike")).toBe("Saria Pike");
    expect(fullNameOf("Saria", undefined, undefined)).toBeUndefined();
  });

  it("a U.S. city line, and a foreign one in the order city, province or state, country (foreign-address::b01)", () => {
    const street = "1 Main";
    expect(cityLineOf({ street, city: "Pullman", state: "WA", zip: "99163" })).toBe(
      "Pullman, WA 99163",
    );
    expect(
      cityLineOf({
        street,
        city: "Toronto M5V 2T6",
        foreignProvinceOrState: "Ontario",
        foreignCountry: "Canada",
      }),
    ).toBe("Toronto M5V 2T6, Ontario, Canada");
    expect(cityLineOf({ street, city: "75001 Paris", foreignCountry: "France" })).toBe(
      "75001 Paris, France",
    );
    expect(cityLineOf({ street, city: "Pullman", state: "WA" })).toBeUndefined();
  });

  it("reads and prints a date of death", () => {
    const date = readDateOfDeath("8/5/2025");
    expect(date).toEqual({ month: 8, day: 5, year: 2025 });
    expect(dateOfDeathText(date)).toBe("08/05/2025");
    expect([monthOf(date), dayOf(date), yearOf(date)]).toEqual(["08", "05", "2025"]);
  });

  it("does not read a date that is not MM/DD/YYYY", () => {
    for (const raw of ["2025-08-05", "13/01/2025", "08/32/2025", "08/05/25", "a/b/2025", "", 5]) {
      expect(readDateOfDeath(raw)).toBeUndefined();
    }
  });
});
