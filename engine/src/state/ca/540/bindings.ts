/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

/*
 * Form 540: one entry per field, in the order of the paper form. Each line's
 * method lives in the file for its section of the form.
 */

import { defineForm } from "../../../defineForm.js";
import { SSN } from "../../../values.js";
import { contribution, line110TotalContributions } from "./contributions.js";
import {
  line40ChildDependentCareCredit,
  line43CreditAmount,
  line43CreditCode,
  line43CreditName,
  line44CreditAmount,
  line44CreditCode,
  line44CreditName,
  line45SchedulePCredits,
  line47TotalCredits,
  line48TaxAfterCredits,
} from "./credits.js";
import {
  line116AccountNumber,
  line116Checking,
  line116DirectDepositAmount,
  line116RoutingNumber,
  line116Savings,
  line117AccountNumber,
  line117Checking,
  line117DirectDepositAmount,
  line117RoutingNumber,
  line117Savings,
} from "./directDeposit.js";
import {
  formatDependentId,
  line10DependentExemptionAmount,
  line10DependentExemptionCount,
  line10DependentFirstName,
  line10DependentLastName,
  line10DependentRelationship,
  line10DependentSsn,
  line11TotalExemptionAmount,
  line7PersonalExemptionAmount,
  line7PersonalExemptionCount,
  line8BlindExemptionAmount,
  line8BlindExemptionCount,
  line9SeniorExemptionAmount,
  line9SeniorExemptionCount,
} from "./exemptions.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import {
  headerApartment,
  headerCity,
  headerCountyAtFiling,
  headerDateOfBirth,
  headerFilingStatus,
  headerFirstName,
  headerHomeAddress,
  headerLastName,
  headerMailingSameAsResidence,
  headerMiddleInitial,
  headerSpouseDateOfBirth,
  headerSpouseFirstName,
  headerSpouseLastName,
  headerSpouseMiddleInitial,
  headerSpouseSsn,
  headerSsn,
  headerState,
  headerStatusDiffersFromFederal,
  headerZip,
  line3MfsSpouseRdpName,
  line5SpouseRdpYearOfDeath,
  page2TaxpayerName,
  page2TaxpayerSsn,
} from "./header.js";
import {
  headerAdditionalInformation,
  headerFiscalYearEndMonth,
  headerForeignCountryName,
  headerForeignPostalCode,
  headerForeignProvinceStateCounty,
  headerIsAmendedReturn,
  headerPrincipalBusinessActivityCode,
  headerPriorName,
  headerPrivateMailbox,
  headerResidenceApartment,
  headerResidenceCity,
  headerResidenceState,
  headerResidenceStreetAddress,
  headerResidenceZip,
  headerSpousePriorName,
  headerSpouseSuffix,
  headerSuffix,
  line5QualifyingChildName,
  line6ClaimedAsDependent,
} from "./headerAnswers.js";
import {
  line61AlternativeMinimumTax,
  line62BehavioralHealthServicesTax,
  line63OtherTaxesCreditRecapture,
  line64TotalTax,
} from "./otherTaxes.js";
import {
  line71CaIncomeTaxWithheld,
  line72CaEstimatedTaxPayments,
  line73Withholding592B593,
  line74MotionPictureProductionCredit,
  line75Eitc,
  line76YoungChildTaxCredit,
  line77FosterYouthTaxCredit,
  line78TotalPayments,
} from "./payments.js";
import { withForm540RdpGaps } from "./rdpFiling.js";
import {
  line100TaxDue,
  line111AmountYouOwe,
  line112InterestAndPenalties,
  line113Ftb5805Attached,
  line113Ftb5805FAttached,
  line113UnderpaymentEstimatedTax,
  line114TotalAmountDue,
  line115RefundOrNoAmountDue,
  line91NoUseTaxOwed,
  line91UseTax,
  line92FullYearHealthCoverage,
  line92IsrPenalty,
  line93PaymentsBalance,
  line94UseTaxBalance,
  line95PaymentsAfterIsrPenalty,
  line96IsrPenaltyBalance,
  line97OverpaidTax,
  line98AppliedTo2026EstimatedTax,
  line99OverpaidTaxAvailable,
} from "./refundOrAmountDue.js";
import { line46RentersCredit } from "./rentersCredit.js";
import {
  signingDateSigned,
  signingDesigneeAuthorized,
  signingDesigneeName,
  signingDesigneePhone,
  signingHealthCoverageInformation,
  signingOrganDonorSpouse,
  signingOrganDonorTaxpayer,
  signingPreparerFirmAddress,
  signingPreparerFirmEin,
  signingPreparerFirmName,
  signingPreparerName,
  signingPreparerPhone,
  signingPreparerPtin,
  signingTaxpayerEmail,
  signingTaxpayerPhone,
  signingVoterInformation,
} from "./signing.js";
import {
  line31TaxAmount,
  line31TaxFromFtb3800,
  line31TaxFromFtb3803,
  line31TaxFromRateSchedule,
  line31TaxFromTaxTable,
  line32ExemptionCredits,
  line33TaxAfterExemptionCredits,
  line34TaxAmount,
  line34TaxFromFtb5870A,
  line34TaxFromScheduleG1,
  line35TotalTaxAfterCredits,
} from "./tax.js";
import {
  line12StateWages,
  line13FederalAgi,
  line14CaAdjustmentsSubtractions,
  line15CaAgiBeforeAdditions,
  line16CaAdjustmentsAdditions,
  line17CaAgi,
  line18Deductions,
  line19TaxableIncome,
} from "./taxableIncome.js";
import type { Form540 } from "./types.js";

