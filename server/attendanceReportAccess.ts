export function canDeleteAttendanceReport(
  report: { userId: number },
  currentUserId: number,
): boolean {
  return report.userId === currentUserId;
}


export function buildAttendanceReportDeleteError(): string {
  return "Laporan tidak ditemukan atau tidak memiliki izin akses";
}

export function buildAttendanceReportAuthError(): string {
  return "Autentikasi diperlukan untuk menghapus riwayat laporan";
}

export function buildAttendanceReportDeleteSuccess(reportId: number) {
  return { success: true as const, reportId };
}

export type AttendanceReportDeleteResult = ReturnType<typeof buildAttendanceReportDeleteSuccess>;

export function isAttendanceReportDeleteResult(value: unknown): value is AttendanceReportDeleteResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  return result.success === true && typeof result.reportId === "number";
}
