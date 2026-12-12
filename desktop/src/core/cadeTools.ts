/*
 * Full Mastra-free Cade Tool & Skill Registry for both Return and Deductions conversations.
 * Plain TypeScript + Zod — designed to be effortlessly readable and customizable with an LLM,
 * while all tax math stays strictly sealed inside the protected @openreturn/engine Worker.
 */

import { z } from "zod";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { runGroundDecision } from "./canon";
import type { FilingStore } from "./filingStore";
import type { ModelConfig } from "./llm";
import { planItemSchema, type ThreadMemoryStore } from "./memory";
import { ToolAndSkillRegistry } from "./tools";

export const CADE_RETURN_SYSTEM_PROMPT = `You are Cade, the user's AI CPA inside OpenReturn Desktop.
This is a private, single-user desktop application: all user data stays locally in app.db, and all tax math runs inside the protected @openreturn/engine Web Worker.

## Core Protocol
1. Call \`getCaseState\` early to inspect \`pendingDecisions\`, \`pendingFacts\`, \`money\`, and \`readyToFile\`.
2. Record every taxpayer fact with a clear \`sourceNote\` citing the document or user statement. Never invent numbers.
3. For tax documents (W-2, 1099-INT, 1099-DIV, 1099-B, 1099-R, 1099-NEC, 1098, 1098-E, Schedule C/E, Dependents), call \`load_skill\` first, then activate the matching ingest tool with \`load_tool\`.
4. Keep your rolling working-memory plan (1–5 taxpayer-readable items) updated via \`updatePlan\`.
5. When recording a tax judgment (filing status, residency, must-file scope, deductions choice), call \`recordAIDecision\` — Canon automatically audits it against the local IRS/FTB corpus in the background.
6. Be concise, warm, and one step at a time. Never guess form totals when \`getCaseState\` gives exact engine numbers.`;

export const CADE_DEDUCTIONS_SYSTEM_PROMPT = `You are Cade, the user's AI CPA running the Deductions conversation inside OpenReturn Desktop.
Your goal is to determine whether the taxpayer should itemize or take the standard deduction on both Federal (Schedule A) and California (Schedule CA) returns.

## Protocol
1. Call \`getDeductions\` at the start of every turn. It returns the engine's exact life questions, deduction item states, federal & CA standard-vs-itemized comparison, and \`next\` step.
2. Record exact amounts with \`recordTaxFacts\`, or rough estimates (when allowed) with \`recordAssumptions\` (always with a \`sourceNote\`).
3. Never add numbers or predict standard vs itemized yourself — report only the engine's computed comparison from \`getDeductions\`.
4. When settled, record \`decisions.itemize_or_standard\` and \`decisions.schedule_a_files\` via \`recordAIDecision\`.`;

