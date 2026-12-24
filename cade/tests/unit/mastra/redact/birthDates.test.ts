import { describe, expect, it } from "vitest";
import { findAllIds, findKnownValues, maskIds } from "../../../../src/mastra/redact/find";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import { KINDS } from "../../../../src/mastra/redact/kinds";
import { heldIdsIn } from "../../../../src/mastra/redact/outboundCheck";
import { Names } from "../../../../src/mastra/redact/tokens";
import { numbersIn } from "./numbers";

/*
 * Which dates are birth dates. A wrong yes hides a date the tax turns on, a wrong
 * no sends a birthday, so both sides are here in equal measure.
 */

const found = (text: string, context = "") => numbersIn(text, context).map(({ value }) => value);
const answered = (reply: string, message: string) => found(reply, replyContext(message));
const THIS_YEAR = new Date().getFullYear();

describe("a date with a birth date's label", () => {
  it.each<[string, string[]]>([
    ["DOB: 04/17/1982", ["04/17/1982"]],
    ["D.O.B. Emma 5/6/2015", ["5/6/2015"]],
    ["Date of birth (mm/dd/yyyy): 4-17-1982", ["4-17-1982"]],
    ["Birth date 1982-04-17", ["1982-04-17"]],
    ["Date  of birth: 04/17/1982", ["04/17/1982"]],
    ["Date of  birth\n04/17/1982", ["04/17/1982"]],
    ["Date  of birth     Wages\n04/17/1982        41,000", ["04/17/1982"]],
    ["Fecha de nacimiento: 04/17/1982", ["04/17/1982"]],
    ["I was born on April 17, 1982 in Houston", ["April 17, 1982"]],
    ["born in St. Louis, Mo. on 17 Apr 1982", ["17 Apr 1982"]],
    ["my birthday is April 17", ["April 17"]],
    ["born the 17th of April, 1982", ["17th of April, 1982"]],
    ["born 04 17 1982", ["04 17 1982"]],
    ["DOB for Emma: 04172015", ["04172015"]],
    ["4/17/82 is my birthday", ["4/17/82"]],
    ["04/17/1982 (DOB)", ["04/17/1982"]],
    ["4/17/1982 is my wife's date of birth", ["4/17/1982"]],
    ["Dates of birth: me 4/17/1982, my wife 5/6/1984", ["4/17/1982", "5/6/1984"]],
    ["DOBs 4/17/1982 and 5/6/1984", ["4/17/1982", "5/6/1984"]],
    ["DOB [DOB-1982-1], Emma 5/6/2015", ["5/6/2015"]],
    [
      '{"dob":"1982-04-17","dateOfBirth":"1984-05-06","taxpayerDob":"04/18/1982"}',
      ["1982-04-17", "1984-05-06", "04/18/1982"],
    ],
    /* No day of any month, and still what the label says. */
    ["Birth date: 13/45/1982", ["13/45/1982"]],
    /* No label, and people write it so. */
    ["Two kids: Emma 5/6/2015 and Liam (7/8/2018)", ["5/6/2015", "7/8/2018"]],
    ["my son Liam, 7/8/2018, lived with me since 1/1/2020", ["7/8/2018"]],
    ["Kids: Emma 5/6/2015, Liam 7/8/2018", ["5/6/2015", "7/8/2018"]],
    ["We had a baby on March 3, 2025", ["March 3, 2025"]],
    ["we had our first child, Emma, on 3/3/2025", ["3/3/2025"]],
    ["the baby came on 3/3/2025", ["3/3/2025"]],
  ])("%j", (text, values) => expect(found(text)).toEqual(values));
});

