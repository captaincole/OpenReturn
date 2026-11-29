/*
 * The credits FTB 3870 can list, and the credit forms that hold each one's
 * "Credit amount to be elected as refundable in future years" line.
 *
 * Column (b): "Enter the credit code number associated with this credit.
 * Refer to the credit form instructions or the credit chart located in the
 * applicable tax booklet" (ca-3870-inst-2025::sec::line-1::b01). The codes and
 * names are the Credit Table of Schedule P (540)
 * (ca-540-sched-p-inst-2025::sec::credit-table::b01 to ::b08). A code that
 * prints twice there (176, 198, 210: a hiring and a sales or use tax credit)
 * is one credit here, with one name.
 *
 * Left out, because the limitation "does not apply" to them: the child and
 * dependent care (232), dependent parent (173), joint custody head of
 * household (170), senior head of household (163), adoption (197),
 * low-income housing (172) and pass-through entity elective tax (242)
 * credits, and the renter's credit, which has no code
 * (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01), and the
 * prior year AMT credit (188) (ca-3870-inst-2025::sec::general-information::b01).
 *
 * Also left out: the other state tax credit (187). "The limitation only
 * applies to business credits" (::how-to-compute-the-limitation::b01), and
 * FTB 3870's "Qualified credits mean credits subject to the $5,000,000
 * credit limitation under R&TC Sections 17039.4 and 23036.4"
 * (ca-3870-inst-2025::sec::b-definitions::b02). Section 17039.4 limits only
 * credits "allowable under any provision of Chapter 2 (commencing with
 * Section 17041)" (ca-rtc-2025::sec::s17039.4::c), and the other state tax
 * credit is section 18001 (ca-rtc-2025::sec::s18001::a), outside that
 * chapter. Schedule P applies it in Section B3, after the business credits of
 * Section B2 (ca-540-sched-p-inst-2025::sec::section-b3-instructions::b01),
 * and the engine's Schedule S applies no $5,000,000 limit to it.
 */

export const QUALIFIED_CREDIT_NAMES: Readonly<Record<string, string>> = {
  "160": "Low-Emission Vehicles",
  "161": "Young Infant",
  "162": "Prison Inmate Labor",
  "171": "Ridesharing",
  "174": "Recycling Equipment",
  "175": "Agricultural Products",
  "176": "Enterprise Zone",
  "178": "Water Conservation",
  "179": "Solar Pump",
  "180": "Solar Energy",
  "181": "Commercial Solar Energy",
  "182": "Energy Conservation",
  "183": "Research",
  "184": "Political Contributions",
  "185": "Orphan Drug",
  "186": "Residential Rental & Farm Sales",
  "189": "Employer Child Care Program",
  "190": "Employer Child Care Contribution",
  "191": "Employer Ridesharing (Large)",
  "192": "Employer Ridesharing (Small)",
  "193": "Employer Ridesharing (Transit Passes)",
  "194": "Employee Ridesharing",
  "196": "Commercial Solar Electric System",
  "198": "Local Agency Military Base Recovery Area",
  "200": "Salmon & Steelhead Trout Habitat Restoration",
  "203": "Enhanced Oil Recovery",
  "204": "Donated Agricultural Products Transportation",
  "205": "Disabled Access for Eligible Small Businesses",
  "207": "Farmworker Housing",
  "210": "Targeted Tax Area",
  "211": "Manufacturing Enhancement Area Hiring",
  "213": "Natural Heritage Preservation",
  "218": "Environmental Tax",
  "223": "California Motion Picture and Television Production",
  "224": "Donated Fresh Fruits or Vegetables",
  "233": "California Competes Tax",
  "234": "New Employment",
  "235": "College Access Tax",
  "237": "New California Motion Picture and Television Production",
  "238": "New Donated Fresh Fruits or Vegetables",
  "239": "Program 3.0 California Motion Picture and Television Production",
  "240": "Main Street Small Business Tax",
  "241": "Main Street Small Business Tax II",
  "243": "State Historic Rehabilitation Tax",
  "244": "Homeless Hiring Tax",
  "245": "Soundstage Filming Tax",
  "246": "High-Road Cannabis Tax",
  "247": "Cannabis Equity Tax",
  "248": "Program 4.0 California Motion Picture and Television Production",
};

