/*
 * Made-up taxpayer (README.md): a single filer in Austin, Texas, with a W-2,
 * an S corporation that has not sent its 2025 Schedule K-1 by the due date,
 * and an estate whose K-1 marks a final year that is not final. Every name,
 * number and address is invented. The S corporation's K-1 fact holds his
 * estimates, because no K-1 arrived (Form 8082 instructions, lines 8 through
 * 11); the estate's K-1 and the W-2 have no PDF: their facts are the boxes as
 * they would print them.
 */

import {
  makeInconsistentTreatmentFactKey,
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  type InconsistentTreatmentFactValue,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
  type TrustK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const URIEN_USER_ID = "urien-synthetic";
export const URIEN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2207 Wren Hollow Lane", city: "Austin", state: "TX", zip: "78745" };
const TAXPAYER = { firstName: "Urien", lastName: "Halvard", ssn: "400-00-8082" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: URIEN_USER_ID,
  taxYear: URIEN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: URIEN_USER_ID, taxYear: URIEN_TAX_YEAR, suffix, value });

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Balcony Hill Surveying LLC",
  employerEin: "00-0028082",
  employerAddress: { line1: "600 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 96000,
  box2: 18000,
  box3: 96000,
  box4: 5952,
  box5: 96000,
  box6: 1392,
};

const JOINERY_ID = "stedding-joinery";
const ESTATE_ID = "estate-of-marta-halvard";

/*
 * Stedding Joinery has not issued its 2025 K-1. These are Urien's estimates
 * from the corporation's 2025 books, which the return reports and Form 8082
 * explains.
 */
const joineryEstimates: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Stedding Joinery, Inc.",
  entityEin: "00-0008082",
  allocationPercent: 40,
  sharesAtStart: 400,
  sharesAtEnd: 400,
  boxes: [
    { box: "1", amount: 18400 },
    { box: "4", amount: 610 },
    { box: "5a", amount: 1240 },
    { box: "5b", amount: 980 },
  ],
};

const joineryHolding: K1HoldingFactValue = { owner: "taxpayer", materiallyParticipated: true };

/* His late aunt's estate, fiscal year ending June 30, 2025: interest only. */
const estateK1: TrustK1FactValue = {
  form: "1041",
  entityName: "Estate of Marta Halvard",
  entityEin: "00-0018082",
  isEstate: true,
  finalYearOfEntity: true,
  boxes: [{ box: "1", amount: 2150 }],
};

const estateHolding: K1HoldingFactValue = { owner: "taxpayer" };

const joineryNotice: InconsistentTreatmentFactValue = {
  k1Key: makeSCorporationK1FactKey(JOINERY_ID),
  // The corporation extended its return and has not filed it: no service center on line 5.
  k1Status: "return_not_filed",
  entityNameAndAddress: "Stedding Joinery, Inc.\n1420 Cedar Bend Drive\nAustin, TX 78758",
  entityTaxYearBegin: "2025-01-01",
  entityTaxYearEnd: "2025-12-31",
  items: [
    {
      description: "Box 1, ordinary business income (estimated): Schedule E, line 28",
      k1Box: { box: "1" },
      explanation:
        "Estimated from the corporation's 2025 profit and loss statement and its 40% allocation; the corporation extended its return.",
    },
    {
      description: "Box 4, interest income (estimated): Schedule B, line 1",
      k1Box: { box: "4" },
    },
    {
      description: "Box 5a, ordinary dividends (estimated): Schedule B, line 5",
      k1Box: { box: "5a" },
    },
    {
      description: "Box 5b, qualified dividends (estimated): Form 1040, line 3a",
      k1Box: { box: "5b" },
    },
  ],
};

const estateNotice: InconsistentTreatmentFactValue = {
  k1Key: makeTrustK1FactKey(ESTATE_ID),
  k1Status: "received",
  entityNameAndAddress:
    "Estate of Marta Halvard\nc/o Loial Fenmore, Executor\n31 Ogier Grove Road, Bastrop, TX 78602",
  irsCenter: "Kansas City, MO 64999",
  entityTaxYearBegin: "2024-07-01",
  entityTaxYearEnd: "2025-06-30",
  items: [],
  otherExplanations: [
    "Schedule K-1 (Form 1041), item E, marks this as the final year of the estate. The estate has not been distributed and stays open; the executor will file its return for the year ending June 30, 2026.",
  ],
};

export const urienFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "05/19/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "512-555-0182"),
  fact("wages", makeW2FactKey("balcony-hill"), w2, "W-2 from Balcony Hill Surveying LLC."),
  fact(
    "k1",
    makeSCorporationK1FactKey(JOINERY_ID),
    joineryEstimates,
    "Verbal, 2026-11-28: no 2025 K-1 from Stedding Joinery, Inc. by the due date; his estimates from its 2025 books.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(JOINERY_ID),
    joineryHolding,
    "Verbal, 2026-11-28: he runs the shop floor, more than 500 hours a year.",
  ),
  fact(
    "k1",
    makeTrustK1FactKey(ESTATE_ID),
    estateK1,
    "Schedule K-1 (Form 1041) from the Estate of Marta Halvard, year ending June 30, 2025.",
  ),
  fact("k1", makeK1HoldingFactKey(ESTATE_ID), estateHolding, "Verbal, 2026-11-28: his K-1."),
  fact(
    "k1",
    makeInconsistentTreatmentFactKey(JOINERY_ID),
    joineryNotice,
    "Verbal, 2026-11-28: the corporation extended its return; no K-1 when he filed.",
  ),
  fact(
    "k1",
    makeInconsistentTreatmentFactKey(ESTATE_ID),
    estateNotice,
    "Verbal, 2026-11-28, from the executor's letter: the estate stays open.",
  ),
];