describe("another date stays readable", () => {
  it.each([
    "Placed in service 01/15/2025, sold 06/30/2025",
    "Acquired April 12, 2019",
    "Date: 04/12/2025",
    "We married 6/1/2010",
    "He died 3/2/2025",
    "Date of death: 03/02/2025",
    "We adopted our son on 5/6/2025",
    "Coverage start 01/01/2025, coverage end 12/31/2025",
    "Were born before January 2, 1961",
    "born after January 1, 2008",
    "the child was born in 2015",
    "3 Child's year of birth   Year 2015",
    "birth certificate issued 5/1/1990",
    "Trade date 03/14/2025, settled 03/17/2025",
    "Dependent care paid 6/1/2025",
    "child support since 6/1/2025",
    "Exam 4/12/1982",
    "we had a baby in 2024 and bought the house 5/6/2025",
    "I had a child support payment on 5/6/2025",
    "Children 5/6/2025",
  ])("%j", (text) => expect(found(text)).toEqual([]));

  it.each<[string, string[]]>([
    ["born 4/12/1950, died 3/2/2025", ["4/12/1950"]],
    ["DOB 4/12/1982, married 6/1/2010, bought the house 7/1/2015", ["4/12/1982"]],
    ["DOB 4/12/1982, graduated 5/20/2004", ["4/12/1982"]],
    ["DOB [DOB-1982-1], graduated 5/20/2004", []],
    ["DOB 04/12/1982 ISS 05/06/2020 EXP 04/12/2028", ["04/12/1982"]],
    ["DOB 4/12/1982 Naturalized 5/6/2001", ["4/12/1982"]],
    ["DOB 4/12/1950 Rollover 7/8/2018 Contribution 7/9/2018", ["4/12/1950"]],
    /* A name all the same. */
    ["DOB Grant 4/12/2015", ["4/12/2015"]],
    ["Date signed 04/12/2025 DOB 5/6/1984", ["5/6/1984"]],
    ["Hired 1/2/2020. Date of birth 5/6/1984. Left 1/2/2025.", ["5/6/1984"]],
  ])("beside a birth date: %j", (text, values) => expect(found(text)).toEqual(values));
});

describe("a date in a field", () => {
  it.each(["dob", "identity dob", "date of birth", "spouse birth date"])("%j holds one", (field) =>
    expect(found("1982-04-17", field)).toEqual(["1982-04-17"]),
  );
  it.each(["trade date", "policy start date", "date of death", "placed with you", "value"])(
    "%j holds none",
    (field) => expect(found("1982-04-17", field)).toEqual([]),
  );
});

describe("a date in answer to Cade", () => {
  it.each<[string, string, string[]]>([
    ["4/17/82", "What's your date of birth?", ["4/17/82"]],
    ["April 17", "When were you born?", ["April 17"]],
    ["the date is 4/17/1982", "What's your date of birth?", ["4/17/1982"]],
    [
      "04171982, 4455667788",
      "What are your DOB and your account number?",
      ["04171982", "4455667788"],
    ],
    ["engineer, 4/17/1982", "I need:\n- your date of birth\n- your occupation", ["4/17/1982"]],
    [
      "4/17/82, hers is 5/6/84. We married 6/1/2010.",
      "What are your dates of birth? And how much was the rent?",
      ["4/17/82", "5/6/84"],
    ],
    [
      "17 April 1982",
      "The date of birth can be read two ways. Can you write it with the month as a word?",
      ["17 April 1982"],
    ],
    ["6/1/2015", "I saved your date of birth. When did you buy the house?", []],
    ["6/1/2015", "Is [DOB-1982-1] right, and when did you buy the house?", []],
  ])("%j to %j", (reply, message, values) => expect(answered(reply, message)).toEqual(values));
});

/* A form gives an item its label once, and then says how to fill it in. */
describe("a date that fills in an item of a form", () => {
  const item =
    "8 Date of birth (mm/dd/yyyy). If born after 2006 and the child is younger than you,";
  it.each<[string, string[], string[]]>([
    [
      "at the end of a long line",
      ["DOB (mm/dd/yyyy) If your qualifying person is 19 or older in 2025, go to 3a.   02/07/2011"],
      ["02/07/2011"],
    ],
    [
      "in a row of one child each",
      [
        "     Social security number      400-00-4549",
        " 3   Date of birth      06/03/2025      08/09/2013",
      ],
      ["06/03/2025", "08/09/2013"],
    ],
    [
      "under a label of two lines",
      [item, "  skip line 9a and line 9b; go to line 10.", "      12/24/2021        03/28/2025"],
      ["12/24/2021", "03/28/2025"],
    ],
    [
      "right of the last label of the line above",
      [
        "Home address   Apartment number  Date of birth",
        " 1508 Elm Drive                                 02/11/1994",
      ],
      ["02/11/1994"],
    ],
    [
      "with periods in the label",
      ["Spouse's D.O.B. (see page 2)", "      4/12/1982"],
      ["4/12/1982"],
    ],
    [
      "but not in the next item",
      [item, "  skip line 9.", "9 Date you moved in, if not all year", "      12/24/2021"],
      [],
    ],
    [
      "but not beside other labels",
      ["Date of birth   Enrolled on", " 4/12/1982      5/6/2020"],
      ["4/12/1982"],
    ],
    [
      "but not in prose",
      ["My date of birth is on the card I sent, and the house", "we bought on   5/6/2020"],
      [],
    ],
    [
      "but not far to its right",
      ["Date of birth", `Signed for the estate ${" ".repeat(40)}12/31/2025`],
      [],
    ],
  ])("%s", (_, lines, values) => {
    expect(found(lines.join("\n")).filter((value) => value.includes("/"))).toEqual(values);
  });
});

