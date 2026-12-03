/*
 * Who may not file a notice of inconsistent treatment. Each bar is the
 * taxpayer's answer on the notice; the engine asks only the ones that apply
 * to the entity, so a notice for an S corporation, an estate or a trust asks
 * nothing new. A barred notice makes every content line a gap that says why.
 */

import {
  getForm8986Facts,
  nineDigitsOf,
  type Form8986FactValue,
  type InconsistentEntityType,
  type ParsedInconsistentTreatment,
} from "../../facts/index.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * "If you're a partner in a partnership with a tax year beginning after 2017
 * that has an election out of BBA in effect pursuant to section 6221(b)", and
 * "If you're a residual interest holder in a REMIC with a tax year beginning
 * after 2017 that has an election out of BBA in effect pursuant to section
 * 6221(b)", don't use Form 8082 (irs-8082-inst-2025::sec::who-may-not-file::b01, ::b03).
 */
const ELECTED_OUT =
  "The partnership or REMIC has an election out of the BBA rules in effect, and its partners and residual interest holders may not file Form 8082 (who-may-not-file::b01, ::b03).";

/*
 * "If you're a partner and the BBA partnership in which you're an investor has
 * received a notice of administrative proceeding, a Form 8082 with respect to
 * inconsistent treatment of partnership items from that BBA partnership can't
 * be filed" (::b02; 26 CFR 301.6222-1(c)(5)).
 */
const NOTICE_OF_PROCEEDING =
  "The BBA partnership has received a notice of administrative proceeding for this year, so a partner may not file Form 8082 for its items (who-may-not-file::b02).";

/*
 * "If you're a residual interest holder and your REMIC had no more than one
 * residual interest holder at any one time during the tax year" (::b03; 26 CFR
 * 1.860F-4(a)).
 */
const SINGLE_HOLDER =
  "The REMIC had no more than one residual interest holder at any one time during the year, so its holder may not file Form 8082 (who-may-not-file::b03).";

/*
 * "A partner is bound to finally determined adjustments on Form 8986 resulting
 * from a BBA partnership audit and may not use Form 8082 to report the items
 * differently" (general-instructions::b01; 26 CFR 301.6226-1(e)).
 */
const AUDITED_ITEM =
  "The notice reports an item that a Form 8986 from a BBA audit of the partnership adjusts; the partner is bound to those adjustments and may not use Form 8082 for them (general-instructions::b01).";

/* Boxes 1 and 2 of Form 8986 Part I item A: the statement comes from an audit, not an AAR. */
const AUDIT_SUBMITTERS: ReadonlyArray<Form8986FactValue["submitter"]> = [
  "audited_partnership",
  "pass_through_of_audited",
];

/* The statement names this entity (the audited partnership or its pass-through partner) for this year. */
function namesEntityYear(value: Partial<Form8986FactValue>, ein: string, yearEnd: string): boolean {
  const partner = value.passThroughPartner;
  const audited = nineDigitsOf(value.partnershipTin) === ein && value.reviewYearEnded === yearEnd;
  const passThrough =
    partner !== undefined && nineDigitsOf(partner.tin) === ein && partner.taxYearEnded === yearEnd;
  return audited || passThrough;
}

/* The return holds a Form 8986 from a BBA audit of this entity for the notice's tax year. */
export function auditStatementOnReturn(
  facts: ReadonlyArray<FactRow>,
  ein: string | undefined,
  yearEnd: string | undefined,
): boolean {
  if (ein === undefined || yearEnd === undefined) return false;
  return getForm8986Facts(facts).some(({ value }) => {
    const statement = (value ?? {}) as Partial<Form8986FactValue>;
    const audit =
      statement.submitter !== undefined && AUDIT_SUBMITTERS.includes(statement.submitter);
    return audit && namesEntityYear(statement, ein, yearEnd);
  });
}

interface Bar {
  applies: boolean;
  answer: boolean | undefined;
  /* The notice's answer, asked while it is not stated; undefined for one never asked. */
  asks?: string;
  reason: string;
}

/*
 * Whether the notice may be filed: the first bar answered true gives the gap;
 * the bars that apply and are not answered are the answers it waits on.
 */
export function whoMayNotFile(
  value: ParsedInconsistentTreatment,
  entityType: InconsistentEntityType | undefined,
  auditStatement: boolean,
): { gap?: string; missing: string[] } {
  const partnership = entityType === "bba_partnership";
  const remic = entityType === "remic";
  const bars: Bar[] = [
    { applies: partnership || remic, answer: value.electedOutOfBba, reason: ELECTED_OUT },
    {
      applies: partnership,
      answer: value.noticeOfAdministrativeProceeding,
      asks: "noticeOfAdministrativeProceeding",
      reason: NOTICE_OF_PROCEEDING,
    },
    {
      applies: remic,
      answer: value.singleResidualHolder,
      asks: "singleResidualHolder",
      reason: SINGLE_HOLDER,
    },
    {
      applies: auditStatement,
      answer: value.reportsAuditedItem,
      asks: "reportsAuditedItem",
      reason: AUDITED_ITEM,
    },
  ];
  const applying = bars.filter((bar) => bar.applies);
  const missing = applying.flatMap((bar) =>
    bar.answer === undefined && bar.asks !== undefined ? [bar.asks] : [],
  );
  return { gap: applying.find((bar) => bar.answer === true)?.reason, missing };
}
