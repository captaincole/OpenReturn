import { createTool } from "@mastra/core/tools";
import {
  makeBusinessFactKey,
  type BusinessExpenses,
  type BusinessFactValue,
  type BusinessVehicle,
  type HomeExpenses,
  type HomeOfficeActual,
  type HomeOfficeSimplified,
} from "@openreturn/engine/facts";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { listFactsByKeys } from "../../db/taxFacts";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext } from "../core/userContext";
import { recordIngestFact, slugify } from "../ingest/ingestShared";
import { depreciationSchema } from "./depreciationSchema";

const amount = z.number().nonnegative();

/* A missing, extra or mistyped expense (against the engine's type) fails to compile. */
const expenses: { [K in keyof BusinessExpenses]-?: z.ZodType<BusinessExpenses[K]> } = {
  advertising: amount.optional().describe("Line 8"),
  carAndTruck: amount
    .optional()
    .describe(
      "Line 9: actual car and truck expenses, without parking fees and tolls (those go in each vehicle's parkingAndTolls); a vehicle at the standard mileage rate goes in vehicles",
    ),
  commissionsAndFees: amount.optional().describe("Line 10"),
  contractLabor: amount.optional().describe("Line 11"),
  depletion: amount.optional().describe("Line 12"),
  depreciation: amount.optional().describe("Line 13"),
  employeeBenefitPrograms: amount.optional().describe("Line 14"),
  insurance: amount.optional().describe("Line 15, other than health"),
  mortgageInterest: amount.optional().describe("Line 16a"),
  otherInterest: amount.optional().describe("Line 16b"),
  legalAndProfessional: amount.optional().describe("Line 17"),
  office: amount.optional().describe("Line 18"),
  pensionAndProfitSharing: amount.optional().describe("Line 19"),
  rentVehiclesMachinery: amount.optional().describe("Line 20a"),
  rentOtherProperty: amount.optional().describe("Line 20b"),
  repairs: amount.optional().describe("Line 21"),
  supplies: amount.optional().describe("Line 22"),
  taxesAndLicenses: amount.optional().describe("Line 23"),
  travel: amount.optional().describe("Line 24a"),
  deductibleMeals: amount.optional().describe("Line 24b, the deductible part"),
  utilities: amount.optional().describe("Line 25"),
  wages: amount.optional().describe("Line 26"),
  energyEfficientBuildings: amount.optional().describe("Line 27a"),
};

/* A missing, extra or mistyped field (against the engine's type) fails to compile. */
const vehicle: { [K in keyof BusinessVehicle]-?: z.ZodType<BusinessVehicle[K]> } = {
  placedInService: z.iso
    .date()
    .optional()
    .describe("Line 43: the date first used for the business, YYYY-MM-DD"),
  businessMiles: amount.describe("Line 44a: business miles in 2025"),
  commutingMiles: amount.optional().describe("Line 44b"),
  otherMiles: amount.optional().describe("Line 44c: personal miles"),
  standardMileageRate: z
    .boolean()
    .describe("True when they use the standard mileage rate; false for actual expenses"),
  parkingAndTolls: amount
    .optional()
    .describe("Business parking fees and tolls, on either method; leave them out of carAndTruck"),
  depreciated: z
    .boolean()
    .optional()
    .describe(
      "Actual expenses only: true when they own the vehicle and claim depreciation on it for 2025; false when it is leased or fully depreciated. When true, also record the vehicle as a listed property asset in depreciation",
    ),
  availableForPersonalUse: z.boolean().optional().describe("Line 45"),
  anotherVehicleAvailable: z.boolean().optional().describe("Line 46"),
  hasEvidence: z.boolean().optional().describe("Line 47a"),
  evidenceIsWritten: z.boolean().optional().describe("Line 47b"),
};

