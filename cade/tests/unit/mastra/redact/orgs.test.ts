import { describe, expect, it } from "vitest";
import { findAllIds, findIds, withTokens } from "../../../../src/mastra/redact/find";
import { labelFromPrint } from "../../../../src/mastra/redact/idFields";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import { orgKey } from "../../../../src/mastra/redact/knownOrgs";

/*
 * The names of employers, payers and schools: one value for the whole name. What must
 * stay readable is as long a list: public bodies, securities, kinds of companies, and
 * the ordinary words that a name such as Best Buy is made of.
 */

const orgs = (text: string, context = "") =>
  findIds(text, context)
    .filter(({ kind }) => kind === "ORG")
    .map(({ value }) => value);

describe("the name of a company", () => {
  it.each([
    [
      "c Employer's name, address, and ZIP code",
      "Pinnacle MedTech Innovations Inc.\n12500 Plaza Blvd",
      ["Pinnacle MedTech Innovations Inc."],
    ],
    ["PAYER'S name", "Best Buy", ["Best Buy"]],
    ["FILER'S name, street address", "Stowe Mountain Academy", ["Stowe Mountain Academy"]],
    ["RECIPIENT'S name", "WHITFIELD FAMILY TRUST", ["WHITFIELD FAMILY TRUST"]],
    ["RECIPIENT'S/LENDER'S name", "Bank of the West (BMO)", ["Bank of the West"]],
    ["payer name", "5 Star Cleaning", ["5 Star Cleaning"]],
    ["", "Sunflower Hill Preschool   12 Elm St", ["Sunflower Hill Preschool"]],
    ["", "Part II 28 A Tidewater Kelp Partners LP", ["Tidewater Kelp Partners LP"]],
    ["", "we pay Little Oaks Daycare", ["Little Oaks Daycare"]],
    ["", "Credit for Child Care, Day Care Expenses, the kids' preschool", []],
    ["employer name", "Acme Widgets", ["Acme Widgets"]],
    ["lender name", "Target", ["Target"]],
    ["PAYER'S name", "Best Buy 4455667788", ["Best Buy"]],
  ])("under %j: %j", (label, value, expected) => {
    expect(orgs(value, labelFromPrint(label))).toEqual(expected);
  });

  it.each([
    ["PAYER'S name", "1 Reportable winnings"],
    ["PAYER'S name", "Payer's RTN"],
    ["PAYER'S name", "Street address (including apt. no.)"],
    ["PAYER", "RECIPIENT"],
    ["PAYER'S name", "2847 Stuart Street"],
    ["PAYER'S name", "Denver, CO 80212"],
    ["Business name/disregarded entity name", "3 Federal tax classification (check one):"],
    ["Name of partnership/entity name", "I2 Retirement plan (IRA/SEP/Keogh)"],
    ["entity name", "Trust/estate"],
    ["PAYER'S name", "Dana Whitfield"],
    ["(b) Employer", "(c) Excess inclusion from"],
    ["Employer's name, address, and ZIP code", "Batch #02871"],
    ["PAYER'S name", "WHITFIELD, DANA R"],
    ["Form name", "Acme Widgets"],
    ["entity type name", "LLC"],
    ["entity name", "S corporation"],
    ["description", "Apple Inc."],
  ])("under %j nothing in %j", (label, value) => {
    expect(orgs(value, labelFromPrint(label))).toEqual([]);
  });

  it("over its address, on one line or two", () => {
    expect(orgs("Valley Comfort Heating & Air\n20 Oak Ave\nSan Jose, CA 95113")).toEqual([
      "Valley Comfort Heating & Air",
    ]);
    const label = "c Employer's name, address, and ZIP code";
    const lines = "THE LELAND STANFORD\nJUNIOR UNIVERSITY\n450 SERRA MALL\nSTANFORD, CA 94305";
    expect(orgs(`${label}\n${lines}`)).toEqual(["THE LELAND STANFORD", "JUNIOR UNIVERSITY"]);
  });

  it("over an address on one line, around the same middle or edge", () => {
    const address = "88 Mill Street, Bend, OR 97701 | (541) 555-0177";
    expect(orgs(`Okonedo & Daughters Tax\n${address}\n\nClient: Lee`)).toEqual([
      "Okonedo & Daughters Tax",
    ]);
    expect(orgs(`${" ".repeat(14)}Bright Beginnings\n${address}`)).toEqual(["Bright Beginnings"]);
    for (const heading of ["Overnight Mail", "Rental Property 1", "Travis County Tax Office"])
      expect(orgs(`${heading}\n${address}`)).toEqual([]);
  });

  it.each([
    ["Bright Beginnings\n(512) 555-0101", ["Bright Beginnings"]],
    ["Okonedo Tax Prep\ntaxes@okonedo.example\n\nEngagement letter", ["Okonedo Tax Prep"]],
    ["Coldwater Vet          INVOICE\nDate 03/14/2024", ["Coldwater Vet"]],
    ["Morgan Stanley\nCONSOLIDATED 1099 TAX STATEMENT", ["Morgan Stanley"]],
    ["Okonedo Adeyemi      Receipt", ["Okonedo Adeyemi"]],
    ["St. Adeyemi Parish\nContribution Statement", ["St. Adeyemi Parish"]],
    ["Customer Service\n(512) 555-0100", []],
    ["Closing Disclosure\nStatement date 6/1/2024", []],
    ["Form 1040\nU.S. Individual Income Tax Return\n(800) 829-1040", []],
    ["Notes\nBright Beginnings\n(512) 555-0101", []],
  ])("at the head of a page: %j", (text, expected) => {
    const page = { boxed: [], whole: () => true };
    const found = findAllIds(text, [], "", page).filter(({ kind }) => kind === "ORG");
    expect(found.map(({ value }) => value)).toEqual(expected);
  });

  it("and not in the first line of a message", () => {
    expect(orgs("Hey there Cade\nwrong 1099, a letter")).toEqual([]);
  });

  it("with no dash that parts it from its address", () => {
    expect(orgs("Okonedo Basin Minerals \u2014\n12 Elm St\nReno, NV 89501")).toEqual([
      "Okonedo Basin Minerals",
    ]);
  });

  it("where a scan parts it, or puts another column's line under it", () => {
    const label = "PAYER'S name, street address";
    expect(orgs(`${label}\nAlamo    Title    Company`)).toEqual(["Alamo", "Title", "Company"]);
    expect(orgs(`${label}\nTexas Workforce     Commission`)).toEqual([]);
    const column = `${" ".repeat(40)}$18,473.00`;
    expect(orgs(`Stowe Mountain Works\n${column}\n127 Mountain Road\nStowe, VT 05672`)).toEqual([
      "Stowe Mountain Works",
    ]);
    expect(orgs("Beacon Education Loan Services\n100 Edison Pl\nReno, NV 89501")).toEqual([
      "Beacon Education Loan Services",
    ]);
  });

  it.each([
    ["Payer: Charles Schwab & Co., Inc.     Account: 12", ["Charles Schwab & Co., Inc."]],
    ["Employer: Best Buy", ["Best Buy"]],
    ["Employer: Kestrel Mesa Phone: 505-555-0186", ["Kestrel Mesa"]],
    ["Employer  : Best Buy", ["Best Buy"]],
    ["Cottonwood Mineral Partners LP allocated it", ["Cottonwood Mineral Partners LP"]],
    ["held at Bank of America, N.A. since 2019", ["Bank of America, N.A."]],
    ["prepared for the student by Stowe Mountain Academy. The", ["Stowe Mountain Academy"]],
    ["Dana Whitfield Consulting LLC", ["Dana Whitfield Consulting LLC"]],
    ["Member of Acme Widgets LLC", ["Acme Widgets LLC"]],
    ["The Partnership, Acme Widgets LLC, has made the", ["Acme Widgets LLC"]],
    [
      "I have a W-2 from Acme and 1099s from Schwab and Fidelity. OK?",
      ["Acme", "Schwab", "Fidelity"],
    ],
    ["I work at Best Buy", ["Best Buy"]],
    ["i work at google, my wife works for kaiser permanente", ["google", "kaiser permanente"]],
    ["my savings at Capitol-4455667788", ["Capitol"]],
    ["my w2 from amazon shows 85000", ["amazon"]],
    ["two W-2s, one from Kroger and one from Meijer", ["Kroger", "Meijer"]],
    ["We bank with Wells Fargo, and my IRA is at Fidelity", ["Wells Fargo", "Fidelity"]],
    ["Send it to Bank of America, account 12", ["Bank of America"]],
    ["I pay tuition to University of Texas at Austin Page 2", ["University of Texas at Austin"]],
    [
      "a 1099-B from Charles Schwab, an account at Morgan Stanley",
      ["Charles Schwab", "Morgan Stanley"],
    ],
    ["Okonedo Plumbing paid me $4,000", ["Okonedo Plumbing"]],
    ["here's my Wells Fargo 1099-INT and the Vanguard Roth IRA", ["Vanguard", "Wells Fargo"]],
    ["Edward Jones is my broker, our daycare is Tiny Sprouts", ["Edward Jones", "Tiny Sprouts"]],
    [
      "Mia goes to Tiny Sprouts, I drive for Zentrix, tuition at Baylor",
      ["Tiny Sprouts", "Zentrix", "Baylor"],
    ],
    ["gave 1200 to Okonedo Shelter", ["Okonedo Shelter"]],
    ["Both W-2s: Zentrix and Halvorn", ["Zentrix", "Halvorn"]],
    ["my bank is Chase", ["Chase"]],
    ["Okonedo withheld too much, interest from Halvorn", ["Okonedo", "Halvorn"]],
  ])("in %j", (text, expected) => expect(orgs(text).sort()).toEqual([...expected].sort()));

  it("unless names.ts knows it for a person's", () => {
    const kinds = (text: string) => findIds(text).map(({ kind, value }) => `${kind} ${value}`);
    expect(kinds("Rafael sent me a 1099")).toEqual(["NAME Rafael"]);
    expect(kinds("my mom Rosa Okonedo gave me 10,000")).toEqual(["NAME Rosa", "NAME Okonedo"]);
    expect(kinds("Okonedo's W-2 is in")).toEqual(["NAME Okonedo"]);
    expect(kinds("a 1099 from Jordan Lee")).toEqual(["ORG Jordan", "NAME Lee"]);
  });

  /* A date, cents, a site or "note" on its line makes no security of it. */
  it.each([
    ["maria@example.com. Employer Okonedo Widgets LLC, EIN 98-7654321.", "Okonedo Widgets LLC"],
    ["Acorn Learning Center   www.acorn.example.com   (512) 555-0101", "Acorn Learning Center"],
    ["Garza Family Dental LLC     Invoice 1,204.50", "Garza Family Dental LLC"],
    ["Adeyemi Widgets LLC   01/31/2025", "Adeyemi Widgets LLC"],
    ["Adeyemi Academy, Inc.     68,412.55     4,241.58", "Adeyemi Academy, Inc."],
    ["a mortgage note with Hill Country Credit Union.", "Hill Country Credit Union"],
    ["Sold by: Sunridge Solar LLC  Rep: Lee", "Sunridge Solar LLC"],
    ["I own 40% of Okonedo Holdings LLC", "Okonedo Holdings LLC"],
  ])("in %j", (text, name) => expect(orgs(text)).toEqual([name]));

  it.each([
    ["Manager: Lee, Okonedo Property Management", "Okonedo Property Management"],
    ["Director of Giving, Larkspur Animal Rescue", "Larkspur Animal Rescue"],
    ["LITTLE ACORNS CHILD CARE", "LITTLE ACORNS CHILD CARE"],
    ["my W-2, Adeyemi Dental Group (box 1)", "Adeyemi Dental Group"],
    ["paid by Tidewater Energy Raters LLC", "Tidewater Energy Raters LLC"],
    ["Schedule C, Okonedo Consulting", "Okonedo Consulting"],
    ["If Adeyemi Bank had", "Adeyemi Bank"],
    ["Does 1st Source Bank also send one?", "1st Source Bank"],
    ["i got it from Okonedo Widgets llc", "Okonedo Widgets llc"],
  ])("by what it does in %j", (text, name) => expect(orgs(text)).toEqual([name]));

  it("where prose breaks a line inside it, and not across two short lines", () => {
    const line = "provided to the limited partner of record by Cottonwood Mineral";
    expect(orgs(`${line}\nPartners LP, with details`)).toEqual([
      "Cottonwood Mineral",
      "Partners LP",
    ]);
    expect(orgs("Account Statement\nAcme Brokerage LLC")).toEqual(["Acme Brokerage LLC"]);
  });

  it("as the answer to a question for it", () => {
    const EMPLOYER = replyContext("Thanks. What's the name of your employer?");
    const BANK = replyContext("Which bank is it, and what's the account number?");
    expect(orgs("Best Buy", EMPLOYER)).toEqual(["Best Buy"]);
    expect(orgs("it's dana's diner, since 2019", EMPLOYER)).toEqual(["dana's diner"]);
    expect(orgs("Chase, 4455667788", BANK)).toEqual(["Chase"]);
    expect(orgs("Capitol 4455667788", BANK)).toEqual(["Capitol"]);
    expect(orgs("I'm retired", EMPLOYER)).toEqual([]);
    expect(orgs("none", EMPLOYER)).toEqual([]);
    expect(orgs("City of San Jose", EMPLOYER)).toEqual([]);
    expect(orgs("I have two: Kroger and Best Buy", EMPLOYER).sort()).toEqual([
      "Best Buy",
      "Kroger",
    ]);
    for (const reply of ["why do you need it?", "ok", "my mother in law", "I'll upload it later"])
      expect(orgs(reply, EMPLOYER)).toEqual([]);
    expect(orgs("Best Buy", replyContext("Did you sell any stock?"))).toEqual([]);
  });

  it.each([
    "Which employers did you have?",
    "Where did your wife work last year?",
    "Do you have another W-2?",
    "Who paid you the interest?",
    "Which charity?",
    "I need two things:\n1. Your employer's name\n2. Your job there",
  ])("as the answer to %j", (question) => {
    for (const [reply, names] of [
      ["Yes, from Panera", ["Panera"]],
      ["Sage & Clay", ["Sage & Clay"]],
      ["Discover", ["Discover"]],
      ["Yes", []],
      ["the IRS", []],
      ["just one", []],
    ] as const)
      expect(orgs(reply, replyContext(question)), reply).toEqual(names);
  });
});

