import { describe, expect, it } from "vitest";
import { findAllIds, findIds } from "../../../../src/mastra/redact/find";

/*
 * What the address rules hide, and what they leave. A street, a unit, a city and a
 * ZIP code are each a value of their own; the state, the county and the country
 * stay readable. Every address here is made up or a public building's.
 */

const PLACES = new Set(["ADDR", "CITY", "ZIP"]);
/* The text with braces around every place found: "{12 Elm Street}, {Denver}, CO {80212}". */
function marked(text: string, context = "", known: Parameters<typeof findAllIds>[1] = []): string {
  let out = "";
  let at = 0;
  for (const { kind, start, end } of findAllIds(text, known, context)) {
    if (!PLACES.has(kind)) continue;
    out += `${text.slice(at, start)}{${text.slice(start, end)}}`;
    at = end;
  }
  return out + text.slice(at);
}
const plain = (text: string) => text.replace(/[{}]/g, "");
const finds = (cases: string[]) =>
  it.each(cases)("%s", (expected) => expect(marked(plain(expected))).toBe(expected));

describe("an address by its form", () => {
  finds([
    "{2847 Stuart Street}, {Denver}, CO {80212}",
    "{2847 Stuart Street}\n{Denver}, CO {80212-1234}",
    "{2847 STUART STREET} {DENVER} CO {80212}",
    "{2847 stuart street} {denver} co {80212}",
    "{2847 Stuart St.}, {Denver}, Colorado {80212}".replace(".}", "}."),
    "{1840 Larimer Street}, {Suite 410}, {Denver}, CO {80202}",
    "{1675 Broadway}, {19th Floor}, {Denver}, CO {80202}",
    "{12500 Greenwood Plaza Boulevard}\n{Greenwood Village}, CO {80111}",
    "{4800 Falls of Neuse Road}, {Raleigh}, NC {27609}",
    "{2200 Westlake Avenue North}, {Seattle}, WA {98109}",
    "{123 Main Street} {West Palm Beach}, FL {33401}",
    "{133 State Street}, {Montpelier}, VT {05633}",
    "{999 N Capitol Street NE}, {Suite 800}, {Washington}, D.C. {20002}",
    "{1250 Avenue of the Americas}, {Floor 22}, {New York}, NY {10020}",
    "{150 East 7800 South}, {Draper}, UT {84020}",
    "{77 County Road 410}, {Hereford}, TX {79045}",
    "{FM 1626 Tract 4}, {Manchaca}, TX {78652}",
    "{County Road 312}, {Post}, TX {79356}",
    "{2450 County Road B West}, {Roseville}, MN {55113}",
    "{W1234 County Road KK}, {Kaukauna}, WI {54130}",
    "I live on {State Highway 71}, {Bastrop}, TX {78602}",
    "{88 Palmetto Lane}, {Tampa}, Hillsborough County, FL {33606}",
    "{12 Elm Street}, {Apt 3B}, {Oakland},CA {94606}",
    "{N6W23001 Bluemound Rd}, {Waukesha}, WI {53188}",
    "{80-02 Kew Gardens Rd} {Ste 500}, {Kew Gardens} NY {11415}",
    "{100 Edison Place}, {New York City}, NY {10020}",
    "{1 Lake Road}, {Coeur d'Alene}, ID {83814}",
    "{1 Lake Road}, {The Woodlands}, TX {77380}",
    "{9 Mile Road}, {Detroit}, MI {48220}",
    "{40 Acre Lane}, {Reno}, NV {89501}",
    "{1200 County Line Road}, {Reno}, NV {89501}",
    "I live at {1400 page street} now",
    "{12 Elm Court} Page 3",
  ]);

  describe("with no street word, or no number", () => {
    finds([
      "{418 Camino del Monte Sol}, {Santa Fe}, NM {87505}",
      "{418 CAMINO DEL MONTE SOL} {SANTA FE} NM {87505}",
      "{888 Nicollet Mall}, {Minneapolis}, MN {55402}",
      "{16200 Park Row}\n{Houston}, TX {77084}",
      "{1750 MAPLE DENVER} CO {80202}".replace("MAPLE DENVER}", "MAPLE} {DENVER}"),
      "{One Financial Center}\n{Suite 400}\n{Boston}, MA {02111}",
      "{Old Mill Road}, {Stowe}, VT {05672}",
      "{1408 Skyliner Summit}, {Bend} OR",
      "{14 Birch Hill}, {Stowe} VT {05672}",
    ]);
  });

  describe("a box, a rural route, military mail and Puerto Rico", () => {
    finds([
      "{P.O. Box 982901}, {El Paso}, TX {79998}",
      "{PO BOX 12}\n{ELY} NV {89301}",
      "Send it to {PO Box 4471}.",
      "{RR 2 Box 15}, {Stowe}, VT {05672}",
      "{HC 61 Box 45}\n{Ely}, NV {89301}",
      "{PSC 3 Box 4120}\nAPO AE {09021}",
      "{Unit 2050 Box 4190}, APO, AP {96278}",
      "{USS Nimitz}\nFPO AP {96601}",
      "{URB LAS GLADIOLAS}\n{150 CALLE A}\n{SAN JUAN} PR {00926-3232}",
      "{Urb. Las Gladiolas}, {150 Calle A}, {San Juan}, PR {00926}",
      "{Calle 5 #12}, {Urb. Villa Nevarez}, {San Juan}, PR {00927}",
      "{Carr. 129 Km 5.2}, {Arecibo}, PR {00612}",
      "{HC-02 Box 12345}, {Arecibo}, PR {00612}",
      "{RR 3}\n{Hereford}, TX {79045}",
      "{General Delivery}, {Homer}, AK {99603}",
      "{Unit 45013 Box 2666}\n{USS Abraham Lincoln}\nFPO AP {96338-1234}",
    ]);
  });

  describe("abroad, by the post code's form or the country after it", () => {
    finds([
      "{2040 Barrington Street}, {Halifax} NS {B3J 1P2}, Canada",
      "{10 Downing Street}, {London} {SW1A 2AA}, United Kingdom",
      "{17 rue de la Paix}, {75002} {Paris}, France",
      "{Friedrichstra\u00dfe 43}, {10117} {Berlin}",
      "{Rua Augusta 24}, {Lisbon} {1100-053} Portugal",
      "Kestrel B.V., {Havenkade 22}, {1019 BR} {Amsterdam}, Netherlands.",
    ]);
  });

  describe("in a sentence", () => {
    finds([
      "I live at {2245 Lakeshore Ave} {Apt 3}, {Oakland} CA {94606} and earned 94606 dollars.",
      "Our rental at {88 Rainey St}, {Austin} TX, and the duplex at {12 elm ct}.",
      "Alejandro lived at {123 Valencia Street}, {San Francisco} for all of 2025.",
      "I lived in {San Diego} until May, then moved to {Reno}, Nevada for good.",
      "We moved to {Denver}, CO in May",
      "We moved from {Fresno} to {Oakland} in May 2025.",
      "Lived in {Fresno}, then {Oakland}.",
      "Lived in {Yuba City} all of 2025.",
      "we sold the house on {1408 skyliner summit loop} for 640000",
      "my zip code's {94607}, and {80212} was our old zip",
      "ship to: Jane Roe, {12 Elm Street} {#4}, {Reno} NV {89509-1234}",
      /* The trust is a company's name (orgs.test.ts). */
      "c/o Mesa Example Trust, {5870 Accumulation Court}, {Sacramento}, CA {95814}",
      "my zip is {94607} and my wages were 94607",
    ]);
  });

  describe("broken by the end of a line or by columns", () => {
    finds([
      "her address of record is {2847 Birchwood}\nCrescent, {Madison}, WI\n{53711}. Pub. 590-B says",
      "mail to 2847\n{Birchwood Crescent}, {Santa}\n{Fe}, NM {87505} today",
      "{12500 Greenwood Plaza Boulevard}   148,500.   9,207.\n{Greenwood Village}, CO {80111}   5 Medicare wages",
      "{2847 STUART ST}\n{DENVER}            CO     {80212}",
      "City, town, or post office. If you have a foreign address, see below.   State\n{Oakland}   CA",
      "City or town            State   ZIP code\n{Oakland}                 CA      {94601}",
      "f Employee's address and ZIP code\nCA 800-9429-3    1,000.00",
      "{Austin},      TX {78745}      1,200.00",
      "{Portland}, OR   {97201}      148,500.00",
      "{BURLINGTON}      VT      {05401}",
      "Mailing Address\n{789 Elm St} {Apt 2B} {62704}",
      "Address: {The Old Mill}\nCity: {Stowe}, State: VT, Zip: {05672}",
      /* Two spaces before the ZIP code, as the post office asks for, or a slip of the space bar. */
      "{FORT COLLINS} CO  {80524-1187}",
      "{2417  LARKSPUR HOLLOW RD}\n{FORT COLLINS}  CO {80524}",
      "{903  QUENTIN AVE} {UNIT B}\n{LAS CRUCES}  NM  {88001}",
      "{12 Elm Street}\n{Denver}  CO {80212}    Wages   41,000",
      "{2417  Larkspur  Hollow  Road}  {Apt  6}\n{Fort  Collins},  CO  {80524}",
      "State  Wages\nCO  80524\nNV  89501",
      "Employer  State  Wages\nKroger  CO  80524",
      "Employer   State   Wages\n\nKroger   CO   80524",
      /* A street that ends in "St", which "St. Louis" begins with. */
      "{88 W Tamarack St}\n{Fort Collins}, CO  {80524}",
      "{88 W TAMARACK ST}\n{FORT COLLINS} CO  {80524}",
      "{1204 Elm St}\n{Reno}  NV  {89501}",
      "sent to {1204 Elm Street}, {St}\n{Louis}, MO  {63101}",
      /* What stands right of the street, on a wage statement in one pitch. */
      "{PO BOX 5518}            48,210.55\n{FORT COLLINS} CO  {80524}            2 Federal tax",
      "{PO BOX 5518}    48,210.55\n{FORT COLLINS} CO  {80524}    2 Federal tax",
      "Walmart  TX  75210  4310",
      "W-2s:\nKroger  CO  80524",
      /* The gap of a form before the state, or of its columns, under a label for a town. */
      "City or town, state or province, country, and ZIP or foreign postal code\n{FORT COLLINS}  CO {80524}",
      "City or town, state or province, country, and ZIP or foreign postal code\n{RENO}  NV  {89501}",
      "Return address\n{RENO}   NV {89501-1234}",
      "Here you go:\n{RENO}  NV {89501}",
      "Employer      State   Wages\nWalmart Inc   TX      75210\nTarget        TX       4310",
      /* With no state, as the last line under a street with a name or a label. */
      "Okonedo Adeyemi\n{789 Elm St}\n{Springfield} {62704}",
      "Mailing address: {789 Elm St}, {Apt 4}\n{Springfield} {62704}",
      "I live at {789 Elm St}\n{Springfield} {62704}",
      "We moved in June to {789 Elm St}\n{Tulsa} {74103}",
      "My new address is {789 Elm St}\n{Springfield} {62704}",
      "I moved, it's {789 Elm St}\n{Springfield} {62704}",
      "I live at {789 Elm St}.\nWalmart paid me 38214",
      ...["My home is", "I'm at", "I'm staying at", "I rent", "Please mail it to"].map(
        (lead) => `${lead} {789 Elm St}\n{Tulsa} {74103}`,
      ),
      "I rent out {789 Elm St}\nAirbnb 38214",
      "I live at {789 Elm St}\nIBM: 88214",
      "I live at {789 Elm St}\nDoorDash - 12650",
      "The rental at {789 Elm St}\nAirbnb 38214",
      "I live nearby. The house at {789 Elm St}\nAirbnb 38214",
      "{789 Elm St}\nAirbnb 38214",
      "Rental property\n{789 Elm St}\nHOA 12450",
      "Dana Whitfield\n{789 Elm St}, {Reno}, NV {89501}\nWalmart 38214",
      "I work from home at {789 Elm St}.\nWalmart 38214",
      "{789 Elm St}\nKroger 38214\nTarget 9120",
      "{789 Elm St}\nRepairs 18250",
    ]);
  });

  it("covers the fields of a text of JSON, such as an error's", () => {
    expect(marked(`{"street":"Old Mill","city":"Denver","zip":"80212"}`)).toBe(
      `{"street":"{Old Mill}","city":"{Denver}","zip":"{80212}"}`,
    );
  });

  it("says which part is which, and leaves the name after c/o to the name rules", () => {
    const text = "c/o Jane Roe, 12 Elm Street, Suite 4, Denver, CO 80212";
    expect(findIds(text).map(({ kind, value, explicit }) => [kind, value, explicit])).toEqual([
      ["NAME", "Jane", true],
      ["NAME", "Roe", true],
      ["ADDR", "12 Elm Street", true],
      ["ADDR", "Suite 4", true],
      ["CITY", "Denver", true],
      ["ZIP", "80212", true],
    ]);
  });
});

