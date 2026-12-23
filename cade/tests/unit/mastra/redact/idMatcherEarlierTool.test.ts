import { describe, expect, it } from "vitest";
import { findIds } from "../../../../src/mastra/redact/find";

/*
 * The 88 detector cases of an earlier redaction tool
 * (openreturn-pii-redaction: tests/unit/test_ssn.py, test_itin.py, test_ein.py,
 * test_account_number.py, test_labeled_id.py), as plain text: the tool this
 * matcher's order of decisions comes from, and the standard it is held to.
 * Each row names its test. Its examples use real SSN areas; here every SSN is
 * moved to area 666, which the SSA never issues (the tool itself rejects that
 * area, which is the first row of the second table).
 *
 * Three tables: where this matcher gives that tool's outcome, where it covers
 * more on purpose, and the letters that OCR reads for digits. In typed text a
 * letter is a letter; a page that OCR read is mended before the matcher sees it,
 * and those cases are in documents/slips.test.ts. In no case does it leave a
 * value that tool covers.
 */

const found = (text: string) => findIds(text).map(({ kind, value }) => `${kind}:${value}`);

const SAME: Array<[string, string, string[]]> = [
  ["ssn_strict test_clean_ssn_dashes", "SSN: 666-45-6789", ["SSN:666-45-6789"]],
  ["ssn_strict test_clean_ssn_spaces", "SSN: 666 45 6789", ["SSN:666 45 6789"]],
  ["ssn_strict test_clean_ssn_no_separator", "SSN: 666456789", ["SSN:666456789"]],
  ["ssn_loose_ocr test_four_errors_rejected", "SSN: GG6-4S-G789", []],
  [
    "ssn_loose_ocr test_loose_without_context_rejected",
    "some random string G66-45-6789 more words",
    [],
  ],
  ["ssn_masked test_star_masked", "STUDENT'S TIN: ***-**-4192", ["SSN:***-**-4192"]],
  ["ssn_masked test_x_masked_upper", "TIN: XXX-XX-3826", ["SSN:XXX-XX-3826"]],
  ["ssn_masked test_x_masked_lower", "TIN: xxx-xx-3826", ["SSN:xxx-xx-3826"]],
  ["ssn_masked test_fully_masked_carries_no_payload", "TIN: ***-**-****", []],
  ["ssn_masked test_masked_inside_token_not_matched", "ref AXXX-XX-1234 and XXX-XX-12345", []],
  [
    "ssn_masked test_masked_does_not_disturb_digit_passes",
    "TIN: XXX-XX-3826 SSN: 666-45-6789",
    ["SSN:XXX-XX-3826", "SSN:666-45-6789"],
  ],
  ["ssn_masked test_masked_ssn_never_gated", "Acct Ref XXX-XX-1234", ["SSN:XXX-XX-1234"]],
  ["ssn_gate negative_label_order_ref", "Order Ref\n666-45-6789", []],
  ["ssn_gate negative_label_acct_ref", "Acct Ref 666-45-6789", []],
  ["ssn_gate attached_prefix_txn", "id TXN-666-45-6789 in ledger", []],
  ["ssn_gate attached_prefix_pol", "number POL-666-45-6789 assigned", []],
  ["ssn_gate attached_hash_check", "disbursed via Check #666456789", []],
  ["ssn_gate positive_wins_case_notes", "Case notes — SSN: 666-45-6789", ["SSN:666-45-6789"]],
  ["ssn_gate positive_wins_ss_hash", "SS#666456789", ["SSN:666456789"]],
  ["ssn_gate bare_ssn_no_signal", "word 666-45-6789 word", ["SSN:666-45-6789"]],
  ["ssn_gate ref_does_not_hit_refund", "your refund 666-45-6789 details", ["SSN:666-45-6789"]],
  [
    "ssn_gate kept_core_carveout",
    "SSN: 666-45-6789 disbursed via Check #666456789",
    ["SSN:666-45-6789", "SSN:666456789"],
  ],
  ["ssn_gate cusip_label_table", "CUSIP\n594918104", []],
  ["ssn_shape eight_digit_rejected", "x12345678x", []],
  ["ssn_shape ten_digit_rejected", "x6664567890x", []],
  ["itin test_range_70_88", "ITIN: 978-70-1234", ["ITIN:978-70-1234"]],
  ["itin test_range_50_65", "ITIN: 912-52-1234", ["ITIN:912-52-1234"]],
  ["itin test_range_90_92", "ITIN: 999-91-5678", ["ITIN:999-91-5678"]],
  ["itin test_range_94_99", "ITIN: 945-97-1234", ["ITIN:945-97-1234"]],
  ["itin test_range_93_atin", "ITIN: 978-93-1234", ["ATIN:978-93-1234"]],
  ["itin test_rejects_non_9_first_digit", "Number: 666-70-1234", ["SSN:666-70-1234"]],
  ["ein test_known_prefix", "EIN: 12-3456789", ["EIN:12-3456789"]],
  ["ein test_various_prefixes_01", "EIN: 01-1234567", ["EIN:01-1234567"]],
  ["ein test_various_prefixes_27", "EIN: 27-1234567", ["EIN:27-1234567"]],
  ["ein test_various_prefixes_48", "EIN: 48-1234567", ["EIN:48-1234567"]],
  ["ein test_various_prefixes_68", "EIN: 68-1234567", ["EIN:68-1234567"]],
  ["ein test_various_prefixes_95", "EIN: 95-1234567", ["EIN:95-1234567"]],
  ["ein test_unknown_prefix_07", "EIN: 07-1234567", ["EIN:07-1234567"]],
  ["ein test_invalid_prefix_09", "EIN: 09-1234567", ["EIN:09-1234567"]],
  ["ein test_no_dash_rejected", "Number: 666234567", ["SSN:666234567"]],
  ["ein test_wrong_format", "Number: 666-456789", ["SSN:666-456789"]],
  ["account test_simple_account_number", "Account Number 12345678", ["ACCT:12345678"]],
  ["account test_alphanumeric_account", "Acct # ABC12345678", ["ACCT:ABC12345678"]],
  ["account test_hyphenated_account", "Account 123-456-7890AB", ["ACCT:123-456-7890AB"]],
  ["account test_label_with_colon", "Account: 12345678", ["ACCT:12345678"]],
  ["account test_multi_word_label_policy", "Policy Number PN987654", ["ID:PN987654"]],
  [
    "account test_collection_stops_at_line_crossing",
    "Account Number ACCT-1234\n\n999999",
    ["ACCT:ACCT-1234"],
  ],
  ["account test_date_rejected", "Account 12/31/2024", []],
  ["account test_dollar_amount_rejected", "Account $1,234.56", []],
  ["account test_year_rejected", "Account 2024", []],
  ["account test_phone_rejected", "Account (555) 123-4567", []],
  ["account test_zip_rejected", "Account 62704", []],
  ["account test_too_short_rejected", "Account 1234", []],
  ["account test_all_alpha_rejected", "Account ABCDEFGH", []],
  [
    "account test_value_on_line_below_label",
    "Account number\nSPL-LN-39472815",
    ["ACCT:SPL-LN-39472815"],
  ],
  [
    "account test_parenthetical_after_label_skipped",
    "Account number (see instructions)\nGPR-DBT-748291",
    ["ACCT:GPR-DBT-748291"],
  ],
  [
    "account test_single_letter_box_designator_allowed",
    "d Control number\nEMP-PMT-148273",
    ["ID:EMP-PMT-148273"],
  ],
  [
    "account test_adjacent_column_block_not_spliced",
    "Account #: CWP-AC-7948213 NMLS#: 2748391",
    ["ACCT:CWP-AC-7948213", "ID:2748391"],
  ],
  [
    "account test_label_with_trailing_hash_colon",
    "Account #: CWP-AC-7948213",
    ["ACCT:CWP-AC-7948213"],
  ],
  ["labeled_id test_ptin_same_line", "PTIN: P09472815", ["TIN:P09472815"]],
  ["labeled_id test_nmls_hash_colon_label", "NMLS#: 2748391", ["ID:2748391"]],
  [
    "labeled_id test_four_word_state_id_label_value_below",
    "Employer's state ID no.\nCO-EMP-748392-15",
    ["ID:CO-EMP-748392-15"],
  ],
  ["labeled_id test_implausible_value_rejected", "PTIN: 12/31/2024", []],
  ["labeled_id test_too_few_digits_rejected", "NMLS#: AB-CD-1", []],
];