/* One name each, and none of what is said of it. */
describe("in an answer with more in it than names", () => {
  const WHERE = "Who did you work for in 2025?";
  it.each([
    [WHERE, "Target till August then Sysco", ["Target", "Sysco"]],
    [WHERE, "Panera and Chipotle", ["Panera", "Chipotle"]],
    [
      "1. Your employer's name\n2. Your wages",
      "Discover and Capital One",
      ["Discover", "Capital One"],
    ],
    [WHERE, "Little Acorns from March to August", ["Little Acorns"]],
    [
      WHERE,
      "Barnes and Noble, Smith and Sons Plumbing",
      ["Barnes and Noble", "Smith and Sons Plumbing"],
    ],
    [WHERE, "Pier 1 Imports", ["Pier 1 Imports"]],
    [WHERE, "Jack in the Box in Duluth", ["Jack in the Box"]],
    ["Who's your employer?", "Target full time and Uber on weekends", ["Target", "Uber"]],
    ["Which charities did you give to?", "Habitat for Humanity", ["Habitat for Humanity"]],
    [
      "What bank should the refund go to?",
      "bank: Umpqua Bank, checking 3300918827",
      ["Umpqua Bank"],
    ],
  ])("%j: %j", (question, reply, expected) =>
    expect(orgs(reply, replyContext(question))).toEqual(expected),
  );
});

