/*
 * The claimant's Form 8933 and the schedules: a received election (line 7,
 * Schedule A line 17, the attached Schedule E), the EOR operator (Schedule C),
 * the recapture (Schedule D and line 10), a utilization facility (Schedule
 * F) and the supplier table's limits. The synthetic natael scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCarbonOxideElectionFactKey,
  makeCarbonOxideOperatorFactKey,
  makeCarbonOxideRecaptureFactKey,
  makeCarbonOxideUtilizationFactKey,
  makeCreditRecaptureLineFactKey,
  type CarbonOxideUtilizationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8933ScheduleAInfo } from "../../../../src/federal/8933-schedule-a/resolveInfo.js";
import { SCHEDULE_B_GRID } from "../../../../src/federal/8933-schedule-b/copies.js";
import { resolve8933ScheduleBInfo } from "../../../../src/federal/8933-schedule-b/resolveInfo.js";
import { resolve8933ScheduleCInfo } from "../../../../src/federal/8933-schedule-c/resolveInfo.js";
import { resolve8933ScheduleDInfo } from "../../../../src/federal/8933-schedule-d/resolveInfo.js";
import { resolve8933ScheduleEInfo } from "../../../../src/federal/8933-schedule-e/resolveInfo.js";
import { resolve8933ScheduleFInfo } from "../../../../src/federal/8933-schedule-f/resolveInfo.js";
import { tonsText } from "../../../../src/federal/8933/cells.js";
import { CLAIMANT_COPY, PASS_THROUGH_COPY } from "../../../../src/federal/8933/copies.js";
import { carbonOxideSourcesOf } from "../../../../src/federal/8933/form3800.js";
import {
  FORM_4255_LINE_2A_KEY,
  resolve8933Info,
} from "../../../../src/federal/8933/resolveInfo.js";
import { supplierGridCells } from "../../../../src/federal/8933/supplierGrid.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  ELECTION_KEY,
  OPERATOR_KEY,
  projectOperator,
  recapture,
  RECAPTURE_KEY,
  receivedElection,
  STORAGE_OWNER_KEY,
  storageOwner,
} from "../../../scenarios/synthetic/natael/facts.js";
import { nataelScenario as base } from "../../../scenarios/synthetic/natael/index.js";
import {
  dacFacility,
  FACILITY_KEY as TALENE_FACILITY_KEY,
  SITE_OPERATOR_KEY as TALENE_OPERATOR_KEY,
  siteOperator as taleneSiteOperator,
} from "../../../scenarios/synthetic/talene/facts.js";
import { taleneScenario } from "../../../scenarios/synthetic/talene/index.js";

const P4 = "3.part3.";

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

/* The Schedule D answer Form 8933 asks for a schedule that certifies a negative volume: the same slug. */
const recaptureKeyFor = (key: string) =>
  makeCarbonOxideRecaptureFactKey(key.slice(key.lastIndexOf(".") + 1));

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const inputsOf = (facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) =>
  makeResolverInputs({ facts, decisions });

describe("The claimant copy of Form 8933 (line 7, line-7e::b01)", () => {
  it("a received election: Part II line 5, row 7a, line 9; the K-1 copy after it", () => {
    const copies = resolve8933Info(inputsOf(base.facts)).form8933Copies!;
    expect(copies.map((copy) => copy.key)).toEqual([CLAIMANT_COPY, PASS_THROUGH_COPY]);
    const claimant = copies[0]!.cells;
    expect(claimant["2.part2.5_another_taxpayer_elected_allow_you"]).toBe(true);
    expect(claimant[`${P4}7a_credit_elected_by_another_col_i`]).toBe("00-0089340");
    expect(claimant[`${P4}7a_credit_elected_by_another_col_iii`]).toBe("32.54");
    expect(claimant[`${P4}7a_credit_elected_by_another_col_iv`]).toBe(65080);
    expect(claimant[`${P4}7e_other_credit_elected_by_another`]).toBeUndefined();
    expect(claimant[`${P4}9_add_lines_6_7f_8`]).toBe(65080);
    expect(claimant[`${P4}10_credit_recaptured`]).toBe(38448);
  });

  it("four elections: the smallest goes to line 7e, and each is its own Form 3800 source", () => {
    const extra = [2, 3, 4].map((index) =>
      row(makeCarbonOxideElectionFactKey(`supplier-${index}`), {
        ...receivedElection,
        electingTaxpayer: { ...receivedElection.electingTaxpayer, tin: `00-000000${index}` },
        tonsAllowed: 100 * index,
      }),
    );
    const claimant = resolve8933Info(inputsOf(factsWith({}, extra))).form8933Copies![0]!.cells;
    expect(claimant[`${P4}7b_credit_elected_by_another_col_i`]).toBe("00-0000004");
    expect(claimant[`${P4}7e_other_credit_elected_by_another`]).toBe(6508);
    expect(claimant[`${P4}7f_add_lines_7d_7e`]).toBe(65080 + 6508 + 9762 + 13016);
    const sources = carbonOxideSourcesOf(inputsOf(factsWith({}, extra))).sources;
    expect(sources).toHaveLength(4);
  });

  it("a recapture with no Form 4255 line 2a answer lists it", () => {
    const facts = factsWith({ [makeCreditRecaptureLineFactKey("2a")]: undefined });
    expect(resolve8933Info(inputsOf(facts)).missingInputs?.["form-8933"]).toEqual([
      FORM_4255_LINE_2A_KEY,
    ]);
  });

  it("a Form 4255 line 2a answer whose column (h) is not line 10 waits again (line-10::b01)", () => {
    const key = makeCreditRecaptureLineFactKey("2a");
    const prior = { creditClaimed: 64080, nonElectiveCreditAppliedToTax: 64080 };
    const other = (increaseInTax: number) => ({
      ...prior,
      otherRecapture: { source: "Form 8933, Schedule D", increaseInTax },
    });
    for (const value of [prior, other(30000)]) {
      const missing = resolve8933Info(inputsOf(factsWith({ [key]: value }))).missingInputs;
      expect(missing?.["form-8933"]).toEqual([FORM_4255_LINE_2A_KEY]);
    }
    const carried = resolve8933Info(inputsOf(factsWith({ [key]: other(38448) }))).missingInputs;
    expect(carried?.["form-8933"]).toEqual([]);
  });
});

