/*
 * Blind Statutory Packet Builder — Tier 1+ Federal (30 modules) + Tier 1+ California (18 modules)
 *
 * Strictly extracts verbatim statute text from `canon/.data/law/{federal,ca}.db`
 * plus official 2025 IRS / FTB form faces & instructions from `canon/.data/corpus.db`.
 * ZERO reads from `engine/src/`, `engine/tests/`, or `formal/vendor/lexifina/`.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packetsDir = path.resolve(scriptDir, "../packets");
const repoRoot = path.resolve(scriptDir, "../../../../../..");
const fedLawDb = path.join(repoRoot, "canon/.data/law/federal.db");
const caLawDb = path.join(repoRoot, "canon/.data/law/ca.db");
const corpusDb = path.join(repoRoot, "canon/.data/corpus.db");

mkdirSync(packetsDir, { recursive: true });
mkdirSync(path.join(packetsDir, "ca"), { recursive: true });

function querySql(db, sql) {
  const out = execFileSync("sqlite3", ["-separator", "\t", db, sql], {
    encoding: "utf8",
    maxBuffer: 30 * 1024 * 1024,
  });
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf("\t");
      return { id: line.slice(0, idx), text: line.slice(idx + 1) };
    });
}

function statuteBlocks(db, docId, secIds, blockPrefixes = [], maxChars = 55000) {
  if (secIds.length === 0) return "_(no direct section IDs)_\n";
  const list = secIds.map((section) => `'${docId}::sec::${section}'`).join(",");
  const prefixClause =
    blockPrefixes.length > 0
      ? ` AND (${blockPrefixes.map((prefix) => `block_id LIKE '${docId}::sec::${prefix}%'`).join(" OR ")})`
      : "";
  const rows = querySql(
    db,
    `SELECT block_id, replace(text, char(10), ' ') FROM ref_blocks WHERE doc_id='${docId}' AND section_id IN (${list})${prefixClause} ORDER BY section_id, ordinal;`,
  );
  let out = "";
  for (const row of rows) {
    const chunk = `### \`${row.id}\`\n${row.text}\n\n`;
    if (out.length + chunk.length > maxChars) {
      out += `\n_(truncated remaining blocks at ${maxChars} chars)_\n`;
      break;
    }
    out += chunk;
  }
  return out || "_(no matching statute blocks found)_\n";
}

function corpusBlocks(docIds, likeTerms = [], maxChars = 40000) {
  if (docIds.length === 0) return "";
  const list = docIds.map((listedDoc) => `'${listedDoc}'`).join(",");
  const filter =
    likeTerms.length > 0
      ? ` AND (${likeTerms.map((term) => `lower(text) LIKE '%${term.toLowerCase().replace(/'/g, "''")}%'`).join(" OR ")})`
      : "";
  const rows = querySql(
    corpusDb,
    `SELECT block_id, replace(text, char(10), ' ') FROM ref_blocks WHERE doc_id IN (${list})${filter} ORDER BY doc_id, ordinal;`,
  );
  let out = "";
  for (const row of rows) {
    const chunk = `### \`${row.id}\`\n${row.text}\n\n`;
    if (out.length + chunk.length > maxChars) {
      out += `\n_(truncated remaining corpus blocks at ${maxChars} chars)_\n`;
      break;
    }
    out += chunk;
  }
  return out || "_(no matching corpus blocks found)_\n";
}

/*
 * ---------------------------------------------------------------------------
 * 30 Tier-1+ Federal Modules (Waves F1, F2, F3)
 * ---------------------------------------------------------------------------
 */
