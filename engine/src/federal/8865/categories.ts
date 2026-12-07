/*
 * Form 8865 line A: the categories of filers, and the schedules inside the
 * form that each category completes. Pure functions of the partnership fact.
 */

import type { ForeignPartnershipFactValue } from "../../facts/index.js";

/* "Control of a partnership is ownership of more than a 50% interest" (irs-8865-inst-2025::sec::who-must-file::b03). */
export const CONTROL_PERCENT = 50;
/* "a 10% or greater interest" (who-must-file::b03, ::b04). */
export const TEN_PERCENT = 10;
/* Category 3: the property contributed "exceeds $100,000" (who-must-file::b04). */
export const CONTRIBUTION_VALUE_LIMIT = 100_000;

export interface FilerCategories {
  category1: boolean;
  category2: boolean;
  category3: boolean;
  category4: boolean;
}

const anyCategory = (categories: FilerCategories): boolean =>
  categories.category1 || categories.category2 || categories.category3 || categories.category4;

/*
 * Category 1: "a U.S. person who controlled the foreign partnership at any time
 * during the partnership's tax year", which "also includes a U.S. transferor who
 * must report certain information for a section 721(c) partnership"
 * (who-must-file::b03).
 */
function isCategory1(partnership: ForeignPartnershipFactValue): boolean {
  const { interest } = partnership;
  return interest.largestPercent > CONTROL_PERCENT || interest.section721cTransferor === true;
}

/*
 * Category 2: a 10% or greater interest "while the partnership was controlled
 * by U.S. persons each owning at least a 10% interest. However, if the foreign
 * partnership had a Category 1 filer at any time during that tax year, no
 * person will be considered a Category 2 filer" (who-must-file::b03, ::b04).
 */
function isCategory2(partnership: ForeignPartnershipFactValue, category1: boolean): boolean {
  const { interest } = partnership;
  const partnershipHadCategory1Filer = category1 || interest.anotherCategory1Filer;
  return (
    !partnershipHadCategory1Filer &&
    interest.largestPercent >= TEN_PERCENT &&
    interest.controlledByTenPercentUsPersons
  );
}

/*
 * A U.S. transferor making a section 721(c) gain deferral contribution this year
 * (26 CFR 1.6038B-2(a)(1)(iii), 1.721(c)-6(b)(2)(v)): Category 3 regardless of
 * the 10% and $100,000 thresholds.
 */
export function isGainDeferralContribution(partnership: ForeignPartnershipFactValue): boolean {
  return (
    partnership.interest?.section721cTransferor === true &&
    partnership.section721cPartnership &&
    partnership.gainDeferral?.contributionThisYear === true
  );
}

/*
 * Category 3: a section 721 transfer after which the filer owned at least a
 * 10% interest, or whose property, with the property contributed in the 12
 * months before, "exceeds $100,000" (who-must-file::b04); a section 721(c)
 * gain deferral contribution (26 CFR 1.6038B-2(a)(1)(iii)); or a person whose
 * earlier contributed appreciated property the partnership disposed of
 * (schedule-k-partners-distributive-share-items::b02).
 */
function isCategory3(partnership: ForeignPartnershipFactValue): boolean {
  const { contribution } = partnership;
  const contributed =
    contribution !== undefined &&
    (contribution.percentAfter >= TEN_PERCENT ||
      contribution.valueInDollars > CONTRIBUTION_VALUE_LIMIT);
  return (
    contributed ||
    partnership.disposedOfContributedProperty === true ||
    isGainDeferralContribution(partnership)
  );
}

/*
 * Category 4: a reportable event under section 6046A
 * (schedule-k-partners-distributive-share-items::b02). "If you properly report
 * the contribution of property under the Category 3 rules, you aren't required
 * to report it as a Category 4 filer" (exceptions-to-filing::b06).
 */
function isCategory4(partnership: ForeignPartnershipFactValue, category3: boolean): boolean {
  const event = partnership.section6046AEvent;
  return event !== undefined && !(event.byContribution && category3);
}