describe("Schedules A, C and E of the EOR owner", () => {
  it("Schedule A line 17 is checked for the supplier who elected; lines 15 and 16 add the tons", () => {
    const cells = resolve8933ScheduleAInfo(inputsOf(base.facts)).form8933ScheduleACopies![0]!.cells;
    expect(cells["0.header.a_eor_project_owner"]).toBe(true);
    expect(cells["0.line.9_binding_contract_attested_yes"]).toBe(true);
    expect(cells["0.line.10_contract_date"]).toBe("08/02/2021");
    expect(cells["0.line.15_total_tons_injected"]).toBe("5,400");
    expect(cells["0.line.16_total_tons_stored"]).toBe("5,300");
    expect(cells["0.line.17_supplier_election_attested"]).toBe(true);
    const without = factsWith({ [ELECTION_KEY]: undefined });
    const plain = resolve8933ScheduleAInfo(inputsOf(without)).form8933ScheduleACopies![0]!.cells;
    expect(plain["0.line.17_supplier_election_attested"]).toBe(false);
  });

  it("Schedule C line 15 only with Yes to 10 and No to 12; Class VI wells fill 13 and 14 instead", () => {
    const cells = resolve8933ScheduleCInfo(inputsOf(base.facts)).form8933ScheduleCCopies![0]!.cells;
    expect(cells["0.line.15_secure_storage_iso_27916"]).toBe(true);
    expect(cells["0.line.12_epa_class_vi_wells_no"]).toBe(true);
    expect(cells["0.line.7_section_43_project_name_date"]).toBe(
      "North Brennock Unit Tertiary Project, 09/30/2021",
    );
    const classVi = {
      ...projectOperator,
      classVi: { consistentWithMrv: true, mrvApprovalDate: "2022-04-11" },
    };
    const other = resolve8933ScheduleCInfo(inputsOf(factsWith({ [OPERATOR_KEY]: classVi })))
      .form8933ScheduleCCopies![0]!.cells;
    expect(other["0.line.13_figures_consistent_with_epa_mrv"]).toBe(true);
    expect(other["0.line.14_class_vi_mrv_approval_date"]).toBe("04/11/2022");
    expect(other["0.line.15_secure_storage_iso_27916"]).toBe(false);
  });

  it("the received Schedule E prints the electing taxpayer's header, box 15b and rate 17d", () => {
    const cells = resolve8933ScheduleEInfo(inputsOf(base.facts)).form8933ScheduleECopies![0]!.cells;
    expect(cells["0.header.taxpayer_name"]).toBe("Powder River Ethanol LLC");
    expect(cells["0.header.identifying_number"]).toBe("00-0089340");
    expect(cells["0.part1.15b_pre2023_equipment_geological_eor"]).toBe(true);
    expect(cells["1.part1.17d_rate_new_equipment_eor"]).toBe(true);
    expect(cells["1.part2.2_tons_secure_storage_eor"]).toBe("5,000");
    expect(cells["1.part2.7_tons_not_allowed_to_claimant"]).toBe("3,000");
    expect(cells["1.part2.8_credit_retained_by_electing_taxpayer"]).toBe(97620);
  });
});

describe("Schedule D (Form 8933)", () => {
  it("files only with a recapture event: line 5 above zero", () => {
    expect(resolve8933ScheduleDInfo(inputsOf(base.facts)).form8933ScheduleDCopies).toHaveLength(1);
    const noEvent = factsWith({ [RECAPTURE_KEY]: { ...recapture, leakedWillMigrate: 5000 } });
    const info = resolve8933ScheduleDInfo(inputsOf(noEvent));
    expect(info.mustFile?.["form-8933-schedule-d"]?.value).toBe(false);
    expect(
      resolve8933Info(inputsOf(noEvent)).form8933Copies![0]!.cells[`${P4}10_credit_recaptured`],
    ).toBeUndefined();
  });

  it("one copy for each supplier, each with Parts I and II", () => {
    const second = { ...recapture.suppliers[0]!, name: "Second Supplier LLC", ein: "00-0000099" };
    const facts = factsWith({
      [RECAPTURE_KEY]: { ...recapture, suppliers: [...recapture.suppliers, second] },
    });
    const copies = resolve8933ScheduleDInfo(inputsOf(facts)).form8933ScheduleDCopies!;
    expect(copies).toHaveLength(2);
    expect(copies[1]!.cells["3.part3.4_supplier_name"]).toBe("Second Supplier LLC");
    expect(copies[1]!.cells["1.part2.5_carbon_oxide_subject_to_recapture"]).toBe("1,200");
  });

  it("column (i) totals print for five owners and are gaps for a sixth (instructions-for-schedules-a::b01)", () => {
    const total = "2.part2.9d_total_col_i";
    const one = recapture.allocations[0]!;
    const owners = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ ...one, ein: `00-00000${10 + index}` }));
    const cellsWith = (count: number) =>
      resolve8933ScheduleDInfo(
        inputsOf(factsWith({ [RECAPTURE_KEY]: { ...recapture, allocations: owners(count) } })),
      ).form8933ScheduleDCopies![0]!.cells;
    expect(
      resolve8933ScheduleDInfo(inputsOf(base.facts)).form8933ScheduleDCopies![0]!.cells[total],
    ).toBe("1,200");
    expect(isGap(cellsWith(5)[total])).toBe(false);
    expect(isGap(cellsWith(6)[total])).toBe(true);
    expect(isGap(cellsWith(6)["2.part2.9a_total_col_i"])).toBe(true);
  });
});

const greenhouse: CarbonOxideUtilizationFactValue = {
  owners: [
    {
      name: "Brennock Greenhouses LLC",
      ownerOrLessee: "Owner",
      address: "9 Butte Road, Gillette, WY 82716",
      ein: "00-0089343",
      operatingInterestPercent: 100,
      deliveries: [{ delivered: 800, used: 760 }],
    },
  ],
  facilityName: "Brennock Algae Works",
  facilityLocation: "9 Butte Road, Campbell County, WY",
  registeredOwnerOrOperator: "Brennock Greenhouses LLC",
  uses: { fixation: "Algae grown for animal feed" },
  suppliers: [
    {
      name: "Powder River Ethanol LLC",
      ein: "00-0089340",
      captureFacilityName: "Powder River Ethanol Plant",
      captureFacilityLocation: "Campbell County, WY",
      providedQualified: true,
      suppliedNonqualified: false,
    },
  ],
  attestsLca: true,
  lca: {
    title: "Brennock Algae Works LCA",
    submitted: "2024-02-01",
    controlNumber: "LCA-24-0001",
    approvalReceived: "2024-09-15",
    rulesApplied: "TD 9944",
  },
  owner: {
    name: "Brennock Greenhouses LLC",
    tin: "00-0089343",
    address: "9 Butte Road, Gillette, WY 82716",
  },
  supplierCertifications: [
    {
      supplier: {
        name: "Powder River Ethanol LLC",
        ein: "00-0089340",
        industrialFacilityType: "Ethanol production",
      },
      ownerWasSupplier: false,
      bindingContract: { attested: true, date: "2023-12-01" },
      qualifiedReceived: 800,
      qualifiedUtilized: 760,
    },
  ],
};

