/*
 * Deterministic blind packet builder: extracts verbatim 26 U.S.C. statutory
 * blocks from `canon/.data/law/federal.db` plus relevant 2025 IRS form face /
 * instruction passages (for 2025 inflation-adjusted thresholds & OBBBA figures)
 * from `canon/.data/corpus.db`.
 *
 * STRICT BLINDNESS: reads ZERO files from `engine/src/` or `formal/vendor/lexifina/`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packetsDir = path.resolve(scriptDir, "../packets");
const repoRoot = path.resolve(scriptDir, "../../../../../..");
const lawDb = path.join(repoRoot, "canon/.data/law/federal.db");
const corpusDb = path.join(repoRoot, "canon/.data/corpus.db");

mkdirSync(packetsDir, { recursive: true });

function querySql(db, sql) {
  const out = execFileSync("sqlite3", ["-separator", "\t", db, sql], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf("\t");
      return { id: line.slice(0, idx), text: line.slice(idx + 1) };
    });
}

function statuteBlocks(secIds, blockPrefixes = [], maxChars = 60000) {
  const list = secIds.map((section) => `'usc-26-2025::sec::${section}'`).join(",");
  const prefixClause =
    blockPrefixes.length > 0
      ? ` AND (${blockPrefixes.map((prefix) => `block_id LIKE 'usc-26-2025::sec::${prefix}%'`).join(" OR ")})`
      : "";
  const rows = querySql(
    lawDb,
    `SELECT block_id, replace(text, char(10), ' ') FROM ref_blocks WHERE doc_id='usc-26-2025' AND section_id IN (${list})${prefixClause} ORDER BY section_id, ordinal;`,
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
  return out;
}

function corpusBlocks(docIds, likeTerms = [], maxChars = 40000) {
  const list = docIds.map((docId) => `'${docId}'`).join(",");
  const filter =
    likeTerms.length > 0
      ? ` AND (${likeTerms.map((term) => `lower(text) LIKE '%${term.toLowerCase()}%'`).join(" OR ")})`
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
  return out;
}

const STATUTES = [
  // Wave 1 (Calibration Gate)
  {
    name: "IRC_164_SaltCap",
    title: "IRC § 164(b)(6)–(7) — 2025 State & Local Tax (SALT) Deduction Cap",
    sections: ["s164"],
    corpusDocs: ["irs-1040sa-face-2025", "irs-1040sa-inst-2025"],
    corpusTerms: ["line 5e", "40,000", "500,000", "250,000", "30%", "10,000", "salt"],
  },
  {
    name: "IRC_1411_NIIT",
    title: "IRC § 1411 — Net Investment Income Tax (3.8%, Form 8960)",
    sections: ["s1411"],
    corpusDocs: ["irs-8960-face-2025"],
    corpusTerms: [],
  },
  {
    name: "IRC_086_SocialSecurity",
    title: "IRC § 86 — Taxable Social Security Benefits (0% / 50% / 85%)",
    sections: ["s86"],
    corpusDocs: ["irs-1040-inst-2025"],
    corpusTerms: ["social security benefits worksheet", "25,000", "32,000", "34,000", "44,000"],
  },
  {
    name: "IRC_063_StandardDeduction",
    title: "IRC § 63(c), (f) — 2025 Standard Deduction & Additional Age/Blind Amounts",
    sections: ["s63"],
    corpusDocs: ["irs-1040-face-2025", "irs-1040-inst-2025"],
    corpusTerms: [
      "15,750",
      "31,500",
      "23,625",
      "standard deduction",
      "1,350",
      "450",
      "1,600",
      "2,000",
    ],
  },

  // Wave 2 (Rates, CapGains, AMT, SE, Addl Medicare)
  {
    name: "IRC_001j_RateSchedule",
    title: "IRC § 1(j)(2) — 2025 Regular Federal Tax Rate Schedules",
    sections: ["s1"],
    corpusDocs: ["irs-1040-inst-2025"],
    corpusTerms: [
      "tax computation worksheet",
      "11,925",
      "48,475",
      "103,350",
      "197,300",
      "250,525",
      "626,350",
      "751,600",
    ],
  },
  {
    name: "IRC_001h_CapitalGains",
    title: "IRC § 1(h) — Qualified Dividends and Capital Gain Tax Worksheet (0%/15%/20%)",
    sections: ["s1"],
    corpusDocs: ["irs-1040-inst-2025"],
    corpusTerms: [
      "qualified dividends and capital gain tax worksheet",
      "48,350",
      "96,700",
      "533,400",
      "600,050",
    ],
  },
  {
    name: "IRC_055_AMT",
    title: "IRC § 55 — Alternative Minimum Tax (Form 6251, 2025 Exemptions & 26%/28%)",
    sections: ["s55"],
    corpusDocs: ["irs-6251-face-2025", "irs-6251-inst-2025"],
    corpusTerms: [
      "88,100",
      "137,000",
      "68,500",
      "626,350",
      "1,252,700",
      "239,100",
      "119,550",
      "exemption",
    ],
  },
  {
    name: "IRC_1401_SelfEmployment",
    title: "IRC § 1401, § 1402, § 164(f) — Self-Employment Tax & 1/2 SE Deduction (Schedule SE)",
    sections: ["s1401", "s1402"],
    corpusDocs: ["irs-1040sse-face-2025", "irs-1040sse-inst-2025"],
    corpusTerms: ["176,100", "92.35", "12.4", "2.9", "400", "line 13", "deduction"],
  },

  // Wave 3 (Addl Medicare, Medical/Charity, QBI, Adjustments)
  {
    name: "IRC_3101_AdditionalMedicare",
    title: "IRC § 3101(b)(2) & § 1401(b)(2) — 0.9% Additional Medicare Tax (Form 8959)",
    sections: ["s3101", "s1401"],
    corpusDocs: ["irs-8959-face-2025", "irs-8959-inst-2025"],
    corpusTerms: ["250,000", "125,000", "200,000", "0.9", "additional medicare"],
  },
  {
    name: "IRC_213_170_MedicalCharity",
    title: "IRC § 213(a) & § 170(b) — 7.5% Medical Floor & 60% Cash Charity Cap (Schedule A)",
    sections: ["s213", "s170"],
    corpusDocs: ["irs-1040sa-face-2025", "irs-1040sa-inst-2025"],
    corpusTerms: ["7.5%", "medical", "60%", "line 11", "line 12", "line 14", "charit"],
  },
  {
    name: "IRC_199A_QBI",
    title: "IRC § 199A — Qualified Business Income Deduction (Form 8995 / 8995-A)",
    sections: ["s199a"],
    corpusDocs: ["irs-8995-face-2025", "irs-8995a-face-2025", "irs-8995a-scha-face-2025"],
    corpusTerms: [],
  },
  {
    name: "IRC_062_Adjustments",
    title: "IRC § 62(a)(2)(D), § 219, § 221 — Schedule 1 Adjustments (Educator, IRA, Student Loan)",
    sections: ["s62", "s219", "s221"],
    corpusDocs: ["irs-1040s1-face-2025", "irs-1040-inst-2025"],
    corpusTerms: [
      "educator expenses",
      "300",
      "student loan interest deduction worksheet",
      "2,500",
      "ira deduction worksheet",
      "7,000",
      "8,000",
    ],
  },

  // Wave 4 (Credits: CTC, Dependent Care, Education, Savers)
  {
    name: "IRC_024_ChildTaxCredit",
    title: "IRC § 24 — Child Tax Credit, ODC & ACTC (Schedule 8812)",
    sections: ["s24"],
    corpusDocs: ["irs-1040s8-face-2025", "irs-1040s8-inst-2025"],
    corpusTerms: ["2,200", "2,000", "1,700", "500", "400,000", "200,000", "2,500", "phaseout"],
  },
  {
    name: "IRC_021_DependentCare",
    title: "IRC § 21 — Child and Dependent Care Credit (Form 2441)",
    sections: ["s21"],
    corpusDocs: ["irs-2441-face-2025", "irs-2441-inst-2025"],
    corpusTerms: ["3,000", "6,000", "15,000", "43,000", "35%", "20%", "line 8"],
  },
  {
    name: "IRC_025A_Education",
    title: "IRC § 25A — American Opportunity & Lifetime Learning Credits (Form 8863)",
    sections: ["s25a"],
    corpusDocs: ["irs-8863-face-2025", "irs-8863-inst-2025"],
    corpusTerms: [
      "2,500",
      "4,000",
      "2,000",
      "10,000",
      "80,000",
      "90,000",
      "160,000",
      "180,000",
      "40%",
    ],
  },
  {
    name: "IRC_025B_SaversCredit",
    title: "IRC § 25B — Retirement Savings Contributions Credit (Form 8880)",
    sections: ["s25b"],
    corpusDocs: ["irs-8880-form-2025"],
    corpusTerms: [],
  },

  // Wave 5 (EIC, PTC, Schedule 1-A OBBBA)
  {
    name: "IRC_032_EarnedIncome",
    title: "IRC § 32 — Earned Income Credit (Schedule EIC, 2025 Parameters)",
    sections: ["s32"],
    corpusDocs: ["irs-1040seic-face-2025", "irs-1040-inst-2025"],
    corpusTerms: ["11,950", "earned income credit", "649", "4,328", "7,152", "8,046", "68,675"],
  },
  {
    name: "IRC_036B_PremiumTaxCredit",
    title: "IRC § 36B — ACA Premium Tax Credit & Repayment Caps (Form 8962)",
    sections: ["s36b"],
    corpusDocs: ["irs-8962-face-2025", "irs-8962-inst-2025"],
    corpusTerms: [
      "table 1",
      "table 2",
      "table 5",
      "repayment limitation",
      "applicable figure",
      "15,060",
      "20,440",
    ],
  },
  {
    name: "IRC_OBBBA_Schedule1A",
    title: "IRC §§ 224, 225, 163(h)(4), 151(d)(5) — 2025 OBBBA Schedule 1-A Deductions",
    sections: ["s224", "s225", "s163"],
    corpusDocs: ["irs-1040s1a-face-2025", "irs-1040-inst-2025"],
    corpusTerms: [
      "schedule 1-a",
      "25,000",
      "12,500",
      "10,000",
      "6,000",
      "150,000",
      "300,000",
      "75,000",
      "100,000",
      "overtime",
      "qualified tips",
      "car loan",
    ],
  },

  // Wave 6 (Witness Stress Test: 4 Unverified Stateful / Allocation / Matching / Ledger Statutes)
  {
    name: "IRC_469_PassiveLoss",
    title:
      "IRC § 469 — Passive Activity Loss Limitations, $25k Rental Allowance & Real Estate Pro (Form 8582)",
    sections: ["s469"],
    blockPrefixes: [
      "s469::a",
      "s469::b",
      "s469::c-1",
      "s469::c-2",
      "s469::c-7",
      "s469::d",
      "s469::g-1",
      "s469::i",
      "s469::j-4",
    ],
    corpusDocs: ["irs-8582-face-2025", "irs-8582-inst-2025"],
    corpusTerms: [
      "25,000",
      "100,000",
      "150,000",
      "12,500",
      "50,000",
      "75,000",
      "part i",
      "part ii",
      "part iv",
      "part v",
      "part vi",
      "part vii",
      "worksheet",
      "special allowance",
      "line 1",
      "line 4",
      "line 5",
      "line 9",
      "line 10",
      "line 11",
    ],
  },
  {
    name: "IRC_1091_WashSales",
    title: "IRC § 1091 — Loss from Wash Sales of Stock or Securities (Form 8949 Code W)",
    sections: ["s1091"],
    blockPrefixes: ["s1091::a", "s1091::b", "s1091::c", "s1091::d", "s1091::e"],
    corpusDocs: ["irs-8949-face-2025", "irs-8949-inst-2025", "irs-pub-550-2025"],
    corpusTerms: [
      "wash sale",
      "30 days",
      "code w",
      "substantially identical",
      "basis",
      "disallowed",
    ],
  },
  {
    name: "IRC_461l_ExcessBusinessLoss",
    title:
      "IRC § 461(l) — Limitation on Excess Business Losses of Noncorporate Taxpayers (Form 461)",
    sections: ["s461"],
    blockPrefixes: ["s461::l"],
    corpusDocs: ["irs-461-face-2025", "irs-461-inst-2025"],
    corpusTerms: [
      "313,000",
      "626,000",
      "line 1",
      "line 9",
      "line 10",
      "line 11",
      "line 12",
      "line 13",
      "line 14",
      "line 15",
      "line 16",
      "excess business loss",
      "capital",
    ],
  },
  {
    name: "IRC_408_ProRataIraBasis",
    title:
      "IRC §§ 408(d), 408(o), 408A — Nondeductible IRA Basis & Backdoor Roth Pro-Rata Rule (Form 8606)",
    sections: ["s408", "s408a"],
    blockPrefixes: ["s408::d-1", "s408::d-2", "s408::o", "s408a::d-3"],
    corpusDocs: ["irs-8606-face-2025", "irs-8606-inst-2025"],
    corpusTerms: [
      "line 1",
      "line 2",
      "line 3",
      "line 4",
      "line 5",
      "line 6",
      "line 7",
      "line 8",
      "line 9",
      "line 10",
      "line 11",
      "line 12",
      "line 13",
      "line 14",
      "line 15",
      "line 16",
      "line 17",
      "line 18",
      "basis",
      "pro rata",
      "conversion",
    ],
  },
];

const onlyArg = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7);
const selected = onlyArg
  ? STATUTES.filter((statute) => onlyArg.split(",").includes(statute.name))
  : STATUTES;

for (const st of selected) {
  const md = [
    `# Blind Statutory Packet: ${st.title}`,
    "",
    `Target module: \`formal/dafny/federal/${st.name}.dfy\``,
    "",
    "## Part 1 — Verbatim Internal Revenue Code (26 U.S.C., `federal.db`)",
    "",
    statuteBlocks(st.sections, st.blockPrefixes ?? []),
    "## Part 2 — Official 2025 IRS Form Face & Inflation Thresholds (`corpus.db`)",
    "",
    corpusBlocks(st.corpusDocs, st.corpusTerms),
  ].join("\n");
  const outPath = path.join(packetsDir, `${st.name}.md`);
  writeFileSync(outPath, md, "utf8");
  console.log(`${st.name.padEnd(28)} ${(md.length / 1024).toFixed(1).padStart(6)} KB`);
}
console.log(`\nBuilt ${selected.length} blind statutory packets in ${packetsDir}`);
