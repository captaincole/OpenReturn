import { describe, expect, it } from "vitest";
import { findIds } from "../../../../src/mastra/redact/find";
import { labelFromPrint } from "../../../../src/mastra/redact/idFields";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";

/*
 * A name nobody has seen yet, by what says that one stands there: a field, a label,
 * a question, or the words around it. Each word of a name is found by itself, and an
 * initial or a suffix is left. What must not be taken for a name is as long a list.
 */

const names = (text: string, context = "") =>
  findIds(text, context)
    .filter(({ kind }) => kind === "NAME")
    .map(({ value }) => value);

/* What stands under a label that was left blank is the next label. */
it.each([
  "Additional information (see instructions)",
  "Class of stock",
  "First-Year Certification",
])("%j under the label of a name is print", (text) => {
  expect(findIds(text, "if joint tax return spouses first name")).toEqual([]);
});

describe("under a label or in a field", () => {
  it.each([
    [
      "Employee's first name and initial  Last name  Suff.",
      "MAGNUS E HALVORSEN-NG",
      ["MAGNUS", "HALVORSEN-NG"],
    ],
    [
      "RECIPIENT'S name, street address (including apt. no.)",
      "WHITFIELD, DANA R\n12 Elm St\nReno, NV 89501",
      ["WHITFIELD", "DANA"],
    ],
    ["PAYER'S/BORROWER'S name", "Dana & Lee Whitfield", ["Dana", "Lee", "Whitfield"]],
    [
      "RECIPIENT'S name",
      "DANA WHITFIELD\nLEE B WHITFIELD\nONE MAIN PLAZA",
      ["DANA", "WHITFIELD", "LEE", "WHITFIELD"],
    ],
    [
      "1 Name (as shown on your income tax return)",
      "María José de la Cruz Jr.",
      ["María", "José", "de la Cruz"],
    ],
    ["Box 1. Name", "SEÁN O'BRIEN III", ["SEÁN", "O'BRIEN"]],
    ["Last name", "Long", ["Long"]],
    ["Spouse's first name and middle initial", "May", ["May"]],
    ["first name", "dana", ["dana"]],
    ["identity name last", "van Buren", ["van Buren"]],
    ["identity name last", "child", ["child"]],
    ["identity name last", "Whitfie1d", ["Whitfie1d"]],
    ["Your signature", "Will Price", ["Will", "Price"]],
    ["Account Holder", "Cher Okonedo", ["Cher", "Okonedo"]],
    ["RECIPIENT", "Dana A. Whitfield\n1500 Example Street", ["Dana", "Whitfield"]],
    ["Name", "李明", ["李明"]],
  ])("%j: %j", (label, value, expected) => {
    expect(names(value, labelFromPrint(label))).toEqual(expected);
  });

  it.each([
    ["first name", "J"],
    ["first name", "unknown"],
    ["Employee's first name and initial", "Last name"],
    ["Employee's first name and initial", "Street address (including apt. no.)"],
    ["c Employer's name, address, and ZIP code", "5 Medicare wages and tips"],
    ["Your first name and middle initial, last name", "Your social security number"],
    ["RECIPIENT'S name", "2847 Stuart Street"],
    ["Preparer", "Self-employed"],
    ["Form name", "Schedule Whitfield"],
    ["20 Locality name", "Whitfield"],
    ["name", "Form 1040"],
    ["1 Wages", "Okonedo Adeyemi"],
  ])("%j: nothing in %j", (label, value) => {
    expect(names(value, labelFromPrint(label))).toEqual([]);
  });

  it("in a line of print, and in a field quoted inside a text", () => {
    expect(names("Your signature: Dana Whitfield    Your occupation: Mechanical Engineer")).toEqual(
      ["Dana", "Whitfield"],
    );
    expect(names("Owner  :  Okonedo Adeyemi")).toEqual(["Okonedo", "Adeyemi"]);
    expect(names("Account: 12  Holder: Dana Whitfield | Partner: PRICE, WILL T.")).toEqual([
      "Dana",
      "Whitfield",
      "PRICE",
      "WILL",
    ]);
    expect(names("Preparer's name Amanda Chen, CPA  PTIN P01234567")).toEqual(["Amanda", "Chen"]);
    expect(names('rejected: {"lastName":"may","box1":5}')).toEqual(["may"]);
  });

  it("below its label by the columns of a text alone", () => {
    const pasted = [
      "e Employee's first name and initial   Last name      Suff.",
      "",
      "Debbie                                Long",
      "",
      "389 Davant Street",
    ].join("\n");
    expect(names(pasted)).toEqual(["Debbie", "Long"]);
    expect(names(pasted.replace("Debbie", "Apple "))).toEqual(["Apple", "Long"]);
    expect(names("RECIPIENT'S name\nStreet address (including apt. no.)\n12 Elm St")).toEqual([]);
  });
});

