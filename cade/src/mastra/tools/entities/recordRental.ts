import { createTool } from "@mastra/core/tools";
import {
  makeRentalFactKey,
  type RentalExpenses,
  type RentalFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { listFactsByKeys } from "../../db/taxFacts";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext } from "../core/userContext";
import { recordIngestFact, slugify } from "../ingest/ingestShared";
import { depreciationSchema } from "./depreciationSchema";

const amount = z.number().nonnegative();
const days = z.number().int().min(0).max(366);

/* A missing, extra or mistyped expense (against the engine's type) fails to compile. */
const expenses: { [K in keyof RentalExpenses]-?: z.ZodType<RentalExpenses[K]> } = {
  advertising: amount.optional().describe("Line 5"),
  autoAndTravel: amount.optional().describe("Line 6"),
  cleaningAndMaintenance: amount.optional().describe("Line 7"),
  commissions: amount.optional().describe("Line 8"),
  insurance: amount.optional().describe("Line 9"),
  legalAndProfessional: amount.optional().describe("Line 10"),
  managementFees: amount.optional().describe("Line 11"),
  mortgageInterest: amount.optional().describe("Line 12, paid to banks, etc. (Form 1098)"),
  otherInterest: amount.optional().describe("Line 13"),
  repairs: amount.optional().describe("Line 14"),
  supplies: amount.optional().describe("Line 15"),
  taxes: amount.optional().describe("Line 16"),
  utilities: amount.optional().describe("Line 17"),
  depreciationOrDepletion: amount.optional().describe("Line 18"),
  other: amount.optional().describe("Line 19, the total of other expenses"),
  otherDescription: z.string().optional().describe("Line 19: what the other expenses are"),
};

/* A vehicle used for the rental: line 6 and Form 4562 Part V (the engine's FarmVehicle). */
const vehicle = z.object({
  businessMiles: amount.describe("Miles driven for the rental in 2025"),
  standardMileageRate: z
    .boolean()
    .describe(
      "True when line 6 uses the standard mileage rate for this vehicle; false for actual expenses (then give them in expenses.autoAndTravel)",
    ),
  parkingAndTolls: amount
    .optional()
    .describe("Parking fees and tolls for the rental; leave them out of expenses.autoAndTravel"),
  description: z
    .string()
    .optional()
    .describe("Form 4562 Part V: the vehicle, e.g. 2021 Toyota RAV4"),
  placedInService: z
    .string()
    .optional()
    .describe("Form 4562 Part V: the date the vehicle was first used for business, YYYY-MM-DD"),
  use: z
    .object({
      commutingMiles: amount.describe("Line 31: commuting miles"),
      personalMiles: amount.describe("Line 32: other personal miles"),
      availableOffDuty: z
        .boolean()
        .describe("Line 34: available for personal use during off-duty hours"),
      usedByOwnerOrRelated: z
        .boolean()
        .describe("Line 35: used primarily by a more than 5% owner or related person"),
      anotherVehicleAvailable: z
        .boolean()
        .describe("Line 36: another vehicle is available for personal use"),
    })
    .optional()
    .describe("Form 4562 Part V Section B: the vehicle's other use in 2025"),
});

