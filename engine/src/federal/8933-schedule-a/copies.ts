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
import { unsupported } from "../../types.js";
import {
  gapCells,
  sameTin,
  tonsText,
  usDate,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import {
  NEGATIVE_STORED_RECAPTURE_GAP,
  NO_BINDING_CONTRACT_GAP,
  OWNER_SUPPLIER_EIN_MISMATCH_GAP,
} from "../8933/certifications.js";
import { supplierElectedToYou } from "../8933/election.js";
import { recaptureEvents } from "../8933/recapture.js";

const HEADER = "0.header.";
const LINES = "0.line.";

const EIN_MISMATCH_KEYS = [
  "8_you_were_a_supplier",
  "9_binding_contract_attested_yes",
  "9_binding_contract_attested_no",
  "10_contract_date",
];

const TONS_KEYS = [
  "11_qualified_tons_received",
  "12_qualified_tons_received_stored",
  "13_nonqualified_tons_received",
  "14_nonqualified_tons_stored",
  "15_total_tons_injected",
  "16_total_tons_stored",
];

function ownerCells(
  inputs: ResolverInputs,
  value: CarbonOxideStorageOwnerFactValue,
): { cells: Cells; waiting: boolean } {
  const facilityLoc = value.supplier.facilityNameAndLocation?.trim();
  const missingFacility = value.qualifiedReceived > 0 && !facilityLoc;
  const sameEntity = sameTin(value.owner.tin, value.supplier.ein);
  const line8Checked = value.ownerWasSupplier && sameEntity;
  const einMismatch = value.ownerWasSupplier && !sameEntity;
  const contract = line8Checked ? undefined : value.bindingContract;
  const contractMissing =
    !line8Checked &&
    !einMismatch &&
    (contract === undefined || (contract.attested && usDate(contract.date) === undefined));
  const noContract = !line8Checked && !einMismatch && contract?.attested === false;
  const negativeNoRecapture = value.qualifiedStored < 0 && recaptureEvents(inputs).length === 0;

  const contractCells: Cells = einMismatch
    ? gapCells(EIN_MISMATCH_KEYS, unsupported(OWNER_SUPPLIER_EIN_MISMATCH_GAP))
    : {
        "8_you_were_a_supplier": line8Checked,
        // Lines 9 and 10: "Unless line 8 is checked".
        ...yesNo("9_binding_contract_attested", contract?.attested),
        "10_contract_date": contract?.attested === true ? usDate(contract.date) : undefined,
      };

  const tonsCells: Cells = noContract
    ? gapCells(TONS_KEYS, unsupported(NO_BINDING_CONTRACT_GAP))
    : {
        "11_qualified_tons_received": tonsText(value.qualifiedReceived),
        "12_qualified_tons_received_stored": negativeNoRecapture
          ? unsupported(NEGATIVE_STORED_RECAPTURE_GAP)
          : tonsText(value.qualifiedStored),
        "13_nonqualified_tons_received": tonsText(value.nonqualifiedReceived),
        "14_nonqualified_tons_stored": tonsText(value.nonqualifiedStored),
        // Line 15: "Add lines 11 and 13"; line 16: "Add lines 12 and 14".
        "15_total_tons_injected": tonsText(
          sumOrBlank(value.qualifiedReceived, value.nonqualifiedReceived),
        ),
        "16_total_tons_stored": negativeNoRecapture
          ? unsupported(NEGATIVE_STORED_RECAPTURE_GAP)
          : tonsText(sumOrBlank(value.qualifiedStored, value.nonqualifiedStored)),
      };

  const path = value.site === "geological_disposal" ? "disposal" : "injection";
  return {
    cells: {
      "1_owner_name": value.owner.name,
      "2_owner_ein": value.owner.tin,
      "3_owner_address": value.owner.address,
      "4_supplier_name": value.supplier.name,
      "5_supplier_ein": value.supplier.ein,
      "6_supplier_facility_name_location":
        value.qualifiedReceived > 0 ? facilityLoc || undefined : undefined,
      "7_industrial_facility_type": value.supplier.industrialFacilityType,
      ...contractCells,
      ...tonsCells,
      "17_supplier_election_attested": supplierElectedToYou(inputs, value.supplier.ein, [path]),
    },
    waiting: missingFacility || contractMissing,
  };
}

/* Every Schedule A, in the order the facts were recorded. */
export function scheduleACopies(inputs: ResolverInputs): FormCopy[] {
  return getCarbonOxideStorageOwnerFacts(inputs.facts).map(({ key, value }) => {
    const owner = ownerCells(inputs, value);
    return {
      key,
      cells: {
        ...withPrefix(HEADER, {
          a_geological_disposal_site_owner: value.site === "geological_disposal",
          a_eor_project_owner: value.site === "enhanced_oil_recovery",
        }),
        ...withPrefix(LINES, owner.cells),
      },
      waiting: owner.waiting,
    };
  });
}