describe("what only looks like an address", () => {
  it.each([
    /* A state and an amount: no city before it, or no ZIP code of that state. */
    "wages CA 85000 and NY 14500",
    "ACME CORP, CA 94500",
    "Payroll for Reno, NV 89500 and Phoenix, AZ 85000",
    "12 Month Terrace lease, 3 Lane cones for 45 dollars",
    "sold 100 Rocky Mountain High, 200 Lane Bryant, 50 Drive Shack Inc",
    "Paid 100 Nestle, 2000 Roche, Switzerland",
    "2024 Supreme Court decision",
    "2c Section 1202 gain\nStreet address (including apt. no.)",
    "Austin, TX 1099R attached",
    "State wages, CA 94500",
    "Employer   State   Wages\nAcme       CA      94500",
    "15 State CA  12345678  148500  6385",
    "Rental income 80212, repairs 12000",
    /* Numbers and names that are no street. */
    "8 Street address (including apt. no.)",
    "1 Principal place of business",
    "6 City, state, and ZIP code",
    "7 Interest 14500\nDrive safely",
    "my 4 wheel drive truck and a 2 hour court date",
    "3 kids on my street, 5 minutes from a lane",
    "200 Main Street Capital Corp shares",
    "Drove US Highway 71 for 312 miles",
    "4 Wheel Drive truck",
    "The State Highway A fund and the county road fund",
    "18 NUMBER STREET CITY STATE",
    "a 12 page court order, and 3 miles road trips",
    "1,000 State Street SPDR",
    "Description of property (Example: 100 sh. XYZ Co.)   (Mo., day, yr.)",
    "2 Multi-Family Residence   4 Commercial   6 Royalties",
    "If zero or less, enter -0-",
    "Form CT 1040, 2025 Colorado DR 0104",
    "Schedule CA (540) Part II, line 5",
    "Unit 4 of the course, room for 12",
    "bought 12 shares, sold 40 Jan 2025 calls",
    /* A place a rule turns on, or nobody's home. */
    "Campbell County, WY",
    "Lived in Butte County all of 2025.",
    "the Denver, CO sales tax is a local tax",
    "I live in California, and worked from Nevada",
    "moved in May, living in retirement",
    "Jane Roe, MD",
    "WHITFIELD, VIRGINIA",
    "Burlington exists in CA *and* VT",
  ])("%s", (text) => expect(marked(text)).toBe(text));
});

