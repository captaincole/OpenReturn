const isDigits = (text: string) =>
  text !== "" && [...text].every((char) => char >= "0" && char <= "9");

/* "-12.50" is a number, and "12.", "1e3" or "0x1" is not: a person did not mean one. */
function isPlainNumber(text: string): boolean {
  const [whole, cents, ...rest] = (text.startsWith("-") ? text.slice(1) : text).split(".");
  return isDigits(whole) && (cents === undefined || isDigits(cents)) && rest.length === 0;
}

/** What a person typed, as the value of a fact: yes or no, a number, or words. */
export function factValueOf(typed: string): boolean | number | string {
  const text = typed.trim();
  if (text === "true") return true;
  if (text === "false") return false;
  return isPlainNumber(text) ? Number(text) : text;
}
