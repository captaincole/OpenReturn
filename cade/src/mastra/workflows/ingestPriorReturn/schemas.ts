/*
 * Strict Zod schemas for vision triage and per-form-group extraction of a
 * prior-year (2024) tax return.
 *
 * Anthropic constrained-decoding grammar limits:
 *   - max 24 optional parameters, max 16 union/nullable parameters per schema.
 * To stay well under both limits (0 optional params, <= 6 unions per schema):
 *   - Numeric form lines use compact `{ line, amount }[]` arrays (emit only non-blank lines).
 *   - Text fields use plain `z.string()` (`""` means blank or redacted).
 *   - Tri-state flags use `z.enum(["yes", "no", "unknown"])`.
 *   - Enums include `"unknown"` instead of `.nullable()`.
 */

import { z } from "zod";

export const triBoolSchema = z.enum(["yes", "no", "unknown"]);
export type TriBool = z.infer<typeof triBoolSchema>;

export const FORM_CODES = [
  "form_1040",
  "form_1040x",
  "schedule_1",
  "schedule_2",
  "schedule_3",
  "schedule_a",
  "schedule_b",
  "schedule_c",
  "schedule_d",
  "schedule_e",
  "form_4562",
  "form_4952",
  "form_6251",
  "form_7203",
  "form_8582",
  "form_8606",
  "form_8801",
  "form_8829",
  "form_8995",
  "form_1116",
  "form_172",
  "form_2441",
  "schedule_h",
  "form_540",
  "schedule_ca",
  "schedule_d_ca",
  "schedule_p_ca",
  "ftb_3510",
  "ftb_3526",
  "ftb_3801",
  "ftb_3805v",
  "ftb_3885a",
  "carryover_worksheet",
  "basis_worksheet",
  "supporting_statement",
  "boilerplate",
  "other",
] as const;

export type FormCode = (typeof FORM_CODES)[number];

export const triageBatchSchema = z.object({
  pages: z.array(
    z.object({
      page: z.number().int(),
      formCode: z.enum(FORM_CODES),
      taxYear: z.number().int().nullable(),
      jurisdiction: z.enum(["federal", "CA", "other", "unknown"]),
      title: z.string(),
    }),
  ),
});

export type TriagedPage = z.infer<typeof triageBatchSchema>["pages"][number];

const lineEntry = <const Keys extends readonly [string, ...string[]]>(keys: Keys) =>
  z.array(z.object({ line: z.enum(keys), amount: z.number() }));

const filingStatusSchema = z.enum([
  "single",
  "married_filing_jointly",
  "married_filing_separately",
  "head_of_household",
  "qualifying_surviving_spouse",
  "unknown",
]);

const personSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  ssn: z.string(),
  occupation: z.string(),
  bornBeforeThreshold: triBoolSchema,
  blind: triBoolSchema,
});

const addressSchema = z.object({
  street: z.string(),
  apt: z.string(),
  city: z.string(),
  state: z.string(),
  zip: z.string(),
});

const dependentSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  ssn: z.string(),
  relationship: z.string(),
  childTaxCredit: triBoolSchema,
  creditForOtherDependents: triBoolSchema,
});

export const FORM_1040_LINE_KEYS = [
  "line1z",
  "line2a",
  "line2b",
  "line3a",
  "line3b",
  "line4b",
  "line5b",
  "line6b",
  "line7",
  "line8",
  "line9",
  "line10",
  "line11",
  "line12",
  "line13",
  "line15",
  "line16",
  "line19",
  "line20",
  "line22",
  "line23",
  "line24",
  "line25d",
  "line26",
  "line27",
  "line28",
  "line29",
  "line31",
  "line34",
  "line36",
  "line37",
] as const;

export const SCHEDULE_2_LINE_KEYS = [
  "line2",
  "line4",
  "line5",
  "line6",
  "line8",
  "line9",
  "line10",
  "line11",
  "line12",
  "line13",
  "line14",
  "line15",
  "line16",
  "line17a",
  "line17b",
  "line17c",
  "line17d",
  "line17e",
  "line17f",
  "line17g",
  "line17h",
  "line17i",
  "line17j",
  "line17k",
  "line17l",
  "line17z",
  "line19",
  "line21",
] as const;

export const SCHEDULE_3_LINE_KEYS = [
  "line1",
  "line8",
  "line9",
  "line10",
  "line11",
  "line12",
  "line13d",
  "line15",
] as const;

export const SCHEDULE_1_LINE_KEYS = [
  "line1",
  "line2a",
  "line3",
  "line4",
  "line5",
  "line6",
  "line7",
  "line8z",
  "line10",
  "line13",
  "line15",
  "line16",
  "line17",
  "line20",
  "line21",
  "line26",
] as const;

export const federalSchedule1ExtractSchema = z.object({
  schedule1Lines: lineEntry(SCHEDULE_1_LINE_KEYS),
});