describe("where a value under a label begins and ends", () => {
  it.each([
    "(Okonedo Adeyemi)",
    '"Okonedo Adeyemi"',
    "\u201cOkonedo Adeyemi\u201d",
    "*Okonedo Adeyemi*",
    "\u2022 Okonedo Adeyemi",
    "Okonedo Adeyemi]",
    "- Okonedo Adeyemi",
  ])("%s", (value) => {
    const expected = ["Okonedo", "Adeyemi"];
    expect(names(`Taxpayer: ${value}\nTax year: 2025`)).toEqual(expected);
    expect(names(value, labelFromPrint("RECIPIENT'S name"))).toEqual(expected);
    expect(names(`Form 1098\nRECIPIENT'S name\n${value}\n88 Tannery Row\n`)).toEqual(expected);
    expect(names(`My wife ${value} works`)).toEqual(expected);
  });

  it("past the number of its row in a list of people, and not of the next box", () => {
    for (const number of ["23", "2.", "01"])
      expect(
        names(`Name of covered individual(s)     SSN\n${number} Okonedo Banks     666-22-9518`),
      ).toEqual(["Okonedo", "Banks"]);
    expect(names("1 Name\n2 Trade or Business\n3 Class of Stock")).toEqual([]);
    for (const number of ["(1)", "1:", "Line 1", "1,"])
      expect(
        names(`Name of covered individual(s)     SSN\n${number} Bin Yu     666-22-9518`),
        number,
      ).toEqual(["Bin Yu"]);
  });

  it("with a line of another column between two names", () => {
    const joint = `PAYER'S/BORROWER'S name        4 Refund of interest
Okonedo Adeyemi
                               6 Points paid
& BJUKN HALVERSEN`;
    expect(names(joint)).toEqual(["Okonedo", "Adeyemi", "BJUKN", "HALVERSEN"]);
    expect(names(joint.replace("& BJUKN HALVERSEN", "New York"))).toEqual(["Okonedo", "Adeyemi"]);
  });

  it("beside its label in a row of contacts", () => {
    const row = (label: string) =>
      `${label}      Okonedo Adeyemi     Lee Banks      Customer Service`;
    expect(names(row("Contact"))).toEqual(["Okonedo", "Adeyemi", "Lee", "Banks"]);
    expect(names("Name      Relationship     Trade or Business")).toEqual([]);
    expect(findIds("Real Estate Broker (B)\nNMLS ID      Contact")).toEqual([]);
    expect(names("Okonedo Adeyemi", "your financial advisor")).toEqual(["Okonedo", "Adeyemi"]);
  });

  it("in a row of two names, though all words of one are others too", () => {
    expect(names("Name     Okonedo Adeyemi     Per Oh")).toEqual([
      "Okonedo",
      "Adeyemi",
      "Per",
      "Oh",
    ]);
    expect(names("Name     Lee Banks     Social Security")).toEqual(["Lee", "Banks"]);
    expect(names("Contact     Lee Banks     Office Manager")).toEqual(["Lee", "Banks"]);
  });

  it("in the columns of two people, each row", () => {
    const row = (...cells: string[]) =>
      cells
        .map((cell) => cell.padEnd(20))
        .join("")
        .trimEnd();
    for (const [one, other] of [
      ["Taxpayer", "Spouse"],
      ["You", "Your spouse"],
      ["Primary", "Secondary"],
      ["Taxpayer 1", "Taxpayer 2"],
      ["PRIMARY TAXPAYER", "JOINT FILER"],
    ]) {
      const table = [
        row("", one, other),
        row("First name", "Okonedo", "Grant"),
        row("Last name:", "Adeyemi", "Price"),
        row("Occupation", "Nurse", "Teacher"),
        row("Company name", "Kroger", "Target"),
      ].join("\n");
      expect(names(table), other).toEqual(["Okonedo", "Grant", "Adeyemi", "Price"]);
      const people = [
        row("", "First name", "Last name"),
        row(one, "Okonedo", "Adeyemi"),
        row(other, "Grant", "Price"),
      ].join("\n");
      expect(names(people).sort(), other).toEqual(["Adeyemi", "Grant", "Okonedo", "Price"]);
    }
    /* With no head over them, by the one that is a name for sure. */
    expect(names("Last name\tAdeyemi\tPrice\tFiling status\tJoint")).toEqual(["Adeyemi", "Price"]);
    expect(names("First name     Last name     Age     Grade")).toEqual([]);
    expect(names("Employee's name     Position     Hours")).toEqual([]);
    expect(names("Shareholder's name     California     FEIN")).toEqual([]);
  });

  it("and not the label and value to the right of a name", () => {
    for (const next of [
      "Location     Denver",
      "Residency     New York",
      "Pay Frequency     Biweekly",
      "Risk Profile     Moderate",
      "Occupancy     Primary Residence",
    ])
      for (const label of ["Employee name", "Patient's name"])
        expect(names(`${label}     Okonedo Adeyemi     ${next}`), next).toEqual([
          "Okonedo",
          "Adeyemi",
        ]);
    expect(names("Last name     Adeyemi     Location     Denver")).toEqual(["Adeyemi"]);
    for (const state of ["Georgia", "VIRGINIA", "Ohio"])
      expect(names(`Employee name   Okonedo Adeyemi   Location   ${state}`)).toEqual([
        "Okonedo",
        "Adeyemi",
      ]);
    expect(names("First name   Lee   Virginia")).toEqual(["Lee", "Virginia"]);
    /* One that is a word too, in its own field. */
    for (const last of ["Adeyemi", "Brown", "King", "Page"])
      for (const gap of ["  ", "\t"])
        for (const row of [
          ["Last name", last, "First name", "Dana", "SSN", "666-12-3456"],
          ["First name", "Dana", "Last name", last],
          ["Last name", last, "Date of birth", "04/12/1982"],
        ])
          expect(names(row.join(gap)), row.join(" ")).toContain(last);
    expect(names("First name\tDana\nLast name\tBrown\nPhone\t5")).toEqual(["Dana", "Brown"]);
    for (const head of ["First name   Last name   Teacher   Room", "Last name   Birthday   Class"])
      expect(names(head)).toEqual([]);
    expect(names("Employee name     Okonedo Adeyemi     Supervisor     Lee Banks")).toEqual([
      "Okonedo",
      "Adeyemi",
      "Lee",
      "Banks",
    ]);
    const pair = "           Taxpayer     Spouse\nName     Okonedo Adeyemi     Virginia Price";
    expect(names(`${pair}     Colorado`)).toEqual(["Okonedo", "Adeyemi", "Virginia", "Price"]);
  });

  it("up to the next label on its line", () => {
    for (const label of ["Name:", "Recipient:", "Client:", "Received from:", "Recipient"])
      for (const next of [
        "Phone: 505-555-0186",
        "TIN: 666-12-3456",
        "Tax year 2024",
        "Date 02/03/2025",
        "Address: 12 Oak St",
        "e-mail: x@example.org",
        "Invoice No. 4471",
        "Acct. No. 8841",
        "Policy No. KM-884120",
        "Check #1023",
        "Loan # 8841",
        "Amount $240.50",
        "Donation $240.50",
        "$240.50",
        "March 14, 2025",
        "For the year 2024",
      ])
        expect(names(`${label} Okonedo Adeyemi ${next}`), `${label} ${next}`).toEqual([
          "Okonedo",
          "Adeyemi",
        ]);
    /* With a colon a name is one whatever follows. */
    for (const label of ["Name:", "Patient:", "Donor:", "Student:", "Bill To:", "Received from:"])
      for (const next of [
        "Date of Service March 3, 2025",
        "Statement Closing Date March 3, 2025",
        "Total Amount Paid This Year $640.00",
        "Year-to-Date $640.00",
        "Tuition & Fees $4,000.00",
        "Co-pay $40.00",
        "Check#1023",
        "Paid by Check No. 1023",
        "Paid in Full, thank you",
      ])
        expect(names(`${label} Okonedo Adeyemi ${next}`), `${label} ${next}`).toEqual([
          "Okonedo",
          "Adeyemi",
        ]);
    expect(names("Client: Okonedo Adeyemi Spouse: Haruki Price")).toEqual([
      "Okonedo",
      "Adeyemi",
      "Haruki",
      "Price",
    ]);
    expect(names("Last name: Price Phone: 505-555-0186")).toEqual(["Price"]);
    expect(names("Name: Dana Lee Price $240.50")).toEqual(["Dana", "Lee", "Price"]);
    expect(names("Received from: Rose Banks Check No. 1023")).toEqual(["Rose", "Banks"]);
    expect(names("For: Taekwondo Classes $300")).toEqual([]);
    expect(names("For: Kestrel Mesa in 2024")).toEqual([]);
    expect(names("Total: 5\nClient: Okonedo Adeyemi")).toEqual(["Okonedo", "Adeyemi"]);
    expect(names("Your signature: X   Your occupation: UX Research Consultant")).toEqual([]);
    expect(names("Recipient: Grace Medical Center Account: 5")).toEqual([]);
    expect(names("Payer: Colorado Department of Revenue")).toEqual([]);
    /* A firm or what the money is for goes on. */
    expect(names("Bill To: Kestrel Mesa Dental of Reno")).toEqual([]);
    expect(names("Bill To: Dana Whitfield, LLC $500")).toEqual([]);
    expect(names("Employer: Kestrel Mesa of Reno")).toEqual([]);
  });

  it("on the line for a signature, up to its date", () => {
    for (const label of ["ERO's signature", "Your signature", "Spouse's signature", "Signature X"])
      for (const gap of [" ", "    "])
        expect(names(`${label}${gap}Okonedo Adeyemi${gap}Date 03/12/2025`), label).toEqual([
          "Okonedo",
          "Adeyemi",
        ]);
    expect(names("Your signature    Date    Your occupation    Spouse's signature")).toEqual([]);
    expect(names("IRS e-file Signature Authorization")).toEqual([]);
  });

  it.each([
    "Cardholder",
    "Lessee",
    "Emergency contact",
    "Authorized signer",
    "Household member",
    "Signed by",
    "Reviewed by",
    "Notary",
  ])("after %j", (label) => {
    expect(names(`${label}: Okonedo Adeyemi`)).toEqual(["Okonedo", "Adeyemi"]);
    expect(names(`${label}: 12 months`)).toEqual([]);
  });
  it("whose label says how to write it, or that says who it is", () => {
    expect(names("Name (Last, First): Okonedo, Chidi")).toEqual(["Okonedo", "Chidi"]);
    expect(names('between Okonedo Adeyemi ("Landlord") and Lee Banks ("Tenant")')).toEqual([
      "Okonedo",
      "Adeyemi",
      "Lee",
      "Banks",
    ]);
    expect(names("Okonedo Adeyemi, Treasurer")).toEqual(["Okonedo", "Adeyemi"]);
    expect(names("Best regards,\nBin Yu")).toEqual(["Bin Yu"]);
    expect(names("The Landlord, Tenant and Borrower agree")).toEqual([]);
  });

  /* Short names, and names that are words: Vietnamese, Chinese, Korean and English ones. */
  it.each([
    "Yi Xu",
    "My Le",
    "AN VO",
    "Bin Yu",
    "Hoa Do",
    "Tin Vo",
    "Price Winters",
    "Stone Fields",
  ])("%s, two words as good as any", (name) => {
    const words = name === "Bin Yu" ? [name] : name.split(" ");
    expect(names(`Patient Name: ${name}\nVisit: 4/1/2025`)).toEqual(words);
    expect(names(name, "employees name")).toEqual(words);
    expect(names(`RECIPIENT'S name\n88 Tannery Row\nDayton, OH 45419\n${name}\n`)).toEqual(words);
  });
  it.each(["Yi Xu", "Hoa Do", "Vy Ho"])("%s where only the party is named", (name) => {
    expect(names(name, "borrower")).toEqual(name.split(" "));
    expect(names(`I'm ${name}, SSN 666-22-9518`)).toEqual(name.split(" "));
  });
  it.each([
    "Responsible Party",
    "Parent/Guardian",
    "Subscriber",
    "Owner of Record",
    "Property Owner",
    "Received from",
    "Donated by",
    "Make checks payable to",
    "Co-borrower",
    "Property owner or managing agent",
  ])("under %j, which names a party", (label) => {
    expect(names("Okonedo Adeyemi", labelFromPrint(label))).toEqual(["Okonedo", "Adeyemi"]);
    expect(names(`${label}: Dana Whitfield`)).toEqual(["Dana", "Whitfield"]);
    expect(names("Policy Terms", labelFromPrint(label))).toEqual([]);
  });
  it.each(["Trade Description: Farming", "Additional information", "Not Provided", "TX ID: 42"])(
    "none in %j",
    (next) => expect(names(`Patient Name: ${next}`)).toEqual([]),
  );
});

