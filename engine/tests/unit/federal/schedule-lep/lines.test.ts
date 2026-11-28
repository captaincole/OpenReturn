/*
 * Schedule LEP line 1: the 21 boxes and their codes as the form prints them
 * (irs-1040slep-form-2025::sec::face-page-1::b01), and "Check only one"
 * (line-1::b01). The form has no amounts and no published example.
 */

import { describe, expect, it } from "vitest";
import {
  LANGUAGE_PREFERENCE_CHOICES,
  getLanguagePreferenceFacts,
  isLanguagePreferenceChoice,
  makeLanguagePreferenceFactKey,
} from "../../../../src/facts/index.js";
import catalogJson from "../../../../src/federal/schedule-lep/catalog.json";
import {
  LINE_1_BOXES,
  isBoxChecked,
  line1Code,
  type ScheduleLepRequest,
} from "../../../../src/federal/schedule-lep/lines.js";

const requestFor = (choice: ScheduleLepRequest["choice"]): ScheduleLepRequest => ({
  key: makeLanguagePreferenceFactKey("taxpayer"),
  owner: "taxpayer",
  choice,
});

describe("Schedule LEP line 1 boxes", () => {
  it("has one box for each catalog field of line 1", () => {
    const line1Fields = catalogJson.fields
      .map((field) => field.fieldId)
      .filter((fieldId) => fieldId.startsWith("schedule-lep.0.line.1_"))
      .map((fieldId) => fieldId.slice("schedule-lep.".length));
    expect(LINE_1_BOXES.map((box) => box.field).sort()).toEqual(line1Fields.sort());
    expect(LINE_1_BOXES).toHaveLength(21);
  });

  it("has one box for each choice of the fact, codes 000 to 020 in the printed order", () => {
    expect(LINE_1_BOXES.map((box) => box.choice)).toEqual([...LANGUAGE_PREFERENCE_CHOICES]);
    expect(LINE_1_BOXES.map((box) => box.code)).toEqual(
      Array.from({ length: 21 }, (_, index) => index),
    );
  });

  it("prints the codes of the face: 000 cancel, 001 Spanish, 012 Japanese, 020 Chinese (Simplified)", () => {
    expect(line1Code("cancel_previous_election")).toBe(0);
    expect(line1Code("spanish")).toBe(1);
    expect(line1Code("farsi")).toBe(10);
    expect(line1Code("japanese")).toBe(12);
    expect(line1Code("chinese_traditional")).toBe(19);
    expect(line1Code("chinese_simplified")).toBe(20);
  });

  it("checks only one box for every choice (line-1::b01)", () => {
    for (const choice of LANGUAGE_PREFERENCE_CHOICES) {
      const checked = LINE_1_BOXES.filter((box) => isBoxChecked(requestFor(choice), box));
      expect(checked.map((box) => box.choice)).toEqual([choice]);
    }
  });

  it("checks no box with no request", () => {
    expect(LINE_1_BOXES.some((box) => isBoxChecked(undefined, box))).toBe(false);
  });
});

describe("the language preference fact", () => {
  const row = (key: string, value: unknown, category = "identity") => ({ key, value, category });
  const TAXPAYER = makeLanguagePreferenceFactKey("taxpayer");
  const SPOUSE = makeLanguagePreferenceFactKey("spouse");

  it("reads each person's choice, the taxpayer first", () => {
    const read = getLanguagePreferenceFacts([
      row(SPOUSE, { choice: "korean" }),
      row(TAXPAYER, { choice: "vietnamese" }),
    ]);
    expect(read.facts.map((fact) => [fact.owner, fact.value.choice])).toEqual([
      ["taxpayer", "vietnamese"],
      ["spouse", "korean"],
    ]);
    expect(read.incompleteKeys).toEqual([]);
  });

  it("lists a fact whose choice is not on the form's list apart", () => {
    const read = getLanguagePreferenceFacts([
      row(TAXPAYER, { choice: "german" }),
      row(SPOUSE, "x"),
    ]);
    expect(read.facts).toEqual([]);
    expect(read.incompleteKeys).toEqual([TAXPAYER, SPOUSE]);
    expect(isLanguagePreferenceChoice("german")).toBe(false);
  });

  it("ignores a row of another category", () => {
    expect(getLanguagePreferenceFacts([row(TAXPAYER, { choice: "urdu" }, "other")]).facts).toEqual(
      [],
    );
  });
});
