import { describe, expect, it } from "vitest";
import { findIds } from "../../../../src/mastra/redact/find";
import { labelFromPrint } from "../../../../src/mastra/redact/idFields";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import { BEFORE, CUES } from "../../../../src/mastra/redact/nameTalk";

/*
 * What gives a name away, each tried with a name that is in no list: a common one is
 * found by itself, whatever stands around it, and says nothing about the cue. And what
 * a place that asks for a name takes for one: a last name that is a word, or two letters.
 */

const names = (text: string, context = "") =>
  findIds(text, context)
    .filter(({ kind }) => kind === "NAME")
    .map(({ value }) => value);

const WHO = "Okonedo Adeyemi";
/* Words that only a surer cue takes for a name. */
const WORDS = "Chance Long";

describe("every cue of the two tables", () => {
  const AFTER: Record<keyof typeof CUES, string[]> = {
    name: [
      `my kids' names are ${WHO}`,
      `Her maiden name was ${WHO}`,
      `My wife's name is spelled ${WHO}`,
      `the last name on my card is ${WHO}`,
      `She kept her last name, it's ${WHO}`,
      `I go by ${WHO}`,
      `Please change my last name to ${WHO}`,
      `Can you change my wife's name to ${WHO}?`,
    ],
    kin: [`My wife is ${WHO}.`, `daughter: ${WHO}`, `Our oldest, ${WHO}, is 18`],
    kinNamed: [`Can you add my son ${WORDS} as a dependent?`],
    me: [`I'm ${WHO}, hi`, `call me ${WHO}`, `Name is ${WHO}`, `We're ${WHO}`, `first name ${WHO}`],
    perhaps: [`This is ${WHO}. Hi`, `it's ${WHO}`, `Thank you, ${WHO}!`],
    quoted: [
      `The W-2 says '${WHO}'`,
      `it reads "${WHO}".`,
      `It has the name \u2018${WHO}\u2019 on it`,
    ],
    met: [
      `We hired ${WHO} in March`,
      `I got married to ${WHO} last year`,
      `I sold my old car to ${WHO}`,
      `We rent from ${WHO}`,
      `My name changed from ${WHO} when I married`,
      `There's a W-2 for ${WHO} here`,
      `Joint return for ${WHO}`,
      `Paid by ${WHO} in full`,
      `Paid 11/02/2024 by ${WHO}`,
      `This letter confirms that ${WHO} was enrolled`,
    ],
    role: [
      `The borrower ${WHO} owes $400.`,
      `My landlord ${WHO} raised the rent`,
      `the payee on file: ${WHO} of`,
      `single, name ${WHO}, a nurse`,
    ],
    closing: [
      `Please check it.\nThanks,\n${WHO}`,
      `Sincerely,\n\n${WHO}\nExecutive Director`,
      `Thanks so much,\n${WHO}`,
    ],
    towards: [
      `This notice was issued to ${WHO} in May.`,
      `on behalf of ${WHO}`,
      `/s/ ${WHO}, Trustee`,
      `held in the name of ${WHO}`,
    ],
    dear: [`Dear ${WHO}:`, `c/o ${WHO}`, `the SSN of ${WHO} is missing`],
  };
  const NEXT: Record<keyof typeof BEFORE, string[]> = {
    id: [`${WHO} (SSN 666-47-3826) is a partner`, `${WHO}, date of birth 4/12/1982`],
    kin: [
      `${WHO} is my wife.`,
      `Please list ${WHO} as my spouse`,
      `They will claim ${WHO} as a qualifying child`,
      `Could ${WHO} be my dependent?`,
      `Is ${WHO} a qualifying child?`,
      `${WHO} isn't my dependent anymore`,
      `${WHO}'s birthday is in June`,
      `${WHO}, that's my last name`,
    ],
    andI: [`${WHO} and I moved`, `Did ${WHO} and I miss it?`, `I hope ${WHO} and I qualify`],
    whole: [
      `${WHO} is our bank manager.`,
      `${WHO}'s W-2 is attached`,
      `Here is ${WHO} K-1.pdf`,
      `${WHO} works at a hospital`,
      `Either way ${WHO} can claim the kids`,
    ],
  };
  const rows = [
    ...Object.entries(AFTER).map(([cue, texts]) => ({
      cue,
      texts,
      says: CUES[cue as keyof typeof CUES].after,
    })),
    ...Object.entries(NEXT).map(([cue, texts]) => ({
      cue,
      texts,
      says: BEFORE[cue as keyof typeof BEFORE].next,
    })),
  ].flatMap(({ cue, texts, says }) => texts.map((text) => [cue, text, says] as const));

  it.each(rows)("%s: %j", (_, text, says) => {
    expect(names(text)).toEqual((text.includes(WHO) ? WHO : WORDS).split(" "));
    /* It is this cue that finds it. */
    const without = text.replace(says, " \u2022 ");
    expect(without).not.toBe(text);
    expect(names(without)).toEqual([]);
  });
});