/* A list pasted with its columns: the head over a date says what it is. */
describe("a date in a column", () => {
  const table = [
    "Name          Date of      Coverage     Coverage",
    "              birth        start date   end date",
    "Dana Reyes    04/12/1982   01/01/2025   12/31/2025",
    "",
    "Lee Reyes     05/06/2015   01/01/2025   12/31/2025",
    "Kim Reyes                  03/01/2025   12/31/2025",
  ].join("\n");
  it("is what its head says, some lines up", () => {
    expect(found(table)).toEqual(["04/12/1982", "05/06/2015"]);
  });
  it("is what the head right over it says, where the one beside it reaches in", () => {
    const heads = "Name of covered individual(s)  Date of birth\n";
    expect(found(`${heads}Okonedo Adeyemi             04/12/2015`)).toEqual(["04/12/2015"]);
  });
  it("stands beside its name too", () => {
    expect(found("Name, date of birth\nEmma Reyes 5/6/2015\nLiam 7/8/2018")).toEqual([
      "5/6/2015",
      "7/8/2018",
    ]);
  });
  it("or in a list under a heading, two on a line", () => {
    const list = "Emma 5/6/2015, Liam 7/8/2018\n\u2022 Kim 1/2/2020 \u2022 Noah 3/4/2021";
    const all = ["5/6/2015", "7/8/2018", "1/2/2020", "3/4/2021"];
    expect(found(`Here are the kids' birthdays:\n${list}`)).toEqual(all);
    expect(found(`Trades:\n${list}`)).toEqual([]);
    expect(found("Date of birth, start date:\n4/12/1982, 5/6/2020")).toEqual(["4/12/1982"]);
  });
  it("but not in a line of prose under one", () => {
    expect(found("my date of birth is on the card.\nthe card was made on 07/08/2019")).toEqual([]);
  });
  it("is found once: a token changes nothing on the next request", () => {
    const [once] = maskIds([table]).texts;
    expect(found(once)).toEqual([]);
  });
});

describe("a birth date on file", () => {
  const known = [{ kind: "DOB" as const, value: "04/12/1982" }];
  it.each([
    "4/12/1982",
    "4/12/82",
    "04-12-1982",
    "04.12.1982",
    "1982-04-12",
    "April 12, 1982",
    "Apr. 12th 1982",
    "12 April 1982",
    "12-APR-1982",
    "04121982",
    "19820412",
    "1982-04-12T00:00:00Z",
  ])("is found as %j, with no label", (text) => {
    expect(findKnownValues(`see ${text} above`, known)).toHaveLength(1);
  });

  it.each([
    ["", "4/12/1982", "-11/30/2024"],
    ["", "4/12/1982", "\u201311/30/2024"],
    ["", "4-12-1982", "-11-30-2024"],
    ["", "1982-04-12", "-2024-11-30"],
    ["", "12 April 1982", "-30 November 2024"],
    ["", "April 12, 1982", "-2024"],
    ["6/1/1965-", "4/12/1982", ""],
    ["1965-06-01-", "1982-04-12", ""],
  ])("is found in the range %j %j %j, and the other date stays", (before, date, after) => {
    const text = `Okonedo Adeyemi (${before}${date}${after})`;
    const held = findKnownValues(text, known).map(({ start, end }) => text.slice(start, end));
    expect(held).toEqual([date]);
  });

  it.each([
    "04/13/1982",
    "04/12/1983",
    "April 12",
    "April 12, 2025",
    "104/12/1982",
    "born before April 12, 1982",
  ])("is not in %j", (text) => expect(findKnownValues(text, known)).toEqual([]));

  it("of a baby stays where a word calls it another date, and an old one does not", () => {
    const baby = [{ kind: "DOB" as const, value: `03/04/${THIS_YEAR - 1}` }];
    const date = `03/04/${THIS_YEAR - 1}`;
    expect(findKnownValues(`Coverage start ${date}`, baby)).toEqual([]);
    expect(findKnownValues(date, baby, "policy start date")).toEqual([]);
    expect(findKnownValues(`Emma ${date}`, baby)).toHaveLength(1);
    expect(findKnownValues(date, baby, "dob")).toHaveLength(1);
    expect(findKnownValues("Opened 04/12/1982", known)).toHaveLength(1);
  });
});

