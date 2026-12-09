/*
 * Form 540 2EZ: one entry per field, in the order of the paper form. Each
 * line's method lives in the file for its section of the form.
 */

import { defineForm } from "../../../defineForm.js";
import { CA_CONTRIBUTION_CODES } from "../../../facts/index.js";
import { SSN } from "../../../values.js";
import { formatDependentId } from "../540/exemptions.js";
import { gapsOnRdpFiling, RDP_ON_FORM_540_2EZ } from "../schedule-rdp/rdpFiling.js";
import * as credits from "./credits.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import * as header from "./header.js";
import * as answers from "./headerAnswerLines.js";
import * as income from "./income.js";
import * as refund from "./refund.js";
import * as signing from "./signing.js";
import type { Form540TwoEZ } from "./types.js";

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

/* The contribution field of each code, in the order of the form. */
const CONTRIBUTION_FIELDS = {
  400: "2.line.contrib_400_ca_seniors_special_fund",
  401: "2.line.contrib_401_alzheimers_fund",
  403: "2.line.contrib_403_rare_endangered_species_fund",
  405: "2.line.contrib_405_breast_cancer_research_fund",
  406: "2.line.contrib_406_firefighters_memorial_fund",
  407: "2.line.contrib_407_emergency_food_for_families_fund",
  408: "2.line.contrib_408_peace_officer_memorial_fund",
  413: "2.line.contrib_413_ca_cancer_research_fund",
  422: "2.line.contrib_422_school_supplies_homeless_children_fund",
  423: "2.line.contrib_423_state_parks_protection_fund",
  424: "2.line.contrib_424_protect_our_coast_and_oceans_fund",
  431: "2.line.contrib_431_prevention_animal_homelessness_fund",
  438: "2.line.contrib_438_senior_citizen_advocacy_fund",
  439: "2.line.contrib_439_native_ca_wildlife_rehabilitation_fund",
  445: "3.line.contrib_445_mental_health_crisis_prevention_fund",
  447: "3.line.contrib_447_ca_als_research_network_fund",
  448: "3.line.contrib_448_ca_pediatric_cancer_research_fund",
  449: "3.line.contrib_449_parkinsons_disease_research_fund",
} as const satisfies Record<(typeof CA_CONTRIBUTION_CODES)[number], keyof Form540TwoEZ>;

const contributions = Object.fromEntries(
  CA_CONTRIBUTION_CODES.map((code) => [CONTRIBUTION_FIELDS[code], refund.contribution(code)]),
);

