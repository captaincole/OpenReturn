import { describe, expect, it } from "vitest";
import { attachmentsOf, kindLabel, waitingLabel, type ReturnAttachment } from "./attachments";

const attachment = (document: ReturnAttachment["document"]): ReturnAttachment => ({
  key: "attachment.schedule-c.inventory-change-explanation.shop",
  formId: "schedule-c",
  formName: "Schedule C",
  title: "Explanation of the change in inventory (Schedule C line 34)",
  about: "Corner Shop",
  kind: "taxpayer_statement",
  document,
});

const stored = { id: "doc-1", filename: "note.pdf", url: "/documents/doc-1" };

describe("required attachments on the return page", () => {
  it("counts the documents still to upload", () => {
    expect(waitingLabel([attachment(null)])).toBe("1 to upload");
    expect(waitingLabel([attachment(null), attachment(null)])).toBe("2 to upload");
    expect(waitingLabel([attachment(stored)])).toBe("All in");
  });

  it("says who makes each document", () => {
    expect(kindLabel("taxpayer_statement")).toBe("You write this");
    expect(kindLabel("from_another_person")).toBe("Signed by someone else");
  });

  it("shows nothing for a state with no list", () => {
    expect(attachmentsOf(null)).toEqual([]);
    expect(attachmentsOf({})).toEqual([]);
    expect(attachmentsOf({ attachments: [attachment(stored)] })).toHaveLength(1);
  });
});