const UTILIZATION_KEY = makeCarbonOxideUtilizationFactKey("brennock-algae");

describe("Schedule F (Form 8933)", () => {
  it("below 25,000 tons the line 11 answer waits; with it, the schedule prints", () => {
    const waiting = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, greenhouse)])),
    );
    expect(waiting.missingInputs?.["form-8933-schedule-f"]).toEqual([UTILIZATION_KEY]);
    const answered = { ...greenhouse, verifiedMinimumCapture: true };
    const info = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, answered)])),
    );
    expect(info.missingInputs?.["form-8933-schedule-f"]).toEqual([]);
    const cells = info.form8933ScheduleFCopies![0]!.cells;
    expect(cells["1.part1.11_verified_minimum_capture_yes"]).toBe(true);
    expect(cells["1.part1.8_total_qualified_utilized_col_i"]).toBe("760");
    expect(cells["2.part3.12_qualified_tons_utilized_lca"]).toBe("760");
    expect(cells["2.part2.4_approval_letter_received_date"]).toBe("09/15/2024");
  });

  it("a commercial market not attested makes Part III's tons a gap", () => {
    const noMarket = {
      ...greenhouse,
      verifiedMinimumCapture: true,
      uses: {
        otherCommercial: {
          description: "Beverage carbonation",
          marketAttested: true,
          statementAttached: false,
        },
      },
    };
    const cells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, noMarket)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(cells["0.part1.5c2_substantiation_statement_attached_no"]).toBe(true);
    expect(isGap(cells["2.part3.11_qualified_tons_received_used"])).toBe(true);
  });

  it("a Schedule F files the claimant copy's Part II line 1 (the LCA approval)", () => {
    const facts = factsWith({}, [
      row(UTILIZATION_KEY, { ...greenhouse, verifiedMinimumCapture: true }),
    ]);
    const claimant = resolve8933Info(inputsOf(facts)).form8933Copies![0]!.cells;
    expect(claimant["2.part2.1_lca_approved_by_irs"]).toBe(true);
  });
});

describe("The supplier table (Schedules B, C and F)", () => {
  const owner = (name: string) => ({
    name,
    address: "Somewhere",
    ein: "00-0000001",
    operatingInterestPercent: 20,
    deliveries: [{ delivered: 10, used: 9 }, undefined, { delivered: 5, used: 5 }],
  });

  it("columns (h) to (m) add each row, and the Total row adds each column", () => {
    const cells = supplierGridCells(
      SCHEDULE_B_GRID,
      ["One", "Two", "Three"],
      [owner("A"), owner("B")],
    );
    expect(cells["1.line.10_row_a_qualified_delivered_col_h"]).toBe("15");
    expect(cells["1.line.10_row_a_all_suppliers_stored_col_m"]).toBe("14");
    expect(cells["1.line.10_total_supplier_iii_delivered_col_f"]).toBe("10");
    expect(cells["1.line.10_total_supplier_ii_delivered_col_d"]).toBeUndefined();
    expect(cells["1.line.10_total_qualified_stored_col_i"]).toBe("28");
  });

  it("a fifth owner goes on an attached schedule: the totals are gaps", () => {
    const owners = ["A", "B", "C", "D", "E"].map(owner);
    const cells = supplierGridCells(SCHEDULE_B_GRID, ["One"], owners);
    expect(isGap(cells["1.line.10_total_qualified_delivered_col_h"])).toBe(true);
    expect(cells["1.line.10_row_d_disposal_site_owner_col_a"]).toBe("D");
  });

  it("8933-schedule-b-F1: >3 suppliers (by supplierNames or owner.deliveries) marks both Total row and owner row (h),(i),(l),(m) totals as gaps", () => {
    const fourSuppliers = supplierGridCells(
      SCHEDULE_B_GRID,
      ["One", "Two", "Three", "Four"],
      [owner("A")],
    );
    expect(isGap(fourSuppliers["1.line.10_total_qualified_delivered_col_h"])).toBe(true);
    expect(isGap(fourSuppliers["1.line.10_row_a_qualified_delivered_col_h"])).toBe(true);
    expect(isGap(fourSuppliers["1.line.10_row_a_qualified_stored_col_i"])).toBe(true);
    expect(isGap(fourSuppliers["1.line.10_row_a_all_suppliers_delivered_col_l"])).toBe(true);
    expect(isGap(fourSuppliers["1.line.10_row_a_all_suppliers_stored_col_m"])).toBe(true);

    const fourDeliveries = supplierGridCells(
      SCHEDULE_B_GRID,
      ["One", "Two", "Three"],
      [
        {
          ...owner("A"),
          deliveries: [
            { delivered: 10, used: 9 },
            { delivered: 5, used: 5 },
            { delivered: 3, used: 3 },
            { delivered: 2, used: 2 },
          ],
        },
      ],
    );
    expect(isGap(fourDeliveries["1.line.10_total_qualified_stored_col_i"])).toBe(true);
    expect(isGap(fourDeliveries["1.line.10_row_a_qualified_stored_col_i"])).toBe(true);
    expect(isGap(fourDeliveries["1.line.10_row_a_all_suppliers_stored_col_m"])).toBe(true);
  });
});

