/*
 * Bruan's Schedule G answers for Halvren Optics KG (README.md). Every
 * property and amount is made up, in U.S. dollars. The sixteen properties are
 * the ones his Schedule H events name (events.ts): each has the id an event
 * names, and the values at contribution put them in the order of the lines
 * his Schedule H prints (lines 5 to 16 are on the attached statement). The
 * column 7 boxes and the gains match his Schedule H events. Three were
 * contributed on January 10, 2025 (lines 2, 5 and 12, $2,400,000: his Form
 * 8865 contribution and his Schedule O rows); the rest in 2023.
 */

import type {
  ForeignPartnershipScheduleGFactValue,
  ScheduleGEvents,
  ScheduleGItem,
  ScheduleGProperty,
  ScheduleGShares,
} from "../../../../src/facts/index.js";

/* Bruan 60% and his brother Kaelen (a nonresident alien) 40%, for every item. */
const SHARES: ScheduleGShares = {
  usTransferor: 60,
  relatedDomesticPartners: 0,
  relatedForeignPartners: 40,
};
const sharesForEveryItem: Record<ScheduleGItem, ScheduleGShares> = {
  income: SHARES,
  gain: SHARES,
  deduction: SHARES,
  loss: SHARES,
};

interface Contributed {
  id: string;
  contributionYear: 2023 | 2025;
  description: string;
  recoveryPeriod: string;
  fairMarketValue: number;
  basis: number;
  remainingGainAtStart?: number;
  /* The partnership's book and tax cost recovery of the year. */
  book: number;
  tax: number;
  events?: ScheduleGEvents;
}

/*
 * One property. The remedial income is Kaelen's 40% of the year's book over
 * tax recovery, allocated to Bruan as tax income; Bruan's 60% of the book and
 * tax recovery is his deduction (Part IV).
 */
function property(answers: Contributed, extra: Partial<ScheduleGProperty> = {}): ScheduleGProperty {
  const { book, tax, ...rest } = answers;
  const remedialIncome = ((book - tax) * 40) / 100;
  return {
    ...rest,
    section197f9: false,
    effectivelyConnected: false,
    costRecovery: { book, tax },
    remedialIncome,
    shares: sharesForEveryItem,
    allocatedToTransferor: {
      income: { book: 0, tax: remedialIncome },
      gain: { book: 0, tax: 0 },
      deduction: { book: (book * 60) / 100, tax: (tax * 60) / 100 },
      loss: { book: 0, tax: 0 },
    },
    ...extra,
  };
}

/* His three sales of part of his interest (Schedule H Part IV): 12 of his 60 percentage points, 20%. */
const PART_OF_INTEREST_SOLD = { events: { taxDisposition: true }, interestDisposedPercent: 20 };