it.each([
  "Around 300",
  "About 300",
  "Mine 41,000 and hers 38,000",
  "Savings 412.18",
  "Dividends 80, Interest 20",
  "Gross 5,000, Net 4,000",
  "Box 1 says 41000",
  "Texas 5000",
])("no word beside an amount is a payer: %j", (reply) => {
  for (const question of ["Which banks paid you, and how much?", "Who paid you the interest?"])
    expect(orgs(reply, replyContext(question))).toEqual([]);
});

describe("where a firm is", () => {
  const kinds = (text: string) => findIds(text).map(({ kind, value }) => `${kind} ${value}`);
  it.each([
    ["I work at Amazon, Seattle WA", ["ORG Amazon", "CITY Seattle"]],
    ["a W-2 from Okonedo Foods, Everett, WA", ["ORG Okonedo Foods", "CITY Everett"]],
    ["a W-2 from Acme, Portland Oregon", ["ORG Acme", "CITY Portland"]],
    ["I worked in Spokane, WA", ["CITY Spokane"]],
    ["I worked at Kroger, Target", ["ORG Kroger", "ORG Target"]],
    ["I bank with Chase, Texas", ["ORG Chase"]],
    ["I live in New York, NY", ["CITY New York"]],
    ["If you worked in American Samoa, Guam or", []],
  ])("%j", (text, expected) => expect(kinds(text)).toEqual(expected));
});