describe("Schedule A law-audit Class 1 rules", () => {
  it("8933-schedule-a-F1: line 6 prints only when qualifiedReceived > 0 and waits when missing", () => {
    const zeroQual = factsWith({
      [STORAGE_OWNER_KEY]: { ...storageOwner, qualifiedReceived: 0, qualifiedStored: 0 },
    });
    const zeroInfo = resolve8933ScheduleAInfo(inputsOf(zeroQual));
    expect(
      zeroInfo.form8933ScheduleACopies![0]!.cells["0.line.6_supplier_facility_name_location"],
    ).toBeUndefined();
    expect(zeroInfo.missingInputs?.["form-8933-schedule-a"]).toEqual([]);

    const missingLoc = factsWith({
      [STORAGE_OWNER_KEY]: {
        ...storageOwner,
        supplier: { ...storageOwner.supplier, facilityNameAndLocation: undefined },
      },
    });
    const waitInfo = resolve8933ScheduleAInfo(inputsOf(missingLoc));
    expect(waitInfo.missingInputs?.["form-8933-schedule-a"]).toEqual([STORAGE_OWNER_KEY]);
  });

  it("8933-schedule-a-F2: line 8 requires digit-normalized matching EINs and guards lines 8-10 on mismatch", () => {
    const mismatch = factsWith({
      [STORAGE_OWNER_KEY]: { ...storageOwner, ownerWasSupplier: true },
    });
    const cells = resolve8933ScheduleAInfo(inputsOf(mismatch)).form8933ScheduleACopies![0]!.cells;
    expect(cells["0.line.8_you_were_a_supplier"]).not.toBe(true);
    expect(isGap(cells["0.line.8_you_were_a_supplier"])).toBe(true);
    expect(isGap(cells["0.line.9_binding_contract_attested_yes"])).toBe(true);
    expect(isGap(cells["0.line.10_contract_date"])).toBe(true);

    const normalizedMatch = factsWith({
      [STORAGE_OWNER_KEY]: {
        ...storageOwner,
        owner: { ...storageOwner.owner, tin: "000089340" },
        ownerWasSupplier: true,
        bindingContract: undefined,
      },
    });
    const matchInfo = resolve8933ScheduleAInfo(inputsOf(normalizedMatch));
    expect(matchInfo.form8933ScheduleACopies![0]!.cells["0.line.8_you_were_a_supplier"]).toBe(true);
    expect(matchInfo.missingInputs?.["form-8933-schedule-a"]).toEqual([]);
  });

  it("8933-schedule-a-F3 & F4: missing bindingContract waits; attested: false hides line 10 and guards Schedule A lines 11-16 and received elections", () => {
    const omitted = factsWith({
      [STORAGE_OWNER_KEY]: { ...storageOwner, bindingContract: undefined },
    });
    expect(
      resolve8933ScheduleAInfo(inputsOf(omitted)).missingInputs?.["form-8933-schedule-a"],
    ).toEqual([STORAGE_OWNER_KEY]);

    const missingDate = factsWith({
      [STORAGE_OWNER_KEY]: { ...storageOwner, bindingContract: { attested: true, date: "" } },
    });
    const missingDateInfo = resolve8933ScheduleAInfo(inputsOf(missingDate));
    expect(missingDateInfo.missingInputs?.["form-8933-schedule-a"]).toEqual([STORAGE_OWNER_KEY]);
    expect(
      missingDateInfo.form8933ScheduleACopies![0]!.cells["0.line.10_contract_date"],
    ).toBeUndefined();

    const notAttested = factsWith({
      [STORAGE_OWNER_KEY]: {
        ...storageOwner,
        bindingContract: { attested: false, date: "2021-08-02" },
      },
    });
    const schedACells = resolve8933ScheduleAInfo(inputsOf(notAttested)).form8933ScheduleACopies![0]!
      .cells;
    expect(schedACells["0.line.9_binding_contract_attested_no"]).toBe(true);
    expect(schedACells["0.line.10_contract_date"]).toBeUndefined();
    expect(isGap(schedACells["0.line.11_qualified_tons_received"])).toBe(true);
    expect(isGap(schedACells["0.line.16_total_tons_stored"])).toBe(true);
    const form8933 = resolve8933Info(inputsOf(notAttested)).form8933Copies![0]!.cells;
    expect(isGap(form8933[`${P4}7f_add_lines_7d_7e`])).toBe(true);
    expect(isGap(form8933[`${P4}9_add_lines_6_7f_8`])).toBe(true);
    expect(isGap(carbonOxideSourcesOf(inputsOf(notAttested)).sources[0]?.credit.amount)).toBe(true);
  });

  it("8933-schedule-a-F5: a negative qualifiedStored with no Schedule D answer prints lines 12/16 and asks for the recapture on Form 8933 line 10", () => {
    const negNoRecapture = factsWith({
      [RECAPTURE_KEY]: undefined,
      [STORAGE_OWNER_KEY]: { ...storageOwner, qualifiedStored: -500 },
    });
    const schedACells = resolve8933ScheduleAInfo(inputsOf(negNoRecapture))
      .form8933ScheduleACopies![0]!.cells;
    expect(schedACells["0.line.12_qualified_tons_received_stored"]).toBe("-500");
    expect(isGap(schedACells["0.line.16_total_tons_stored"])).toBe(false);
    const info = resolve8933Info(inputsOf(negNoRecapture));
    expect(info.form8933Copies![0]!.cells[`${P4}10_credit_recaptured`]).toBeUndefined();
    expect(info.missingInputs?.["form-8933"]).toContain(recaptureKeyFor(STORAGE_OWNER_KEY));
  });

  it("8933-schedule-a-F5: a Schedule D answer with no recapture event (no credit claimed before) answers the negative volume", () => {
    const noPriorCredit = factsWith({
      [RECAPTURE_KEY]: { ...recapture, priorCreditClaimed: false },
      [STORAGE_OWNER_KEY]: { ...storageOwner, qualifiedStored: -500 },
    });
    const info = resolve8933Info(inputsOf(noPriorCredit));
    expect(info.missingInputs?.["form-8933"]).not.toContain(recaptureKeyFor(STORAGE_OWNER_KEY));
    expect(isGap(info.form8933Copies![0]!.cells[`${P4}10_credit_recaptured`])).toBe(false);
  });

  it("8933-schedule-a-F6 & F7: line 17 requires valid non-subcontractor >0 election matching site path and normalized TIN", () => {
    const subElection = factsWith({
      [ELECTION_KEY]: { ...receivedElection, claimantNotSubcontractor: false },
    });
    expect(
      resolve8933ScheduleAInfo(inputsOf(subElection)).form8933ScheduleACopies![0]!.cells[
        "0.line.17_supplier_election_attested"
      ],
    ).toBe(false);

    const zeroElection = factsWith({
      [ELECTION_KEY]: { ...receivedElection, tonsAllowed: 0 },
    });
    expect(
      resolve8933ScheduleAInfo(inputsOf(zeroElection)).form8933ScheduleACopies![0]!.cells[
        "0.line.17_supplier_election_attested"
      ],
    ).toBe(false);

    // Unhyphenated TIN still matches.
    const noHyphen = factsWith({
      [ELECTION_KEY]: {
        ...receivedElection,
        electingTaxpayer: { ...receivedElection.electingTaxpayer, tin: "000089340" },
      },
    });
    expect(
      resolve8933ScheduleAInfo(inputsOf(noHyphen)).form8933ScheduleACopies![0]!.cells[
        "0.line.17_supplier_election_attested"
      ],
    ).toBe(true);

    // Disposal site Schedule A must not match an injection-only received election.
    const wrongSite = factsWith({
      [STORAGE_OWNER_KEY]: { ...storageOwner, site: "geological_disposal" },
    });
    expect(
      resolve8933ScheduleAInfo(inputsOf(wrongSite)).form8933ScheduleACopies![0]!.cells[
        "0.line.17_supplier_election_attested"
      ],
    ).toBe(false);
  });
});