export function register(): void {
  defineForm<Form540TwoEZ, Form540TwoEZFilingInfo>("form-540-2ez", {
    // An RDP filing is a named gap on every line (schedule-rdp/rdpFiling.ts).
    bindings: gapsOnRdpFiling(
      {
        /*
         * Side 1: names, address, residence, filing status, line 6 (header.ts; the
         * AMENDED box and the stated header answers in headerAnswerLines.ts).
         */
        "0.header.is_amended_return": answers.isAmendedReturn,
        "0.header.first_name": header.firstName,
        "0.header.middle_initial": header.middleInitial,
        "0.header.last_name": header.lastName,
        "0.header.suffix": answers.suffix,
        "0.header.ssn": header.taxpayerSsn,
        "0.header.spouse_first_name": header.spouseFirstName,
        "0.header.spouse_middle_initial": header.spouseMiddleInitial,
        "0.header.spouse_last_name": header.spouseLastName,
        "0.header.spouse_suffix": answers.spouseSuffix,
        "0.header.spouse_ssn": header.spouseSsn,
        "0.header.additional_information": answers.additionalInformation,
        "0.header.home_address": header.homeAddress,
        "0.header.apartment": header.apartment,
        "0.header.private_mailbox": answers.privateMailbox,
        "0.header.city": header.city,
        "0.header.state": header.state,
        "0.header.zip": header.zip,
        "0.header.foreign_country_name": answers.foreignCountryName,
        "0.header.foreign_province_state_county": answers.foreignProvinceStateCounty,
        "0.header.foreign_postal_code": answers.foreignPostalCode,
        "0.header.date_of_birth": header.dateOfBirth,
        "0.header.spouse_date_of_birth": header.spouseDateOfBirth,
        "0.header.prior_name": answers.priorName,
        "0.header.spouse_prior_name": answers.spousePriorName,
        "0.header.county_at_filing": header.countyAtFiling,
        "0.header.mailing_same_as_residence": header.mailingSameAsResidence,
        "0.header.residence_street_address": answers.residenceStreet,
        "0.header.residence_apartment": answers.residenceApartment,
        "0.header.residence_city": answers.residenceCity,
        "0.header.residence_state": answers.residenceState,
        "0.header.residence_zip": answers.residenceZip,
        "0.header.ca_filing_status_differs_from_federal": header.statusDiffersFromFederal,
        "0.header.filing_status": header.filingStatus,
        "0.header.spouse_rdp_year_of_death": header.spouseYearOfDeath,
        "0.header.qualifying_surviving_spouse_instructions_ref": answers.qssChildName,
        "0.header.claimed_as_dependent": header.line6ClaimedAsDependent,

        // Side 2: name, exemptions and the Dependents table (header.ts).
        "1.header.taxpayer_name": header.side2Name,
        "1.header.taxpayer_ssn": header.side2Ssn,
        "1.line.7_senior_exemption_count": header.line7SeniorCount,
        "1.line.8_dependent_exemption_count": header.line8DependentCount,
        "1.dependents.dep1_first_name": header.dependentFirstName(1),
        "1.dependents.dep2_first_name": header.dependentFirstName(2),
        "1.dependents.dep3_first_name": header.dependentFirstName(3),
        "1.dependents.dep1_last_name": header.dependentLastName(1),
        "1.dependents.dep2_last_name": header.dependentLastName(2),
        "1.dependents.dep3_last_name": header.dependentLastName(3),
        "1.dependents.dep1_ssn": header.dependentSsn(1),
        "1.dependents.dep2_ssn": header.dependentSsn(2),
        "1.dependents.dep3_ssn": header.dependentSsn(3),
        "1.dependents.dep1_relationship": header.dependentRelationship(1),
        "1.dependents.dep2_relationship": header.dependentRelationship(2),
        "1.dependents.dep3_relationship": header.dependentRelationship(3),

        // Taxable income and tax, lines 9 to 17 (income.ts).
        "1.line.9_total_wages": income.line9Wages,
        "1.line.10_total_interest_income": income.line10Interest,
        "1.line.11_total_dividend_income": income.line11Dividends,
        "1.line.12_total_pension_income": income.line12PensionTotal,
        "1.line.12_taxable_pension_amount": income.line12PensionTaxable,
        "1.line.13_capital_gains_distributions": income.line13CapitalGainDistributions,
        "1.line.16_total_income": income.line16TotalIncomeLine,
        "1.line.17_tax_from_2ez_table": income.line17TaxLine,

        // Credits, tax and payments, lines 18 to 25 (credits.ts).
        "1.line.18_senior_exemption_amount": credits.line18Senior,
        "1.line.19_renters_credit": credits.line19RentersCredit,
        "1.line.20_total_credits": credits.line20Credits,
        "1.line.21_tax_after_credits": credits.line21TaxLine,
        "1.line.22_total_tax_withheld": credits.line22Withheld,
        "1.line.23a_eitc": credits.line23aEitc,
        "1.line.23b_young_child_tax_credit": credits.line23bYctc,
        "1.line.23c_foster_youth_tax_credit": credits.line23cFytc,
        "1.line.25_total_payments": credits.line25Payments,

        // Use tax, penalty, overpaid tax or tax due, lines 26 to 33 (refund.ts).
        "1.line.26_use_tax": refund.line26UseTax,
        "1.line.26_no_use_tax_owed": refund.line26ZeroReason,
        "2.line.27_full_year_health_coverage": refund.line27FullYearCoverage,
        "2.line.27_isr_penalty": refund.line27Penalty,
        "2.line.28_payments_balance": refund.line28,
        "2.line.29_use_tax_balance": refund.line29,
        "2.line.30_payments_after_isr_penalty": refund.line30,
        "2.line.31_isr_penalty_balance": refund.line31,
        "2.line.32_overpaid_tax": refund.line32,
        "2.line.33_tax_due": refund.line33,

        // Contributions, codes 400 to 449, and line 34 (refund.ts).
        ...contributions,
        "3.line.34_total_contributions": refund.line34,

        // Amount you owe, refund and direct deposit, lines 35 to 38 (refund.ts).
        "3.line.35_amount_you_owe": refund.line35,
        "3.line.36_refund_or_no_amount_due": refund.line36,
        "3.line.37_account_type": refund.line37Type,
        "3.line.37_routing_number": refund.line37Routing,
        "3.line.37_account_number": refund.line37Account,
        "3.line.37_direct_deposit_amount": refund.line37Amount,
        "3.line.38_secondary_account_type": refund.line38Type,
        "3.line.38_secondary_routing_number": refund.line38Routing,
        "3.line.38_secondary_account_number": refund.line38Account,
        "3.line.38_secondary_direct_deposit_amount": refund.line38Amount,

        // Voter and health care information, organ donor, signing, preparer, designee (signing.ts).
        "3.signing.voter_registration_info_request": signing.voterInformation,
        "3.signing.wants_health_care_coverage_info": signing.healthCoverageInformation,
        "4.signing.organ_donor_primary_taxpayer": signing.organDonorTaxpayer,
        "4.signing.organ_donor_spouse_rdp": signing.organDonorSpouse,
        "4.signing.date_signed": signing.dateSigned,
        "4.signing.taxpayer_email": signing.taxpayerEmail,
        "4.signing.taxpayer_phone": signing.taxpayerPhone,
        "4.signing.preparer_name": signing.preparerName,
        "4.signing.preparer_phone": signing.preparerPhone,
        "4.signing.preparer_firm_name": signing.preparerFirmName,
        "4.signing.preparer_ptin": signing.preparerPtin,
        "4.signing.preparer_firm_address": signing.preparerFirmAddress,
        "4.signing.preparer_firm_ein": signing.preparerFirmEin,
        "4.signing.third_party_designee_authorized": signing.designeeAuthorized,
        "4.signing.third_party_designee_name": signing.designeeName,
        "4.signing.third_party_designee_phone": signing.designeePhone,
      },
      RDP_ON_FORM_540_2EZ,
    ),

    // FTB prints the Side 2 and dependent SSNs dashed, preserving "no id" and "Died", as on Form 540.
    formatters: {
      "1.header.taxpayer_ssn": formatSsn,
      "1.dependents.dep1_ssn": formatDependentId,
      "1.dependents.dep2_ssn": formatDependentId,
      "1.dependents.dep3_ssn": formatDependentId,
    },
  });
}