describe("in a list of sales", () => {
  /* Real CUSIPs of nine digits: they pass their own check digit, as one SSN in ten does. */
  it.each(["Security name / CUSIP", "Symbol    Security ID    Date sold    Proceeds"])(
    "what was sold is no employer, and its number no SSN: %j",
    (head) => {
      const text = `${head}\nDEERE & CO  244199105   03/14/2025   42,825.68\nPFIZER INC  717081103   03/14/2025   12.00`;
      expect(findIds(text)).toEqual([]);
      expect(findIds(`${text}\nSSN 666129518, 666-22-9518`)).toHaveLength(2);
      expect(findIds(`${text}\nSSN: 244199105`)).toHaveLength(1);
    },
  );
  it("the class of a business on a W-9 is none", () => {
    const label = labelFromPrint(
      "3a Check the box for federal tax classification of the entity/individual whose name is entered on line 1.",
    );
    expect(findIds("Individual / Sole proprietor / SMLLC", label)).toEqual([]);
  });
});

describe("a number or a trade before the name", () => {
  it.each([
    ["1 Okonedo National Bank      45.12", ["Okonedo National Bank"]],
    ["2 W-2s: 1 Acme Widgets LLC, 1 Hill Farms Inc", ["Acme Widgets LLC", "Hill Farms Inc"]],
    ["1st Okonedo Bank paid me 45,000", ["1st Okonedo Bank"]],
    ["BUY 50 ABC Corp Pref", []],
    ["50 ABC Corp @ 95.00", []],
    ["SOLD 200 ACME HOLDINGS LLC @ 12.10", []],
    ["50 ABC Corp    05/03/2020   01/02/2025  5,185.00   4,750.00", []],
  ])("%j", (text, expected) => expect(orgs(text)).toEqual(expected));
});

