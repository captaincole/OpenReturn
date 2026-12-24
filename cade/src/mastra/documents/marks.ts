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
  /* A dash or a slash: the digits on both sides are groups of one number, and that is no amount. */
  isDash?: boolean;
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
  if (!(after === 3 ? /^[.,:; ]*$/ : /^[., ]*$/).test(own)) return { isDash: /[-/]/.test(own) };
  const isTight = own !== "" && !own.includes(" ");
  const usual = after === 3 ? "," : ".";
  const seen = new Set(all.map((each) => each.trim()).filter(Boolean));
  const isMissed = all.includes("");
  if (!seen.size) {
    const isInkOnly = own ? "apart" : "side by side";
    /* No amount has a mark elsewhere, so there it is a speck. */
    if (ink && (after === 2 || after === 3))
      return { mark: usual, isInkOnly, isDoubtful: isMissed && usual === "." };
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
 * with a mark in it has lost a digit: "1,13". `isWhole`: nothing else stands beside them, so
 * they are no group of an SSN, no ZIP code, no house's number and no "1099-INT".
 */
function settledRun(digits: string, gaps: Gap[], isWhole: boolean, isCode: boolean): Gap[] {
  const isAmount = (run: Gap[]) =>
    run.every(({ mark }) => mark !== undefined) &&
    AMOUNT.test([...digits].map((digit, at) => digit + (run[at]?.mark ?? "")).join(""));
  const hasSpeck = !isWhole && gaps.some(({ isInkOnly }) => isInkOnly);
  if (isAmount(gaps) && !hasSpeck) return gaps;
  const read = gaps.map((gap): Gap => {
    if (!gap.isInkOnly) return gap;
    if (gap.isInkOnly === "apart") return {};
    /* A comma left out changes no amount, and a point does. */
    return { mark: "", isDoubtful: gap.isDoubtful && !isCode };
  });
  if (isAmount(read)) return read;
  return gaps.map(() => ({ isDoubtful: hasSpeck || gaps.some(({ isTight }) => isTight) }));
}

/*
 * The gaps between all digits of a line of print. `gaps[0]` is between the first two. `isLone`:
 * the line has no letters, and no word stands beside it.
 */
export function settled(digits: string, gaps: Gap[], isLone: boolean): Gap[] {
  const out: Gap[] = [];
  const isGrouped = gaps.some(({ isDash }) => isDash);
  for (let from = 0, to = 0; to <= gaps.length; to += 1) {
    if (to < gaps.length && gaps[to].mark !== undefined) continue;
    const [own, run] = [digits.slice(from, to + 1), gaps.slice(from, to)];
    const isCode = isGrouped || own.length > LONG;
    out.push(...settledRun(own, run, isLone && run.length === gaps.length && !isCode, isCode));
    out.push(...gaps.slice(to, to + 1));
    from = to + 1;
  }
  return out;
}