describe("with no label, by where it stands", () => {
  it("over an address with two spaces before its ZIP code, as the post office asks for", () => {
    const address = "2417  LARKSPUR HOLLOW RD\nFORT COLLINS CO  80524-1187";
    expect(names(`OKONEDO ADEYEMI\n${address}`)).toEqual(["OKONEDO", "ADEYEMI"]);
  });

  it("over an address, as in the window of an envelope", () => {
    const over = (...lines: string[]) =>
      names([...lines, "12 ELM ST", "RENO, NV 89501"].join("\n"));
    expect(over("OKONEDO ADEYEMI")).toEqual(["OKONEDO", "ADEYEMI"]);
    expect(over("DANA R WHITFIELD & LEE WHITFIELD JTWROS")).toEqual([
      "DANA",
      "WHITFIELD",
      "LEE",
      "WHITFIELD",
    ]);
    /* As a tax roll has them. */
    expect(over("BANKS HOPE L & GRANT")).toEqual(["BANKS", "HOPE", "GRANT"]);
    expect(names("or Christian Science practitioner")).toEqual([]);
    expect(over("Grant & May Long", "c/o Okonedo Adeyemi")).toEqual([
      "Grant",
      "May",
      "Long",
      "Okonedo",
      "Adeyemi",
    ]);
    expect(over("To: Okonedo Adeyemi")).toEqual(["Okonedo", "Adeyemi"]);
    expect(over("INTERNAL REVENUE SERVICE")).toEqual([]);
    expect(over("Capitol Brokerage")).toEqual([]);
    /* A line that only another column has stands between them. */
    expect(over("OKONEDO ADEYEMI", `${" ".repeat(40)}$18,473.00`)).toEqual(["OKONEDO", "ADEYEMI"]);
  });

  it("in every row of a table that lists people", () => {
    const table = [
      "Dependents",
      "(1) First name   Last name       (2) Social security number  (3) Relationship",
      "Theo             Whitfield       666-12-3456                 Son",
      "Mia Rose         Whitfield       666-12-3457                 Daughter",
      "Will             Price           666-12-3458                 Foster child",
      "",
      "Page 1 of 2",
    ].join("\n");
    expect(names(table)).toEqual([
      "Theo",
      "Whitfield",
      "Mia",
      "Rose",
      "Whitfield",
      "Will",
      "Price",
    ]);
  });

  it("across the wide gap that a scan leaves inside it, and not into the next column", () => {
    expect(names("RECIPIENT'S name\nMARCUS   J    THORNFIELD")).toEqual(["MARCUS", "THORNFIELD"]);
    expect(names("Catherine  1  Thornfield")).toEqual(["Catherine", "Thornfield"]);
    expect(names("Name\nDana        Engineer")).toEqual(["Dana"]);
  });

  it.each([
    ["Mr. and Mrs. Okonedo", ["Okonedo"]],
    [
      "This confirms that Ms. Zoë Ångström and Mr. José Ñúñez-Muñoz work here.",
      ["Zoë", "Ångström", "José", "Ñúñez-Muñoz"],
    ],
    ["Also paid Dr. Okonedo $400", ["Okonedo"]],
    ["Signed: /s/ Dana R. Whitfield, Trustee", ["Dana", "Whitfield"]],
    ["DANA WHITFIELD\n2025 TAX RETURN", ["DANA", "WHITFIELD"]],
    ["Holder WHITFIELD, DANA R since 2019", ["WHITFIELD", "DANA"]],
    ["Mark Whitfield and April Okonedo own it", ["Mark", "Whitfield", "April", "Okonedo"]],
    [
      "Sold to: Mary-Kate O'Shaughnessy-Van der Berg III",
      ["Mary-Kate", "O'Shaughnessy-Van der Berg"],
    ],
    ["dana whitfield and lee okonkwo, married", ["dana", "whitfield", "lee", "okonkwo"]],
    ["Dana's W-2 is attached. Could Theo file by himself?", ["Dana", "Theo"]],
    /* A state's code in small letters is a word, and one in capitals may be too. */
    ["We hired Dana Whitfield in March.", ["Dana", "Whitfield"]],
    ["Either Dana or Lee can claim the kids.", ["Dana", "Lee"]],
    ["Jenny Ma is my sister", ["Jenny", "Ma"]],
    ["KEVIN NG OR\nAMY NG", ["KEVIN", "NG", "AMY", "NG"]],
    /* What the sentence says after it makes no firm of it. */
    ["Linda Brown is our bank manager", ["Linda", "Brown"]],
    ["Maria Long runs the daycare center", ["Maria", "Long"]],
    ["The W-2 says 'Tyler Kowalski'", ["Tyler", "Kowalski"]],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));

  it.each([
    "We moved from Austin to Madison, then to Charlotte, NC.",
    "I live at 12 Grant Ave in San Diego. Used to live in Virginia Beach.",
    "1347 Carson Street, Jackson Heights",
    "a 1099-B from Charles Schwab and one from Morgan Stanley",
    "Powder River Ethanol Plant",
    "Sierra Savings Bank",
    "We moved to MARION, OH and then to Jackson MS",
    "JACKSON OR 97301",
    "Sierra Bouldering Park",
    "The grant was taxable. Will it change my bill? May I deduct it? Mark it as done.",
    "Page 3 shows Long Term gains. Price per share was $12.",
    "12 Elm Dr. Reno",
    "Sent from my iPhone",
  ])("nothing in %j", (text) => expect(names(text)).toEqual([]));
});