const MORE: Array<[string, string, string, string[]]> = [
  [
    "ssn_strict test_rejects_000_area",
    "a number called an SSN may be one with a digit wrong",
    "SSN: 000-45-6789",
    ["SSN:000-45-6789"],
  ],
  [
    "ssn_strict test_rejects_00_group",
    "a number called an SSN may be one with a digit wrong",
    "SSN: 666-00-6789",
    ["SSN:666-00-6789"],
  ],
  [
    "ssn_strict test_rejects_0000_serial",
    "a number called an SSN may be one with a digit wrong",
    "SSN: 666-45-0000",
    ["SSN:666-45-0000"],
  ],
  [
    "account test_value_too_far_below_label_rejected",
    "eight digits in a row near an account label are an account number at any distance",
    "Account number\n\n\n\nSPL-LN-39472815",
    ["ACCT:SPL-LN-39472815"],
  ],
  [
    "ssn_strict test_rejects_666_area",
    "area 666 is covered: never issued, used for synthetic data",
    "SSN: 666-45-6789",
    ["SSN:666-45-6789"],
  ],
  [
    "ssn_strict test_rejects_9xx_area",
    "9xx outside the ITIN ranges is still covered, as an SSN",
    "SSN: 900-45-6789",
    ["SSN:900-45-6789"],
  ],
  [
    "ssn_gate negative_label_case",
    '"case" is also an ordinary word ("in my case 666-…")',
    "Case 666-45-6789 for state notes",
    ["SSN:666-45-6789"],
  ],
  [
    "ssn_gate container_case_identifier",
    '"case" is also an ordinary word',
    "State refund case identifier: Case 666-45-6789. This",
    ["SSN:666-45-6789"],
  ],
  [
    "ssn_gate container_with_own_digits",
    '"case" is also an ordinary word',
    "Case 666-45-6789 mailed to 12 Main St",
    ["SSN:666-45-6789"],
  ],
  [
    "ssn_gate digitless_entity",
    '"case" is also an ordinary word',
    "Case 666-45-6789 Magnus Halvorsen",
    ["SSN:666-45-6789"],
  ],
  [
    "itin test_rejects_invalid_middle_89",
    "9xx outside the ITIN ranges is still covered, as an SSN",
    "Number: 978-89-1234",
    ["SSN:978-89-1234"],
  ],
  [
    "itin test_rejects_invalid_middle_66",
    "9xx outside the ITIN ranges is still covered, as an SSN",
    "Number: 912-66-1234",
    ["SSN:912-66-1234"],
  ],
  [
    "itin test_rejects_invalid_middle_69",
    "9xx outside the ITIN ranges is still covered, as an SSN",
    "Number: 912-69-1234",
    ["SSN:912-69-1234"],
  ],
  [
    "account test_mid_sentence_label_not_matched",
    'a value under "policy number" is a labeled identifier, SSN-shaped or not',
    "Marketplace-assigned policy number\nPOL-666-83-2024",
    ["ID:POL-666-83-2024"],
  ],
  [
    "labeled_id test_mid_sentence_label_suppressed",
    "a PTIN is covered by its shape, labeled or not",
    "Renew PTIN P09472815",
    ["TIN:P09472815"],
  ],
  [
    "labeled_id test_no_label_no_detection",
    "a PTIN is covered by its shape, labeled or not",
    "Reference P09472815",
    ["TIN:P09472815"],
  ],
];