export const isQualifiedCreditCode = (code: string): boolean =>
  Object.hasOwn(QUALIFIED_CREDIT_NAMES, code);

/*
 * A credit form of the engine with a line for the credit elected refundable.
 * `codes` lists the credit codes the form can hold; a form with more than one
 * (FTB 3540's repealed credits, FTB 3541's film programs) cannot say which
 * code its line belongs to. `fields` are the full field ids of that line.
 */
export interface CreditFormSource {
  formId: string;
  displayName: string;
  codes: readonly string[];
  fields: readonly string[];
}

const one = (short: string, code: string, field: string): CreditFormSource => ({
  formId: `form-${short}`,
  displayName: `FTB ${short.toUpperCase()}`,
  codes: [code],
  fields: [`form-${short}.${field}`],
});

/* The FTB 3540 rows 1a to 1e, column (f). */
const FORM_3540_ROWS = ["1a", "1b", "1c", "1d", "1e"].map(
  (row) => `form-3540.0.line.${row}_elected_refundable_future_years_col_f`,
);

/* Codes of the Credit Table whose form is FTB 3540 (ca-540-sched-p-inst-2025::sec::credit-table::b05 to ::b08). */
const FORM_3540_CODES = [
  "160",
  "161",
  "171",
  "174",
  "175",
  "178",
  "179",
  "180",
  "181",
  "182",
  "184",
  "185",
  "186",
  "189",
  "190",
  "191",
  "192",
  "193",
  "194",
  "196",
  "200",
  "203",
  "207",
  "218",
  "224",
  "240",
  "241",
];

/*
 * Every credit form in the engine with that line, by form, FTB 3507 first.
 * FTB 3531, 3808, 3820, 3821 and 3831 have their rules now, and FTB 3870
 * reads their line like the others'. The list is by form, not in the order
 * Schedule P (540) uses the credits: line 1 lists its rows by code (rows.ts).
 */
export const CREDIT_FORM_SOURCES: readonly CreditFormSource[] = [
  one("3507", "162", "0.line.6c_credit_elected_refundable"),
  one("3503", "213", "0.line.7c_credit_elected_refundable"),
  one("3523", "183", "1.line.41_credit_elected_refundable"),
  one("3531", "233", "0.line.8c_credit_elected_refundable"),
  { formId: "form-3540", displayName: "FTB 3540", codes: FORM_3540_CODES, fields: FORM_3540_ROWS },
  {
    formId: "form-3541",
    displayName: "FTB 3541",
    codes: ["223", "237", "239", "245", "248"],
    fields: ["form-3541.1.line.12c_credit_elected_refundable_future"],
  },
  one("3547", "204", "0.line.7c_credit_elected_refundable"),
  one("3548", "205", "0.line.9c_credit_elected_refundable"),
  one("3554", "234", "0.line.25c_credit_elected_refundable"),
  one("3592", "235", "0.line.6c_credit_elected_refundable"),
  one("3805z", "176", "0.line.1d_credit_elected_refundable"),
  one("3807", "198", "0.line.1d_credit_elected_refundable"),
  one("3808", "211", "0.line.1b_credit_elected_refundable"),
  one("3809", "210", "0.line.1d_credit_elected_refundable"),
  one("3814", "238", "0.part2.6c_credit_elected_refundable"),
  one("3820", "246", "0.line.10c_credit_elected_refundable_future"),
  one("3821", "247", "0.line.5c_credit_elected_refundable"),
  one("3831", "244", "0.line.5c_credit_elected_refundable"),
  one("3835", "243", "0.line.5c_credit_elected_refundable"),
];
