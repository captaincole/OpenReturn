/*
 * The points and commas of an amount. They are a few pixels each, so one is lost, or taken
 * for the other, far more often than a digit is misread: $1.34 becomes $134, and 7,000
 * becomes 7.000. What the looks at a number say is weighed here against what its ink shows
 * and what an amount can be.
 */

/* What stands between two digits. */
export interface Gap {
  /* Nothing at all (""), a point or a comma. Missing: they are not of one amount. */
  mark?: "" | "." | ",";
  /* No look saw it, only the ink shows it: what the looks have there is this. */
  isInkOnly?: "side by side" | "apart";
  /* The best look has a mark with a digit on each side of it. */
  isTight?: boolean;
  isDoubtful?: boolean;
}

/* A mark as its ink shows it: a point, a comma, or "?" for one of the two. */
export type InkMark = "." | "," | "?";

/*
 * `own` is what the best look has between the two digits, `all` what each look has, and
 * `after` how many digits follow side by side. A look that saw a mark is right, since the
 * engine leaves one out sooner than it makes one up. One that saw the digits side by side,
 * with nothing in the ink either way, is reason to ask.
 */
export function gapFor(own: string, all: string[], after: number, ink: InkMark | undefined): Gap {
  /* A comma may be smudged: "2:847.00". */
  if (!(after === 3 ? /^[.,:; ]*$/ : /^[., ]*$/).test(own)) return {};
  const isTight = own !== "" && !own.includes(" ");
  const usual = after === 3 ? "," : ".";
  const seen = new Set(all.map((each) => each.trim()).filter(Boolean));
  const isMissed = all.includes("");
  if (!seen.size) {
    const isInkOnly = own ? "apart" : "side by side";
    if (ink) return { mark: usual, isInkOnly, isDoubtful: isMissed && usual === "." };
    return own ? {} : { mark: "" };
  }
  const [mark] = seen;
  if (seen.size > 1 || (mark !== "." && mark !== ",")) {
    const isPlain = ink === "." || ink === ",";
    return { mark: isPlain ? ink : usual, isTight, isDoubtful: ink !== usual };
  }
  /* Three digits behind a point are rare, and a comma there is what the ink has to rule out. */
  if (after === 3 && mark === "." && ink !== ".")
    return { mark: ",", isTight, isDoubtful: ink !== "," };
  return { mark, isTight, isDoubtful: isMissed && !ink };
}

const AMOUNT = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,6})?$/;
/* More digits than this are an account's number, and a speck must not make an amount of it. */
const LONG = 8;

/*
 * The gaps of digits that hang together, if they make an amount. If not, a mark that only
 * the ink shows is a speck. If they still make none, they stay as they were read, and one
 * with a mark in it has lost a digit: "1,13". `isWhole`: no other digits stand beside them.
 */
function settledRun(digits: string, gaps: Gap[], isWhole: boolean): Gap[] {
  const isAmount = (run: Gap[]) =>
    run.every(({ mark }) => mark !== undefined) &&
    AMOUNT.test([...digits].map((digit, at) => digit + (run[at]?.mark ?? "")).join(""));
  const isLong = digits.length > LONG && gaps.some(({ isInkOnly }) => isInkOnly);
  /* "528 63 4917" with a speck in it is an SSN, not an amount and a year. */
  const isGroup = !isWhole && gaps.some(({ isInkOnly }) => isInkOnly === "apart");
  if (isAmount(gaps) && !isLong && !isGroup) return gaps;
  const read = gaps.map((gap): Gap => {
    if (!gap.isInkOnly) return gap;
    return gap.isInkOnly === "apart" ? {} : { mark: "" };
  });
  if (isAmount(read)) return read;
  return gaps.map(() => ({ isDoubtful: isGroup || gaps.some(({ isTight }) => isTight) }));
}

/* The gaps between all digits of a line of print. `gaps[0]` is between the first two. */
export function settled(digits: string, gaps: Gap[]): Gap[] {
  const out: Gap[] = [];
  for (let from = 0, to = 0; to <= gaps.length; to += 1) {
    if (to < gaps.length && gaps[to].mark !== undefined) continue;
    const run = gaps.slice(from, to);
    out.push(...settledRun(digits.slice(from, to + 1), run, run.length === gaps.length));
    out.push(...gaps.slice(to, to + 1));
    from = to + 1;
  }
  return out;
}