describe("the token of a birth date", () => {
  const named = (...values: string[]) => {
    const names = new Names();
    return values.map((value) => names.give("DOB", value).token);
  };

  it("shows the year, and a letter for another spelling of the same day", () => {
    expect(named("04/12/1982", "April 12, 1982", "5/6/84", "1984-05-06", "04121982")).toEqual([
      "[DOB-1982-1]",
      "[DOB-1982-1b]",
      "[DOB-1984-2]",
      "[DOB-1984-2b]",
      "[DOB-1982-1c]",
    ]);
  });
  it("shows no year where there is none to read", () => {
    expect(named("April 12", "13/45/1982", "April 12")).toEqual(["[DOB-1]", "[DOB-2]", "[DOB-1b]"]);
  });
  it("joins a date that could be read two ways to the one it can be", () => {
    expect(named("April 12, 1982", "12.04.1982")).toEqual(["[DOB-1982-1]", "[DOB-1982-1b]"]);
    /* A U.S. form's December 4 is another day. */
    expect(named("April 12, 1982", "12/04/1982")).toEqual(["[DOB-1982-1]", "[DOB-1982-2]"]);
  });
});

describe("what the field of a birth date gets", () => {
  const { inField, fits } = KINDS.DOB;
  const inTwoDigits = (year: number) => String(year % 100).padStart(2, "0");

  it.each([
    ["4/12/1982", "04/12/1982"],
    ["04-12-1982", "04/12/1982"],
    ["04121982", "04/12/1982"],
    ["19820412", "04/12/1982"],
    ["1982-04-12", "04/12/1982"],
    ["1982/4/12", "04/12/1982"],
    ["April 12, 1982", "04/12/1982"],
    ["april 12 1982", "04/12/1982"],
    ["Apr. 12th, 1982", "04/12/1982"],
    ["12 April 1982", "04/12/1982"],
    ["12th of April, 1982", "04/12/1982"],
    ["12-APR-1982", "04/12/1982"],
    ["1982 Apr 12", "04/12/1982"],
    ["April 12 '82", "04/12/1982"],
    ["04   12   1982", "04/12/1982"],
    ["04\u201312\u20131982", "04/12/1982"],
    /* Two-digit years: a birth date is never in the time to come. */
    ["4/12/82", "04/12/1982"],
    ["1/1/61", "01/01/1961"],
    ["5/6/15", "05/06/2015"],
    [`5/6/${inTwoDigits(THIS_YEAR + 1)}`, `05/06/${THIS_YEAR - 99}`],
    /* Only the day can be over 12. */
    ["13/04/1982", "04/13/1982"],
    ["13.04.1982", "04/13/1982"],
    ["04.04.1982", "04/04/1982"],
    ["2/29/2016", "02/29/2016"],
  ])("%j gives %j", (value, field) => {
    expect(inField!(value, [])).toBe(field);
    expect(fits(value)).toBe(true);
  });

  /* U.S. forms put the month first, and so does whoever writes 04/12. */
  it("leaves the order of a date that both orders fit as it is", () => {
    expect(inField!("12/04/1982", [])).toBe("12/04/1982");
    expect(inField!("12-04-82", ["April 13, 1984"])).toBe("12/04/1982");
  });

  const twoWays =
    "This date of birth can be read with its day or its month first. Nothing was done. " +
    "Ask the taxpayer for the full date with the month as a word.";
  it("asks instead of turning a date the wrong way round", () => {
    /* With periods most of the world puts the day first. */
    expect(() => inField!("12.04.1982", [])).toThrow(twoWays);
    /* Somebody in this filing writes the day first. */
    expect(() => inField!("05/06/1984", ["13/04/1982"])).toThrow(twoWays);
    expect(inField!("06/05/1984", ["1982-04-13"])).toBe("06/05/1984");
    /* The person wrote the same date out, and it was the other way round. */
    expect(() => inField!("05/06/1984", ["5 June 1984"])).toThrow(twoWays);
    expect(inField!("05/06/1984", ["May 6, 1984", "13/04/1982"])).toBe("05/06/1984");
  });
  it("asks for every date when one has its day first and an earlier one may have", () => {
    const earlier = "its day first, and so may another one on file";
    expect(() => inField!("13/04/1982", ["05/06/1984"])).toThrow(earlier);
    expect(inField!("13/04/1982", ["05/06/1984", "5 June 1984"])).toBe("04/13/1982");
    expect(inField!("13/04/1982", ["05/05/1984", "1984-06-05", "April 13"])).toBe("04/13/1982");
  });

  it.each([
    ["April 12", "This date of birth has no year."],
    ["13/45/1982", "This is no date that can be read."],
    ["02/29/2015", "This is no date that can be read."],
    [`01/01/${THIS_YEAR + 5}`, "This is no date that can be read."],
  ])("refuses %j without repeating it", (value, says) => {
    expect(() => inField!(value, [])).toThrow(says);
    expect(() => inField!(value, [])).not.toThrow(value);
  });
});