export const federalCoreExtractSchema = z.object({
  returnYear: z.number().int(),
  filingStatus: filingStatusSchema,
  taxpayer: personSchema,
  spouse: personSchema,
  address: addressSchema,
  dependents: z.array(dependentSchema),
  spouseItemizesSeparate: triBoolSchema,
  digitalAssets: triBoolSchema,
  itemized: triBoolSchema,
  filedForm2555: triBoolSchema,
  preparerName: z.string(),
  form1040Lines: lineEntry(FORM_1040_LINE_KEYS),
  schedule2Lines: lineEntry(SCHEDULE_2_LINE_KEYS),
  schedule3Lines: lineEntry(SCHEDULE_3_LINE_KEYS),
});

export const SCHEDULE_A_LINE_KEYS = [
  "line1",
  "line4",
  "line5a",
  "line5b",
  "line5c",
  "line5d",
  "line5e",
  "line8a",
  "line9",
  "line11",
  "line12",
  "line13",
  "line14",
  "line17",
] as const;

export const federalItemizedExtractSchema = z.object({
  hasScheduleA: z.boolean(),
  electedGeneralSalesTax: triBoolSchema,
  scheduleALines: lineEntry(SCHEDULE_A_LINE_KEYS),
  form4952Line7: z.number().nullable(),
  charitableCarryoverTotal: z.number().nullable(),
  charitableCarryoverFromForm8283: triBoolSchema,
});

export const SCHEDULE_D_LINE_KEYS = [
  "line6",
  "line7",
  "line14",
  "line15",
  "line16",
  "line18",
  "line19",
  "line21",
] as const;

export const federalCapitalGainsExtractSchema = z.object({
  hasScheduleD: z.boolean(),
  scheduleDLines: lineEntry(SCHEDULE_D_LINE_KEYS),
  printedShortTermCarryover: z.number().nullable(),
  printedLongTermCarryover: z.number().nullable(),
});

export const FORM_6251_LINE_KEYS = [
  "line1",
  "line2a",
  "line2b",
  "line2c",
  "line2d",
  "line2e",
  "line2g",
  "line2h",
  "line8",
  "line10",
  "line11",
] as const;

export const federalAmtCarryoversExtractSchema = z.object({
  hasForm6251: z.boolean(),
  form6251Lines: lineEntry(FORM_6251_LINE_KEYS),
  form8801Line26: z.number().nullable(),
  form8606: z.array(z.object({ owner: z.enum(["taxpayer", "spouse"]), line14: z.number() })),
  form8995Kind: z.enum(["8995", "8995-A", "none"]),
  qbiLossCarryforward: z.number().nullable(),
  reitPtpLossCarryforward: z.number().nullable(),
  foreignTaxPassiveCarryover: z.number().nullable(),
  foreignTaxGeneralCarryover: z.number().nullable(),
  nolCarryovers: z.array(
    z.object({
      yearOfLoss: z.number().int(),
      carryoverTo2025: z.number(),
      excessBusinessLossQbi: z.number().nullable(),
    }),
  ),
});

export const federalEntitiesExtractSchema = z.object({
  k1s: z.array(
    z.object({
      entityName: z.string(),
      ein: z.string(),
      entityType: z.enum(["1065", "1120-S", "1041", "unknown"]),
      finalInPriorYear: triBoolSchema,
      endingBasis: z.number().nullable(),
      suspendedBasisLoss: z.number().nullable(),
      suspendedAtRiskLoss: z.number().nullable(),
      suspendedPassiveLoss: z.number().nullable(),
    }),
  ),
  rentals: z.array(
    z.object({
      description: z.string(),
      address: z.string(),
      propertyType: z.string(),
      ubia: z.number().nullable(),
      suspendedPassiveLoss: z.number().nullable(),
      priorYearDepreciation: z.number().nullable(),
    }),
  ),
  businesses: z.array(
    z.object({
      name: z.string(),
      principalBusiness: z.string(),
      businessCode: z.string(),
      ein: z.string(),
      homeOfficeOperatingCarryover: z.number().nullable(),
      homeOfficeDepreciationCarryover: z.number().nullable(),
      priorYearDepreciation: z.number().nullable(),
    }),
  ),
  interestPayers: z.array(z.string()),
  dividendPayers: z.array(z.string()),
  childcareProviders: z.array(z.string()),
  hasHouseholdEmployee: triBoolSchema,
  hasForeignAccounts: triBoolSchema,
});

export const FORM_540_LINE_KEYS = [
  "line17",
  "line19",
  "line31",
  "line34",
  "line48",
  "line61",
  "line62",
  "line63",
  "line63Section453AInterest",
  "line64",
  "line71",
  "line73",
  "line97",
  "line98",
  "line100",
] as const;

export const californiaCoreExtractSchema = z.object({
  returnYear: z.number().int(),
  returnForm: z.enum(["540", "540nr"]),
  filingStatus: filingStatusSchema,
  form540Lines: lineEntry(FORM_540_LINE_KEYS),
  caCapitalLossCarryover: z.number().nullable(),
  ftb3526Line7: z.number().nullable(),
  caAmt: z.number().nullable(),
  caAmtCreditCarryover: z.number().nullable(),
  ftb3805vCarryovers: z.array(
    z.object({
      yearOfLoss: z.number().int(),
      code: z.string(),
      type: z.enum(["GEN", "NB", "ESB", "DIS"]),
      initialLoss: z.number(),
      carryoverFrom2024: z.number(),
    }),
  ),
});