const properties: ScheduleGProperty[] = [
  property(
    {
      id: "optical-design-patents",
      contributionYear: 2023,
      description: "Optical-design patent portfolio",
      recoveryPeriod: "15 years",
      fairMarketValue: 1500000,
      basis: 500000,
      remainingGainAtStart: 905000,
      book: 100000,
      tax: 25000,
    },
    PART_OF_INTEREST_SOLD,
  ),
  property(
    {
      id: "lens-coating-patent",
      contributionYear: 2025,
      description: "Lens-coating patent",
      recoveryPeriod: "15 years",
      fairMarketValue: 1200000,
      basis: 780000,
      book: 80000,
      tax: 52000,
      events: { acceleration: true },
    },
    { accelerationGain: 412350.4, deferralEnds: true },
  ),
  property(
    {
      id: "anti-reflection-patent",
      contributionYear: 2023,
      description: "Anti-reflection film patent",
      recoveryPeriod: "15 years",
      fairMarketValue: 1000000,
      basis: 500000,
      remainingGainAtStart: 452000,
      book: 50000,
      tax: 28000,
    },
    PART_OF_INTEREST_SOLD,
  ),
  property(
    {
      id: "thin-film-process",
      contributionYear: 2023,
      description: "Thin-film deposition process know-how",
      recoveryPeriod: "15 years",
      fairMarketValue: 900000,
      basis: 600000,
      remainingGainAtStart: 290000,
      book: 60000,
      tax: 40000,
      events: { acceleration: true },
    },
    { accelerationGain: 83250, section734BasisAdjustment: 95500, deferralEnds: false },
  ),
  property(
    {
      id: "polishing-machine",
      contributionYear: 2025,
      description: "Precision polishing machine",
      recoveryPeriod: "7 years",
      fairMarketValue: 800000,
      basis: 640000,
      book: 40000,
      tax: 27000,
      events: { acceleration: true },
    },
    { accelerationGain: 18725.6, deferralEnds: false },
  ),
  property(
    {
      id: "lens-grinding-line",
      contributionYear: 2023,
      description: "Lens-grinding production line",
      recoveryPeriod: "7 years",
      fairMarketValue: 700000,
      basis: 550000,
      remainingGainAtStart: 121000,
      book: 33000,
      tax: 20000,
    },
    PART_OF_INTEREST_SOLD,
  ),
  property({
    id: "halvren-trademark",
    contributionYear: 2023,
    description: "Halvren trademark registrations",
    recoveryPeriod: "15 years",
    fairMarketValue: 650000,
    basis: 400000,
    remainingGainAtStart: 240000,
    book: 43335,
    tax: 26665,
  }),
  property({
    id: "optical-sensor-patent",
    contributionYear: 2023,
    description: "Optical-sensor patent",
    recoveryPeriod: "15 years",
    fairMarketValue: 600000,
    basis: 350000,
    remainingGainAtStart: 235000,
    book: 40000,
    tax: 23335,
    events: { termination: true },
  }),
  property({
    id: "grinding-tooling",
    contributionYear: 2023,
    description: "Grinding tooling",
    recoveryPeriod: "7 years",
    fairMarketValue: 550000,
    basis: 380000,
    remainingGainAtStart: 150000,
    book: 30000,
    tax: 20000,
    events: { termination: true },
  }),
  property({
    id: "know-how-license",
    contributionYear: 2023,
    description: "Know-how license for coating chemistry",
    recoveryPeriod: "15 years",
    fairMarketValue: 500000,
    basis: 300000,
    remainingGainAtStart: 175000,
    book: 33335,
    tax: 20000,
    events: { termination: true },
  }),
  property({
    id: "vacuum-process-patent",
    contributionYear: 2023,
    description: "Vacuum-process patent",
    recoveryPeriod: "15 years",
    fairMarketValue: 450000,
    basis: 250000,
    remainingGainAtStart: 190000,
    book: 30000,
    tax: 16665,
    events: { successor: true },
  }),
  property({
    id: "anti-glare-trademark",
    contributionYear: 2025,
    description: "Anti-glare trademark",
    recoveryPeriod: "15 years",
    fairMarketValue: 400000,
    basis: 220000,
    book: 20000,
    tax: 11000,
    events: { successor: true },
  }),
  property({
    id: "lens-mold-design",
    contributionYear: 2023,
    description: "Lens-mold design",
    recoveryPeriod: "15 years",
    fairMarketValue: 350000,
    basis: 200000,
    remainingGainAtStart: 135000,
    book: 15000,
    tax: 8000,
    events: { successor: true },
  }),
  property(
    {
      id: "coating-formula-patent",
      contributionYear: 2023,
      description: "Coating-formula patent",
      recoveryPeriod: "15 years",
      fairMarketValue: 340000,
      basis: 20000,
      remainingGainAtStart: 308000,
      book: 22665,
      tax: 2000,
      events: { section367Transfer: true },
    },
    { section367Gain: 120000 },
  ),
  property(
    {
      id: "curing-oven-design",
      contributionYear: 2023,
      description: "Curing-oven design",
      recoveryPeriod: "7 years",
      fairMarketValue: 300000,
      basis: 210000,
      remainingGainAtStart: 83000,
      book: 42855,
      tax: 31430,
      events: { section367Transfer: true },
    },
    { section367Gain: 30000.2 },
  ),
  property(
    {
      id: "lens-tinting-patent",
      contributionYear: 2023,
      description: "Lens-tinting patent",
      recoveryPeriod: "15 years",
      fairMarketValue: 250000,
      basis: 180000,
      remainingGainAtStart: 59700,
      book: 20000,
      tax: 12000,
      events: { section367Transfer: true },
    },
    { section367Gain: 20938 },
  ),
];

export const halvrenScheduleG: ForeignPartnershipScheduleGFactValue = {
  // Halvren is a successor section 721(c) partnership (his Schedule H header).
  successorPartnership: true,
  successorUsTransferor: false,
  // Three properties went to lower-tier partnerships (his Schedule H Part III).
  tieredPartnershipRules: true,
  properties,
  additionalPropertyContributed: true,
  additionalGainDeferral: true,
  // No property is effectively connected income property, so no waiver of treaty benefits applies.
  treatyWaiverFiled: false,
};