export const recordRental = createTool({
  id: "record-rental",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Record one rental real estate or royalty property (Schedule E Part I) from the user's answers. Call once per property; to correct it, call again with every field and the propertyId the first call returned. Pass only the expenses the user has.",
  inputSchema: z.object({
    year: z.number().int(),
    propertyId: z
      .string()
      .optional()
      .describe(
        "The propertyId an earlier call returned for this property. Pass it to correct the property; leave it out for a new property.",
      ),
    owner: z
      .enum(["taxpayer", "spouse", "joint"])
      .optional()
      .describe("On a joint return, whose property it is"),
    propertyType: z
      .enum([
        "single_family",
        "multi_family",
        "vacation_short_term",
        "commercial",
        "land",
        "royalties",
        "self_rental",
        "other",
      ])
      .describe("Line 1b: the type of property"),
    otherTypeDescription: z.string().optional().describe("Line 1b, type other: what it is"),
    address: z
      .object({ street: z.string(), city: z.string(), state: z.string(), zip: z.string() })
      .optional()
      .describe("Line 1a: the property's address (a royalty may have none)"),
    fairRentalDays: days.optional().describe("Line 2: days rented at fair rental value"),
    personalUseDays: days.optional().describe("Line 2: days of personal use"),
    personalUseOnRentalDays: days
      .optional()
      .describe(
        "Days rented at a fair rental on which they also used the unit themselves; count these in fairRentalDays only, not in personalUseDays",
      ),
    mainHomeDays: days
      .optional()
      .describe(
        "Of the personal-use days: days the unit was their main home before or after renting it for 12 months or more, or until they sold it",
      ),
    qualifiedJointVenture: z
      .boolean()
      .optional()
      .describe(
        "Line 2: the spouses elected to treat the rental business as a QJV. Record each spouse's share as its own property (owner taxpayer, then spouse), each with this set",
      ),
    bothSpousesMateriallyParticipated: z
      .boolean()
      .optional()
      .describe(
        "With the QJV election: each spouse materially participated in the rental business through their own work, not only through the other spouse's",
      ),
    rentsReceived: amount.optional().describe("Line 3: rents received"),
    royaltiesReceived: amount.optional().describe("Line 4: royalties received (1099-MISC box 2)"),
    expenses: z
      .object(expenses)
      .optional()
      .describe(
        "The property's whole expenses for the year. With personal-use days, give the totals; the engine takes the rental part",
      ),
    vehicles: z
      .array(vehicle)
      .optional()
      .describe(
        "Line 6: each vehicle driven for the rental. Asked when the rental has auto or travel expenses; an empty list when line 6 is travel with no vehicle",
      ),
    vehicleEvidence: z
      .boolean()
      .optional()
      .describe("Form 4562 line 24a: they have evidence to support the vehicles' business use"),
    vehicleEvidenceWritten: z
      .boolean()
      .optional()
      .describe("Form 4562 line 24b: that evidence is written (a mileage log). Asked after a yes"),
    depreciation: depreciationSchema,
    californiaDepreciation: amount
      .optional()
      .describe(
        "California return, with line 18 given in expenses (not through depreciation): California's depreciation for the same property (FTB 3885A); the same amount when California's does not differ",
      ),
    activeParticipation: z
      .boolean()
      .optional()
      .describe("Actively participated (approved tenants, set rents, approved repairs)"),
    materiallyParticipated: z
      .boolean()
      .optional()
      .describe("Materially participated (Form 8582 instructions, the seven tests)"),
    lesseeTradesFinancialInstruments: z
      .boolean()
      .optional()
      .describe(
        "Self-rental only: true when the business that rents the property trades stocks, securities, options or commodities; its rent then stays in net investment income (Form 8960)",
      ),
    allInvestmentAtRisk: z.boolean().optional().describe("All of the investment is at risk"),
    priorYearUnallowedLoss: amount
      .optional()
      .describe("Losses not allowed in earlier years (last year's Form 8582); 0 if none"),
    priorYearHomeOperatingCarryover: amount
      .optional()
      .describe(
        "A home with personal use: operating expenses carried over from last year (Pub. 527 Worksheet 5-1 line 7a); 0 if none",
      ),
    priorYearHomeDepreciationCarryover: amount
      .optional()
      .describe(
        "A home with personal use: depreciation and casualty losses carried over from last year (Pub. 527 Worksheet 5-1 line 7b); 0 if none",
      ),
    activeParticipationWhenLossArose: z
      .boolean()
      .optional()
      .describe(
        "With a prior-year unallowed loss: they also actively participated in the year it arose",
      ),
    averageCustomerUseDays: z
      .number()
      .nonnegative()
      .optional()
      .describe("A short-term or vacation rental: the average stay of a customer, in days"),
    significantPersonalServices: z
      .boolean()
      .optional()
      .describe(
        "An average stay of 8 to 30 days: people provided significant services to the guests (daily cleaning, meals, a concierge), not just cleaning between stays",
      ),
    rentalActivityException: z
      .enum(["extraordinary_services", "incidental", "business_hours", "owner_capacity"])
      .optional()
      .describe(
        "Only when one applies: guests use the property incidentally to extraordinary services (extraordinary_services); the rent is under 2% of the property's basis or value and the property is held for investment or used in the owner's business (incidental); it is open during business hours for nonexclusive use (business_hours); it is provided to the owner's partnership, S corporation or joint venture as an owner (owner_capacity)",
      ),
    disposedOfEntirely: z
      .boolean()
      .optional()
      .describe("Sold or disposed of the entire interest in 2025"),
    royaltyActivity: z
      .enum(["portfolio", "passive", "nonpassive"])
      .optional()
      .describe(
        "Royalties only: portfolio (most royalties), or from a trade or business: passive, or nonpassive when the owner materially participated",
      ),
    qualifiedBusiness: z
      .boolean()
      .optional()
      .describe("The property is a trade or business for the QBI deduction (Form 8995-A)"),
    specifiedService: z.boolean().optional().describe("A specified service trade or business"),
    tradeOrBusiness: z
      .boolean()
      .optional()
      .describe(
        "Form 8960: the property (a rental or a royalty) is a section 162 trade or business, run regularly and continuously for profit; also true for a real estate professional's rental with more than 500 hours this year or in any 5 of the last 10 years. Asked only when the property is not passive",
      ),
    w2WagesPaid: amount.optional().describe("Form 8995-A line 4: W-2 wages paid; 0 if none"),
    qualifiedPropertyUbia: amount
      .optional()
      .describe("Form 8995-A line 7: UBIA of qualified property; 0 if none"),
    sourceNote: z.string().default("Rental answers stated by the user"),
  }),
  outputSchema: z.object({ factKey: z.string(), propertyId: z.string() }),
  execute: async (input, context) => {
    const { scope, userId, filingId } = await requireUserContext(context);
    const { year, sourceNote, propertyId: givenId, ...value } = input;
    const base = slugify(input.address?.street ?? input.propertyType) || "property";
    const propertyId = givenId ?? (await unusedPropertyId(scope, year, base));
    const factKey = makeRentalFactKey(propertyId);
    await recordIngestFact(
      { scope, userId, filingId, year, sourceNote },
      "rental",
      factKey,
      value satisfies RentalFactValue,
    );
    return { factKey, propertyId };
  },
});

const MAX_SAME_BASE = 20;

/* The ids a new property can take, in order: the slug, then the slug plus a number. */
export function propertyIdCandidates(base: string): string[] {
  return Array.from({ length: MAX_SAME_BASE }, (_, index) =>
    index === 0 ? base : `${base}-${index + 1}`,
  );
}

async function unusedPropertyId(scope: Scope, year: number, base: string): Promise<string> {
  const candidates = propertyIdCandidates(base);
  const taken = new Set(
    (await listFactsByKeys(scope, year, candidates.map(makeRentalFactKey))).map((row) => row.key),
  );
  return candidates.find((id) => !taken.has(makeRentalFactKey(id))) ?? crypto.randomUUID();
}