export function register(): void {
  defineForm<Form540, Form540FilingInfo>("form-540", {
    // An RDP filing: the lines Schedule RDP cannot settle are named gaps (rdpFiling.ts).
    bindings: withForm540RdpGaps({
      // Header: the AMENDED and fiscal year boxes (headerAnswers.ts).
      "header.is_amended_return": headerIsAmendedReturn,
      "header.fiscal_year_end_month": headerFiscalYearEndMonth,

      // Header: names, SSNs and address (header.ts; suffixes, PBA code, PMB and foreign address in headerAnswers.ts).
      "header.first_name": headerFirstName,
      "header.middle_initial": headerMiddleInitial,
      "header.last_name": headerLastName,
      "header.suffix": headerSuffix,
      "header.ssn": headerSsn,
      "header.spouse_first_name": headerSpouseFirstName,
      "header.spouse_middle_initial": headerSpouseMiddleInitial,
      "header.spouse_last_name": headerSpouseLastName,
      "header.spouse_suffix": headerSpouseSuffix,
      "header.spouse_ssn": headerSpouseSsn,
      "header.additional_information": headerAdditionalInformation,
      "header.principal_business_activity_code": headerPrincipalBusinessActivityCode,
      "header.home_address": headerHomeAddress,
      "header.apartment": headerApartment,
      "header.private_mailbox": headerPrivateMailbox,
      "header.city": headerCity,
      "header.state": headerState,
      "header.zip": headerZip,
      "header.foreign_country_name": headerForeignCountryName,
      "header.foreign_province_state_county": headerForeignProvinceStateCounty,
      "header.foreign_postal_code": headerForeignPostalCode,

      // Date of birth, prior name and principal residence (header.ts, headerAnswers.ts).
      "header.date_of_birth": headerDateOfBirth,
      "header.spouse_date_of_birth": headerSpouseDateOfBirth,
      "header.prior_name": headerPriorName,
      "header.spouse_prior_name": headerSpousePriorName,
      "header.county_at_filing": headerCountyAtFiling,
      "header.mailing_same_as_residence": headerMailingSameAsResidence,
      "header.residence_street_address": headerResidenceStreetAddress,
      "header.residence_apartment": headerResidenceApartment,
      "header.residence_city": headerResidenceCity,
      "header.residence_state": headerResidenceState,
      "header.residence_zip": headerResidenceZip,

      // Filing status, lines 1 to 5, and line 6 (header.ts, headerAnswers.ts).
      "header.ca_filing_status_differs_from_federal": headerStatusDiffersFromFederal,
      "header.filing_status": headerFilingStatus,
      "header.spouse_rdp_year_of_death": line5SpouseRdpYearOfDeath,
      "header.qualifying_surviving_spouse_instructions_ref": line5QualifyingChildName,
      "header.mfs_spouse_rdp_name_and_ssn": line3MfsSpouseRdpName,
      "header.claimed_as_dependent": line6ClaimedAsDependent,

      // Exemptions, lines 7 to 9 (exemptions.ts).
      "line.7_personal_exemption_count": line7PersonalExemptionCount,
      "line.7_personal_exemption_amount": line7PersonalExemptionAmount,
      "line.8_blind_exemption_count": line8BlindExemptionCount,
      "line.8_blind_exemption_amount": line8BlindExemptionAmount,
      "line.9_senior_exemption_count": line9SeniorExemptionCount,
      "line.9_senior_exemption_amount": line9SeniorExemptionAmount,

      // Page 2 header (header.ts).
      "page2.taxpayer_name": page2TaxpayerName,
      "page2.taxpayer_ssn": page2TaxpayerSsn,

      // Exemptions, line 10's Dependents table and lines 10 to 11 (exemptions.ts).
      "dependents.dep1_first_name": line10DependentFirstName(1),
      "dependents.dep2_first_name": line10DependentFirstName(2),
      "dependents.dep3_first_name": line10DependentFirstName(3),
      "dependents.dep1_last_name": line10DependentLastName(1),
      "dependents.dep2_last_name": line10DependentLastName(2),
      "dependents.dep3_last_name": line10DependentLastName(3),
      "dependents.dep1_ssn": line10DependentSsn(1),
      "dependents.dep2_ssn": line10DependentSsn(2),
      "dependents.dep3_ssn": line10DependentSsn(3),
      "dependents.dep1_relationship": line10DependentRelationship(1),
      "dependents.dep2_relationship": line10DependentRelationship(2),
      "dependents.dep3_relationship": line10DependentRelationship(3),
      "line.10_dependent_exemption_count": line10DependentExemptionCount,
      "line.10_dependent_exemption_amount": line10DependentExemptionAmount,
      "line.11_total_exemption_amount": line11TotalExemptionAmount,

      // Taxable income, lines 12 to 19 (taxableIncome.ts).
      "line.12_state_wages": line12StateWages,
      "line.13_federal_agi": line13FederalAgi,
      "line.14_ca_adjustments_subtractions": line14CaAdjustmentsSubtractions,
      "line.15_ca_agi_before_additions": line15CaAgiBeforeAdditions,
      "line.16_ca_adjustments_additions": line16CaAdjustmentsAdditions,
      "line.17_ca_agi": line17CaAgi,
      "line.18_deductions": line18Deductions,
      "line.19_taxable_income": line19TaxableIncome,

      // Tax, lines 31 to 35 (tax.ts).
      "line.31_tax_from_tax_table": line31TaxFromTaxTable,
      "line.31_tax_from_rate_schedule": line31TaxFromRateSchedule,
      "line.31_tax_from_ftb_3800": line31TaxFromFtb3800,
      "line.31_tax_from_ftb_3803": line31TaxFromFtb3803,
      "line.31_tax_amount": line31TaxAmount,
      "line.32_exemption_credits": line32ExemptionCredits,
      "line.33_tax_after_exemption_credits": line33TaxAfterExemptionCredits,
      "line.34_tax_from_schedule_g1": line34TaxFromScheduleG1,
      "line.34_tax_from_ftb_5870a": line34TaxFromFtb5870A,
      "line.34_tax_amount": line34TaxAmount,
      "line.35_total_tax_after_credits": line35TotalTaxAfterCredits,

      // Special credits. MANUAL EDIT: lines 40, 43, 44, 47 and 48 (FTB 3506, FTB 3510, Schedule S) are in credits.ts.
      "line.40_child_dependent_care_credit": line40ChildDependentCareCredit,
      "line.43_credit_name": line43CreditName,
      "line.43_credit_code": line43CreditCode,
      "line.43_credit_amount": line43CreditAmount,
      "line.44_credit_name": line44CreditName,
      "line.44_credit_code": line44CreditCode,
      "line.44_credit_amount": line44CreditAmount,
      "line.45_schedule_p_credits": line45SchedulePCredits,
      // Line 46, the renter's credit (rentersCredit.ts).
      "line.46_renters_credit": line46RentersCredit,
      "line.47_total_credits": line47TotalCredits,
      "line.48_tax_after_credits": line48TaxAfterCredits,

      // Other taxes, lines 61 to 64 (otherTaxes.ts).
      "line.61_alternative_minimum_tax": line61AlternativeMinimumTax,
      "line.62_behavioral_health_services_tax": line62BehavioralHealthServicesTax,
      "line.63_other_taxes_credit_recapture": line63OtherTaxesCreditRecapture,
      "line.64_total_tax": line64TotalTax,

      // Payments, lines 71 to 78 (payments.ts).
      "line.71_ca_income_tax_withheld": line71CaIncomeTaxWithheld,
      "line.72_ca_estimated_tax_payments": line72CaEstimatedTaxPayments,
      "line.73_withholding_592b_593": line73Withholding592B593,
      "line.74_motion_picture_production_credit": line74MotionPictureProductionCredit,
      "line.75_eitc": line75Eitc,
      "line.76_young_child_tax_credit": line76YoungChildTaxCredit,
      "line.77_foster_youth_tax_credit": line77FosterYouthTaxCredit,
      "line.78_total_payments": line78TotalPayments,

      // Use tax, overpaid tax or tax due, amount you owe, refund: lines 91 to 115 (refundOrAmountDue.ts).
      "line.91_use_tax": line91UseTax,
      "line.91_no_use_tax_owed": line91NoUseTaxOwed,
      "line.92_full_year_health_coverage": line92FullYearHealthCoverage,
      "line.92_isr_penalty": line92IsrPenalty,
      "line.93_payments_balance": line93PaymentsBalance,
      "line.94_use_tax_balance": line94UseTaxBalance,
      "line.95_payments_after_isr_penalty": line95PaymentsAfterIsrPenalty,
      "line.96_isr_penalty_balance": line96IsrPenaltyBalance,
      "line.97_overpaid_tax": line97OverpaidTax,
      "line.98_applied_to_2026_estimated_tax": line98AppliedTo2026EstimatedTax,
      "line.99_overpaid_tax_available": line99OverpaidTaxAvailable,
      "line.100_tax_due": line100TaxDue,

      // Contributions, codes 400 to 449 and line 110 (contributions.ts).
      "line.contrib_400_ca_seniors_special_fund": contribution(400),
      "line.contrib_401_alzheimers_fund": contribution(401),
      "line.contrib_403_rare_endangered_species_fund": contribution(403),
      "line.contrib_405_breast_cancer_research_fund": contribution(405),
      "line.contrib_406_firefighters_memorial_fund": contribution(406),
      "line.contrib_407_emergency_food_for_families_fund": contribution(407),
      "line.contrib_408_peace_officer_memorial_fund": contribution(408),
      "line.contrib_413_ca_cancer_research_fund": contribution(413),
      "line.contrib_422_school_supplies_homeless_children_fund": contribution(422),
      "line.contrib_423_state_parks_protection_fund": contribution(423),
      "line.contrib_424_protect_our_coast_and_oceans_fund": contribution(424),
      "line.contrib_431_prevention_animal_homelessness_fund": contribution(431),
      "line.contrib_438_senior_citizen_advocacy_fund": contribution(438),
      "line.contrib_439_native_ca_wildlife_rehabilitation_fund": contribution(439),
      "line.contrib_445_mental_health_crisis_prevention_fund": contribution(445),
      "line.contrib_447_ca_als_research_network_fund": contribution(447),
      "line.contrib_448_ca_pediatric_cancer_research_fund": contribution(448),
      "line.contrib_449_parkinsons_disease_research_fund": contribution(449),
      "line.110_total_contributions": line110TotalContributions,

      // Amount you owe, interest and penalties, refund: lines 111 to 115 (refundOrAmountDue.ts).
      "line.111_amount_you_owe": line111AmountYouOwe,
      "line.112_interest_and_late_penalties": line112InterestAndPenalties,
      "line.112_ftb_5805_attached": line113Ftb5805Attached,
      "line.112_ftb_5805f_attached": line113Ftb5805FAttached,
      "line.113_underpayment_estimated_tax": line113UnderpaymentEstimatedTax,
      "line.114_total_amount_due": line114TotalAmountDue,
      "line.115_refund_or_no_amount_due": line115RefundOrNoAmountDue,

      // Direct deposit, lines 116 and 117 (directDeposit.ts).
      "line.116_account_type_checking": line116Checking,
      "line.116_account_type_savings": line116Savings,
      "line.116_routing_number": line116RoutingNumber,
      "line.116_account_number": line116AccountNumber,
      "line.116_direct_deposit_amount": line116DirectDepositAmount,
      "line.117_secondary_account_type_checking": line117Checking,
      "line.117_secondary_account_type_savings": line117Savings,
      "line.117_secondary_routing_number": line117RoutingNumber,
      "line.117_secondary_account_number": line117AccountNumber,
      "line.117_secondary_direct_deposit_amount": line117DirectDepositAmount,

      // Voter, health care and organ donor choices; signing; preparer; designee (signing.ts).
      "signing.voter_registration_info_request": signingVoterInformation,
      "signing.wants_health_care_coverage_info": signingHealthCoverageInformation,
      "signing.organ_donor_primary_taxpayer": signingOrganDonorTaxpayer,
      "signing.organ_donor_spouse_rdp": signingOrganDonorSpouse,
      "signing.date_signed": signingDateSigned,
      "signing.taxpayer_email": signingTaxpayerEmail,
      "signing.taxpayer_phone": signingTaxpayerPhone,
      "signing.preparer_name": signingPreparerName,
      "signing.preparer_phone": signingPreparerPhone,
      "signing.preparer_firm_name": signingPreparerFirmName,
      "signing.preparer_ptin": signingPreparerPtin,
      "signing.preparer_firm_address": signingPreparerFirmAddress,
      "signing.preparer_firm_ein": signingPreparerFirmEin,
      "signing.third_party_designee_authorized": signingDesigneeAuthorized,
      "signing.third_party_designee_name": signingDesigneeName,
      "signing.third_party_designee_phone": signingDesigneePhone,
    }),

    /*
     * MANUAL EDIT: FTB prints the page-2 SSN dashed (maxLength 11). The cast
     * is needed: the typed binding declares this slot as `string`.
     */
    formatters: {
      "page2.taxpayer_ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
      "dependents.dep1_ssn": formatDependentId,
      "dependents.dep2_ssn": formatDependentId,
      "dependents.dep3_ssn": formatDependentId,
    },

    // Every field has a rule; a case the engine cannot figure is a gap inside its binding.
    unsupported: {},
  });
}