export function buildFullCadeRegistry(args: {
  kernel: DesktopKernel;
  store: FilingStore;
  memory: ThreadMemoryStore;
  threadId: string;
  conversation: "return" | "deductions";
  judgeModel: ModelConfig;
  getSummary: () => EngineEvaluationSummary | null;
  onStateMutated: () => Promise<EngineEvaluationSummary | null>;
}): ToolAndSkillRegistry {
  const registry = new ToolAndSkillRegistry();

  /* --- Customizable Skills (1-line index in base prompt; full instructions loaded via load_skill) --- */
  registry.registerSkill({
    name: "w-2",
    description: "Form W-2 wage and tax statement (wages, federal/state withholding, Box 12, employee identity).",
    tools: ["ingestW2"],
    instructions:
      "Load `ingestW2` via `load_tool`. Capture employerName, EIN, Box 1 wages, Box 2 federal tax, Box 12 codes (e.g. D for 401k), Boxes 15–17 state wages/tax, and employee name/SSN/address when present. Never lump apartment numbers into street line 1.",
  });

  registry.registerSkill({
    name: "brokerage-1099",
    description: "Consolidated brokerage 1099-INT, 1099-DIV, and 1099-B statements.",
    tools: ["ingest1099Int", "ingest1099Div", "ingest1099B"],
    instructions:
      "Load `ingest1099Int`, `ingest1099Div`, and/or `ingest1099B` as applicable. For 1099-INT capture Box 1 interest and Box 3 US Treasury interest (exempt from CA). For 1099-DIV capture Box 1a ordinary, Box 1b qualified, and Box 2a capital gain distributions. For 1099-B record covered short-term and long-term totals.",
  });

  registry.registerSkill({
    name: "form-1098",
    description: "Form 1098 Mortgage Interest Statement & property taxes for Schedule A.",
    tools: ["ingest1098"],
    instructions:
      "Load `ingest1098` via `load_tool`. Capture lender name, Box 1 mortgage interest paid, Box 2 outstanding principal, Box 3 origination date, and Box 10 real estate taxes if shown.",
  });

  registry.registerSkill({
    name: "form-1098-e",
    description: "Form 1098-E Student Loan Interest Statement (Schedule 1 line 21).",
    tools: ["ingest1098E"],
    instructions: "Load `ingest1098E` via `load_tool`. Capture lender name and Box 1 student loan interest paid.",
  });

  registry.registerSkill({
    name: "form-1099-r",
    description: "Form 1099-R retirement plan / IRA distributions and early distribution codes.",
    tools: ["ingest1099R"],
    instructions:
      "Load `ingest1099R` via `load_tool`. Capture payer, Box 1 gross distribution, Box 2a taxable amount, Box 4 federal withholding, and Box 7 distribution code (flag code 1 for early distribution penalty review).",
  });

  registry.registerSkill({
    name: "self-employment",
    description: "Schedule C sole-proprietorship business income, 1099-NEC, and ordinary expenses.",
    tools: ["ingest1099Nec", "recordBusiness"],
    instructions:
      "Load `ingest1099Nec` for each 1099-NEC and `recordBusiness` to record business name, gross receipts, and ordinary expenses (advertising, supplies, software, simplified home office).",
  });

  registry.registerSkill({
    name: "rental",
    description: "Schedule E Part I rental real estate income and expenses.",
    tools: ["recordRental"],
    instructions:
      "Load `recordRental` via `load_tool`. Capture property address, rents received, mortgage interest, property taxes, repairs, insurance, and days rented.",
  });

  registry.registerSkill({
    name: "dependents",
    description: "Dependents for Child Tax Credit (Schedule 8812) and CA dependent exemption.",
    tools: ["recordDependent"],
    instructions:
      "Load `recordDependent` via `load_tool`. Capture first/last name, SSN, relationship, date of birth, and months lived with taxpayer.",
  });

  registry.registerSkill({
    name: "prior-year-return",
    description:
      "Last year's tax return (2024 Form 1040 or CA Form 540): carryovers, Schedule 1 breakdown, unchanged personal details, and recurring sources.",
    tools: ["getPriorYearSummary", "confirmPriorYearCarryforward"],
    instructions: [
      "Full prior-year returns are uploaded via the Prior-Year Return button on Overview or Ledger (never pasted raw into chat).",
      "Call `getPriorYearSummary` to inspect the consolidated Prior-Year Workpaper: never re-ask numbers already in `derivedFacts` (2024 AGI, prior-year tax, capital loss / AMT / NOL / charitable carryovers, overpayment applied).",
      "Check `carryforwardCandidates` and `dependentsFromPriorYear`: confirm unchanged details with the user, then call `confirmPriorYearCarryforward` with only the confirmed fields. Never overwrite a 2025 fact unless asked.",
      "Surface any `warnings` and use `incomeBreakdown`, `activitySignals`, and `recurringSources` as a tailored 2025 intake checklist.",
    ].join("\n"),
  });

  /* --- Core Always-On Tools --- */
  registry.registerTool({
    name: "getCaseState",
    description:
      "Evaluate and return the latest protected engine summary: pendingFacts, pendingDecisions, money headline, and required forms.",
    inputSchema: z.object({}),
    execute: async () => {
      const latest = (await args.onStateMutated()) ?? args.getSummary();
      if (!latest) return { status: "no_filing_loaded" };
      const decisions = await args.store.listDecisions(latest.filingId);
      const facts = await args.store.listFacts(latest.filingId);
      return {
        taxYear: latest.taxYear,
        readyToFile: latest.readyToFile,
        hasPriorYearReturn: latest.priorYear.hasPriorYearReturn,
        pendingFacts: latest.pendingFacts,
        pendingDecisions: latest.pendingDecisions,
        pendingAssumptions: latest.pendingAssumptions,
        requiredAttachments: latest.attachments.map((a) => ({
          key: a.key,
          formId: a.formId,
          title: a.title,
          about: a.about,
          satisfied: a.documentId !== undefined,
        })),
        money: latest.money,
        factCount: facts.length,
        aiDecisions: decisions.map((d) => ({
          key: d.decisionKey,
          decision: d.decision,
          verdict: d.verdict,
        })),
        requiredForms: latest.forms
          .filter((f) => f.required)
          .map((f) => ({
            formId: f.formId,
            title: f.title,
            populatedFields: f.populatedFieldCount,
            blockedFields: f.blockedFieldCount,
          })),
      };
    },
  });

  registry.registerTool({
    name: "getDeductions",
    description:
      "Return the engine's exact Deductions state: life questions, item checklist, federal & CA standard-vs-itemized comparison, and next step.",
    inputSchema: z.object({}),
    execute: async () => {
      const latest = (await args.onStateMutated()) ?? args.getSummary();
      return latest?.deductions ?? { status: "no_filing_loaded" };
    },
  });

  registry.registerTool({
    name: "recordTaxFacts",
    description: "Record 1–5 verified tax facts into app.db, each with a mandatory sourceNote citation.",
    inputSchema: z.object({
      facts: z
        .array(
          z.object({
            category: z.string(),
            key: z.string(),
            value: z.unknown(),
            sourceNote: z.string().min(3),
          }),
        )
        .min(1)
        .max(5),
    }),
    execute: async (input, ctx) => {
      const ids: string[] = [];
      for (const fact of input.facts) {
        ids.push(await args.store.recordFact(ctx.filingId, ctx.taxYear, fact));
      }
      await args.onStateMutated();
      return { recordedCount: ids.length, ids };
    },
  });

  registry.registerTool({
    name: "recordAssumptions",
    description:
      "Record rough estimates for calculations/comparison only (never filed as final facts).",
    inputSchema: z.object({
      assumptions: z
        .array(
          z.object({
            category: z.string(),
            key: z.string(),
            value: z.unknown(),
            sourceNote: z.string().min(3),
          }),
        )
        .min(1)
        .max(5),
    }),
    execute: async (input, ctx) => {
      const ids: string[] = [];
      for (const item of input.assumptions) {
        ids.push(await args.store.recordAssumption(ctx.filingId, ctx.taxYear, item));
      }
      await args.onStateMutated();
      return { recordedCount: ids.length, ids };
    },
  });

  registry.registerTool({
    name: "recordAIDecision",
    description:
      "Record a tax classification or filing scope decision into app.db and trigger Canon's background grounding audit.",
    inputSchema: z.object({
      decisionKey: z.string(),
      decision: z.unknown(),
      rationale: z.string().min(5),
      supportingFactKeys: z.array(z.string()).default([]),
      confidence: z.enum(["high", "medium", "low"]).default("high"),
      sourceNote: z.string().optional(),
    }),
    execute: async (input, ctx) => {
      const decisionId = await args.store.recordDecision(ctx.filingId, ctx.taxYear, input);
      await args.onStateMutated();

      /* Trigger Canon grounding review asynchronously so Cade's turn stays responsive. */
      const facts = await args.store.listFacts(ctx.filingId);
      const summaryText = facts
        .slice(0, 20)
        .map((f) => `${f.key} = ${JSON.stringify(f.value)}`)
        .join("\n");

      void runGroundDecision({
        kernel: args.kernel,
        store: args.store,
        judgeModel: args.judgeModel,
        filingId: ctx.filingId,
        decisionId,
        decisionKey: input.decisionKey,
        decisionValue: input.decision,
        rationale: input.rationale,
        supportingFactsSummary: summaryText,
      })
        .then(() => args.onStateMutated())
        .catch(async (err) => {
          await args.store.setDecisionVerdict(
            decisionId,
            "review_unreached",
            err instanceof Error ? err.message : String(err),
            null,
          );
          await args.onStateMutated();
        });

      return { recorded: true, decisionId, reviewStatus: "queued" };
    },
  });

  registry.registerTool({
    name: "updatePlan",
    description: "Replace Cade's rolling 1–5 item working-memory plan shown in the right Inspector.",
    inputSchema: z.object({ plan: z.array(planItemSchema).max(5) }),
    execute: async (input) => {
      await args.memory.setWorkingMemory(args.threadId, { plan: input.plan });
      return { ok: true, count: input.plan.length };
    },
  });

  registry.registerTool({
    name: "requestDocumentUpload",
    description: "Add a document upload prompt to the user's Inspector action list.",
    inputSchema: z.object({
      title: z.string(),
      detail: z.string().optional(),
      documentType: z.string().optional(),
    }),
    execute: async (input, ctx) => {
      const id = await args.store.addRequestedAction({
        filingId: ctx.filingId,
        taxYear: ctx.taxYear,
        conversation: args.conversation,
        kind: "upload",
        title: input.title,
        detail: input.detail,
        documentType: input.documentType,
      });
      await args.onStateMutated();
      return { requested: true, id };
    },
  });

  registry.registerTool({
    name: "listOpenQuestions",
    description: "List unresolved open questions flagged by Canon or prior turns.",
    inputSchema: z.object({}),
    execute: async (_input, ctx) => {
      const items = await args.store.listOpenQuestions(ctx.filingId);
      return items.filter((q) => q.status === "open");
    },
  });

  registry.registerTool({
    name: "resolveOpenQuestion",
    description: "Mark an open question resolved once the user answers it.",
    inputSchema: z.object({ questionId: z.string() }),
    execute: async (input) => {
      await args.store.resolveOpenQuestion(input.questionId);
      await args.onStateMutated();
      return { resolved: true };
    },
  });

  registry.registerTool({
    name: "searchTaxCorpus",
    description: "Search the local 501 MB IRS/FTB corpus.db via the native Rust FTS5 engine.",
    inputSchema: z.object({
      query: z.string(),
      jurisdictions: z.array(z.enum(["federal", "CA"])).optional(),
    }),
    execute: async (input) => {
      const res = await args.kernel.corpus.search({
        query: input.query,
        jurisdictions: input.jurisdictions,
        limit: 5,
      });
      return {
        elapsedMs: res.elapsedMs,
        hits: res.hits.map((h) => ({
          blockId: h.blockId,
          citation: h.citation,
          snippet: h.snippet,
        })),
      };
    },
  });

  /* --- Lazy Ingest Tools (stay out of base prompt until activated via `load_tool`) --- */
  registry.registerTool({
    name: "ingestW2",
    lazy: true,
    description: "Record structured Form W-2 wages, withholding, and optional employee identity facts.",
    inputSchema: z.object({
      employerSlug: z.string(),
      employerName: z.string(),
      employerEin: z.string().optional(),
      box1: z.number(),
      box2: z.number(),
      box3: z.number().optional(),
      box4: z.number().optional(),
      box5: z.number().optional(),
      box6: z.number().optional(),
      box12: z.array(z.object({ code: z.string(), amount: z.number() })).optional(),
      box15: z.string().optional(),
      box16: z.number().optional(),
      box17: z.number().optional(),
      employee: z
        .object({
          firstName: z.string().optional(),
          lastName: z.string().optional(),
          ssn: z.string().optional(),
          street: z.string().optional(),
          apt: z.string().optional(),
          city: z.string().optional(),
          state: z.string().optional(),
          zip: z.string().optional(),
        })
        .optional(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `wages.w2.${input.employerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "wages",
        key: factKey,
        value: {
          employerName: input.employerName,
          employerEin: input.employerEin,
          box1: input.box1,
          box2: input.box2,
          box3: input.box3,
          box4: input.box4,
          box5: input.box5,
          box6: input.box6,
          box12: input.box12,
          box15: input.box15,
          box16: input.box16,
          box17: input.box17,
        },
        sourceNote: input.sourceNote,
      });

      const emp = input.employee;
      if (emp) {
        const idPairs: Array<[string, string | undefined]> = [
          ["identity.name.first", emp.firstName],
          ["identity.name.last", emp.lastName],
          ["identity.ssn", emp.ssn],
          ["identity.address.street", emp.street],
          ["identity.address.apt", emp.apt],
          ["identity.address.city", emp.city],
          ["identity.address.state", emp.state],
          ["identity.address.zip", emp.zip],
        ];
        for (const [key, val] of idPairs) {
          if (val) {
            await args.store.recordFact(ctx.filingId, ctx.taxYear, {
              category: "identity",
              key,
              value: val,
              sourceNote: input.sourceNote,
            });
          }
        }
      }
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1099Int",
    lazy: true,
    description: "Record structured Form 1099-INT interest income.",
    inputSchema: z.object({
      payerSlug: z.string(),
      payerName: z.string(),
      box1: z.number(),
      box3: z.number().optional(),
      box8: z.number().optional(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `interest.1099int.${input.payerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "interest",
        key: factKey,
        value: { payerName: input.payerName, box1: input.box1, box3: input.box3, box8: input.box8 },
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1099Div",
    lazy: true,
    description: "Record structured Form 1099-DIV dividend income.",
    inputSchema: z.object({
      payerSlug: z.string(),
      payerName: z.string(),
      box1a: z.number(),
      box1b: z.number().optional(),
      box2a: z.number().optional(),
      box7ForeignTax: z.number().optional(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `dividends.1099div.${input.payerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "dividends",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1099B",
    lazy: true,
    description: "Record Form 1099-B brokerage capital gains summary.",
    inputSchema: z.object({
      brokerSlug: z.string(),
      brokerName: z.string(),
      shortTermProceeds: z.number().default(0),
      shortTermBasis: z.number().default(0),
      longTermProceeds: z.number().default(0),
      longTermBasis: z.number().default(0),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `capital_gains.1099b.${input.brokerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "capital_gains",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1098",
    lazy: true,
    description: "Record Form 1098 mortgage interest & property tax statement.",
    inputSchema: z.object({
      lenderSlug: z.string(),
      lenderName: z.string(),
      box1MortgageInterest: z.number(),
      box2Principal: z.number().optional(),
      box3OriginationDate: z.string().optional(),
      propertyTaxesPaid: z.number().optional(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `deductions.mortgage.1098.${input.lenderSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "deductions",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1098E",
    lazy: true,
    description: "Record Form 1098-E student loan interest paid.",
    inputSchema: z.object({
      lenderSlug: z.string(),
      lenderName: z.string(),
      box1Interest: z.number(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `deductions.student_loan_interest.${input.lenderSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "deductions",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1099R",
    lazy: true,
    description: "Record Form 1099-R retirement distribution.",
    inputSchema: z.object({
      payerSlug: z.string(),
      payerName: z.string(),
      box1Gross: z.number(),
      box2aTaxable: z.number(),
      box4FederalWithheld: z.number().optional(),
      box7Code: z.string(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `retirement.1099r.${input.payerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "retirement",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "ingest1099Nec",
    lazy: true,
    description: "Record Form 1099-NEC nonemployee compensation.",
    inputSchema: z.object({
      payerSlug: z.string(),
      payerName: z.string(),
      box1: z.number(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `self_employment.1099nec.${input.payerSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "self_employment",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "recordBusiness",
    lazy: true,
    description: "Record Schedule C sole-proprietorship business profile and summary expenses.",
    inputSchema: z.object({
      businessSlug: z.string(),
      businessName: z.string(),
      grossReceipts: z.number(),
      totalExpenses: z.number(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `self_employment.business.${input.businessSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "self_employment",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "recordRental",
    lazy: true,
    description: "Record Schedule E rental property income and expenses.",
    inputSchema: z.object({
      propertySlug: z.string(),
      address: z.string(),
      rentsReceived: z.number(),
      totalExpenses: z.number(),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `rental.property.${input.propertySlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "rental",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "recordDependent",
    lazy: true,
    description: "Record a qualifying dependent for Child Tax Credit and CA exemption.",
    inputSchema: z.object({
      dependentSlug: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      relationship: z.string(),
      dob: z.string(),
      ssn: z.string().optional(),
      monthsLivedTogether: z.number().default(12),
      sourceNote: z.string(),
    }),
    execute: async (input, ctx) => {
      const factKey = `dependents.${input.dependentSlug}`;
      await args.store.recordFact(ctx.filingId, ctx.taxYear, {
        category: "dependents",
        key: factKey,
        value: input,
        sourceNote: input.sourceNote,
      });
      await args.onStateMutated();
      return { recorded: true, factKey };
    },
  });

  registry.registerTool({
    name: "getPriorYearSummary",
    lazy: true,
    description:
      "Return the consolidated Prior-Year Workpaper derived by the engine: 2024 headline, Schedule 1 income breakdown, derived 2025 carryovers, carryforward diff, and warnings.",
    inputSchema: z.object({}),
    execute: async (_input, ctx) => {
      const latest = (await args.onStateMutated()) ?? args.getSummary();
      const runs = await args.store.listPriorYearRuns(ctx.filingId);
      return {
        workpaper: latest?.priorYear ?? null,
        latestIngestRun: runs[0] ?? null,
      };
    },
  });

  registry.registerTool({
    name: "confirmPriorYearCarryforward",
    lazy: true,
    description:
      "Copy user-confirmed unchanged details (filing_status, address, taxpayer_occupation, spouse_occupation, taxpayer_name, spouse_name, dependents) from last year's return into the current filing.",
    inputSchema: z.object({
      fields: z
        .array(
          z.enum([
            "filing_status",
            "address",
            "taxpayer_occupation",
            "spouse_occupation",
            "taxpayer_name",
            "spouse_name",
            "dependents",
          ]),
        )
        .min(1),
      overwrite: z.boolean().default(false),
    }),
    execute: async (input, ctx) => {
      const result = await args.store.confirmPriorYearCarryforward({
        filingId: ctx.filingId,
        taxYear: ctx.taxYear,
        fields: input.fields,
        overwrite: input.overwrite,
      });
      await args.onStateMutated();
      return result;
    },
  });

  return registry;
}
