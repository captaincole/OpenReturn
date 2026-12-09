/*
 * The empowerment zones of 2025. "For purposes of this title, the terms
 * 'empowerment zone' and 'enterprise community' mean areas designated as such
 * under section 1391" (usc-26-2025::sec::s1393::b). The instructions list the
 * designated areas: 30 urban and 10 rural (irs-8844-inst-2025::sec::empowerment-zones::b01,
 * ::b02). "The treatment of parts of Washington, DC as an empowerment zone
 * ended at the end of 2011" (empowerment-zones::b01), so it is not on the list.
 * A name the list does not hold is not an empowerment zone: the employee is
 * not a qualified zone employee.
 */

/* The names as the instructions print them, without the counties in parentheses. */
export const EMPOWERMENT_ZONES: ReadonlyArray<string> = [
  // Urban areas (empowerment-zones::b01).
  "Pulaski County, AR",
  "Tucson, AZ",
  "Fresno, CA",
  "Los Angeles, CA",
  "Santa Ana, CA",
  "New Haven, CT",
  "Jacksonville, FL",
  "Miami/Dade County, FL",
  "Chicago, IL",
  "Gary/Hammond/East Chicago, IN",
  "Boston, MA",
  "Baltimore, MD",
  "Detroit, MI",
  "Minneapolis, MN",
  "St. Louis, MO/East St. Louis, IL",
  "Cumberland County, NJ",
  "New York, NY",
  "Syracuse, NY",
  "Yonkers, NY",
  "Cincinnati, OH",
  "Cleveland, OH",
  "Columbus, OH",
  "Oklahoma City, OK",
  "Philadelphia, PA/Camden, NJ",
  "Columbia/Sumter, SC",
  "Knoxville, TN",
  "El Paso, TX",
  "San Antonio, TX",
  "Norfolk/Portsmouth, VA",
  "Huntington, WV/Ironton, OH",
  // Rural areas (empowerment-zones::b02).
  "Desert Communities, CA",
  "Southwest Georgia United, GA",
  "Southernmost Illinois Delta, IL",
  "Kentucky Highlands, KY",
  "Aroostook County, ME",
  "Mid-Delta, MS",
  "Griggs-Steele, ND",
  "Oglala Sioux Tribe, SD",
  "Middle Rio Grande FUTURO Communities, TX",
  "Rio Grande Valley, TX",
];

/* The text before a note in parentheses: "Los Angeles, CA (city and county)" is "Los Angeles, CA". */
function withoutParenthetical(text: string): string {
  const open = text.indexOf("(");
  return open === -1 ? text : text.slice(0, open);
}

/* Lower case, one space between words, no space around a slash. */
function comparable(name: string): string {
  const words = withoutParenthetical(name).toLowerCase().split(" ").filter(Boolean).join(" ");
  return words
    .split("/")
    .map((part) => part.trim())
    .join("/");
}

const DESIGNATED = new Set(EMPOWERMENT_ZONES.map(comparable));

/* The fact's zone names one of the designated empowerment zones. */
export function isDesignatedZone(zone: string | undefined): boolean {
  return typeof zone === "string" && DESIGNATED.has(comparable(zone));
}