describe("in what people type", () => {
  it.each([
    ["I'm Dana", ["Dana"]],
    ["i'm dana whitfield, hi", ["dana", "whitfield"]],
    ["My name's Priya and my wife is Lee Okonkwo", ["Priya", "Lee", "Okonkwo"]],
    ["my wife lee and I file jointly", ["lee"]],
    ["our kids are Theo and Mia", ["Theo", "Mia"]],
    ["our kids are Theo (7), Mia (4) and May", ["Theo", "Mia", "May"]],
    ["our kids are dana okonedo and temilade", ["dana", "okonedo", "temilade"]],
    ["my son Will turned 17", ["Will"]],
    ["My ex-husband Bill claims our son Max", ["Bill", "Max"]],
    ["Wife: Lee Whitfield, Husband: Grant Whitfield", ["Lee", "Whitfield", "Grant", "Whitfield"]],
    ["Will Price here. I need help.", ["Will", "Price"]],
    ["I'm Abdul-Rahman al-Farouq bin Salman", ["Abdul-Rahman", "al-Farouq", "bin Salman"]],
    ["my daughter Hope is in college", ["Hope"]],
    ["Lee and I bought a house", ["Lee"]],
    ["Dana (my wife) earned 5000", ["Dana"]],
    ["the SSN of Dana Whitfield is 666-12-3456", ["Dana", "Whitfield"]],
    ["WHITFIELD, DANA R (SSN 666-12-3456)", ["WHITFIELD", "DANA"]],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));

  it.each([
    "my wife works at a school",
    "my wife is Canadian",
    "My wife. She moved here in May.",
    "my son will turn 17 in May",
    "my daughter may move out",
    "MY SON WILL TURN 17 IN MAY",
    "My Husband Works at Target",
    "my wife recieved a 1099",
    "my kids are in daycare",
    "i'm married",
    "I'm self employed",
    "I'm HOH",
    "I'm in Oakland",
    "This is my W-2",
    "it's correct",
    "Form W-2 Wage and Tax Statement",
    "the spouse's or RDP's income",
    "your son, daughter, stepson, or brother-in-law",
  ])("nothing in %j", (text) => expect(names(text)).toEqual([]));
});