describe("a value that its field names", () => {
  it.each([
    ["address line1", "{The Old Mill}"],
    ["address line1", "{2847 Stuart Street} {Apt 3}"],
    ["identity address street", "{12 rue cler}"],
    ["address line1", "{County Road 312}"],
    ["address line1", "{14 Page Street}"],
    ["address line2", "{Suite 400}"],
    ["identity address apt", "{# 12}"],
    ["identity address city", "{Denver}"],
    ["city", "{Commerce}"],
    ["zip", "{80212}"],
    ["line1", "{The Old Mill}"],
    ["home address", "{The Old Mill}, {Stowe} VT"],
    ["mailing address", "{789 Elm St} {Apt 2B} {62704}"],
    ["residence", "{14 Birch Hill}"],
    ["identity address zip", "{80212-1234}"],
    ["postal code", "{EC2V 7HH}"],
    ["address", "{14 Quay Street}, {Galway H91 X2C4}, Ireland"],
    ["partnership address", "{The Old Mill}, {Stowe}, VT {05672}"],
    ["fund address", "{Bahnhofstrasse 52}, {8001} {Zurich}, Switzerland"],
    ["address", "{8 Marina View} {#21-04}, {Singapore} {018960}"],
    ["name and address", "Nordlys Kartverk AS, {Strandgaten 42}, {5013} {Bergen}, Norway"],
    ["city state zip", "{Dublin 2}, {D02 X285}, Ireland"],
    [
      "partnerships name address city state and zip code",
      "Cobalt LP\n{2 Harbor}\n{Reno}, NV {89501}",
    ],
  ])("%s: %s", (context, expected) => expect(marked(plain(expected), context)).toBe(expected));

  it.each([
    ["identity address state", "CO"],
    ["identity address county", "San Diego"],
    ["country", "Ireland"],
    ["email address", "dana at example dot com"],
    /* By itself it names nothing, and it would be found in every text. */
    ["identity address apt", "B"],
    ["identity address apt", "12"],
    ["address", "same as above"],
    ["address", "N/A"],
    ["zone name", "El Paso, TX"],
    ["irs center", "Ogden, UT"],
    ["zip", "148,500"],
    ["residence", "Los Angeles County"],
    ["line 2", "Blue Ridge Fund"],
    ["line1", "148500"],
  ])("leaves %s: %s", (context, text) => expect(marked(text, context)).toBe(text));
});

