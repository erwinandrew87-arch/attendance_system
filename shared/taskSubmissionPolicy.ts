/** Photo evidence is required only when an assigned task has checklist items. */
export function requiresTaskPhotoEvidence(
  checklist: readonly unknown[] | null | undefined
): boolean {
  return (checklist?.length ?? 0) > 0;
}

/** Validate submission without restricting the existing upload or saved-link source. */
export function getTaskSubmissionError(
  checklist: readonly { status?: string | null }[] | null | undefined,
  proofPhotoUrl: string | null | undefined
): string | null {
  if (!requiresTaskPhotoEvidence(checklist)) return null;

  if (checklist!.some(item => item.status !== "Ready")) {
    return "Semua item checklist harus berstatus Ready sebelum tugas dikirim.";
  }

  if (!proofPhotoUrl?.trim()) {
    return "Bukti foto wajib diunggah atau link foto disimpan sebelum tugas checklist dikirim untuk review.";
  }

  return null;
}