const OCR: Array<[string, string]> = [
  ["ssn_loose_ocr test_one_error_with_context", "Social Security Number: G66-45-6789"],
  ["ssn_loose_ocr test_two_errors_with_context", "SSN: GG6-45-6789"],
  ["ssn_loose_ocr test_three_errors_with_context", "SSN: GG6-4S-6789"],
  ["ssn_loose_ocr test_loose_with_context_accepted", "taxpayer identification G66-45-6789"],
  ["ssn_loose_ocr test_g_q_substitution", "SSN: 666-45-678g"],
  ["ssn_loose_ocr test_T_substitution", "SSN: 666-45-6T89"],
  ["ssn_loose_ocr test_context_window_100_chars", `SSN: ${"x".repeat(90)} G66-45-6789`],
  ["itin test_ocr_noised_with_context", "Tax ID: g78-70-1234"],
];

describe("the earlier tool's detector cases", () => {
  it("are all here", () => {
    expect(SAME.length + MORE.length + OCR.length).toBe(88);
  });

  it.each(SAME)("same outcome: %s", (_name, text, expected) => {
    expect(found(text)).toEqual(expected);
  });

  it.each(MORE)("covers more: %s, because %s", (_name, _why, text, expected) => {
    expect(found(text)).toEqual(expected);
  });

  /* Letters read for digits ("G66-45-6789"): its loose pass covers these after a label. */
  it.each(OCR)("left in typed text, and mended on a page that OCR read: %s", (_name, text) => {
    expect(found(text)).toEqual([]);
  });
});
