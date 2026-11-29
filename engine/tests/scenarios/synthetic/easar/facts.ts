/*
 * A made-up taxpayer (README.md): every name, number and amount is invented.
 * No input documents: the W-2 fact is the boxes as the form would print them,
 * and the Form 8843 answers are stated (no document holds them).
 */

import {
  EXEMPT_INDIVIDUAL_FACT_KEYS,
  makeW2FactKey,
  type ExemptIndividualFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const EASAR_USER_ID = "easar-integration";
export const EASAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: EASAR_USER_ID,
  taxYear: EASAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const EASAR = {
  firstName: "Easar",
  middleInitial: "T",
  lastName: "Kandiyar",
  ssn: "400-00-8843",
  street: "4410 Larkspur Court NE",
  apt: "Apt 12",
  city: "Seattle",
  state: "WA",
  zip: "98105",
};

const address = { line1: EASAR.street, city: EASAR.city, state: EASAR.state, zip: EASAR.zip };

/* W-2 from a made-up software firm: H-1B work from January 1 to May 31, 2025. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cedarline Analytics Inc",
  employerEin: "00-0008843",
  employerAddress: { line1: "900 Pinecrest Avenue", city: "Bellevue", state: "WA", zip: "98004" },
  employee: { firstName: EASAR.firstName, lastName: EASAR.lastName, ssn: EASAR.ssn, address },
  box1: 61250,
  box2: 7480,
  box3: 61250,
  box4: 3797.5,
  box5: 61250,
  box6: 888.13,
};

/*
 * Form 8843: an F-1 student from June 1, 2025, after H-1B work since January
 * 1, 2023. Exempt as a student in 2019 to 2022. A U.S. resident in 2024 (H-1B),
 * and the test is met again in 2025, so a resident all year: Form 1040, with
 * this form attached.
 */
const exemptIndividual: ExemptIndividualFactValue = {
  basis: "student",
  visaType: "H-1B",
  entryDate: "2025-03-16",
  currentStatus: "F-1",
  statusChange: { date: "2025-06-01", previousStatus: "H-1B" },
  citizenshipCountries: "Republic of Korea",
  passportCountries: "Republic of Korea",
  passportNumbers: "M00008843",
  daysPresent2025: 358,
  daysPresent2024: 352,
  daysPresent2023: 361,
  daysExcluded2025: 214,
  daysNotCounted2024: 0,
  daysNotCounted2023: 0,
  residentDuring2024: true,
  institution:
    "Northgate Institute of Technology, 1200 Campus Parkway, Seattle, WA 98195, (206) 555-0184",
  programDirector:
    "Dr. Mira Ostrander, Director, Graduate Data Science Program, Northgate Institute of Technology, 1200 Campus Parkway, Seattle, WA 98195, (206) 555-0191",
  visaClassByYear: { 2019: "F", 2020: "F", 2021: "F", 2022: "F", 2023: "H", 2024: "H" },
  priorExemptYears: [2019, 2020, 2021, 2022],
  appliedForPermanentResidence: true,
  permanentResidenceExplanation:
    "A Form I-140 petition filed by my former employer, Cedarline Analytics Inc, in 2024 was still pending during 2025. I filed no Form I-485.",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: EASAR_USER_ID, taxYear: EASAR_TAX_YEAR, suffix, value });

export const easarFacts: TaxFactRow[] = [
  idFact("name.first", EASAR.firstName),
  idFact("name.middle_initial", EASAR.middleInitial),
  idFact("name.last", EASAR.lastName),
  idFact("ssn", EASAR.ssn),
  idFact("dob", "04/22/1998"),
  idFact("address.street", EASAR.street),
  idFact("address.apt", EASAR.apt),
  idFact("address.city", EASAR.city),
  idFact("address.state", EASAR.state),
  idFact("address.zip", EASAR.zip),
  idFact("occupation", "Graduate student"),
  idFact("phone", "206-555-0143"),
  fact("wages", makeW2FactKey("cedarline"), w2, "W-2 from Cedarline Analytics Inc."),
  fact(
    "identity",
    EXEMPT_INDIVIDUAL_FACT_KEYS.taxpayer,
    exemptIndividual,
    "Verbal, 2026-11-28: I-94 record, I-797 approval of the change to F-1, passport and travel dates.",
  ),
];