/* The categories that describe the filer, before any filing exception. */
export function categoriesOf(partnership: ForeignPartnershipFactValue): FilerCategories {
  const category1 = isCategory1(partnership);
  const category3 = isCategory3(partnership);
  return {
    category1,
    category2: isCategory2(partnership, category1),
    category3,
    category4: isCategory4(partnership, category3),
  };
}

/*
 * The categories this form is filed under, after the filing exceptions. With
 * another Category 1 filer filing, "only one of these Category 1 partners is
 * required to file", and the filer still files for Category 3 or 4
 * (exceptions-to-filing::b01, ::b02). A Category 1 or 2 filer "that doesn't own
 * a direct interest" and files only by constructive ownership is not required
 * to file when another person files (exceptions-to-filing::b03, ::b04).
 */
export function categoriesFiled(partnership: ForeignPartnershipFactValue): FilerCategories {
  const categories = categoriesOf(partnership);
  const exception = partnership.filingException;
  /*
   * Constructive owners exception applies only when the indirect partner owns
   * no direct interest and is required to file solely by constructive ownership
   * from U.S. persons (26 CFR 1.6038-3(c)(2)(i)).
   */
  const constructiveFromForeign = (partnership.constructiveOwnership ?? []).some(
    (person) => person.foreignPerson === true,
  );
  const byConstructiveOwnership =
    exception === "constructive_owners" &&
    !partnership.interest.ownsDirectInterest &&
    !constructiveFromForeign;
  /*
   * Neither exception excuses a section 721(c) U.S. transferor's annual
   * Form 8865 / Schedule G reporting (26 CFR 1.721(c)-6(b)(3);
   * irs-8865-inst-2025::sec::exceptions-to-filing::b02–b03).
   */
  const category1Excepted =
    (exception === "multiple_category_1_filers" || byConstructiveOwnership) &&
    partnership.interest.section721cTransferor !== true;
  return {
    ...categories,
    category1: categories.category1 && !category1Excepted,
    category2: categories.category2 && !byConstructiveOwnership,
  };
}

/*
 * True when a filing exception removed Category 1 or Category 2 from the form,
 * requiring a mandatory "Controlled Foreign Partnership Reporting" statement
 * under 26 CFR 1.6038-3(c)(1)(ii)(B) or (c)(2)(ii).
 */
export function filingExceptionApplied(partnership: ForeignPartnershipFactValue): boolean {
  const before = categoriesOf(partnership);
  const after = categoriesFiled(partnership);
  return (before.category1 && !after.category1) || (before.category2 && !after.category2);
}

/* A partnership whose filer is in a category after the exceptions files a Form 8865. */
export function filesForm8865(partnership: ForeignPartnershipFactValue): boolean {
  return anyCategory(categoriesFiled(partnership));
}

/* The schedules inside Form 8865 that the filer completes. */
export interface SchedulesCompleted {
  /* Schedule A's list of persons whose interests the filer constructively owns. */
  constructiveOwnershipList: boolean;
  scheduleA1: boolean;
  scheduleA2: boolean;
  /* Schedule A-3's "Total ordinary income or loss" column. */
  affiliatedIncomeColumn: boolean;
  /* Item H8: Category 1 and 2 filers. Items H10 and H11: Category 1 filers. */
  itemH8: boolean;
  itemsH10H11: boolean;
  scheduleB: boolean;
  scheduleK: boolean;
  scheduleM: boolean;
  /* Schedules L, M-1 and M-2 before item H11: H11 "Yes" leaves them blank. */
  booksSchedules: boolean;
  scheduleN: boolean;
  scheduleNColumnD: boolean;
  /* The filer's own Schedule K-1 (Form 8865), for a direct interest (schedule-k-1::b01). */
  ownScheduleK1: boolean;
}