describe("what stays readable", () => {
  /* The tax turns on who these are. */
  it.each([
    "United States Treasury",
    "U.S. Treasury Direct",
    "Internal Revenue Service",
    "Social Security Administration",
    "California Franchise Tax Board",
    "CA EMPLOYMENT DEVELOPMENT DEPARTMENT",
    "Texas Workforce Commission",
    "Vermont Department of Taxes",
    "Centennial State Revenue Office",
    "State of California",
    "City and County of San Francisco",
    "Los Angeles Unified School District",
    "Bay Area Water District",
    "Triborough Bridge and Tunnel Authority Municipal Bonds",
    "Defense Finance and Accounting Service",
    "Office of Personnel Management",
    "Oregon Employment Department",
    "Virginia Employment Commission",
    "Job Service North Dakota",
    "Collin County Treasurer",
    "Pierce County Assessor-Treasurer",
    "Missouri Lottery",
    "Alaska Permanent Fund Division",
  ])("the public body %j", (name) => {
    expect(orgs(name, "payers name street address")).toEqual([]);
    expect(orgs(name, "payer name")).toEqual([]);
    expect(orgs(`I got a 1099 from ${name}`)).toEqual([]);
  });

  /* The state decides the tax, so none may hide in a name, whatever stands behind it. */
  it("every state, alone and with what of it pays or is paid", () => {
    const states =
      "Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming".split(
        ",",
      );
    const next = ["$240.00", "2024", "04/15/2025", "March 3, 2025", "Check No. 1041", "TIN: 1", ""];
    const hidden: string[] = [];
    let turn = 0;
    for (const label of ["Payer:", "Payee:", "Paid to:", "Recipient:", "Name:"])
      for (const body of [
        "",
        " Department of Revenue",
        " Dept. of Labor",
        " Division of Taxation",
        " Franchise Tax Board",
        " State Income Tax",
        " Estimated Tax",
        " Refund",
        " Lottery",
      ])
        for (const state of states) {
          turn += 1;
          /* Two of them are first names too: alone before a date they may be a child's. */
          const line = `${label} ${state}${body} ${body ? next[turn % next.length] : "$240.00"}`;
          if (findIds(line).some(({ kind }) => /NAME|ORG/.test(kind))) hidden.push(line);
        }
    expect(hidden).toEqual([]);
    expect(findIds("Employee: Georgia Department: Sales").map(({ value }) => value)).toEqual([
      "Georgia",
    ]);
    const people = "Name: Georgia Okonedo $240.00\nFirst name: Virginia Last name: Price";
    expect(findIds(people).map(({ value }) => value)).toEqual([
      "Georgia",
      "Okonedo",
      "Virginia",
      "Price",
    ]);
    /* With no label behind it, a state in a field for a person is who is meant. */
    const last = "First name: Okonedo\nLast name: Washington";
    expect(findIds(last).map(({ value }) => value)).toEqual(["Okonedo", "Washington"]);
    expect(findIds("Taxpayer last name: Washington").map(({ value }) => value)).toEqual([
      "Washington",
    ]);
    expect(findIds("Resident: Georgia")).toEqual([]);
    expect(orgs("Payer: Texas Roadhouse $240.00")).toEqual(["Texas Roadhouse"]);
    for (const firm of ["Virginia Office Supply", "TEXAS OFFICE PRODUCTS"])
      expect(orgs(`Employer: ${firm}`)).toEqual([firm]);
    expect(orgs("Employer: Fresno Unified School District $240.00")).toEqual([]);
    for (const body of [
      "New York State",
      "Railroad Retirement Board",
      "United States Treasury",
      "City of Reno",
    ])
      expect(findIds(`Payer: ${body} $240.00`)).toEqual([]);
  });

  it.each(["For questions regarding this K-1, contact:", "To: Dana Whitfield", "Direct: 555-0184"])(
    "%j over an address",
    (line) => expect(orgs(`${line}\n12 Elm St\nReno, NV 89501`)).toEqual([]),
  );

  it("the securities that someone holds or sold", () => {
    const trades = [
      "Description                 Quantity   Date acquired  Date sold   Proceeds",
      "NVIDIA CORP                 100        01/02/2024     03/04/2025  12,000.00",
      "MICROSOFT CORP COM",
      "CUSIP: 594918104  Symbol: MSFT",
      "VANGUARD TREASURY MONEY MARKET FUND",
      "FIDELITY EMERGING MARKETS INDEX FUND",
      "AAPL Apple Inc.        150.000   $192.53   $28,879.50",
      "Microsoft Corp.   594918104   120   $ 50,460.00",
      "100 sh OKONEDO CORP",
      "OKONEDO CORP CL B",
      "OKONEDO CORP NOTE 4.5% DUE 08/10/33",
    ].join("\n");
    expect(orgs(trades)).toEqual([]);
    expect(orgs("I sold 100 shares of Apple Inc. and exercised options in Stripe, Inc.")).toEqual(
      [],
    );
  });

  it.each([
    "A limited partner or other LLC member. A Single-Member LLC. An S Corporation.",
    "The Company shall pay the Bank. A California LLC.",
    "Boulder, CO 80301",
    "my W-2 from work, a 1099 from January, a statement from my IRA",
    "I work at home for myself",
    "a loan from my dad, an account from Mom, one from last year, another from March",
    "a refund from Texas, insurance through healthcare.gov, the job at Schedule C",
    "for informational purposes",
    "my Roth IRA, the Social Security statement, a PTEP account, the Texas mortgage",
    "Final K-1 attached. Corrected 1099 attached. Consolidated 1099 attached",
    "interest from Treasury bonds. I paid FICA and Medicare. We paid California tax. I joined in June. Congress gave us a break",
    "My employer is remote. The school is public. I drive for work. Which 1099 do I need?",
    "Payoff of First Mortgage Loan. Total Amount of the PTEP Group",
    "the American Rescue Plan Act, Health Insurance, Property Management, Uniformed Services",
  ])("%j", (text) => expect(orgs(text)).toEqual([]));
});