describe("Schedules B & C law-audit Class 1 rules", () => {
  const taleneWith = (changes: Record<string, unknown>) =>
    makeResolverInputs({
      facts: taleneScenario.facts.map((fact) =>
        fact.key in changes ? { ...fact, value: changes[fact.key] } : fact,
      ),
      decisions: taleneScenario.decisions,
    });

  it("8933-schedule-b-F2: false consistentWithMrv or attestsConformity guards Schedule B line 10 totals and Form 8933 disposal credits", () => {
    const badMrv = taleneWith({
      [TALENE_OPERATOR_KEY]: { ...taleneSiteOperator, consistentWithMrv: false },
    });
    const schedBCells = resolve8933ScheduleBInfo(badMrv).form8933ScheduleBCopies![0]!.cells;
    expect(isGap(schedBCells["1.line.10_total_qualified_stored_col_i"])).toBe(true);
    const f8933 = resolve8933Info(badMrv).form8933Copies![0]!.cells;
    expect(isGap(f8933["2.part3.1h_tons_times_rate"])).toBe(true);
    expect(isGap(f8933[`${P4}9_add_lines_6_7f_8`])).toBe(true);

    // Received disposal election also guarded when Schedule B attestsConformity is false.
    const disposalOpKey = makeCarbonOxideOperatorFactKey("disposal-site");
    const badDispOp = row(disposalOpKey, {
      ...taleneSiteOperator,
      attestsConformity: false,
      suppliers: [
        {
          name: receivedElection.electingTaxpayer.name,
          ein: receivedElection.electingTaxpayer.tin,
          captureFacilityNameAndLocation: "Plant",
          suppliedNonqualified: false,
        },
      ],
    });
    const receivedDisp = factsWith(
      {
        [ELECTION_KEY]: { ...receivedElection, path: "disposal" },
        [STORAGE_OWNER_KEY]: { ...storageOwner, site: "geological_disposal" },
        [OPERATOR_KEY]: undefined,
      },
      [badDispOp],
    );
    expect(
      isGap(
        resolve8933Info(inputsOf(receivedDisp)).form8933Copies![0]!.cells[
          `${P4}7f_add_lines_7d_7e`
        ],
      ),
    ).toBe(true);
    expect(isGap(carbonOxideSourcesOf(inputsOf(receivedDisp)).sources[0]?.credit.amount)).toBe(
      true,
    );
  });

  it("8933-schedule-b-F3: negative stored tons on Schedule B or C with no Schedule D answer print and ask for the recapture on Form 8933 line 10", () => {
    const negB = taleneWith({
      [TALENE_OPERATOR_KEY]: {
        ...taleneSiteOperator,
        owners: [
          {
            ...taleneSiteOperator.owners[0]!,
            deliveries: [{ delivered: 910, used: -200 }],
          },
        ],
      },
    });
    const schedBCells = resolve8933ScheduleBInfo(negB).form8933ScheduleBCopies![0]!.cells;
    expect(isGap(schedBCells["1.line.10_total_qualified_stored_col_i"])).toBe(false);
    expect(isGap(schedBCells["1.line.10_total_all_suppliers_stored_col_m"])).toBe(false);
    const infoB = resolve8933Info(negB);
    expect(infoB.form8933Copies![0]!.cells[`${P4}10_credit_recaptured`]).toBeUndefined();
    expect(infoB.missingInputs?.["form-8933"]).toContain(recaptureKeyFor(TALENE_OPERATOR_KEY));

    const negC = factsWith({
      [RECAPTURE_KEY]: undefined,
      [OPERATOR_KEY]: {
        ...projectOperator,
        owners: [
          {
            ...projectOperator.owners[0]!,
            deliveries: [{ delivered: 5100, used: -100 }],
          },
        ],
      },
    });
    const schedCCells = resolve8933ScheduleCInfo(inputsOf(negC)).form8933ScheduleCCopies![0]!.cells;
    expect(isGap(schedCCells["1.line.20_total_qualified_stored_col_i"])).toBe(false);
    const infoC = resolve8933Info(inputsOf(negC));
    expect(infoC.form8933Copies![0]!.cells[`${P4}10_credit_recaptured`]).toBeUndefined();
    expect(infoC.missingInputs?.["form-8933"]).toContain(recaptureKeyFor(OPERATOR_KEY));
  });

  it("8933-schedule-c-F1: wellsPermitted: false suppresses lines 12-16, guards Schedule C line 20 totals and Form 8933 injection credits", () => {
    const unpermitted = factsWith({
      [OPERATOR_KEY]: {
        ...projectOperator,
        wellsPermitted: false,
        classVi: { consistentWithMrv: true, mrvApprovalDate: "2022-04-11" },
      },
    });
    const schedCCells = resolve8933ScheduleCInfo(inputsOf(unpermitted)).form8933ScheduleCCopies![0]!
      .cells;
    expect(schedCCells["0.line.10_injection_wells_permitted_no"]).toBe(true);
    expect(schedCCells["0.line.12_epa_class_vi_wells_yes"]).toBeUndefined();
    expect(schedCCells["0.line.12_epa_class_vi_wells_no"]).toBeUndefined();
    expect(schedCCells["0.line.13_figures_consistent_with_epa_mrv"]).toBeUndefined();
    expect(schedCCells["0.line.14_class_vi_mrv_approval_date"]).toBeUndefined();
    expect(schedCCells["0.line.15_secure_storage_iso_27916"]).toBeUndefined();
    expect(isGap(schedCCells["1.line.20_total_qualified_stored_col_i"])).toBe(true);
    expect(
      isGap(
        resolve8933Info(inputsOf(unpermitted)).form8933Copies![0]!.cells[`${P4}7f_add_lines_7d_7e`],
      ),
    ).toBe(true);
    expect(isGap(carbonOxideSourcesOf(inputsOf(unpermitted)).sources[0]?.credit.amount)).toBe(true);

    // Own injection credit on facility copy is also guarded.
    const ownInjBad = makeResolverInputs({
      facts: [
        ...taleneScenario.facts,
        row(OPERATOR_KEY, { ...projectOperator, wellsPermitted: false }),
      ],
      decisions: taleneScenario.decisions,
    });
    expect(
      isGap(resolve8933Info(ownInjBad).form8933Copies![0]!.cells["2.part3.2h_tons_times_rate"]),
    ).toBe(true);
  });

  it("8933-schedule-c-F2: missing storageBasis waits & guards; false classVi.consistentWithMrv or attestsConformity guards Schedule C & Form 8933", () => {
    const noBasis = factsWith({
      [OPERATOR_KEY]: { ...projectOperator, classVi: undefined, storageBasis: undefined },
    });
    const noBasisInfo = resolve8933ScheduleCInfo(inputsOf(noBasis));
    expect(noBasisInfo.missingInputs?.["form-8933-schedule-c"]).toEqual([OPERATOR_KEY]);
    expect(
      isGap(
        noBasisInfo.form8933ScheduleCCopies![0]!.cells["1.line.20_total_qualified_stored_col_i"],
      ),
    ).toBe(true);
    expect(
      isGap(
        resolve8933Info(inputsOf(noBasis)).form8933Copies![0]!.cells[`${P4}7f_add_lines_7d_7e`],
      ),
    ).toBe(true);

    const badClassViMrv = factsWith({
      [OPERATOR_KEY]: {
        ...projectOperator,
        classVi: { consistentWithMrv: false, mrvApprovalDate: "2022-04-11" },
      },
    });
    expect(
      isGap(
        resolve8933ScheduleCInfo(inputsOf(badClassViMrv)).form8933ScheduleCCopies![0]!.cells[
          "1.line.20_total_qualified_stored_col_i"
        ],
      ),
    ).toBe(true);
    expect(
      isGap(
        resolve8933Info(inputsOf(badClassViMrv)).form8933Copies![0]!.cells[
          `${P4}7f_add_lines_7d_7e`
        ],
      ),
    ).toBe(true);

    const badConformity = factsWith({
      [OPERATOR_KEY]: { ...projectOperator, attestsConformity: false },
    });
    expect(
      isGap(
        resolve8933ScheduleCInfo(inputsOf(badConformity)).form8933ScheduleCCopies![0]!.cells[
          "1.line.20_total_qualified_stored_col_i"
        ],
      ),
    ).toBe(true);
    expect(
      isGap(
        resolve8933Info(inputsOf(badConformity)).form8933Copies![0]!.cells[
          `${P4}7f_add_lines_7d_7e`
        ],
      ),
    ).toBe(true);
  });

  it("8933-schedule-c-F3: EOR operator with zero qualified injection does not file Schedule C or Form 8933", () => {
    const zeroEor = {
      ...projectOperator,
      owners: [{ ...projectOperator.owners[0]!, deliveries: [{ delivered: 0, used: 0 }] }],
    };
    const onlyZeroEor = factsWith({
      [ELECTION_KEY]: undefined,
      [STORAGE_OWNER_KEY]: undefined,
      [RECAPTURE_KEY]: undefined,
      [OPERATOR_KEY]: zeroEor,
    });
    expect(
      resolve8933ScheduleCInfo(inputsOf(onlyZeroEor)).mustFile?.["form-8933-schedule-c"]?.value,
    ).toBe(false);
    expect(resolve8933Info(inputsOf(onlyZeroEor)).mustFile?.["form-8933"]?.value).toBe(false);

    const noQualSupplier = {
      ...projectOperator,
      suppliers: [{ ...projectOperator.suppliers[0]!, providedQualified: false }],
    };
    const onlyNonQual = factsWith({
      [ELECTION_KEY]: undefined,
      [STORAGE_OWNER_KEY]: undefined,
      [RECAPTURE_KEY]: undefined,
      [OPERATOR_KEY]: noQualSupplier,
    });
    expect(
      resolve8933ScheduleCInfo(inputsOf(onlyNonQual)).mustFile?.["form-8933-schedule-c"]?.value,
    ).toBe(false);
    expect(resolve8933Info(inputsOf(onlyNonQual)).mustFile?.["form-8933"]?.value).toBe(false);
  });
});