const FEDERAL_TIER1 = [
  // Wave F1 — Income, Equity, Deductions & Retirement
  {
    name: "IRC_163h3_MortgageInterest",
    title: "IRC § 163(h)(3) — Qualified Residence / Mortgage Interest Cap (Schedule A Line 8a)",
    sections: ["s163"],
    blockPrefixes: ["s163::h-1", "s163::h-2", "s163::h-3"],
    corpusDocs: ["irs-1040sa-face-2025", "irs-1040sa-inst-2025"],
    corpusTerms: ["mortgage", "750,000", "375,000", "1,000,000", "500,000", "line 8a", "points"],
  },
  {
    name: "IRC_163d_InvestmentInterest",
    title: "IRC § 163(d) — Investment Interest Expense Deduction (Form 4952)",
    sections: ["s163"],
    blockPrefixes: ["s163::d"],
    corpusDocs: ["irs-4952-form-2025"],
    corpusTerms: [],
  },
  {
    name: "IRC_223_HSA",
    title: "IRC § 223 — Health Savings Accounts (Form 8889)",
    sections: ["s223"],
    blockPrefixes: ["s223::a", "s223::b", "s223::c-1", "s223::c-2", "s223::d", "s223::f"],
    corpusDocs: ["irs-8889-face-2025", "irs-8889-inst-2025"],
    corpusTerms: [
      "4,300",
      "8,550",
      "1,000",
      "20%",
      "line 1",
      "line 3",
      "line 6",
      "line 7",
      "line 13",
      "line 16",
      "line 17",
    ],
  },
  {
    name: "IRC_072t_4973_RetirementPenalties",
    title: "IRC §§ 72(t), 4973, 4974 — Additional Taxes on Qualified Plans & IRAs (Form 5329)",
    sections: ["s72", "s4973", "s4974"],
    blockPrefixes: [
      "s72::t-1",
      "s72::t-2",
      "s4973::a",
      "s4973::b",
      "s4973::g",
      "s4974::a",
      "s4974::e",
    ],
    corpusDocs: ["irs-5329-face-2025", "irs-5329-inst-2025"],
    corpusTerms: [
      "10%",
      "6%",
      "25%",
      "part i",
      "part iii",
      "part iv",
      "part vii",
      "part ix",
      "line 4",
      "line 17",
      "line 25",
      "line 55",
    ],
  },
  {
    name: "IRC_1211_1212_CapitalLossLimit",
    title: "IRC §§ 1211(b), 1212(b) — Capital Loss Limit & Carryover Worksheet (Schedule D)",
    sections: ["s1211", "s1212"],
    blockPrefixes: ["s1211::b", "s1212::b"],
    corpusDocs: ["irs-1040sd-face-2025", "irs-1040sd-inst-2025"],
    corpusTerms: [
      "3,000",
      "1,500",
      "capital loss carryover worksheet",
      "line 21",
      "short-term",
      "long-term",
    ],
  },
  {
    name: "IRC_121_HomeSaleExclusion",
    title:
      "IRC § 121 — Exclusion of Gain from Sale of Principal Residence ($250k/$500k + Decision Predicate)",
    sections: ["s121"],
    blockPrefixes: [
      "s121::a",
      "s121::b-1",
      "s121::b-2",
      "s121::b-3",
      "s121::b-5",
      "s121::c",
      "s121::d-6",
    ],
    corpusDocs: ["irs-1040sd-inst-2025"],
    corpusTerms: ["sale of your home", "250,000", "500,000", "main home"],
  },
  {
    name: "IRC_001g_KiddieTax",
    title:
      "IRC § 1(g) — Unearned Income of Certain Children & Parents' Election (Forms 8615 & 8814)",
    sections: ["s1"],
    blockPrefixes: ["s1::g"],
    corpusDocs: [
      "irs-8615-face-2025",
      "irs-8615-inst-2025",
      "irs-8814-face-2025",
      "irs-8814-inst-2025",
    ],
    corpusTerms: [
      "1,350",
      "2,700",
      "13,500",
      "line 1",
      "line 4",
      "line 5",
      "line 9",
      "line 12",
      "line 18",
      "net unearned",
    ],
  },
  {
    name: "IRC_083_422_EquityComp",
    title: "IRC §§ 83, 422, 56(b)(3) — RSUs, § 83(b) Election, ISOs & AMT ISO Spread",
    sections: ["s83", "s422", "s56"],
    blockPrefixes: ["s83::a", "s83::b", "s422::a", "s422::b", "s422::c", "s56::b-3"],
    corpusDocs: ["irs-6251-inst-2025"],
    corpusTerms: ["incentive stock options", "line 2i", "3921", "amt"],
  },
  {
    name: "IRC_170_MultiTierCharity",
    title:
      "IRC § 170(b), (d), (f) — Multi-Tier Charitable Contributions & Noncash (Schedule A & Form 8283)",
    sections: ["s170"],
    blockPrefixes: [
      "s170::b-1-A",
      "s170::b-1-B",
      "s170::b-1-C",
      "s170::b-1-D",
      "s170::b-1-G",
      "s170::d-1",
      "s170::f-11",
    ],
    corpusDocs: ["irs-8283-face-2025", "irs-8283-inst-2025", "irs-1040sa-inst-2025"],
    corpusTerms: [
      "60%",
      "50%",
      "30%",
      "20%",
      "500",
      "5,000",
      "carryover",
      "line 11",
      "line 12",
      "line 13",
      "line 14",
    ],
  },
  {
    name: "IRC_025C_025D_ResidentialEnergy",
    title: "IRC §§ 25C, 25D — Residential Energy Credits (Form 5695)",
    sections: ["s25c", "s25d"],
    blockPrefixes: ["s25c::a", "s25c::b", "s25d::a", "s25d::b", "s25d::c", "s25d::g"],
    corpusDocs: ["irs-5695-face-2025", "irs-5695-inst-2025"],
    corpusTerms: [
      "30%",
      "1,200",
      "2,000",
      "600",
      "500",
      "250",
      "150",
      "part i",
      "part ii",
      "line 15",
      "line 32",
    ],
  },

  // Wave F2 — Business, Basis, Real Estate & Dispositions
  {
    name: "IRC_465_AtRisk",
    title: "IRC § 465 — At-Risk Limitations & Carryforward Witness (Form 6198)",
    sections: ["s465"],
    blockPrefixes: ["s465::a", "s465::b", "s465::d", "s465::e"],
    corpusDocs: ["irs-6198-face-2025", "irs-6198-inst-2025"],
    corpusTerms: [
      "part i",
      "part ii",
      "part iii",
      "part iv",
      "line 5",
      "line 10b",
      "line 20",
      "line 21",
      "at-risk",
    ],
  },
  {
    name: "IRC_1366_704d_PassThroughBasis",
    title: "IRC §§ 1366(d), 1367, 704(d) — S-Corp Stock & Debt Basis Limitations (Form 7203)",
    sections: ["s1366", "s1367", "s704"],
    blockPrefixes: ["s1366::d", "s1367::a", "s1367::b-2", "s704::d"],
    corpusDocs: ["irs-7203-face-2025", "irs-7203-inst-2025"],
    corpusTerms: [
      "part i",
      "part ii",
      "part iii",
      "line 1",
      "line 6",
      "line 10",
      "line 15",
      "line 21",
      "line 34",
      "line 47",
      "ordering",
    ],
  },
  {
    name: "IRC_179_168_Depreciation",
    title: "IRC §§ 179, 168(k) — Section 179 Expensing & Bonus Depreciation (Form 4562)",
    sections: ["s179", "s168"],
    blockPrefixes: ["s179::a", "s179::b", "s168::k-1", "s168::k-6"],
    corpusDocs: ["irs-4562-face-2025", "irs-4562-inst-2025"],
    corpusTerms: [
      "179",
      "2,500,000",
      "4,000,000",
      "1,250,000",
      "3,130,000",
      "special depreciation",
      "line 1",
      "line 3",
      "line 5",
      "line 11",
      "line 12",
      "line 13",
      "line 14",
    ],
  },
  {
    name: "IRC_453_InstallmentSale",
    title: "IRC § 453 — Installment Method & Gross Profit Percentage (Form 6252)",
    sections: ["s453"],
    blockPrefixes: ["s453::a", "s453::b", "s453::c", "s453::d", "s453::e", "s453::i"],
    corpusDocs: ["irs-6252-form-2025"],
    corpusTerms: [],
  },
  {
    name: "IRC_1031_LikeKindExchange",
    title: "IRC § 1031 — Like-Kind Exchanges of Real Property (Form 8824)",
    sections: ["s1031"],
    blockPrefixes: ["s1031::a", "s1031::b", "s1031::c", "s1031::d", "s1031::f"],
    corpusDocs: ["irs-8824-face-2025", "irs-8824-inst-2025"],
    corpusTerms: [
      "part iii",
      "line 12",
      "line 15",
      "line 18",
      "line 19",
      "line 20",
      "line 23",
      "line 24",
      "line 25",
      "45 days",
      "180 days",
    ],
  },
  {
    name: "IRC_1231_1245_1250_BusinessSales",
    title: "IRC §§ 1231, 1245, 1250 — Sales of Business Property & Recapture (Form 4797)",
    sections: ["s1231", "s1245", "s1250"],
    blockPrefixes: ["s1231::a", "s1231::c", "s1245::a-1", "s1245::a-2", "s1250::a-1"],
    corpusDocs: ["irs-4797-face-2025", "irs-4797-inst-2025"],
    corpusTerms: [
      "part i",
      "part ii",
      "part iii",
      "line 7",
      "line 8",
      "line 9",
      "line 18",
      "line 24",
      "line 25",
      "line 26",
      "line 30",
      "line 31",
      "line 32",
      "recapture",
    ],
  },
  {
    name: "IRC_1256_MarkToMarket",
    title: "IRC § 1256 — Section 1256 Contracts (60/40) & Straddles (Form 6781)",
    sections: ["s1256"],
    blockPrefixes: ["s1256::a", "s1256::b", "s1256::c"],
    corpusDocs: ["irs-6781-form-2025"],
    corpusTerms: [],
  },
  {
    name: "IRC_1202_QSBS",
    title:
      "IRC § 1202 — Qualified Small Business Stock Exclusion ($10M / 10x Basis + Decision Predicate)",
    sections: ["s1202"],
    blockPrefixes: ["s1202::a", "s1202::b", "s1202::c", "s1202::d"],
    corpusDocs: ["irs-1040sd-inst-2025"],
    corpusTerms: ["section 1202", "qualified small business", "28%"],
  },
  {
    name: "IRC_280A_HomeOfficeRental",
    title:
      "IRC § 280A — Home Office & Vacation Rental Use Rules (Decision Predicates + Simplified Cap)",
    sections: ["s280a"],
    blockPrefixes: ["s280a::a", "s280a::c-1", "s280a::c-5", "s280a::d-1", "s280a::e", "s280a::g"],
    corpusDocs: ["irs-1040sc-inst-2025", "irs-1040se-inst-2025"],
    corpusTerms: ["1,500", "300 square", "14 days", "personal use", "line 30", "home"],
  },
  {
    name: "IRC_469_PassiveCredits",
    title: "IRC § 469(a)(1)(B), (d)(2), (i) — Passive Activity Credit Limitations (Form 8582-CR)",
    sections: ["s469"],
    blockPrefixes: [
      "s469::a",
      "s469::b",
      "s469::d-2",
      "s469::i-1",
      "s469::i-2",
      "s469::i-3",
      "s469::j-5",
    ],
    corpusDocs: ["irs-8582cr-face-2025", "irs-8582cr-inst-2025"],
    corpusTerms: [
      "part i",
      "part ii",
      "part iii",
      "line 1",
      "line 4",
      "line 6",
      "line 7",
      "line 8",
      "line 10",
      "line 16",
      "deduction equivalent",
    ],
  },

  // Wave F3 — International, Business Credits, Household & Penalties
  {
    name: "IRC_901_904_ForeignTaxCredit",
    title: "IRC §§ 901, 904 — Foreign Tax Credit Limitation & Carryover Witness (Form 1116)",
    sections: ["s901", "s904"],
    blockPrefixes: ["s901::a", "s901::b", "s904::a", "s904::c", "s904::d-1", "s904::j"],
    corpusDocs: ["irs-1116-face-2025", "irs-1116-inst-2025"],
    corpusTerms: [
      "300",
      "600",
      "part iii",
      "line 15",
      "line 18",
      "line 19",
      "line 20",
      "line 21",
      "line 22",
      "line 24",
      "line 35",
      "category",
    ],
  },
  {
    name: "IRC_911_ForeignEarnedIncome",
    title: "IRC § 911 — Foreign Earned Income & Housing Exclusions (Form 2555)",
    sections: ["s911"],
    blockPrefixes: ["s911::a", "s911::b", "s911::c", "s911::d", "s911::f"],
    corpusDocs: ["irs-2555-face-2025", "irs-2555-inst-2025"],
    corpusTerms: [
      "130,000",
      "330",
      "16%",
      "30%",
      "line 28",
      "line 32",
      "line 36",
      "line 37",
      "line 42",
      "line 45",
      "line 50",
    ],
  },
  {
    name: "IRC_1291_1296_PFIC",
    title: "IRC §§ 1291, 1293, 1296 — PFIC Excess Distributions, QEF & Mark-to-Market (Form 8621)",
    sections: ["s1291", "s1293", "s1296"],
    blockPrefixes: ["s1291::a", "s1291::b", "s1291::c", "s1293::a", "s1296::a", "s1296::d"],
    corpusDocs: ["irs-8621-face-2025", "irs-8621-inst-2025"],
    corpusTerms: [
      "125%",
      "part iii",
      "part iv",
      "part v",
      "line 6",
      "line 7",
      "line 10",
      "line 12",
      "line 15",
      "line 16",
      "excess distribution",
    ],
  },
  {
    name: "IRC_6038D_FATCA",
    title:
      "IRC § 6038D — Statement of Specified Foreign Financial Assets Thresholds (Form 8938 Decision Predicate)",
    sections: ["s6038d"],
    blockPrefixes: ["s6038d::a", "s6038d::b", "s6038d::c", "s6038d::d"],
    corpusDocs: ["irs-8938-face-2025", "irs-8938-inst-2025"],
    corpusTerms: [
      "50,000",
      "75,000",
      "100,000",
      "150,000",
      "200,000",
      "300,000",
      "400,000",
      "600,000",
      "who must file",
    ],
  },
  {
    name: "IRC_053_PriorYearAmtCredit",
    title: "IRC § 53 — Credit for Prior Year Minimum Tax (Form 8801)",
    sections: ["s53"],
    blockPrefixes: ["s53::a", "s53::b", "s53::c", "s53::d"],
    corpusDocs: ["irs-8801-face-2025", "irs-8801-inst-2025"],
    corpusTerms: [
      "part i",
      "part ii",
      "line 11",
      "line 18",
      "line 21",
      "line 22",
      "line 23",
      "line 24",
      "line 25",
      "line 26",
    ],
  },
  {
    name: "IRC_038_GeneralBusinessCredit",
    title: "IRC §§ 38, 39 — General Business Credit Tax Limitation & Carryover (Form 3800)",
    sections: ["s38", "s39"],
    blockPrefixes: ["s38::a", "s38::c-1", "s38::c-2", "s39::a"],
    corpusDocs: ["irs-3800-face-2025", "irs-3800-inst-2025"],
    corpusTerms: [
      "25,000",
      "25%",
      "part ii",
      "line 11",
      "line 16",
      "line 17",
      "line 18",
      "line 19",
      "line 38",
    ],
  },
  {
    name: "IRC_3121_3510_HouseholdTax",
    title: "IRC §§ 3121(x), 3306, 3510 — Household Employment Taxes (Schedule H)",
    sections: ["s3510", "s3121", "s3306"],
    blockPrefixes: ["s3510::a", "s3510::b", "s3121::x", "s3306::b-1", "s3306::c-2"],
    corpusDocs: ["irs-1040sh-face-2025", "irs-1040sh-inst-2025"],
    corpusTerms: [
      "2,800",
      "1,000",
      "7,000",
      "176,100",
      "12.4%",
      "2.9%",
      "0.6%",
      "line 1",
      "line 2",
      "line 4",
      "line 8",
      "line 15",
      "line 26",
    ],
  },
  {
    name: "IRC_6654_EstimatedTaxPenalty",
    title: "IRC § 6654 — Underpayment of Estimated Tax Safe Harbors & Penalty (Form 2210)",
    sections: ["s6654"],
    blockPrefixes: [
      "s6654::a",
      "s6654::b",
      "s6654::c",
      "s6654::d-1",
      "s6654::e-1",
      "s6654::e-2",
      "s6654::g",
    ],
    corpusDocs: ["irs-2210-face-2025", "irs-2210-inst-2025"],
    corpusTerms: [
      "1,000",
      "90%",
      "100%",
      "110%",
      "150,000",
      "75,000",
      "line 4",
      "line 5",
      "line 8",
      "line 9",
      "part i",
      "part iii",
    ],
  },
  {
    name: "IRC_152_DependentEligibility",
    title:
      "IRC § 152 — Qualifying Child & Qualifying Relative Eligibility (Cade/Canon Decision Checker)",
    sections: ["s152"],
    blockPrefixes: ["s152::a", "s152::b", "s152::c", "s152::d"],
    corpusDocs: ["irs-1040-inst-2025"],
    corpusTerms: [
      "5,200",
      "qualifying child",
      "qualifying relative",
      "who qualifies as your dependent",
    ],
  },
  {
    name: "IRC_061_103_ScheduleB_C",
    title:
      "IRC §§ 61, 103, 162, 274(n) — Interest/Dividends, Tax-Exempt Bonds & Schedule C Net Profit",
    sections: ["s61", "s103", "s274"],
    blockPrefixes: ["s61::a", "s103::a", "s103::b", "s274::n"],
    corpusDocs: [
      "irs-1040sb-face-2025",
      "irs-1040sb-inst-2025",
      "irs-1040sc-face-2025",
      "irs-1040sc-inst-2025",
    ],
    corpusTerms: [
      "1,500",
      "part iii",
      "line 7",
      "line 24b",
      "50%",
      "line 28",
      "line 29",
      "line 31",
    ],
  },
];