describe("a known company", () => {
  const vault = [
    "Best Buy",
    "Self Storage LLC",
    "Target",
    "Pinnacle MedTech Innovations Inc.",
    "First Street Bank",
    "EduFinance",
    "1st Source Bank",
  ].map((value) => ({ kind: "ORG" as const, value }));
  const found = (text: string) => {
    const matches = findAllIds(text, vault)
      .filter(({ kind }) => kind === "ORG")
      .map((match) => ({ ...match, token: `<${match.value}>` }));
    return [...withTokens(text, matches).matchAll(/<([^>]+)>/g)].map(([, name]) => name);
  };

  it.each([
    [
      "Best Buy's W-2, BEST BUY CO., INC., w2.best-buy.wages",
      ["Best Buy", "BEST BUY CO., INC.", "best-buy"],
    ],
    ["the best-buy-2025.pdf file", ["best-buy"]],
    ["pinnacle medtech innovations and Pinnacle", ["pinnacle medtech innovations", "Pinnacle"]],
    ["account.pinnacle-medtech-innovations-inc.interest", ["pinnacle-medtech-innovations-inc"]],
    ["account.first-street-bank.interest", ["first-street-bank"]],
    ["SELF STORAGE, L.L.C. and Self Storage", ["SELF STORAGE, L.L.C.", "Self Storage"]],
    ["Target Corporation", ["Target Corporation"]],
    ["account.1st-source-bank.interest", ["1st-source-bank"]],
    ["EDUFINANCE and EduFinance", ["EDUFINANCE", "EduFinance"]],
  ])("in %j", (text, expected) => expect(found(text)).toEqual(expected));

  it.each([
    "the best buy is a self storage unit on first street",
    "the pinnacle of a career, a target date, Target date fund",
    "First, Street address",
    "Pinnacle, CO 80111",
  ])("and not in %j", (text) => expect(found(text)).toEqual([]));

  it("is two where only what they do differs", () => {
    expect(orgKey("Alder Services LLC")).not.toBe(orgKey("Alder Holdings LLC"));
    expect(orgKey("Okonedo Child Care")).toBe(orgKey("Okonedo"));
  });

  it("has one number however it is written", () => {
    expect(orgKey("Charles Schwab & Co., Inc.")).toBe(orgKey("CHARLES SCHWAB"));
    expect(orgKey("The Acme Company")).toBe(orgKey("acme"));
    expect(orgKey("Mountain Crest Federal Credit Union")).toBe(
      orgKey("mountain-crest-federal-credit-union"),
    );
    expect(orgKey("Bank of America, N.A.")).toBe(orgKey("Bank of America"));
    expect(orgKey("First Street Bank")).not.toBe(orgKey("First Avenue Bank"));
  });

  it("is one value with the person's name inside it", () => {
    const known = [
      ...vault,
      { kind: "NAME" as const, value: "Dana" },
      { kind: "ORG" as const, value: "Dana Consulting LLC" },
    ];
    const kinds = findAllIds("Dana owns Dana Consulting LLC", known).map(({ kind, value }) => [
      kind,
      value,
    ]);
    expect(kinds).toEqual([
      ["NAME", "Dana"],
      ["ORG", "Dana Consulting LLC"],
    ]);
  });
});
