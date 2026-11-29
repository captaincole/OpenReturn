import {
  getForeignCorporationTransferFacts,
  getGainRecognitionAgreementFacts,
  type ForeignCorporationTransferFact,
  type GainRecognitionAgreementFact,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { missingTransferAnswers } from "./answers.js";
import type { Form926Copy, Form926FilingInfo } from "./filingInfo.js";
import { isReportable } from "./reportable.js";

const NO_TRANSFER =
  "Form 926 files by decision, but no foreign corporation transfer fact states the transfer it reports.";

const JOINT_ON_SEPARATE =
  "The transfer is stated as both spouses', and Form 926 is filed jointly only with a joint return (special-rules::b01): the taxpayer's own share is not stated.";

/* A name as compared: case and extra spaces do not count. */
const comparable = (name: string | undefined): string =>
  (name ?? "").toLowerCase().split(" ").filter(Boolean).join(" ");

/*
 * Line 11 reads Form 8838's fact when it names the same transfer: the same
 * transferee and the date of a stock row, and an owner that fits (a joint
 * transfer fits either spouse). QUESTIONS.md, "Line 11 and Form 8838".
 */
function agreementsFor(
  transfer: ForeignCorporationTransferFact,
  agreements: GainRecognitionAgreementFact[],
): string[] {
  const stockDates = (transfer.value.property ?? [])
    .filter((each) => each.kind === "stock_or_securities")
    .map((each) => each.transferDate);
  const name = comparable(transfer.value.transferee.name);
  return agreements
    .filter(
      (agreement) =>
        (transfer.owner === "joint" || agreement.owner === transfer.owner) &&
        name !== "" &&
        comparable(agreement.value.transfereeName) === name &&
        stockDates.includes(agreement.value.transferDate),
    )
    .map((agreement) => agreement.key);
}

type FactCopy = Form926Copy & Required<Pick<Form926Copy, "key" | "answers">>;

/* The copy a decision files with no transfer fact: its content lines are gaps. */
const DECIDED_COPY: Form926Copy = {
  owner: "taxpayer",
  gainRecognitionAgreementKeys: [],
  missing: [],
  gap: NO_TRANSFER,
};

function copyOf(
  transfer: ForeignCorporationTransferFact,
  agreements: GainRecognitionAgreementFact[],
  joint: boolean,
): FactCopy {
  const keys = agreementsFor(transfer, agreements);
  const gap = transfer.owner === "joint" && !joint ? JOINT_ON_SEPARATE : undefined;
  return {
    key: transfer.key,
    owner: transfer.owner,
    answers: transfer.value,
    gainRecognitionAgreementKeys: keys,
    missing: gap ? [] : missingTransferAnswers(transfer.value, keys.length > 0),
    gap,
  };
}

/*
 * Who files: "a U.S. citizen or resident ... must complete and file Form 926
 * to report certain transfers of property to a foreign corporation"
 * (irs-926-inst-2025::sec::who-must-file::b01), with the return "for the tax
 * year that includes the date of the transfer" (when-and-how-to-file::b01).
 * One form for each transferee corporation whose transfer is reported
 * (reportable.ts). A spouse's transfer belongs on a joint return only. A
 * transfer that is missing an answer files the form and is listed again. The
 * decision still wins, both ways.
 */
export function resolve926Info(inputs: ResolverInputs): Form926FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const agreements = getGainRecognitionAgreementFacts(inputs.facts).filter(
    (agreement) => agreement.owner === "taxpayer" || joint,
  );
  const copies = getForeignCorporationTransferFacts(inputs.facts)
    .filter((transfer) => transfer.owner !== "spouse" || joint)
    .map((transfer) => copyOf(transfer, agreements, joint))
    .filter((copy) => isReportable(copy.answers, copy.gainRecognitionAgreementKeys.length > 0));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_926",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} reported transfer(s) to a foreign corporation`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? copies.filter((copy) => copy.missing.length > 0) : [];
  const filed: Form926Copy[] = copies.length > 0 ? copies : [DECIDED_COPY];
  return {
    mustFile: { "form-926": mustFile },
    missingInputs: {
      "form-926": missingInputs(Object.fromEntries(waiting.map((copy) => [copy.key, undefined]))),
    },
    form926Copies: files ? filed : undefined,
  };
}
