/*
 * Schedule CA (540) line 4 with a passive rental's loss on federal Form 4797.
 * Column A takes federal Schedule 1 line 4, the loss as federal Form 8582
 * allows it (4797/passiveLimit.ts). California allows it by FTB 3801
 * (ca-540-sched-d1-inst-2025::sec::b-special-rules::b07), whose rows do not
 * take a rental's Form 4797 amounts, so columns B and C are a gap rather than
 * a silent 0.
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../../src/defineForm.js";
import type { PassiveLimit } from "../../../../../src/federal/4797/passiveLimit.js";
import type { ScheduleCaFilingInfo } from "../../../../../src/state/ca/schedule-ca/filingInfo.js";
import { otherGainsBindings } from "../../../../../src/state/ca/schedule-ca/otherGains.js";
import type { ScheduleCa } from "../../../../../src/state/ca/schedule-ca/types.js";

const form = {} as FormAccessor<ScheduleCa>;
const files = { mustFile: { "form-4797": { value: true } } };
const limit = { inputs: {}, activities: [], waits: false } as unknown as PassiveLimit;

const subtractions = otherGainsBindings["0.line.b4_subtractions"]!;
const additions = otherGainsBindings["0.line.b4_additions"]!;

describe("Schedule CA line 4 with a passive Form 4797 loss", () => {
  it("is a gap in columns B and C while federal Form 4797 takes Form 8582's allowed loss", () => {
    const info = { ...files, form4797PassiveLimit: limit } as unknown as ScheduleCaFilingInfo;
    expect(subtractions(form, info)).toMatchObject({ unsupported: true });
    expect(additions(form, info)).toMatchObject({ unsupported: true });
  });

  it("has no adjustment without a passive loss and without Schedule D-1", () => {
    const info = files as unknown as ScheduleCaFilingInfo;
    expect(subtractions(form, info)).toBeUndefined();
    expect(additions(form, info)).toBeUndefined();
  });
});