const homeOffice: { [K in keyof HomeOfficeSimplified]-?: z.ZodType<HomeOfficeSimplified[K]> } = {
  homeSquareFeet: amount.describe("Line 30 (a): total square feet of the home"),
  businessSquareFeet: amount.describe(
    "Line 30 (b): square feet used regularly and only for the business",
  ),
  sameAreaAllYear: z
    .boolean()
    .optional()
    .describe("True when the same area was used for the business all year"),
  averageMonthlySquareFeet: amount
    .optional()
    .describe(
      "When the area was not the same all year: each month's business square feet (at most 300; 0 for a month used under 15 days) added up, divided by 12",
    ),
  allGrossIncomeFromHome: z
    .boolean()
    .optional()
    .describe(
      "True when all of the business's gross income is from its use of this home (no other place of business). When it is false, or two or more businesses of one owner have home offices that total more than 300 square feet, tell the user we do not handle that yet.",
    ),
  daycare: z
    .object({
      hoursUsed: amount.describe(
        "Hours the area was used for daycare in 2025 (days used × hours a day)",
      ),
      daysAvailable: amount
        .optional()
        .describe(
          "Days the home was available for daycare, only when the daycare started or stopped in 2025",
        ),
      someAreaUsedExclusively: z
        .boolean()
        .optional()
        .describe(
          "True when part of the area is used only for the daycare; tell the user we do not handle that yet",
        ),
    })
    .optional()
    .describe(
      "Only for a home daycare whose area is also used for other things (not only for the business); leave it out when the area is used only for the business",
    ),
};

const homeExpenses: { [K in keyof HomeExpenses]-?: z.ZodType<HomeExpenses[K]> } = {
  insurance: amount.optional().describe("Form 8829 line 18"),
  rent: amount.optional().describe("Line 19"),
  repairsAndMaintenance: amount.optional().describe("Line 20"),
  utilities: amount.optional().describe("Line 21"),
  other: amount.optional().describe("Line 22"),
};

const homeOfficeActual: { [K in keyof HomeOfficeActual]-?: z.ZodType<HomeOfficeActual[K]> } = {
  businessSquareFeet: amount.describe(
    "Form 8829 line 1: square feet used regularly and only for the business",
  ),
  homeSquareFeet: amount.describe("Line 2: total square feet of the home"),
  allGrossIncomeFromHome: z
    .boolean()
    .optional()
    .describe("True when all of the business's gross income is from its use of this home"),
  inSimplifiedMethodHome: z
    .boolean()
    .optional()
    .describe(
      "Ask only when the same person has another business whose home office uses the simplified method: true when this office is in that same home, false when it is in a different home",
    ),
  ownsHome: z
    .boolean()
    .optional()
    .describe(
      "True when they own the home. Mortgage interest, real estate taxes and home depreciation are not supported yet: say so.",
    ),
  direct: z
    .object(homeExpenses)
    .optional()
    .describe("Expenses for the business part of the home only (column a)"),
  indirect: z.object(homeExpenses).optional().describe("Expenses for the whole home (column b)"),
  operatingExpenseCarryover: amount
    .optional()
    .describe("Operating expenses carried over from 2024 (2024 Form 8829 line 43)"),
  casualtyAndDepreciationCarryover: amount
    .optional()
    .describe("Excess casualty losses and depreciation carried over (2024 Form 8829 line 44)"),
  casualtyCarryover: amount
    .optional()
    .describe(
      "The part of the line 44 carryover that is excess casualty losses, not depreciation; 0 for none. Ask when there is a carryover",
    ),
};