describe("in a reply to a question for a name", () => {
  const FIRST = "Hi! I'm Cade. What's your first name, and are we filing for 2025?";
  const SPOUSE = "Got it. What is your spouse's full name and date of birth?";
  const KIDS = "Do you have any dependents? Please give me their names and birth dates.";
  it.each([
    [FIRST, "dana", ["dana"]],
    [FIRST, "Will, yes", ["Will"]],
    [FIRST, "will", ["will"]],
    [FIRST, "grant here, yes", ["grant"]],
    [FIRST, "priyanka", ["priyanka"]],
    [FIRST, "Okonedo. yes, 2025", ["Okonedo"]],
    [FIRST, "Sure, it's Dana and yes for 2025", ["Dana"]],
    [SPOUSE, "lee whitfield 4/12/82", ["lee", "whitfield"]],
    [SPOUSE, "Grant Long, May 3 1980", ["Grant", "Long"]],
    [KIDS, "theo and mia, 3/1/2015 and 5/2/2018", ["theo", "mia"]],
    [KIDS, "just my mother, Ruth", ["Ruth"]],
    [FIRST, "yes, 2025", []],
    [SPOUSE, "I'm not married", []],
    [KIDS, "No kids", []],
    [KIDS, "Yes - my son lives with me full time", []],
    [FIRST, "it's grant, yes", ["grant"]],
    [SPOUSE, "Name: Lee Whitfield\nBorn: 4/12/82", ["Lee", "Whitfield"]],
    [KIDS, "Theo, Mia, and baby Rose", ["Theo", "Mia", "Rose"]],
    ["What is the name of your employer?", "Okonedo's Diner", []],
    ["What were your wages?", "will send", []],
  ])("%j: %j", (question, reply, expected) => {
    expect(names(reply, replyContext(question))).toEqual(expected);
  });

  const LIST =
    "I need a few details:\n\n1. Your **full legal name**\n2. Your job\n3. Your last name before";
  it.each([
    [LIST, "Okonedo Adeyemi, nurse, Banks", ["Okonedo", "Adeyemi", "Banks"]],
    [LIST, "linda brown, nurse, price", ["linda", "brown", "price"]],
    [LIST, "1. Rose Banks\n2. Mason\n3. ng", ["Rose", "Banks", "ng"]],
    ["To start:\n- Occupation\n- Full name", "Baker, Price Winters", ["Price", "Winters"]],
    ["Your last name, please?", "Banks", ["Banks"]],
    ["Got it. **Last name** next.", "Ng", ["Ng"]],
    ["Let's start with the basics: your full legal name.", "rose banks", ["rose", "banks"]],
    ["Could you give me your surname?", "Long", ["Long"]],
    ["Who am I speaking with?", "Price Winters", ["Price", "Winters"]],
    ["Whose W-2 is this?", "Okonedo's", ["Okonedo"]],
    ["Which of you has the HSA?", "Banks", ["Banks"]],
    ["Which county do you live in?", "Harris", []],
    ["What county is that in?", "I'm in Travis County", []],
    ["What's your occupation?", "Mason", []],
    ["Which states did you live in?", "Dana: Texas", ["Dana"]],
  ])("of several, or put in another way: %j: %j", (question, reply, expected) => {
    expect(names(reply, replyContext(question)).sort()).toEqual([...expected].sort());
  });

  /* The head of a list is no item of it, and "Occupation?" at its end asks nothing of the first part. */
  const ITEMS = "\n1. Your full legal name\n2. Your date of birth\n3. Your occupation";
  it.each([
    `Could you give me the following?${ITEMS}`,
    `Please send me the following.${ITEMS.replaceAll(/\d\./g, "-")}`,
    `Ready to start? I need three things:${ITEMS}`,
    "Let's get the basics down.\n- **Full legal name**\n- **Date of birth**\n- **Occupation**",
    "Name? Date of birth? Occupation?",
    "Let's start with the basics:\nYour full legal name?\nYour date of birth?\nYour occupation?",
    ...["**1.", "a.", "(1)", "(a)", "1\uFE0F\u20E3", "\u2705", "\u2013"].map(
      (mark) => `Please send me:${ITEMS.replaceAll(/\d\./g, mark)}`,
    ),
    "Let's set up your return.\n\n**Full legal name**\n\n**Date of birth**\n\n**Occupation**",
    "A few basics to begin:\n\n**Full legal name:**\n**Date of birth:**\n**Occupation:**",
    "### About you\nFull legal name:\nDate of birth:\nOccupation:",
    "I need:\n1. Full legal name:\n2. Date of birth:\n3. Occupation:",
  ])("whatever stands over the list or before its items: %j", (question) => {
    for (const name of ["Okonedo Adeyemi", "Marcus Holloway", "Rose Banks", "Will Power"])
      for (const [before, between] of [
        ["", ", "],
        ["1. ", "\n"],
      ])
        expect(
          names(`${before}${name}${between}4/5/1980${between}nurse`, replyContext(question)),
        ).toEqual(name.split(" "));
    expect(names("Marcus Holloway, nurse", replyContext(question))).toEqual(["Marcus", "Holloway"]);
  });

  it.each([
    "Is this W-2 from your job or your spouse's job?",
    "Who had the second job?",
    "Which of the two jobs is this, and who worked there?",
    "Who lived in that state?",
    "Was the state refund yours or your spouse's?",
    "From which job is it, yours or your husband's?",
    "Which dependent had the summer job?",
    "Which of them had the job?",
    "Which taxpayer lived in another state?",
    "Whom was the state refund for?",
  ])("that has a job or a state in it and is answered by a person: %j", (question) => {
    for (const name of ["Marcus Holloway", "Rosalind"])
      expect(names(name, replyContext(question))).toEqual(name.split(" "));
  });
  /* What stands over the list may be a question too. */
  it("a list with ticks, but not one of what is done over a question of its own", () => {
    const list = "\u2705 Name\n\u2705 Date of birth";
    for (const question of [`Let's begin!\n${list}`, `How about the basics?\n${list}`])
      expect(names("Okonedo Adeyemi", replyContext(question))).toEqual(["Okonedo", "Adeyemi"]);
    for (const done of [list, "- Name: done\n- Date of birth: done", "1. Name on file"])
      expect(
        names("Georgia", replyContext(`So far:\n${done}\n\nWhich state did you live in?`)),
      ).toEqual([]);
    const other = `So far I have:\n${list}\n\nDo you have any other income?`;
    expect(names("Yes, gambling winnings", replyContext(other))).toEqual([]);
    const next = `So far I have:\n${list}\n\nLooks good so far! What is your occupation?`;
    expect(names("Truck driver", replyContext(next))).toEqual([]);
    /* Ticks may be the marks of what is asked for. */
    for (const question of [
      `To file I still need:\n${list}\n\nWhat should I put on the return?`,
      `${list}\n\nDo you have any questions?`,
      `${list}\n\nSound good?`,
      `${list}\n\nShall we go in order?`,
    ])
      expect(names("Okonedo Adeyemi, 04/12/1982", replyContext(question)), question).toEqual([
        "Okonedo",
        "Adeyemi",
      ]);
  });
  it.each([
    "What do you do for work?",
    "Which state?",
    "- Your occupation",
    "And the county?",
    "Which other county was it?",
  ])("but not of a job or a place: %j", (question) =>
    expect(names("Mason", replyContext(question))).toEqual([]),
  );
});

