import { getNoncashGiftFacts } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8283FilingInfo } from "./filingInfo.js";
import { form8283Plan, missingColumns, MUST_FILE_OVER } from "./lines.js";
import { giftTermsOf } from "./reductions.js";
import { sectionBMissing } from "./sectionBMissing.js";

/*
 * When the form files.
 * DECISION (2026-11-29, by the author, 8283-2): the $500 test reads the total of all noncash gifts.
 * - The 2025 form's header (Rev. December 2025): "Attach one or more Forms
 *   8283 to your tax return if you claimed a total deduction of over $500 for
 *   all contributed property." Pub. 526 says the same
 *   (irs-pub-526-2025::sec::how-to-report::b02: "If your total deduction for
 *   all noncash contributions for the year is over $500").
 * - The instructions test each gift: "if the amount of your deduction for each
 *   noncash contribution is more than $500", or a group of similar items over
 *   $500 (irs-8283-inst-2025::sec::who-must-file::b01), and list in Section A
 *   only items "more than $500 but not more than $5,000"
 *   (::which-sections-to-complete::b04).
 * The engine follows the form's words: the total of every noncash gift's
 * deduction, before the income limits, over $500. The form then lists every
 * gift, as its Section A note on gifts of $500 or less implies.
 *
 * Only the gift facts count: a single total (`charitable.noncash`) lists no
 * gift. Over $500, Schedule A waits for each gift as its own fact
 * (substantiation.ts), and the form files with them.
 * decisions.scope.must_file_8283 overrides.
 *
 * A gift of an earlier year listed for its carryover files the form too:
 * "Also file Form 8283 for any carryover year described in section 170(d)"
 * (irs-8283-inst-2025::sec::when-to-file::b01).
 *
 * A member of a pass-through entity files whatever its own share: "If you are
 * a member of a pass-through entity ... that made a noncash charitable
 * contribution in excess of $500, you must attach multiple Forms 8283 to your
 * return ... Your own separate Form 8283" (irs-8283-inst-2025::sec::business-entities::b02).
 * A gift fact with `passThrough` holds the section the entity completed on its
 * own Form 8283, and the entity files that form only for noncash gifts of more
 * than $500 (::business-entities::b01), so the entity's contribution is over $500.
 */
export function resolve8283Info(inputs: ResolverInputs): Form8283FilingInfo {
  const gifts = getNoncashGiftFacts(inputs.facts);
  const memberGifts = gifts.filter((gift) => gift.gift.passThrough !== undefined);
  const plan = form8283Plan(gifts, giftTermsOf(inputs));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8283",
    fallbacks: [
      {
        rule: `fallback: the year's noncash gifts' total deduction ($${plan.mustFileTotal}) is over $${MUST_FILE_OVER}`,
        value: plan.mustFileTotal > MUST_FILE_OVER,
        triggeredByFactKeys: gifts.map((gift) => gift.factKey),
      },
      {
        rule: "fallback: a pass-through entity gave the taxpayer its Form 8283 for a noncash gift",
        value: memberGifts.length > 0,
        triggeredByFactKeys: memberGifts.map((gift) => gift.factKey),
      },
      {
        rule: "fallback: a gift of an earlier year is listed for its carryover (section 170(d))",
        value: plan.carryoverFactKeys.length > 0,
        triggeredByFactKeys: plan.carryoverFactKeys,
      },
    ],
  });
  /* A gift whose row lacks a column the form requires: Cade records the gift again with it. */
  const incompleteA = plan.rows.filter((row) => missingColumns(row).length > 0);
  const incompleteB = plan.copies.flatMap((copy) =>
    copy.sectionB ? sectionBMissing(copy.sectionB) : [],
  );
  const missing = [...new Set([...incompleteA.map((row) => row.factKey), ...incompleteB])];
  return {
    mustFile: { "form-8283": resolution },
    missingInputs: { "form-8283": missing },
    form8283Copies: plan.copies,
  };
}
