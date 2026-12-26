/*
 * The slots every form's FilingInfo shares: who files, what each form still
 * asks, and the identity of the people on the return. filingInfo.ts joins each
 * form's own slots onto these and re-exports both types. resolveBaseInfo fills
 * them; it runs before every form's resolver.
 */

import { bornBeforeJan2_1961 } from "./birthDate.js";
import { BLINDNESS_KEYS, SPOUSE_KEYS } from "./facts/index.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  text,
  type RecordedInputs,
} from "./resolverInputs.js";
import type { EngineDerivation } from "./types.js";
import { phone, ssn, type FilingStatus, type Phone, type SSN } from "./values.js";

export interface MustFileResolution {
  decisionKey: string;
  /** undefined = waiting on decisionKey. */
  value: boolean | undefined;
  derivation: EngineDerivation | undefined;
}

export interface BaseFilingInfo {
  mustFile?: Readonly<Record<string, MustFileResolution>>;
  missingInputs?: Readonly<Record<string, readonly string[]>>;

  filingStatus?: FilingStatus;
  /*
   * The filing status of the California return: the fact `filing_status.california`
   * when stated, else the federal one. A registered domestic partner files the
   * federal return single and the California return married/RDP
   * (facts/kinds/caRdp.ts). Form 540 reads this one.
   */
  californiaFilingStatus?: FilingStatus;
  /*
   * The keys of last year's joint amounts that no form of this return reads, set once
   * the forms have settled (index.ts; worksheets/priorYear/amountsRead.ts). They are
   * never asked.
   */
  jointAmountsNotRead?: readonly string[];

  taxpayerFirstName?: string;
  taxpayerMiddleInitial?: string;
  taxpayerLastName?: string;
  taxpayerSSN?: SSN;
  taxpayerDateOfBirth?: string;
  // Born before Jan 2, 1961 = age 65 by the end of 2025 (1040 line 12d, CA 540 line 9).
  taxpayerBornBeforeJan2_1961?: boolean;
  taxpayerOccupation?: string;
  taxpayerPhone?: Phone;
  taxpayerEmail?: string;

  spouseFirstName?: string;
  spouseMiddleInitial?: string;
  spouseLastName?: string;
  spouseSSN?: SSN;
  spouseDateOfBirth?: string;
  spouseBornBeforeJan2_1961?: boolean;
  // Visually impaired (identity.blind facts): 1040 line 12d, CA 540 line 8.
  taxpayerBlind?: boolean;
  /** A joint return counts it (1040 line 12d, CA 540 line 8). */
  spouseBlind?: boolean;
  spouseOccupation?: string;

  homeAddressLine1?: string;
  homeAddressApt?: string;
  homeAddressCity?: string;
  homeAddressState?: string;
  homeAddressZip?: string;
  homeAddressCounty?: string;

  fullYearMEC?: boolean;
}

export function resolveBaseInfo(inputs: RecordedInputs): BaseFilingInfo {
  const filingStatus = filingStatusOf(inputs);
  const ssnRaw = text(inputs, "identity.ssn");
  const spouseSsnRaw = text(inputs, SPOUSE_KEYS.ssn);
  const phoneRaw = text(inputs, "identity.phone");
  const dob = text(inputs, "identity.dob");
  const spouseDob = text(inputs, SPOUSE_KEYS.dob);

  return {
    filingStatus,
    californiaFilingStatus: californiaFilingStatusOf(inputs),
    taxpayerFirstName: text(inputs, "identity.name.first"),
    taxpayerMiddleInitial: text(inputs, "identity.name.middle_initial"),
    taxpayerLastName: text(inputs, "identity.name.last"),
    taxpayerSSN: ssnRaw ? ssn(ssnRaw) : undefined,
    taxpayerDateOfBirth: dob,
    taxpayerBornBeforeJan2_1961: bornBeforeJan2_1961(dob),
    spouseFirstName: text(inputs, SPOUSE_KEYS.firstName),
    spouseMiddleInitial: text(inputs, SPOUSE_KEYS.middleInitial),
    spouseLastName: text(inputs, SPOUSE_KEYS.lastName),
    spouseSSN: spouseSsnRaw ? ssn(spouseSsnRaw) : undefined,
    spouseDateOfBirth: spouseDob,
    spouseBornBeforeJan2_1961: bornBeforeJan2_1961(spouseDob),
    taxpayerBlind: inputs.factByKey.get(BLINDNESS_KEYS.taxpayer) === true,
    spouseBlind: inputs.factByKey.get(BLINDNESS_KEYS.spouse) === true,
    spouseOccupation: text(inputs, SPOUSE_KEYS.occupation),
    taxpayerOccupation: text(inputs, "identity.occupation"),
    taxpayerPhone: phoneRaw ? phone(phoneRaw) : undefined,
    taxpayerEmail: text(inputs, "identity.email"),
    homeAddressLine1: text(inputs, "identity.address.street"),
    homeAddressApt: text(inputs, "identity.address.apt"),
    homeAddressCity: text(inputs, "identity.address.city"),
    homeAddressState: text(inputs, "identity.address.state"),
    homeAddressZip: text(inputs, "identity.address.zip"),
    homeAddressCounty: text(inputs, "identity.address.county"),
    fullYearMEC: inputs.factByKey.get("health_coverage.full_year_mec") as boolean | undefined,
  };
}
