/*
 * Form 540 2EZ line 6: "If someone else can claim you (or your spouse/RDP) as a
 * dependent on their tax return, even if they choose not to"
 * (ca-540-2ez-booklet-2025::sec::line-6-can-you-be-claimed-as-a-dependent::b01).
 * One yes/no answer for each person; the spouse's is asked on a joint return
 * only. The taxpayer states it; no document carries it.
 */

export const CA_DEPENDENT_OF_ANOTHER_KEYS = {
  taxpayer: "ca_return.claimable_as_dependent",
  spouse: "ca_return.spouse_claimable_as_dependent",
} as const;