describe("where a name is asked for, any word is one", () => {
  const LAST = "What's your last name?";
  const FULL = "What is your full legal name?";
  it.each(["Brown", "Young", "Price", "Banks", "Ng", "Le", "He", "Do", "Okonkwo", "Garcia"])(
    "%j",
    (last) => {
      const small = last.toLowerCase();
      expect(names(`My last name is ${last}.`)).toEqual([last]);
      expect(names(`My last name's ${last}, and I moved`)).toEqual([last]);
      expect(names(last, LAST)).toEqual([last]);
      expect(names(`It's ${last}.`, LAST)).toEqual([last]);
      expect(names(small, LAST)).toEqual([small]);
      expect(names(`my last name is ${small}`, replyContext(LAST))).toEqual([small]);
      expect(names(`${last}, same as mine`, "What is your spouse's last name?")).toEqual([last]);
      expect(names(`dana ${small}`, FULL)).toEqual(["dana", small]);
      expect(names(`Dana ${small}, 4/12/1982`, FULL)).toEqual(["Dana", small]);
      expect(names(`first is Dana, last is ${last}`, "Your first and last name?")).toEqual([
        "Dana",
        last,
      ]);
    },
  );

  it("for each person when it was asked for more than one", () => {
    const KIDS = "What are your children's full names?";
    expect(names("rose banks, grant banks", KIDS)).toEqual(["rose", "banks", "grant", "banks"]);
    expect(names("okonedo adeyemi and lee young", KIDS)).toHaveLength(4);
  });

  it("also when it was asked for with something else", () => {
    const BOTH = "And your last name? What do you do for work?";
    expect(names("Brown, engineer", BOTH)).toEqual(["Brown"]);
    expect(names("Software engineer", BOTH)).toEqual([]);
  });

  it.each([
    "yes",
    "Same as mine",
    "I'm not married",
    "Divorced",
    "why do you need it?",
    "Do I have to?",
    "Can I skip this?",
    "It's on the W-2",
    "See the W-2",
    "I'd rather not say",
    "I uploaded my W-2, use that",
    "I already told you",
    "Mine",
    "not now",
    "The first name or the last name?",
  ])("nothing in the answer %j", (reply) => expect(names(reply, LAST)).toEqual([]));

  it.each([
    "My last name is different from the one on my card.",
    "my last name is misspelled",
    "My last name is changing next year.",
    "My name is on the form twice.",
    "My name is missing from box e.",
    "The first name is cut off on the form.",
    "My maiden name is still on the card.",
  ])("nothing in %j", (text) => expect(names(text)).toEqual([]));

  it("but not where a yes or a no was asked for", () => {
    expect(names("It matches", "Is the name on your W-2 right?")).toEqual([]);
  });
});

describe('what stands before "and I"', () => {
  it.each([
    ["We think Lee and I qualify", ["Lee"]],
    ["June and I sold the house", ["June"]],
    ["The house belongs to Dana and me", ["Dana"]],
    ["It is held between Okonedo and me", ["Okonedo"]],
  ])("a person: %j", (text, expected) => expect(names(text)).toEqual(expected));
  it.each([
    "I took an RMD and I gave it to charity",
    "I got SSDI and I got a lump sum",
    "I sold some RSUs and I'm lost",
    "I did a Backdoor Roth and I need the form",
    "I did Uber and I drove a lot",
    "We bought Bitcoin and I sold it",
    "We married in June and I changed jobs",
    "I own a Tesla and I want the credit",
  ])("a thing: %j", (text) => expect(names(text)).toEqual([]));
});

describe("in small letters, and in other words", () => {
  it.each([
    ["my wife dana ng works", ["dana", "ng"]],
    ["spouse name okonedo adeyemi, nurse", ["okonedo", "adeyemi"]],
    ["Mrs. adeyemi called", ["adeyemi"]],
    ["mr and mrs long", ["long"]],
    ["My wife (Okonedo) sells candles", ["Okonedo"]],
    ["my boy Chance is 4", ["Chance"]],
    ["first name is Dana and last is Do", ["Dana", "Do"]],
    ["Okonedo here :) hi", ["Okonedo"]],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));
  it.each([
    "my spouse name field is blank",
    "file name Budget Final",
    "Sincerely,\nCustomer Service",
    "my wife's name changed in June",
    "our girl scouts troop",
  ])("nothing in %j", (text) => expect(names(text)).toEqual([]));
});

