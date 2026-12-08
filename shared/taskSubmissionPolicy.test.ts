import { describe, expect, it } from "vitest";
import {
  getTaskSubmissionError,
  requiresTaskPhotoEvidence,
} from "./taskSubmissionPolicy";

const readinessError =
  "Semua item checklist harus berstatus Ready sebelum tugas dikirim.";
const evidenceError =
  "Bukti foto wajib diunggah atau link foto disimpan sebelum tugas checklist dikirim untuk review.";
const missingEvidence = [undefined, null, "", " ", "\t\n\r", "\u00a0"];
const savedEvidence = [
  "/manus-storage/task-proofs/fixture.jpg",
  "https://example.invalid/uploaded-photo.jpg",
  "https://drive.google.com/file/d/fixture/view",
  " https://example.invalid/saved-photo-link \n",
  "data:image/jpeg;base64,fixture",
  "legacy-saved-photo-reference",
];

describe("requiresTaskPhotoEvidence", () => {
  it.each([undefined, null, []])("does not require evidence for %j", checklist => {
    expect(requiresTaskPhotoEvidence(checklist)).toBe(false);
  });

  it.each([[{}], [{ status: "Ready" }], [null], [1, 2]])(
    "requires evidence for any nonempty checklist %j",
    (...items) => {
      expect(requiresTaskPhotoEvidence(items)).toBe(true);
    }
  );

  it("accepts readonly checklist arrays without changing them", () => {
    const checklist = Object.freeze([Object.freeze({ status: "Ready" })]);
    expect(requiresTaskPhotoEvidence(checklist)).toBe(true);
    expect(checklist).toEqual([{ status: "Ready" }]);
  });
});

describe("getTaskSubmissionError", () => {
  describe.each([
    { label: "undefined checklist", checklist: undefined },
    { label: "null checklist", checklist: null },
    { label: "empty checklist", checklist: [] },
  ])("ordinary task with $label", ({ checklist }) => {
    it.each([...missingEvidence, ...savedEvidence])(
      "allows submission independently of evidence %j",
      evidence => {
        expect(getTaskSubmissionError(checklist, evidence)).toBeNull();
      }
    );
  });

  describe.each([
    { label: "one Ready item", checklist: [{ status: "Ready" }] },
    { label: "multiple Ready items", checklist: [{ status: "Ready" }, { status: "Ready" }] },
  ])("checklist with $label", ({ checklist }) => {
    it.each(missingEvidence)("rejects missing or blank saved evidence %j", evidence => {
      expect(getTaskSubmissionError(checklist, evidence)).toBe(evidenceError);
    });

    it.each(savedEvidence)("accepts saved evidence without a source restriction %j", evidence => {
      expect(getTaskSubmissionError(checklist, evidence)).toBeNull();
    });
  });

  describe.each([
    { label: "unchecked item", checklist: [{ status: "Belum dicek" }] },
    { label: "not Ready item", checklist: [{ status: "Tidak Ready" }] },
    { label: "missing status", checklist: [{}] },
    { label: "null status", checklist: [{ status: null }] },
    { label: "lowercase status", checklist: [{ status: "ready" }] },
    { label: "padded status", checklist: [{ status: " Ready " }] },
    { label: "mixed checklist", checklist: [{ status: "Ready" }, { status: "Tidak Ready" }] },
  ])("checklist with $label", ({ checklist }) => {
    it.each([null, "\t\n", "https://example.invalid/photo.jpg"])(
      "prioritizes the existing readiness error for evidence %j",
      evidence => {
        expect(getTaskSubmissionError(checklist, evidence)).toBe(readinessError);
      }
    );
  });

  it("does not mutate readonly checklist items or normalize the persisted evidence", () => {
    const checklist = Object.freeze([Object.freeze({ status: "Ready" })]);
    const evidence = " https://example.invalid/photo.jpg ";
    expect(getTaskSubmissionError(checklist, evidence)).toBeNull();
    expect(checklist).toEqual([{ status: "Ready" }]);
    expect(evidence).toBe(" https://example.invalid/photo.jpg ");
  });
});