describe("Schedule D & E (received) law-audit Class 1 rules", () => {
  it("8933-schedule-d-F2: electedTons > yourTons or < 0 guards Schedule D Part III line 8 totals and Form 8933 line 10", () => {
    const overElected = factsWith({
      [RECAPTURE_KEY]: {
        ...recapture,
        suppliers: [
          {
            ...recapture.suppliers[0]!,
            years: [
              { yourTons: 300, rate: 30, electedTons: 500 },
              { yourTons: 0, rate: 30, electedTons: 0 },
              { yourTons: 0, rate: 30, electedTons: 0 },
            ],
          },
        ],
      },
    });
    const schedDCells = resolve8933ScheduleDInfo(inputsOf(overElected)).form8933ScheduleDCopies![0]!
      .cells;
    expect(isGap(schedDCells["3.part3.8e_credit_you_must_recapture_col_g"])).toBe(true);
    expect(isGap(schedDCells["3.part3.8g_supplier_must_recapture_col_i"])).toBe(true);
    expect(
      isGap(
        resolve8933Info(inputsOf(overElected)).form8933Copies![0]!.cells[
          `${P4}10_credit_recaptured`
        ],
      ),
    ).toBe(true);
  });

  it("8933-schedule-d-F3: must_file_8933_schedule_d = false suppresses Schedule D recapture on Form 8933 line 10", () => {
    const decisions = [
      ...base.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_8933_schedule_d",
        decision: false,
        rationale: "test",
      }),
    ];
    const inputs = inputsOf(base.facts, decisions);
    expect(resolve8933ScheduleDInfo(inputs).mustFile?.["form-8933-schedule-d"]?.value).toBe(false);
    expect(
      resolve8933Info(inputs).form8933Copies![0]!.cells[`${P4}10_credit_recaptured`],
    ).toBeUndefined();
  });

  it("8933-schedule-e-F1 (received): tonsAllowed > claimantTons guards Form 8933 line 7 and Form 3800 line 1x", () => {
    const overReceived = factsWith({
      [ELECTION_KEY]: { ...receivedElection, claimantTons: 5000, tonsAllowed: 6000 },
    });
    expect(
      isGap(
        resolve8933Info(inputsOf(overReceived)).form8933Copies![0]!.cells[
          `${P4}7f_add_lines_7d_7e`
        ],
      ),
    ).toBe(true);
    expect(isGap(carbonOxideSourcesOf(inputsOf(overReceived)).sources[0]?.credit.amount)).toBe(
      true,
    );
  });
});