describe("what no word of a name is", () => {
  it.each([
    ["I'm Dana and I'm married.", ["Dana"]],
    ["I'm Okonedo and I've got two jobs", ["Okonedo"]],
    ["I'm Catholic and my wife's Jewish", []],
    ["My wife, Lee, isn't working. She'll file later", ["Lee"]],
    ["My wife didn't work in 2024", []],
    ["My husband is Lee and He's a nurse", ["Lee"]],
    ["my partner lee doesn't have a W-2", ["lee"]],
    ["my partner okonedo doesn't have a W-2", ["okonedo"]],
    ["dana doesn't work", []],
    /* A word that begins a sentence, and one that is a last name. */
    ["My name was Peter Do before the wedding", ["Peter", "Do"]],
    ["Paid to Dana Whitfield On May 3", ["Dana", "Whitfield"]],
    ["Holder: Price, Dana S. An account", ["Price", "Dana"]],
    /* The number of a form. */
    ["Here is Maria Lopez W-2", ["Maria", "Lopez"]],
    ["Maria Lopez K-1.pdf", ["Maria", "Lopez"]],
    ["Maria W. Lopez", ["Maria", "Lopez"]],
    /* What she has is not what she is called. */
    ["My wife's Roth IRA is at the credit union", []],
    ["My husband's IRA contribution was $7,000", []],
    ["My son's FAFSA is due", []],
    ["the spouse's IRA deduction", []],
    ["Spouse: Roth IRA", []],
    ["DANA WHITFIELD IRA", ["DANA", "WHITFIELD"]],
    ["RECIPIENT'S name: IRA J WHITFIELD", ["IRA", "WHITFIELD"]],
    ["Holder: WHITFIELD, IRA", ["WHITFIELD", "IRA"]],
    ["recipient WHITFIELD, DANA S. As of the date", ["WHITFIELD", "DANA"]],
    ["Student: JIAN HE", ["JIAN", "HE"]],
    ["The balance of its COFL, CSLL or CODL account", []],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));

  it("nor of a firm", () => {
    const found = findIds("He works at Costco and I'm a freelancer").map(({ value }) => value);
    expect(found).toEqual(["Costco"]);
  });
});

describe("what stands around a name", () => {
  it.each([
    ["RECIPIENT'S name: OKONEDO NG OR\nAMY NG", ["OKONEDO", "NG", "AMY", "NG"]],
    ["listed as \u2018Kowalski, Tyler\u2019", ["Kowalski", "Tyler"]],
    ["the box is labeled 'Employer use only'", []],
    ["Guarantor: Adeyemi, Okonedo", ["Adeyemi", "Okonedo"]],
    ["Guarantor: Self, Patient", []],
    ["Your signature: Okonedo Adeyemi   Date", ["Okonedo", "Adeyemi"]],
    ["Preparer's name Okonedo Adeyemi, CPA", ["Okonedo", "Adeyemi"]],
  ])("%j", (text, expected) => expect(names(text)).toEqual(expected));

  it("in a box that has the address before the name", () => {
    const LABEL = "Employee's first name and initial   Last name";
    const box = (...lines: string[]) => ["412 Penny Lane", "Reno, NV 89501", ...lines].join("\n");
    for (const name of ["OKONEDO N ADEYEMI", "Okonedo Adeyemi", "HOPE L BANKS", "MAY R WOOD"]) {
      const words = name.split(/ (?:\w )?/);
      expect(names(box(name), labelFromPrint(LABEL))).toEqual(words);
      expect(names(`${LABEL}\n${box(name)}`)).toEqual(words);
    }
    for (const next of ["Account number (see instructions)", "15 State  Employer's ID", "Copy B"])
      expect(names(box(next), labelFromPrint(LABEL))).toEqual([]);
  });

  it("across a gap in a box for a first and a last name", () => {
    const label = labelFromPrint("Employee's first name and initial   Last name");
    expect(names("OKONEDO     NG", label)).toEqual(["OKONEDO", "NG"]);
    expect(names("Rose  M   Young", label)).toEqual(["Rose", "Young"]);
    expect(names("Rose        Suff.", label)).toEqual(["Rose"]);
    expect(names("OKONEDO     NG", "recipients name")).toEqual(["OKONEDO"]);
  });

  it("in two lines of its own, the first name over the last", () => {
    expect(names("STUDENT'S name\nRose\nYoung\n\nStreet address")).toEqual(["Rose", "Young"]);
    expect(names("Okonedo\nNg\n12 Elm St", "students name")).toEqual(["Okonedo", "Ng"]);
    expect(names("STUDENT'S name\nRose\nStatus")).toEqual(["Rose"]);
  });

  it("in every row under a word for a person, where the row lists one", () => {
    const table = (...rows: string[]) => ["Child             Date of birth", ...rows].join("\n");
    expect(
      names(
        table(
          "Okonedo Adeyemi   3/10/2017",
          "Chase Banks       4/11/2019",
          "Bo Ng             5/12/2021",
          "Skye Brown        6/13/2022",
        ),
      ),
    ).toEqual(["Okonedo", "Adeyemi", "Chase", "Banks", "Bo", "Ng", "Skye", "Brown"]);
    expect(names(table("Full Time         3/10/2017", "Holiday Camp      4/11/2019"))).toEqual([]);
  });
});
