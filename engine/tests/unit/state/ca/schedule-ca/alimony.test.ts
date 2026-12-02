/*
 * Schedule CA (540) lines 2a and 19a column C: alimony under an agreement made
 * after 2018 and on or before December 31, 2025, which the federal return
 * leaves out and California counts (state/ca/schedule-ca/alimony.ts). The
 * base is the synthetic taxpayer jisao, who receives $12,000 under a June 2020
 * agreement.
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  CA_SCHEDULE_CA_TEXT_KEYS,
  OTHER_INCOME_KEYS,
} from "../../../../../src/facts/index.js";
import { californiaOnlyAlimony } from "../../../../../src/state/ca/schedule-ca/alimony.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

describe("californiaOnlyAlimony", () => {
  it("is the amount when the federal return leaves it out and the agreement is on or before 2025-12-31", () => {
    expect(californiaOnlyAlimony(12000, false, "2020-06-15")).toBe(12000);
    expect(californiaOnlyAlimony(12000, false, "2025-12-31")).toBe(12000);
  });

  it("is blank when the federal return counts it: no difference", () => {
    expect(californiaOnlyAlimony(12000, true, "2017-03-01")).toBeUndefined();
  });

  it("is blank for an agreement executed after 2025: California follows the federal rule", () => {
    expect(californiaOnlyAlimony(12000, false, "2026-01-02")).toBeUndefined();
  });

  it("waits with the federal answer, and is blank with no amount", () => {
    expect(californiaOnlyAlimony(12000, undefined, "2020-06-15")).toBeUndefined();
    expect(californiaOnlyAlimony(undefined, false, "2020-06-15")).toBeUndefined();
    expect(californiaOnlyAlimony(0, false, "2020-06-15")).toBeUndefined();
  });
});

describe("alimony received (jisao)", () => {
  it("line 2a column C holds it, line 2b the agreement's month and year, Form 540 line 16 adds it", () => {
    const { value } = run(jisao.facts);
    expect(value("schedule-1.0.line.2a")).toBeUndefined();
    expect(value("schedule-ca.0.line.b2a_federal")).toBeUndefined();
    expect(value("schedule-ca.0.line.b2a_additions")).toBe(12000);
    expect(value("schedule-ca.0.line.b2b_divorce_date")).toBe("06/2020");
    expect(value("form-540.line.16_ca_adjustments_additions")).toBe(14100);
  });

  it("a 2017 agreement counts federally: column A, no column C", () => {
    const facts = withFacts(jisao.facts, [
      stated(OTHER_INCOME_KEYS.alimonyReceivedAgreementDate, "2017-03-01", "other"),
      stated(OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes, false, "other"),
    ]);
    const { value } = run(facts);
    expect(value("schedule-ca.0.line.b2a_federal")).toBe(12000);
    expect(value("schedule-ca.0.line.b2a_additions")).toBeUndefined();
    expect(value("schedule-ca.0.line.b2b_divorce_date")).toBe("03/2017");
  });
});

describe("alimony paid", () => {
  const paid = [
    stated(ADJUSTMENT_KEYS.alimonyPaid, 9000, "other"),
    stated(ADJUSTMENT_KEYS.alimonyRecipientSsn, "400-00-0899", "other"),
    stated(ADJUSTMENT_KEYS.alimonyPaidAgreementDate, "2021-09-30", "other"),
    stated(CA_SCHEDULE_CA_TEXT_KEYS.alimonyRecipientLastName, "Okonkwo"),
  ];

  it("line 19a column C holds it with the recipient and the date; line 27 column C falls by it", () => {
    const base = run(jisao.facts);
    const { value } = run(withFacts(jisao.facts, paid));
    expect(value("schedule-1.1.line.19a")).toBeUndefined();
    expect(value("schedule-ca.2.line.c19a_additions")).toBe(9000);
    expect(value("schedule-ca.2.line.c19b_recipient_ssn")).toBe("400-00-0899");
    expect(value("schedule-ca.2.line.c19b_recipient_last_name")).toBe("Okonkwo");
    expect(value("schedule-ca.2.line.c19c_divorce_date")).toBe("09/2021");
    expect(value("schedule-ca.3.line.c26_additions")).toBe(9000);
    expect(value("form-540.line.16_ca_adjustments_additions")).toBe(
      Number(base.value("form-540.line.16_ca_adjustments_additions")) - 9000,
    );
  });

  it("the last name stays blank when not stated, and with no alimony", () => {
    const noName = paid.slice(0, 3);
    expect(
      run(withFacts(jisao.facts, noName)).value("schedule-ca.2.line.c19b_recipient_last_name"),
    ).toBeUndefined();
    const onlyName = [stated(CA_SCHEDULE_CA_TEXT_KEYS.alimonyRecipientLastName, "Okonkwo")];
    expect(
      run(withFacts(jisao.facts, onlyName)).value("schedule-ca.2.line.c19b_recipient_last_name"),
    ).toBeUndefined();
  });
});
