import type {
  ActivityDepreciation,
  AmortizedCost,
  DepreciableAsset,
} from "@openreturn/engine/facts";
import { z } from "zod";

/* The depreciation answers of one business or rental (Form 4562, FTB 3885A), shared by record-business and record-rental. */

const amount = z.number().nonnegative();

/* A missing, extra or mistyped field (against the engine's type) fails to compile. */
const asset: { [K in keyof DepreciableAsset]-?: z.ZodType<DepreciableAsset[K]> } = {
  description: z.string().describe("What the asset is, e.g. 'Office furniture'"),
  placedInService: z.iso.date().describe("The date placed in service in 2025, YYYY-MM-DD"),
  cost: amount.describe("Cost or other basis, before the business-use share"),
  businessUsePercent: amount.max(100).optional().describe("Business or investment use, percent"),
  recoveryClass: z
    .enum([
      "3_year",
      "5_year",
      "7_year",
      "10_year",
      "15_year",
      "20_year",
      "25_year",
      "residential_rental",
      "nonresidential_real",
      "50_year",
    ])
    .describe("Form 4562 lines 19a–19j: the property's class (Pub. 946)"),
  method: z
    .enum(["200DB", "150DB", "SL"])
    .describe("200% or 150% declining balance, or straight line"),
  convention: z
    .enum(["HY", "MQ", "MM"])
    .describe(
      "Half-year, mid-quarter (over 40% placed in service in Oct–Dec), or mid-month (real property)",
    ),
  section179Elected: amount
    .optional()
    .describe("Part of the cost they elect to expense under section 179"),
  qualifiedRealProperty: z
    .boolean()
    .optional()
    .describe(
      "Only for nonresidential real property with a section 179 election: it is a roof, heating, ventilation or air-conditioning property, a fire protection and alarm system or a security system added to a commercial building after the building was first placed in service",
    ),
  usedAcquisition: z
    .enum(["qualifying", "not_qualifying"])
    .optional()
    .describe(
      "Only for used property (someone else used it first): qualifying when they bought it from an unrelated seller, with a cost basis, and had not used it before; not_qualifying when it came from a related person (spouse, parent, grandparent, child, grandchild, or a company they control more than 50%), by gift or inheritance, in a trade where the basis carries over, or they used it before. Leave it out for property whose first use began with them",
    ),
  acquiredAfterJanuary19: z
    .boolean()
    .optional()
    .describe(
      "For an asset placed in service after January 19, 2025: was it acquired after that date?",
    ),
  electedOutOfSpecialAllowance: z
    .boolean()
    .optional()
    .describe("They elected not to take the special depreciation allowance for this class"),
  elected40PercentAllowance: z
    .boolean()
    .optional()
    .describe(
      "They elected 40% instead of 100% for property acquired after January 19, 2025; the election covers all such property placed in service in 2025",
    ),
  longProductionPeriodOrAircraft: z
    .boolean()
    .optional()
    .describe(
      "Only when it applies: property with a long production period (a recovery period of 10 years or more or transportation property, produced over more than a year at a cost over $1,000,000) or a noncommercial aircraft bought with a deposit before it was built",
    ),
  qualifiedProductionPropertyBasis: amount
    .optional()
    .describe(
      "Only for a factory or other nonresidential building used in manufacturing, production or refining, built starting after January 19, 2025 and placed in service after July 4, 2025: the part of its basis they designate as qualified production property",
    ),
  sameYearExit: z
    .enum(["disposed", "converted_to_personal_use"])
    .optional()
    .describe(
      "Only when the asset left the business in 2025, the year it was placed in service: disposed when sold or otherwise disposed of, converted_to_personal_use when they began to use it only personally",
    ),
  ads: z
    .enum(["required", "elected"])
    .optional()
    .describe(
      "Depreciated under ADS (Form 4562 line 20, or line 27 for listed property used 50% or less), because a rule requires it or by election",
    ),
  adsRecoveryPeriod: z
    .union([z.number().positive(), z.literal("no_class_life")])
    .optional()
    .describe(
      "The ADS recovery period in years (Pub. 946 Appendix B, the ADS column), or no_class_life for property with no class life",
    ),
  section263aInterest: amount
    .optional()
    .describe(
      "Form 4562 line 23a: the part of the basis that is interest capitalized under section 263A(f)",
    ),
  section263aOther: amount
    .optional()
    .describe(
      "Form 4562 line 23b: the part of the basis that is other costs capitalized under section 263A",
    ),
  listedProperty: z
    .boolean()
    .optional()
    .describe("Listed property, such as a car (Form 4562 Part V)"),
  listedPropertyType: z
    .enum(["passenger_automobile", "truck_or_van", "heavy_suv", "other_vehicle", "other"])
    .optional()
    .describe(
      "Part V: which kind of listed property it is (a passenger automobile of 6,000 pounds or less, a truck or van, an SUV over 6,000 pounds, another vehicle, or other listed property)",
    ),
  investmentUsePercent: amount
    .max(100)
    .optional()
    .describe(
      "Part V: the investment use in percent, the part of the business or investment use that is not qualified business use",
    ),
  vehicleUse: z
    .object({
      businessMiles: amount.describe("Line 30: business and investment miles, without commuting"),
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
    .describe("Part V Section B (lines 30–36): one vehicle's use during 2025"),
  providedToEmployees: z.boolean().optional().describe("The vehicle is provided to employees"),
  priorSpecialAllowance: amount
    .optional()
    .describe(
      "Listed property placed in service before 2025: the special allowance taken in its first year",
    ),
  priorDepreciation: amount
    .optional()
    .describe(
      "Listed property placed in service before 2025: the depreciation taken before 2025, apart from section 179 and the special allowance",
    ),
  qualifiedUseOver50InEarlierYear: z
    .boolean()
    .optional()
    .describe(
      "Listed property placed in service before 2025 and used 50% or less in 2025: it was used more than 50% in an earlier year",
    ),
  californiaBasis: amount
    .optional()
    .describe("California basis, only when it differs from federal"),
  californiaSection179Elected: amount
    .optional()
    .describe("California section 179 election (limit $25,000), only when they make one"),
};

const amortizedCost: { [K in keyof AmortizedCost]-?: z.ZodType<AmortizedCost[K]> } = {
  description: z.string().describe("What the costs are, e.g. 'Startup costs'"),
  beginsOn: z.iso.date().describe("The date the amortization begins in 2025, YYYY-MM-DD"),
  amount: amount.describe("The amortizable amount"),
  codeSection: z.string().describe("The Code section, e.g. '195'"),
  periodMonths: z.number().int().positive().describe("The amortization period in months"),
  californiaAmount: amount.optional().describe("California amount, only when it differs"),
  californiaPeriodMonths: z
    .union([z.number().int().positive(), z.literal("deducted")])
    .optional()
    .describe(
      "California amortization period in months, when it differs. Always ask it for research costs (section 174 or 174A): California follows the old section 174, so 60 months or more, or 'deducted' when California deducts the whole cost in 2025",
    ),
};

const depreciation: { [K in keyof ActivityDepreciation]-?: z.ZodType<ActivityDepreciation[K]> } = {
  assets: z.array(z.object(asset)).optional().describe("Assets placed in service in 2025"),
  priorYearMacrs: amount
    .optional()
    .describe("Depreciation for 2025 on assets placed in service before 2025 (Form 4562 line 17)"),
  section179Carryover: amount
    .optional()
    .describe("Section 179 deduction carried over from 2024 (2024 Form 4562 line 13)"),
  section179BusinessIncome: z
    .number()
    .optional()
    .describe(
      "Form 4562 line 11: the taxable income from every trade or business the taxpayer (and, filing jointly, the spouse) actively conducted, figured without the section 179 deduction, the deduction for half of self-employment tax or a net operating loss, plus wages",
    ),
  spouseSection179Cost: amount
    .optional()
    .describe(
      "Married filing separately: the cost of the spouse's section 179 property placed in service in 2025 (line 2)",
    ),
  section179LimitSharePercent: amount
    .max(100)
    .optional()
    .describe(
      "Married filing separately: this spouse's elected share of the line 5 limit, in percent; 50 when absent",
    ),
  lessorSection179Exception: z
    .boolean()
    .optional()
    .describe(
      "Only for a rental that is a trade or business and elects section 179: they made the property themselves, or each lease (renewals included) is shorter than half the property's class life and, in the first 12 months, their business deductions for the property (not rent or reimbursed amounts) were more than 15% of its rental income",
    ),
  section179Allocation: amount
    .optional()
    .describe(
      "Only when two or more businesses or rentals have a section 179 deduction and a limit cuts it: the part of the return's total section 179 deduction (the Summary Form 4562 line 12) they allocate to this one",
    ),
  section168f1Depreciation: amount
    .optional()
    .describe(
      "Form 4562 line 15: depreciation of property under a section 168(f)(1) election (a method not based on years)",
    ),
  otherDepreciation: amount
    .optional()
    .describe(
      "Form 4562 line 16: other depreciation (ACRS, property placed in service before 1981, income forecast, intangibles)",
    ),
  generalAssetAccountElection: z
    .boolean()
    .optional()
    .describe("Form 4562 line 18: the election to group 2025 assets into general asset accounts"),
  listedPropertyEvidence: z
    .boolean()
    .optional()
    .describe(
      "Form 4562 line 24a: evidence supports the business or investment use claimed for listed property",
    ),
  listedPropertyEvidenceWritten: z
    .boolean()
    .optional()
    .describe("Form 4562 line 24b: the evidence is written"),
  aircraft: z
    .object({
      own: z.boolean().optional(),
      lease: z.boolean().optional(),
      charter: z.boolean().optional(),
    })
    .optional()
    .describe(
      "Form 4562 line 24c: the aircraft owned, leased or chartered during the year, each box checked when true",
    ),
  employerVehicleAnswers: z
    .object({
      writtenPolicyNoPersonalUse: z
        .boolean()
        .describe("Line 37: a written policy that prohibits all personal use, commuting included"),
      writtenPolicyCommutingOnly: z
        .boolean()
        .describe("Line 38: a written policy that prohibits personal use except commuting"),
      allUseTreatedAsPersonal: z
        .boolean()
        .describe("Line 39: all use of the vehicles by employees is treated as personal use"),
      moreThanFiveVehiclesWithRecords: z
        .boolean()
        .describe("Line 40: more than five vehicles, with the use information obtained and kept"),
      qualifiedDemonstrationUse: z
        .boolean()
        .describe("Line 41: qualified automobile demonstration use"),
    })
    .optional()
    .describe("Form 4562 lines 37–41, for an activity that provides vehicles to its employees"),
  amortizedCosts: z
    .array(z.object(amortizedCost))
    .optional()
    .describe("Costs whose amortization begins in 2025"),
  priorYearAmortization: amount
    .optional()
    .describe("Amortization for 2025 of costs that began before 2025 (Form 4562 line 43)"),
  priorYearResearchAmortization: amount
    .optional()
    .describe(
      "The part of the amortization of costs that began before 2025 that is research or experimental expenditures (sections 174, 174A or 59(e))",
    ),
  section168k9Business: z
    .boolean()
    .optional()
    .describe(
      "Only when it applies: the business is a regulated public utility, or it has floor plan financing interest (for example a car dealer) counted in its business interest limit",
    ),
  californiaPriorYearDepreciation: amount
    .optional()
    .describe(
      "California depreciation on assets placed in service before 2025, only when it differs",
    ),
  californiaPriorYearAmortization: amount
    .optional()
    .describe("California amortization of costs that began before 2025, only when it differs"),
};

export const depreciationSchema = z
  .object(depreciation)
  .optional()
  .describe(
    "Form 4562: assets placed in service in 2025, older depreciation and amortization. Leave the line 13 or line 18 expense out when you pass this.",
  );
