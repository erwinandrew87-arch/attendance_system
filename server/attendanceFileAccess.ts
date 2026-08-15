export function canDeleteAttendanceFile(
  file: { userId: number },
  currentUserId: number,
): boolean {
  return file.userId === currentUserId;
}

export function buildAttendanceFileDeleteError(): string {
  return "Dataset tidak ditemukan atau tidak memiliki izin akses";
}

export function buildAttendanceFileAuthError(): string {
  return "Autentikasi diperlukan untuk menghapus dataset tersimpan";
}

export function buildAttendanceFileDeleteSuccess(fileId: number) {
  return { success: true as const, fileId };
}

export type AttendanceFileDeleteResult = ReturnType<typeof buildAttendanceFileDeleteSuccess>;

export function isAttendanceFileDeleteResult(value: unknown): value is AttendanceFileDeleteResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  return result.success === true && typeof result.fileId === "number";
}

export function buildAttendanceFileDeleteWarning(filename: string): string {
  return `Dataset "${filename}" akan dihapus dari daftar tersimpan. Riwayat laporan yang sudah dibuat tetap dipertahankan, tetapi dataset ini tidak dapat diproses ulang setelah dihapus.`;
}

export function buildAttendanceFileDeleteWarningResult(filename: string) {
  return {
    warning: buildAttendanceFileDeleteWarning(filename),
    preservesReports: true as const,
  };
}
