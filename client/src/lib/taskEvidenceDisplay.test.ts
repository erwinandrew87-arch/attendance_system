import { describe, expect, it } from "vitest";
import { getTaskEvidenceDisplay } from "./taskEvidenceDisplay";

describe("task evidence requirement display", () => {
  it.each([undefined, null, []])("labels tasks without an assigned checklist as optional (%s)", (checklist) => {
    const display = getTaskEvidenceDisplay(checklist);
    expect(display.required).toBe(false);
    expect(display.label).toContain("opsional");
    expect(display.uploadHint).toContain("tanpa bukti foto");
    expect(display.submissionHint).toContain("tanpa mengisi link foto");
    expect(display.submissionHint).toContain("review atasan");
  });

  it("requires photo evidence for an Admin checklist, including legacy tasks without event times", () => {
    const display = getTaskEvidenceDisplay([{ itemName: "Mikrofon", status: "Ready" }]);
    expect(display.required).toBe(true);
    expect(display.label).toContain("wajib");
    expect(display.uploadHint).toContain("Admin");
    expect(display.submissionHint).toContain("Ready");
    expect(display.submissionHint).toContain("bukti foto harus tersimpan");
  });
});