/*
 * DECISION (2026-11-29, by the author, 8865-2): Schedule A-1 follows its own
 * section and Schedule A-2 follows its own condition, not the sentence that
 * every category completes "all items on pages 1 and 2"
 * (irs-8865-inst-2025::sec::specific-instructions::b01). A-1: "All Category 1
 * and certain Category 3 filers must complete Schedule A-1" with the cash
 * exception (schedule-a-1-certain-partners-of::b01), as the chart of
 * filing-requirements-for-categories-of-filers::b01 checks it. A-2: "must be
 * completed if (1) item H6 is answered 'Yes' ... and (2) ... a gain deferral
 * contribution occurred, or (3) ... the gain deferral method is applied"
 * (schedule-a-2-foreign-partners-of::b01); the chart has no row for it. The
 * schedule's own section is the most specific text.
 *
 * DECISION (2026-11-29, by the author, 8865-3): Schedule M is completed by
 * Category 1 filers only. The chart has no row for it and no section of the
 * instructions describes it; the one text that names it lists it among the
 * schedules a Category 1 filer completes (relief-for-category-1-and-2-filers-when-the::b02),
 * and the Category 2 list there leaves it out.
 *
 * The rest is the chart (filing-requirements-for-categories-of-filers::b01, page
 * 2 of the instructions): Schedule A and Schedule A-3 for every category; B, K,
 * L, M-1 and M-2 for Category 1 (schedule-k::b01, schedule-k-3::b01,
 * schedule-m-1-reconciliation-of::b01, schedule-m-2-analysis-of-partners::b01);
 * N for Categories 1 and 2, column (d) only for Category 1
 * (schedule-n-transactions-between::b01).
 */
export function schedulesCompleted(
  partnership: ForeignPartnershipFactValue,
  filed: FilerCategories,
): SchedulesCompleted {
  const { category1, category2, category3, category4 } = filed;
  const contribution = partnership.contribution;
  const cashOnlyBelowTenPercent =
    contribution !== undefined &&
    contribution.cashOnly &&
    contribution.percentAfter < TEN_PERCENT &&
    partnership.disposedOfContributedProperty !== true;
  const gainDeferral = partnership.gainDeferral;
  return {
    // Schedule A: all categories with box b checked list constructively owned persons (26 CFR 1.6046A-1(c)(2)).
    constructiveOwnershipList: category1 || category2 || category3 || category4,
    scheduleA1: category1 || (category3 && !cashOnlyBelowTenPercent),
    scheduleA2:
      partnership.section721cPartnership &&
      gainDeferral !== undefined &&
      (gainDeferral.contributionThisYear || gainDeferral.methodAppliedThisYear),
    // "Only Category 1 filers must complete the 'Total ordinary income or loss' column" (schedule-a-3-affiliation-schedule::b01).
    affiliatedIncomeColumn: category1,
    // item-h8::b01; specific-instructions::b02, item-h11::b01.
    itemH8: category1 || category2,
    itemsH10H11: category1,
    scheduleB: category1,
    scheduleK: category1,
    scheduleM: category1,
    booksSchedules: category1,
    scheduleN: category1 || category2,
    scheduleNColumnD: category1,
    /*
     * "All Category 1 and 2 filers must complete Schedule K-1 (Form 8865) for
     * any direct interest they hold in the partnership. A Category 1 or 2
     * filer that doesn't own a direct interest is not required to complete
     * Schedule K-1 (Form 8865)" (irs-8865-inst-2025::sec::schedule-k-1::b01).
     * The categories are the filed ones: a Category 1 filer excepted because
     * another Category 1 filer files (exceptions-to-filing::b01) is in the
     * K-1 that filer attaches, not on this form.
     */
    ownScheduleK1: (category1 || category2) && partnership.interest.ownsDirectInterest,
  };
}

/* A Category 1 or 2 filer states the partnership's statements; Category 2 only for Schedule N. */
export const needsStatements = (completes: SchedulesCompleted): boolean => completes.scheduleN;
