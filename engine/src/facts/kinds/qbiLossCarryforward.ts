/*
 * The qualified business net loss carried forward from earlier years: last
 * year's Schedule C (Form 8995-A) line 6, or Form 8995 line 16 when last year
 * used the simplified form (irs-8995a-inst-2025::sec::line-2::b01). One positive
 * amount, a number. It counts "even if the loss was unreported or the trade or
 * business that generated the loss is no longer in existence"
 * (irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01). No
 * document reports it: the taxpayer states it from last year's return. Absent
 * means none.
 *
 * It is not the QBI part of a loss suspended in an earlier year and allowed this
 * year (line-2::b01, second sentence): a K-1's basis loss gives that part through
 * its holding (carriedQualifiedBusinessLoss), and the engine adds it.
 */
export const QBI_LOSS_CARRYFORWARD_KEY = "qbi.prior_year_loss_carryforward";