export const recordBusiness = createTool({
  id: "record-business",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Record one sole-proprietor business (Schedule C) from the user's answers. Call once per business; to correct it, call again with every field and the businessId the first call returned. Pass only the expenses the user has.",
  inputSchema: z.object({
    year: z.number().int(),
    businessId: z
      .string()
      .optional()
      .describe(
        "The businessId an earlier call returned for this business. Pass it to correct the business; leave it out for a new business.",
      ),
    owner: z.enum(["taxpayer", "spouse"]).optional().describe("On a joint return, who runs it"),
    activity: z.string().describe("Line A: what the business does, e.g. 'Rideshare driver'"),
    notaryPublic: z
      .boolean()
      .optional()
      .describe(
        "True when this business is only fees for services as a notary public (no self-employment tax on them)",
      ),
    tradesFinancialInstruments: z
      .boolean()
      .optional()
      .describe(
        "True only when this business is trading stocks, securities, options or commodities for the user's own account as a trader (not an investor). Its trading income stays in net investment income (Form 8960)",
      ),
    statutoryEmployeeW2: z
      .string()
      .optional()
      .describe(
        "Only for a Form W-2 with box 13 'Statutory employee' checked: that W-2's fact key (employer.<slug>). This business is then the W-2's own Schedule C: line 1 is the W-2's box 1 (pass it as grossReceipts), the expenses are the ones related to that work, and there is no self-employment tax. Record other self-employment as a separate business. Use the businessId statutory-employee-<slug>",
      ),
    code: z.string().optional().describe("Line B: six-digit code from the Schedule C instructions"),
    name: z.string().optional().describe("Line C: business name, if any"),
    ein: z.string().optional().describe("Line D: employer ID number, if any"),
    address: z
      .object({ street: z.string(), city: z.string(), state: z.string(), zip: z.string() })
      .optional()
      .describe("Line E: business address, if not the home address"),
    accountingMethod: z.enum(["cash", "accrual", "other"]).optional().describe("Line F"),
    materiallyParticipated: z.boolean().optional().describe("Line G"),
    priorYearUnallowedLoss: amount
      .optional()
      .describe(
        "Ask when line G is No: losses of this business from earlier years that the passive loss rules did not allow then (from the 2024 Form 8582 worksheets); 0 if none",
      ),
    startedThisYear: z.boolean().optional().describe("Line H"),
    paymentsRequire1099: z.boolean().optional().describe("Line I"),
    sellsGoods: z
      .boolean()
      .optional()
      .describe("Does the business sell goods or keep inventory? (cost of goods sold, Part III)"),
    grossReceipts: amount.describe("Line 1: gross receipts or sales"),
    returnsAndAllowances: amount.optional().describe("Line 2"),
    otherIncome: amount.optional().describe("Line 6"),
    expenses: z.object(expenses).optional(),
    otherExpenses: z
      .array(z.object({ description: z.string(), amount }))
      .optional()
      .describe("Part V: each other expense with its description (line 27b)"),
    vehicles: z.array(z.object(vehicle)).optional().describe("Part IV and line 9"),
    fiveOrMoreVehiclesAtOnce: z
      .boolean()
      .optional()
      .describe(
        "Ask when they list five or more vehicles and one uses the standard mileage rate: true when they used five or more vehicles at the same time (taking turns does not count). When true, every vehicle must use actual expenses",
      ),
    homeOffice: z
      .object(homeOffice)
      .optional()
      .describe("Line 30 by the simplified method; leave it out when they use Form 8829"),
    homeOfficeActual: z
      .object(homeOfficeActual)
      .optional()
      .describe("Line 30 by actual expenses (Form 8829), for a home office by that method"),
    depreciation: depreciationSchema,
    californiaDepreciation: amount
      .optional()
      .describe(
        "California return, with line 13 given in expenses (not through depreciation): California's depreciation for the same property (FTB 3885A); the same amount when California's does not differ",
      ),
    allInvestmentAtRisk: z
      .boolean()
      .optional()
      .describe(
        "For a loss: true when all of their investment in the business is at risk (line 32a)",
      ),
    qualifiedBusiness: z
      .boolean()
      .optional()
      .describe(
        "Section 199A qualified trade or business (default true); set false only when the Schedule C activity is not a qualified business for QBI (e.g. ex-officio public-official stipends or employee services under § 199A(d)(1)(B))",
      ),
    specifiedService: z
      .boolean()
      .optional()
      .describe("A specified service business (health, law, consulting, etc.), for Form 8995-A"),
    w2WagesPaid: amount
      .optional()
      .describe("Form 8995-A line 4: W-2 wages the business paid its employees; 0 if none"),
    qualifiedPropertyUbia: amount
      .optional()
      .describe(
        "Form 8995-A line 7: original cost basis of business property still in its depreciable period (10 years, or the recovery period if longer); 0 if none",
      ),
    sourceNote: z.string().default("Business answers stated by the user"),
  }),
  outputSchema: z.object({ factKey: z.string(), businessId: z.string() }),
  execute: async (input, context) => {
    const { scope, userId, filingId } = await requireUserContext(context);
    const { year, sourceNote, businessId: givenId, ...value } = input;
    const businessId =
      givenId ?? (await unusedBusinessId(scope, year, slugify(input.activity) || "business"));
    const factKey = makeBusinessFactKey(businessId);
    await recordIngestFact(
      { scope, userId, filingId, year, sourceNote },
      "self_employment",
      factKey,
      value satisfies BusinessFactValue,
    );
    return { factKey, businessId };
  },
});

const MAX_SAME_ACTIVITY = 20;

/* The ids a new business can take, in order: the activity's slug, then the slug plus a number. */
export function businessIdCandidates(base: string): string[] {
  return Array.from({ length: MAX_SAME_ACTIVITY }, (_, index) =>
    index === 0 ? base : `${base}-${index + 1}`,
  );
}

async function unusedBusinessId(scope: Scope, year: number, base: string): Promise<string> {
  const candidates = businessIdCandidates(base);
  const taken = new Set(
    (await listFactsByKeys(scope, year, candidates.map(makeBusinessFactKey))).map((row) => row.key),
  );
  return candidates.find((id) => !taken.has(makeBusinessFactKey(id))) ?? crypto.randomUUID();
}