describe("in the prose of a statement", () => {
  it.each([
    [
      "This statement is provided to Magnus Eirik Halvorsen-Ng for tax-year 2024.",
      ["Magnus", "Eirik", "Halvorsen-Ng"],
    ],
    ["the co-applicant spouse HALVORSEN-NG, PRIYA A (SSN 666-22-9518)", ["HALVORSEN-NG", "PRIYA"]],
    [
      "Direct inquiries to case representative ROBERT T HALSTEAD at 802-555-0101",
      ["ROBERT", "HALSTEAD"],
    ],
    [
      "Your assigned Account Executive is Margaret Whitfield (AE ID AE-4729)",
      ["Margaret", "Whitfield"],
    ],
    [
      "the representative payee on file: Marcus Edward Voorhees of",
      ["Marcus", "Edward", "Voorhees"],
    ],
    ["prepared by Heather K. Whitcomb.", ["Heather", "Whitcomb"]],
    ["Dear Dana,", ["Dana"]],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));

  it("where a line of prose ends inside the name, and not across the columns of a form", () => {
    expect(
      names(
        "payments to the claimant of record were reported to claimant Marcus\nEdward Voorhees in full",
      ),
    ).toEqual(["Marcus", "Edward", "Voorhees"]);
    expect(names("Copy B For Recipient      San Francisco, CA 94105")).toEqual([]);
    expect(names("For Donor\n  Clovis, CA 93611")).toEqual([]);
    expect(names("claimed by WHITFIELD, DANA J Investment income")).toEqual(["WHITFIELD", "DANA"]);
    expect(names("claimed by WHITFIELD, DANA S. As of the date")).toEqual(["WHITFIELD", "DANA"]);
    const holder = "Account: CWP-AC-7948213   Holder of record: Magnus E. Halvorsen-Ng";
    expect(names(`${holder}\nTrade Date CUSIP Description`)).toEqual(["Magnus", "Halvorsen-Ng"]);
  });

  it.each([
    "Martin L. King Blvd, Denver, CO 80212",
    "Limited partner or other LLC member",
    "Member FINRA/SIPC. Customer service: 612-555-0178",
    "call the IRS at 1-800-829-1040. Notice to Employee. Refer to the separate instructions.",
    "Austin,     TX 78745",
    "City or town\nMadison",
    "Student Privacy and FERPA Disclosure Notice",
    "itemized in the attached partner package. Tax matters partner is",
    "To remove your name from the registry contact Donate Life California directly.",
    "furnished to the Internal Revenue Service, or reported to Form 1040",
  ])("nothing in %j", (text) => expect(names(text)).toEqual([]));
});
