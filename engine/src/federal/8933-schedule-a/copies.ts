/*
 * Schedule A (Form 8933), one for each supplier of the taxpayer's geological
 * disposal site or EOR project: "Complete a separate Schedule A (Form 8933)
 * for each of your suppliers" (irs-8933-scha-face-2025::sec::face-part-ii::b01).
 * Lines 11 to 14 are stated from the operator's Schedule B line 10 or Schedule
 * C line 20 ("Report the amounts ... on the applicable lines of Schedule A",
 * irs-8933-inst-2025::sec::schedule-a-disposal-or-enhanced-oil-recovery::b01).
 */

import {
  getCarbonOxideStorageOwnerFacts,
  type CarbonOxideStorageOwnerFactValue,
} from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { tonsText, usDate, withPrefix, yesNo, type FormCopy } from "../8933/cells.js";
import { supplierElectedToYou } from "../8933/election.js";

const HEADER = "0.header.";
const LINES = "0.line.";

function ownerCells(inputs: ResolverInputs, value: CarbonOxideStorageOwnerFactValue) {
  const contract = value.ownerWasSupplier ? undefined : value.bindingContract;
  return {
    "1_owner_name": value.owner.name,
    "2_owner_ein": value.owner.tin,
    "3_owner_address": value.owner.address,
    "4_supplier_name": value.supplier.name,
    "5_supplier_ein": value.supplier.ein,
    "6_supplier_facility_name_location": value.supplier.facilityNameAndLocation,
    "7_industrial_facility_type": value.supplier.industrialFacilityType,
    "8_you_were_a_supplier": value.ownerWasSupplier,
    // Lines 9 and 10: "Unless line 8 is checked".
    ...yesNo("9_binding_contract_attested", contract?.attested),
    "10_contract_date": usDate(contract?.date),
    "11_qualified_tons_received": tonsText(value.qualifiedReceived),
    "12_qualified_tons_received_stored": tonsText(value.qualifiedStored),
    "13_nonqualified_tons_received": tonsText(value.nonqualifiedReceived),
    "14_nonqualified_tons_stored": tonsText(value.nonqualifiedStored),
    // Line 15: "Add lines 11 and 13"; line 16: "Add lines 12 and 14".
    "15_total_tons_injected": tonsText(
      sumOrBlank(value.qualifiedReceived, value.nonqualifiedReceived),
    ),
    "16_total_tons_stored": tonsText(sumOrBlank(value.qualifiedStored, value.nonqualifiedStored)),
    "17_supplier_election_attested": supplierElectedToYou(inputs, value.supplier.ein, [
      "disposal",
      "injection",
    ]),
  };
}

/* Every Schedule A, in the order the facts were recorded. */
export function scheduleACopies(inputs: ResolverInputs): FormCopy[] {
  return getCarbonOxideStorageOwnerFacts(inputs.facts).map(({ key, value }) => ({
    key,
    cells: {
      ...withPrefix(HEADER, {
        a_geological_disposal_site_owner: value.site === "geological_disposal",
        a_eor_project_owner: value.site === "enhanced_oil_recovery",
      }),
      ...withPrefix(LINES, ownerCells(inputs, value)),
    },
    waiting: false,
  }));
}