describe("the outbound check", () => {
  const known = [
    { kind: "DOB" as const, value: "04/12/1982" },
    { kind: "DOB" as const, value: "January 2, 1961" },
    { kind: "DOB" as const, value: `03/04/${THIS_YEAR - 1}` },
    { kind: "DOB" as const, value: "19770506" },
  ];
  it.each<[string, unknown, number]>([
    ["a birth date as written", "on 04/12/1982", 1],
    ["in other forms", "1982-04-12, 4/12/1982, April 12, 1982 and 12 Apr 1982", 4],
    ["a baby's, which may be another date too", `03/04/${THIS_YEAR - 1}`, 0],
    ["a date of the law", "Were born before January 2, 1961", 0],
    ["digits that may be an amount", { amount: 19770506 }, 0],
    ["another date", "04/13/1982 and 12/04/1982", 0],
    ["its token", "[DOB-1982-1]", 0],
  ])("counts %s", (_, request, count) => expect(heldIdsIn(request, known)).toBe(count));

  const around: Array<[(date: string) => string, string?]> = [
    [(date) => date],
    [(date) => date, "policy start date"],
    [(date) => `Coverage start ${date}, end 12/31/2025`],
    [(date) => `scan_${date}_2025.pdf`],
    [(date) => `x${date}x`],
    [(date) => `{"date":"${date}T00:00"}`],
    [(date) => `3 ${date} 4`],
    [(date) => `born before ${date} or after ${date}, on ${date}`],
    [(date) => `($${date})`],
    [(date) => `${date}-11/30/2024`],
    [(date) => `11/30/1940\u2013${date}`],
    [(date) => `Adeyemi\u200b${date}\u200bCA`],
  ];
  const dates = ["04/12/1982", "4-12-1982", "1982-04-12", "April 12, 1982", "12 apr 1982"];
  const cases = around.flatMap(([write, field]) => dates.map((date) => [write(date), field]));
  it.each(cases)("has nothing to find in %j once it is tokenized", (text, field) => {
    let shown = text!;
    for (const { start, end } of findAllIds(text!, known, field).reverse()) {
      shown = `${shown.slice(0, start)}[T]${shown.slice(end)}`;
    }
    expect(heldIdsIn(shown, known)).toBe(0);
  });
});
