/*
 * Country names as a 1099 or a foreign income statement prints them, for the
 * rules that depend on the country (sources.ts, creditable.ts).
 */

/* A country's name as the 1099 or statement prints it, for a comparison that ignores case and spaces at the ends. */
export const countryName = (country: string | undefined): string =>
  (country ?? "").trim().toLowerCase();

/*
 * Section 901(j) countries for 2025: "Iran. Libya (but see Note, later). North
 * Korea. Sudan. Syria." and Libya's waiver: "Income taxes arising on or after
 * this date qualify for the credit" (irs-pub-514-2025::sec::taxes-for-which-you-can-only-take-an::b02, b03).
 * "Income taxes paid or accrued to these countries in 2025 do not qualify for
 * the credit" (b02), and the income "is a separate category of foreign
 * income ... check box e" (b03).
 */
const SECTION_901J_COUNTRIES = new Set([
  "iran",
  "islamic republic of iran",
  "north korea",
  "korea, north",
  "democratic people's republic of korea",
  "sudan",
  "syria",
  "syrian arab republic",
]);

export const isSection901jCountry = (country: string | undefined): boolean =>
  SECTION_901J_COUNTRIES.has(countryName(country));

export const AMERICAN_SAMOA = "american samoa";
export const PUERTO_RICO = "puerto rico";
