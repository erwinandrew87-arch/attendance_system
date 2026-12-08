import { requiresTaskPhotoEvidence } from "@shared/taskSubmissionPolicy";

/** Evidence remains optional for ordinary tasks; an assigned checklist requires it. */
export function getTaskEvidenceDisplay(checklist: readonly unknown[] | null | undefined) {
  const required = requiresTaskPhotoEvidence(checklist);
  return {
    required,
    label: `Foto kondisi nyata / link bukti (${required ? "wajib" : "opsional"})`,
    uploadHint: required
      ? "Unggah foto kondisi nyata untuk checklist kebutuhan dari Admin. Bukti foto wajib sebelum dikirim untuk review."
      : "Foto atau link bukti bersifat opsional. Tugas biasa dapat dikirim selesai tanpa bukti foto.",
    submissionHint: required
      ? "Semua item checklist harus Ready dan bukti foto harus tersimpan sebelum dikirim untuk review."
      : "Anda dapat klik Selesai tanpa mengisi link foto. Tugas tetap menunggu review atasan.",
  };
}