describe("an answer to a question", () => {
  it.each([
    ["What's your home address?", "{2847 stuart}, {denver} {80212}"],
    ["What's your home address?", "{2847 Stuart Street}, {Apt 3}, {Denver}, CO {80212}"],
    ["What is your mailing address?", "{12 Rue Cler}, {Paris} {75007}, France"],
    ["Got it. Where do you live?", "in {oakland}"],
    ["Which city do you live in?", "{oakland}, ca"],
    ["What is your ZIP code?", "{80212}"],
    ["What's your name and address?", "Dana Whitfield, {12 old mill}, {stowe} vt"],
    [
      "What's your name, date of birth and home address?",
      "Dana Whitfield, 04/12/1982, {2245 Lakeshore Ave} {Apt 3}, {Oakland} CA {94606}",
    ],
    ["What's your home address?", "{2245 Lakeshore Ave}\n{#3}\n{Oakland}\nCA\n{94606}"],
    ["What's your mailing address?", "{po box 12} {homer} alaska"],
    ["Where is the business located?", "{Boise} Idaho"],
    ["Which city did you live in?", "{Reno}, Nevada until June, then {Oakland}"],
    ["If not, where else did you live?", "no, I was in {Tucson} until May"],
    [
      "What's the rental's address, and the rent?",
      "{1408 skyliner summit loop}, {bend} OR, 24000 a year",
    ],
    ["What were your wages, and what's your zip?", "85000 and {94606}"],
  ])("%s %s", (question, expected) => expect(marked(plain(expected), question)).toBe(expected));

  it.each([
    ["What's your home address?", "same as last year"],
    ["What's your home address?", "no change"],
    ["What's your email address?", "dana at example dot com"],
    ["What was the rent, and what's the address?", "$2400 monthly"],
    ["What were your wages?", "80212"],
    ["Which city do you live in?", "I'd rather not say"],
  ])("%s leaves %s", (question, answer) => expect(marked(answer, question)).toBe(answer));

  it("does not take a pasted form for an answer", () => {
    const form = "Lot 12 AAPL 100 shares\n".repeat(40);
    expect(marked(form, "What's your address?")).toBe(form);
  });
});
