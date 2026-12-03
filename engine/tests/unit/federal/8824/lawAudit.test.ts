/*
 * Form 8824 law audit findings 8824-F1, F2, F3 and F9, on one exchange at a
 * time (evaluateExchange).
 */

import { describe, expect, it } from "vitest";
import type { LikeKindExchangeFactValue } from "../../../../src/facts/index.js";
import { evaluateExchange, type ExchangeForm } from "../../../../src/federal/8824/exchange.js";

type Overrides = Omit<Partial<LikeKindExchangeFactValue>, "givenUp" | "received"> & {
  givenUp?: Partial<LikeKindExchangeFactValue["givenUp"]>;
  received?: Partial<LikeKindExchangeFactValue["received"]>;
};

/* Investment land given up in 2025 for land, received the same day. */
function exchange(overrides: Overrides): LikeKindExchangeFactValue {
  return {
    ...overrides,
    givenUp: {
      description: "Land",
      dateAcquired: "2015-01-10",
      dateTransferred: "2025-03-01",
      use: "investment",
      adjustedBasis: 100000,
      ...overrides.givenUp,
    },
    received: {
      description: "Land",
      dateReceived: "2025-03-01",
      fairMarketValue: 250000,
      ...overrides.received,
    },
  };
}

const outcomeOf = (value: LikeKindExchangeFactValue) =>
  evaluateExchange({ key: "like_kind_exchange.test", value });

function filed(value: LikeKindExchangeFactValue): ExchangeForm {
  const outcome = outcomeOf(value);
  if (outcome.kind !== "filed") throw new Error(`expected a filed form, got ${outcome.kind}`);
  return outcome.form;
}

/*
 * 26 U.S.C. 1031(a)(3)(B) and the line 6 instructions: the property must be
 * received by the earlier of the 180th day or "the due date (including
 * extensions) of your tax return for the year in which you transferred the
 * property given up" (irs-8824-inst-2025::sec::line-6::b01).
 */
describe("8824-F1: the receipt deadline is also the return's due date", () => {
  /* Transferred 2025-12-01, identified 2026-01-10, received 2026-05-01: day 151. */
  const late = (returnExtended?: boolean) =>
    exchange({
      givenUp: { dateTransferred: "2025-12-01" },
      received: { dateIdentified: "2026-01-10", dateReceived: "2026-05-01" },
      returnExtended,
    });

  it("received after April 15, 2026 with no extension: the exchange does not qualify", () => {
    const outcome = outcomeOf(late(false));
    expect(outcome.kind).toBe("gap");
    expect(outcome.kind === "gap" && outcome.reason).toContain("due date");
  });

  it("with the 2025 return extended, the 180-day limit decides: it qualifies", () => {
    const form = filed(late(true));
    expect(form.recognized?.line24).toBe(150000);
    expect(form.route.waits).toBe(false);
  });

  it("the extension not answered: the exchange waits for it", () => {
    expect(filed(late(undefined)).route.waits).toBe(true);
  });

  it("received by April 15, 2026: no question", () => {
    const early = exchange({
      givenUp: { dateTransferred: "2025-12-01" },
      received: { dateIdentified: "2026-01-10", dateReceived: "2026-04-15" },
    });
    expect(filed(early).route.waits).toBe(false);
  });
});

/*
 * 26 U.S.C. 1031(f)(1): the 2 years run from "the date of the last transfer
 * which was part of such exchange", and 1031(g) suspends them while the risk
 * of loss is substantially diminished.
 */
describe("8824-F2: the related party window runs from the last transfer", () => {
  const related = { name: "Brother", relationship: "Brother", address: "2 Oak St" };

  it("transferred 2022-12-01, received 2023-04-01, disposed in 2025: files and reports line 24", () => {
    const form = filed(
      exchange({
        givenUp: { dateTransferred: "2022-12-01", adjustedBasis: 100000 },
        received: {
          dateIdentified: "2023-01-10",
          dateReceived: "2023-04-01",
          fairMarketValue: 200000,
        },
        relatedParty: { ...related, relatedPartyDisposed: true, taxpayerDisposed: false },
      }),
    );
    expect(form.recognized?.line24).toBe(100000);
    expect(form.route.amounts.longTermCapital).toBe(100000);
  });

  it("a 2022 exchange whose window a suspension carried into 2025: a stated disposition files", () => {
    const form = filed(
      exchange({
        givenUp: { dateTransferred: "2022-06-01" },
        received: { dateReceived: "2022-06-01" },
        relatedParty: { ...related, relatedPartyDisposed: true, taxpayerDisposed: false },
      }),
    );
    expect(form.route.amounts.longTermCapital).toBe(150000);
  });

  it("a 2022 exchange with no disposition stated still does not file", () => {
    const outcome = outcomeOf(
      exchange({
        givenUp: { dateTransferred: "2022-06-01" },
        received: { dateReceived: "2022-06-01" },
        relatedParty: { ...related },
      }),
    );
    expect(outcome.kind).toBe("not_this_year");
  });
});

/*
 * A related party exchange of investment land (basis $200,000, FMV $150,000:
 * a $50,000 deferred loss on line 24) plus a business vehicle (FMV $10,000,
 * basis $5,000), and the related party disposes of the land in 2025. Line 14
 * goes to Form 4797 (a gap), and the related party loss on Schedule D is not
 * deductible (26 U.S.C. 267(a)(1)): both destinations are gaps.
 */
describe("8824-F3: every gap of a route keeps its destination", () => {
  it("the vehicle's Form 4797 gap does not hide the Schedule D loss gap", () => {
    const form = filed(
      exchange({
        givenUp: { adjustedBasis: 200000 },
        received: { fairMarketValue: 160000 },
        otherPropertyGivenUp: {
          description: "Delivery van",
          fairMarketValue: 10000,
          adjustedBasis: 5000,
          dateAcquired: "2020-01-01",
          use: "business_or_rental",
        },
        relatedParty: {
          name: "Sister",
          relationship: "Sister",
          address: "2 Oak St",
          relatedPartyDisposed: true,
          taxpayerDisposed: false,
        },
      }),
    );
    expect(form.recognized?.line24).toBeLessThan(0);
    expect(form.route.gap?.destinations).toEqual(
      expect.arrayContaining(["form_4797", "schedule_d"]),
    );
  });
});

/*
 * 26 U.S.C. 1245(b)(4)(B): the gain recaptured is at most the gain recognized
 * plus "the fair market value of property acquired which is not section 1245
 * property". Line 25b takes the basis of section 1252, 1254 or 1255 property
 * received (irs-8824-inst-2025::sec::line-25b::b01).
 */
describe("8824-F9: section 1252 farmland received is not section 1245 property for line 21", () => {
  it("line 21 recaptures $50,000 and line 25b holds the farmland's basis", () => {
    const form = filed(
      exchange({
        givenUp: {
          use: "business_or_rental",
          adjustedBasis: 0,
          recapture: { section1245Depreciation: 50000 },
        },
        received: { fairMarketValue: 100000, section1252To1255Value: 100000 },
      }),
    );
    expect(form.realized?.line20).toBe(0);
    expect(form.recognized?.line21).toBe(50000);
    expect(form.basisParts?.section1245).toBe(form.recognized?.line25);
  });
});
