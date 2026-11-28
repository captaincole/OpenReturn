/*
 * The claimant's Form 8933 and the schedules: a received election (line 7,
 * Schedule A line 17, the attached Schedule E), the EOR operator (Schedule C),
 * the recapture (Schedule D and line 10), a utilization facility (Schedule
 * F) and the supplier table's limits. The synthetic natael scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCarbonOxideElectionFactKey,
  makeCarbonOxideUtilizationFactKey,
  makeCreditRecaptureLineFactKey,
  type CarbonOxideUtilizationFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8933ScheduleAInfo } from "../../../../src/federal/8933-schedule-a/resolveInfo.js";
import { SCHEDULE_B_GRID } from "../../../../src/federal/8933-schedule-b/copies.js";
import { resolve8933ScheduleCInfo } from "../../../../src/federal/8933-schedule-c/resolveInfo.js";
import { resolve8933ScheduleDInfo } from "../../../../src/federal/8933-schedule-d/resolveInfo.js";
import { resolve8933ScheduleEInfo } from "../../../../src/federal/8933-schedule-e/resolveInfo.js";
import { resolve8933ScheduleFInfo } from "../../../../src/federal/8933-schedule-f/resolveInfo.js";
import { CLAIMANT_COPY, PASS_THROUGH_COPY } from "../../../../src/federal/8933/copies.js";
import { carbonOxideSourcesOf } from "../../../../src/federal/8933/form3800.js";
import {
  FORM_4255_LINE_2A_KEY,
  resolve8933Info,
} from "../../../../src/federal/8933/resolveInfo.js";
import { supplierGridCells } from "../../../../src/federal/8933/supplierGrid.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import {
  ELECTION_KEY,
  OPERATOR_KEY,
  RECAPTURE_KEY,
  projectOperator,
  recapture,
  receivedElection,
} from "../../../scenarios/synthetic/natael/facts.js";
import { nataelScenario as base } from "../../../scenarios/synthetic/natael/index.js";

const P4 = "3.part3.";

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const inputsOf = (facts: TaxFactRow[]) => makeResolverInputs({ facts, decisions: base.decisions });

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
});