/*
 * ---------------------------------------------------------------------------
 * 18 Tier-1+ California FTB Modules (Waves CA1, CA2)
 * ---------------------------------------------------------------------------
 */
const CA_TIER1 = [
  // Wave CA1 — Core California 540, Rates, Conformity & Credits
  {
    name: "CA_RTC_17041_TaxBrackets",
    title: "CA RTC § 17041 — 2025 California Individual Income Tax Rate Schedules (Form 540)",
    sections: ["s17041"],
    blockPrefixes: ["s17041::a", "s17041::c", "s17041::h"],
    corpusDocs: ["ca-540-face-2025", "ca-540-inst-2025"],
    corpusTerms: [
      "2025 california tax rate schedules",
      "schedule x",
      "schedule y",
      "schedule z",
      "10,756",
      "21,512",
      "12.3%",
      "line 31",
    ],
  },
  {
    name: "CA_RTC_17043_MentalHealthTax",
    title: "CA RTC § 17043 — Mental Health Services Tax (1% over $1,000,000, Form 540 Line 62)",
    sections: ["s17043"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-face-2025", "ca-540-inst-2025"],
    corpusTerms: ["mental health", "1,000,000", "line 62"],
  },
  {
    name: "CA_RTC_17073_5_StandardDeduction",
    title:
      "CA RTC § 17073.5 — 2025 California Standard Deduction & Dependent Cap (Form 540 Line 18)",
    sections: ["s17073.5"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-face-2025", "ca-540-inst-2025"],
    corpusTerms: ["5,706", "11,412", "standard deduction", "line 18", "1,350", "450"],
  },
  {
    name: "CA_RTC_17054_ExemptionCredits",
    title:
      "CA RTC §§ 17054, 17054.1 — California Personal, Senior, Blind & Dependent Exemption Credits + Phaseout",
    sections: ["s17054", "s17054.1"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-face-2025", "ca-540-inst-2025"],
    corpusTerms: [
      "153",
      "475",
      "exemption",
      "line 7",
      "line 8",
      "line 9",
      "line 10",
      "line 11",
      "line 32",
      "252,203",
      "378,310",
      "504,411",
    ],
  },
  {
    name: "CA_RTC_17041_NR_NonresidentRatio",
    title:
      "CA RTC § 17041(b), (d), 17055 — California Nonresident / Part-Year Tax & Exemption Ratio (Form 540NR)",
    sections: ["s17041", "s17055"],
    blockPrefixes: ["s17041::b", "s17041::d", "s17055"],
    corpusDocs: ["ca-540nr-face-2025", "ca-540nr-booklet-2025"],
    corpusTerms: [
      "line 31",
      "line 32",
      "line 35",
      "line 36",
      "line 37",
      "line 38",
      "line 39",
      "line 40",
      "ca percentage",
      "california tax rate",
    ],
  },
  {
    name: "CA_RTC_17072_ScheduleCA_Conformity",
    title:
      "CA RTC §§ 17072, 17087, 17133, 17201, 17220 — Schedule CA (540) Conformity Deltas & Itemized Phaseout",
    sections: ["s17087", "s17133", "s17220", "s17275.5"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-sched-ca-face-2025", "ca-540-sched-ca-inst-2025"],
    corpusTerms: [
      "social security",
      "hsa",
      "lottery",
      "treasury",
      "state and local",
      "itemized deductions worksheet",
      "252,203",
      "378,310",
      "504,411",
      "80%",
      "6%",
    ],
  },
  {
    name: "CA_RTC_17062_AMT",
    title:
      "CA RTC § 17062 — California Alternative Minimum Tax (7% Flat Rate, Schedule P 540 / 540NR)",
    sections: ["s17062"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-sched-p-face-2025", "ca-540-sched-p-inst-2025"],
    corpusTerms: [
      "7%",
      "part ii",
      "line 21",
      "line 22",
      "line 23",
      "line 24",
      "line 25",
      "line 26",
      "exemption",
      "phaseout",
    ],
  },
  {
    name: "CA_RTC_17053_98_PteCredit",
    title:
      "CA RTC § 17052.10 — California Pass-Through Entity Elective Tax Credit (FTB Form 3804-CR)",
    sections: ["s17052.10"],
    blockPrefixes: [],
    corpusDocs: ["ca-3804cr-face-2025", "ca-3804cr-inst-2025"],
    corpusTerms: [],
  },
  {
    name: "CA_RTC_18001_OtherStateTaxCredit",
    title: "CA RTC §§ 18001, 18002 — California Other State Tax Credit (Schedule S)",
    sections: ["s18001", "s18002"],
    blockPrefixes: [],
    corpusDocs: ["ca-540-sched-s-face-2025", "ca-540-sched-s-inst-2025"],
    corpusTerms: [],
  },

  // Wave CA2 — California Mirror Forms, Loss Limits, Penalties & Special Rules
  {
    name: "CA_RTC_17561_PassiveLoss",
    title:
      "CA RTC § 17561 — California Passive Activity Loss & Credit Limitations (FTB Forms 3801 & 3801-CR)",
    sections: ["s17561"],
    blockPrefixes: [],
    corpusDocs: ["ca-3801-face-2025", "ca-3801-inst-2025", "ca-3801cr-face-2025"],
    corpusTerms: [
      "25,000",
      "100,000",
      "150,000",
      "part i",
      "part ii",
      "part iii",
      "line 1",
      "line 4",
      "line 10",
      "line 11",
    ],
  },
  {
    name: "CA_RTC_17551_ExcessBusinessLoss",
    title: "CA RTC § 17551 — California Limitation on Business Losses (FTB Form 3461)",
    sections: ["s17551"],
    blockPrefixes: [],
    corpusDocs: ["ca-3461-face-2025", "ca-3461-inst-2025"],
    corpusTerms: [],
  },
  {
    name: "CA_RTC_17250_Depreciation",
    title:
      "CA RTC §§ 17250, 17255 — California Depreciation & $25,000 § 179 Non-Conformity (FTB Form 3885A)",
    sections: ["s17250", "s17255"],
    blockPrefixes: [],
    corpusDocs: ["ca-3885a-face-2025", "ca-3885a-inst-2025"],
    corpusTerms: [
      "25,000",
      "200,000",
      "bonus",
      "line 6",
      "line 12",
      "part i",
      "part ii",
      "part iii",
    ],
  },
  {
    name: "CA_RTC_18151_CapitalGains",
    title:
      "CA RTC § 18151 — California Capital Gain or Loss Adjustment & Business Sales (Schedule D 540 & D-1)",
    sections: ["s18151"],
    blockPrefixes: [],
    corpusDocs: [
      "ca-540-sched-d-face-2025",
      "ca-540-sched-d-inst-2025",
      "ca-540-sched-d1-face-2025",
    ],
    corpusTerms: [
      "3,000",
      "1,500",
      "line 4",
      "line 6",
      "line 7",
      "line 8",
      "line 9",
      "line 10",
      "line 11",
      "line 12",
    ],
  },
  {
    name: "CA_RTC_17063_PriorYearAmtCredit",
    title:
      "CA RTC § 17063 — California Credit for Prior Year Alternative Minimum Tax (FTB Form 3510)",
    sections: ["s17063"],
    blockPrefixes: [],
    corpusDocs: ["ca-3510-face-2025", "ca-3510-inst-2025"],
    corpusTerms: [],
  },
  {
    name: "CA_RTC_17201_InvestmentInterest",
    title:
      "CA RTC § 17201 (IRC § 163(d) Conformity) — California Investment Interest Expense Deduction (FTB Form 3526)",
    sections: ["s17201"],
    blockPrefixes: [],
    corpusDocs: ["ca-3526-inst-2025"],
    corpusTerms: [],
  },
  {
    name: "CA_RTC_17085_EarlyDistPenalty",
    title:
      "CA RTC § 17085 — California Additional Taxes on Qualified Plans & IRAs (2.5% / 6%, FTB Form 3805P)",
    sections: ["s17085"],
    blockPrefixes: [],
    corpusDocs: ["ca-3805p-face-2025", "ca-3805p-inst-2025"],
    corpusTerms: [],
  },
  {
    name: "CA_RTC_18031_InstallmentLikeKind",
    title:
      "CA RTC §§ 17551, 18031, 18032 — California Installment Sales (3805E) & Like-Kind Clawback (3840)",
    sections: ["s18031", "s18032"],
    blockPrefixes: [],
    corpusDocs: [
      "ca-3805e-face-2025",
      "ca-3805e-inst-2025",
      "ca-3840-face-2025",
      "ca-3840-inst-2025",
    ],
    corpusTerms: [
      "line 19",
      "line 24",
      "line 26",
      "out-of-state",
      "deferred gain",
      "part i",
      "part ii",
    ],
  },
  {
    name: "CA_RTC_19136_17041g_EstTaxKiddie",
    title:
      "CA RTC §§ 19136, 17041(g) — CA Underpayment Penalty ($1M Rule, Form 5805) & Parents' Election (3803)",
    sections: ["s19136", "s17041"],
    blockPrefixes: ["s19136", "s17041::g"],
    corpusDocs: [
      "ca-5805-face-2025",
      "ca-5805-inst-2025",
      "ca-3803-face-2025",
      "ca-3803-inst-2025",
    ],
    corpusTerms: [
      "500",
      "250",
      "90%",
      "100%",
      "110%",
      "1,000,000",
      "150,000",
      "1,350",
      "2,700",
      "13,500",
      "30%",
      "40%",
    ],
  },
];

const onlyArg = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7);
const filterSet = onlyArg ? new Set(onlyArg.split(",")) : null;

let built = 0;
for (const st of FEDERAL_TIER1) {
  if (filterSet && !filterSet.has(st.name)) continue;
  const md = [
    `# Blind Statutory Packet (Federal): ${st.title}`,
    "",
    `Target module: \`formal/dafny/federal/${st.name}.dfy\``,
    "",
    "## Part 1 — Verbatim Internal Revenue Code (26 U.S.C., `federal.db`)",
    "",
    statuteBlocks(fedLawDb, "usc-26-2025", st.sections, st.blockPrefixes ?? []),
    "## Part 2 — Official 2025 IRS Form Face & Instructions (`corpus.db`)",
    "",
    corpusBlocks(st.corpusDocs, st.corpusTerms ?? []),
  ].join("\n");
  writeFileSync(path.join(packetsDir, `${st.name}.md`), md, "utf8");
  console.log(`FED ${st.name.padEnd(36)} ${(md.length / 1024).toFixed(1).padStart(6)} KB`);
  built += 1;
}

for (const st of CA_TIER1) {
  if (filterSet && !filterSet.has(st.name)) continue;
  const md = [
    `# Blind Statutory Packet (California): ${st.title}`,
    "",
    `Target module: \`formal/dafny/ca/${st.name}.dfy\``,
    "",
    "## Part 1 — Verbatim California Revenue & Taxation Code (`ca.db`)",
    "",
    statuteBlocks(caLawDb, "ca-rtc-2025", st.sections, st.blockPrefixes ?? []),
    "## Part 2 — Official 2025 FTB Form Face & Instructions (`corpus.db`)",
    "",
    corpusBlocks(st.corpusDocs, st.corpusTerms ?? []),
  ].join("\n");
  writeFileSync(path.join(packetsDir, "ca", `${st.name}.md`), md, "utf8");
  console.log(`CA  ${st.name.padEnd(36)} ${(md.length / 1024).toFixed(1).padStart(6)} KB`);
  built += 1;
}

console.log(`\nBuilt ${built} Tier-1+ blind statutory packets.`);