describe("Schedule F law-audit Class 1 rules", () => {
  const validGreenhouse: CarbonOxideUtilizationFactValue = {
    ...greenhouse,
    verifiedMinimumCapture: true,
  };

  it("8933-schedule-f-F2: noMarket guards Part I line 8 totals (even with empty supplierCertifications) and excludes from Form 8933 Part II line 1", () => {
    const noMarketEmpty = {
      ...validGreenhouse,
      uses: {
        otherCommercial: {
          description: "Beverage carbonation",
          marketAttested: true,
          statementAttached: false,
        },
      },
      supplierCertifications: [],
    };
    const facts = factsWith({}, [row(UTILIZATION_KEY, noMarketEmpty)]);
    const schedFCells = resolve8933ScheduleFInfo(inputsOf(facts)).form8933ScheduleFCopies![0]!
      .cells;
    expect(isGap(schedFCells["1.part1.8_total_qualified_utilized_col_i"])).toBe(true);
    expect(isGap(schedFCells["1.part1.8_total_all_utilized_col_m"])).toBe(true);
    const claimant = resolve8933Info(inputsOf(facts)).form8933Copies![0]!.cells;
    expect(claimant["2.part2.1_lca_approved_by_irs"]).toBe(false);
  });

  it("8933-schedule-f-F5: blank lca.approvalReceived excludes Schedule F from filing, leaves Part II line 1 false, and guards utilization credits", () => {
    const unapproved = {
      ...validGreenhouse,
      lca: { ...validGreenhouse.lca, approvalReceived: "" },
    };
    const utilElection = {
      ...receivedElection,
      path: "utilization" as const,
      disposalSite: undefined,
    };
    const facts = factsWith({ [ELECTION_KEY]: utilElection }, [row(UTILIZATION_KEY, unapproved)]);
    const schedFInfo = resolve8933ScheduleFInfo(inputsOf(facts));
    expect(schedFInfo.mustFile?.["form-8933-schedule-f"]?.value).toBe(false);
    const claimant = resolve8933Info(inputsOf(facts)).form8933Copies![0]!.cells;
    expect(claimant["2.part2.1_lca_approved_by_irs"]).toBe(false);
    expect(isGap(claimant[`${P4}7f_add_lines_7d_7e`])).toBe(true);
  });

  it("8933-schedule-f-F8: ownerWasSupplier: true with mismatched EINs guards Part III lines 8-13", () => {
    const mismatch = {
      ...validGreenhouse,
      supplierCertifications: [
        { ...validGreenhouse.supplierCertifications[0]!, ownerWasSupplier: true },
      ],
    };
    const cells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, mismatch)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(cells["2.part3.8_you_were_a_supplier"]).not.toBe(true);
    expect(isGap(cells["2.part3.8_you_were_a_supplier"])).toBe(true);
    expect(isGap(cells["2.part3.10_contract_date"])).toBe(true);
    expect(isGap(cells["2.part3.12_qualified_tons_utilized_lca"])).toBe(true);
  });

  it("8933-schedule-f-F9: missing bindingContract waits; attested: false hides line 10 and guards Part III lines 11-13", () => {
    const missingContract = {
      ...validGreenhouse,
      supplierCertifications: [
        { ...validGreenhouse.supplierCertifications[0]!, bindingContract: undefined },
      ],
    };
    expect(
      resolve8933ScheduleFInfo(inputsOf(factsWith({}, [row(UTILIZATION_KEY, missingContract)])))
        .missingInputs?.["form-8933-schedule-f"],
    ).toEqual([UTILIZATION_KEY]);

    const noContract = {
      ...validGreenhouse,
      supplierCertifications: [
        {
          ...validGreenhouse.supplierCertifications[0]!,
          bindingContract: { attested: false, date: "2023-12-01" },
        },
      ],
    };
    const cells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, noContract)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(cells["2.part3.9_binding_contract_attested_no"]).toBe(true);
    expect(cells["2.part3.10_contract_date"]).toBeUndefined();
    expect(isGap(cells["2.part3.11_qualified_tons_received_used"])).toBe(true);
    expect(isGap(cells["2.part3.12_qualified_tons_utilized_lca"])).toBe(true);
    expect(isGap(cells["2.part3.13_nonqualified_tons_utilized_lca"])).toBe(true);
  });

  it("8933-schedule-f-F11: Part III lines 11-13 mismatching Part I line 8 emit gaps", () => {
    const mismatched = {
      ...validGreenhouse,
      supplierCertifications: [
        { ...validGreenhouse.supplierCertifications[0]!, qualifiedUtilized: 700 },
      ],
    };
    const cells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, mismatched)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(isGap(cells["2.part3.11_qualified_tons_received_used"])).toBe(true);
    expect(isGap(cells["2.part3.12_qualified_tons_utilized_lca"])).toBe(true);
    expect(isGap(cells["2.part3.13_nonqualified_tons_utilized_lca"])).toBe(true);
  });

  it("8933-schedule-f-F12: 950 tons utilized of 800 delivered prints 800 on Part I line 8 and Part III line 12", () => {
    const overUtil = {
      ...validGreenhouse,
      owners: [
        {
          ...validGreenhouse.owners[0]!,
          deliveries: [{ delivered: 800, used: 950 }],
        },
      ],
      supplierCertifications: [
        {
          ...validGreenhouse.supplierCertifications[0]!,
          qualifiedReceived: 800,
          qualifiedUtilized: 950,
        },
      ],
    };
    const cells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, overUtil)])),
    ).form8933ScheduleFCopies![0]!.cells;
    // DECISION 8933-schedule-f-1: the tons utilized are at most the 800 tons delivered.
    expect(cells["1.part1.8_row_a_supplier_i_utilized_col_c"]).toBe(tonsText(800));
    expect(cells["1.part1.8_total_qualified_utilized_col_i"]).toBe(tonsText(800));
    expect(cells["1.part1.8_total_all_utilized_col_m"]).toBe(
      tonsText(800 + (validGreenhouse.owners[0]!.nonqualified?.used ?? 0)),
    );
    expect(cells["2.part3.11_qualified_tons_received_used"]).toBe(tonsText(800));
    expect(cells["2.part3.12_qualified_tons_utilized_lca"]).toBe(tonsText(800));

    // At or under the tons delivered, the utilized tons print as stated.
    const under = {
      ...overUtil,
      owners: [{ ...overUtil.owners[0]!, deliveries: [{ delivered: 800, used: 750 }] }],
      supplierCertifications: [{ ...overUtil.supplierCertifications[0]!, qualifiedUtilized: 750 }],
    };
    const underCells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, under)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(underCells["1.part1.8_total_qualified_utilized_col_i"]).toBe(tonsText(750));
    expect(underCells["2.part3.12_qualified_tons_utilized_lca"]).toBe(tonsText(750));
  });

  it("8933-schedule-f-F13: line 14 requires non-subcontractor >0 election, normalizes TINs, and disambiguates multi-facility suppliers", () => {
    const utilElection = {
      ...receivedElection,
      path: "utilization" as const,
      disposalSite: undefined,
      electingTaxpayer: { ...receivedElection.electingTaxpayer, tin: "000089340" },
    };
    const subFacts = factsWith(
      { [ELECTION_KEY]: { ...utilElection, claimantNotSubcontractor: false } },
      [row(UTILIZATION_KEY, validGreenhouse)],
    );
    expect(
      resolve8933ScheduleFInfo(inputsOf(subFacts)).form8933ScheduleFCopies![0]!.cells[
        "2.part3.14_supplier_election_attested"
      ],
    ).toBe(false);

    const validFacts = factsWith({ [ELECTION_KEY]: utilElection }, [
      row(UTILIZATION_KEY, validGreenhouse),
    ]);
    expect(
      resolve8933ScheduleFInfo(inputsOf(validFacts)).form8933ScheduleFCopies![0]!.cells[
        "2.part3.14_supplier_election_attested"
      ],
    ).toBe(true);

    // Multi-facility supplier: only the facility matching captureFacilityLocation gets line 14 checked.
    const twoFacilities: CarbonOxideUtilizationFactValue = {
      ...validGreenhouse,
      owners: [
        {
          ...validGreenhouse.owners[0]!,
          deliveries: [
            { delivered: 800, used: 760 },
            { delivered: 400, used: 380 },
          ],
        },
      ],
      suppliers: [
        validGreenhouse.suppliers[0]!,
        {
          ...validGreenhouse.suppliers[0]!,
          captureFacilityName: "Powder River Plant 2",
          captureFacilityLocation: "Natrona County, WY",
        },
      ],
      supplierCertifications: [
        {
          ...validGreenhouse.supplierCertifications[0]!,
          supplier: {
            ...validGreenhouse.supplierCertifications[0]!.supplier,
            facilityNameAndLocation: "Powder River Ethanol Plant, Campbell County, WY",
          },
        },
        {
          ...validGreenhouse.supplierCertifications[0]!,
          supplier: {
            ...validGreenhouse.supplierCertifications[0]!.supplier,
            facilityNameAndLocation: "Powder River Plant 2, Natrona County, WY",
          },
          qualifiedReceived: 400,
          qualifiedUtilized: 380,
        },
      ],
    };
    const multiCopies = resolve8933ScheduleFInfo(
      inputsOf(factsWith({ [ELECTION_KEY]: utilElection }, [row(UTILIZATION_KEY, twoFacilities)])),
    ).form8933ScheduleFCopies!;
    expect(multiCopies[0]!.cells["2.part3.14_supplier_election_attested"]).toBe(true);
    expect(multiCopies[1]!.cells["2.part3.14_supplier_election_attested"]).toBe(false);
  });

  it("8933-schedule-f-F14: incomplete Schedule F guards Schedule F, Form 8933 Part II line 1, received utilization elections, and own byYou > 0 utilization credits", () => {
    const noLcaAttest = { ...validGreenhouse, attestsLca: false };
    const noLcaCells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, noLcaAttest)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(isGap(noLcaCells["1.part1.8_total_qualified_utilized_col_i"])).toBe(true);
    expect(isGap(noLcaCells["2.part3.12_qualified_tons_utilized_lca"])).toBe(true);

    const failMinCap = { ...validGreenhouse, verifiedMinimumCapture: false };
    const failMinCells = resolve8933ScheduleFInfo(
      inputsOf(factsWith({}, [row(UTILIZATION_KEY, failMinCap)])),
    ).form8933ScheduleFCopies![0]!.cells;
    expect(isGap(failMinCells["1.part1.8_total_qualified_utilized_col_i"])).toBe(true);
    expect(isGap(failMinCells["2.part3.12_qualified_tons_utilized_lca"])).toBe(true);

    // Received utilization election without any Schedule F is guarded on Form 8933 line 7 and Form 3800.
    const utilElection = {
      ...receivedElection,
      path: "utilization" as const,
      disposalSite: undefined,
    };
    const noSchedFFacts = factsWith({ [ELECTION_KEY]: utilElection });
    expect(
      isGap(
        resolve8933Info(inputsOf(noSchedFFacts)).form8933Copies![0]!.cells[
          `${P4}7f_add_lines_7d_7e`
        ],
      ),
    ).toBe(true);
    expect(isGap(carbonOxideSourcesOf(inputsOf(noSchedFFacts)).sources[0]?.credit.amount)).toBe(
      true,
    );

    // With complete approved Schedule F, received utilization election passes.
    const withSchedFFacts = factsWith({ [ELECTION_KEY]: utilElection }, [
      row(UTILIZATION_KEY, validGreenhouse),
    ]);
    expect(
      resolve8933Info(inputsOf(withSchedFFacts)).form8933Copies![0]!.cells[
        `${P4}7f_add_lines_7d_7e`
      ],
    ).toBe(65080);

    // Own utilization.byYou > 0 without Schedule F is guarded; third-party-only (talene) remains unblocked.
    const ownUtilInputs = makeResolverInputs({
      facts: taleneScenario.facts.map((fact) =>
        fact.key === TALENE_FACILITY_KEY
          ? {
              ...fact,
              value: {
                ...dacFacility,
                utilization: { measured: 160, byYou: 100, byAnother: 50, displacementFactor: 0.85 },
              },
            }
          : fact,
      ),
      decisions: taleneScenario.decisions,
    });
    const ownUtilCopy = resolve8933Info(ownUtilInputs).form8933Copies![0]!;
    expect(ownUtilCopy.cells["2.part2.1_lca_approved_by_irs"]).toBe(false);
    expect(isGap(ownUtilCopy.cells[`${P4}3j_multiply_3h_by_3i`])).toBe(true);
  });
});
