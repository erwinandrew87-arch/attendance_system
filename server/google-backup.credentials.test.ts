import { describe, expect, it } from "vitest";
import { buildReadableSheetRows, buildSheetFormattingRequests, buildTaskBackupRows, formatBackupDate, isGoogleSheetsApiDisabledError, parseServiceAccountCredentials, snapshotToRows, extractGoogleId } from "./googleBackup";

describe("Google backup credentials", () => {
  it("serializes snapshot tables into readable sheet rows", () => {
    const rows = snapshotToRows({
      generatedAt: "2026-08-14T00:00:00.000Z",
      generatedBy: "owner@example.com",
      tables: { staff_profiles: [{ id: 1, personName: "Erwin", joinedAt: new Date("2026-01-01T00:00:00.000Z") }] },
    });
    expect(rows[0]).toEqual(["PURI INTERGEN CHURCH — BACKUP DATA"]);
    expect(rows.some((row) => row.includes("TABLE: staff_profiles"))).toBe(true);
    expect(rows.some((row) => row.includes("Erwin"))).toBe(true);
  });

  it("builds a readable sheet with a title block and frozen-header-compatible row layout", () => {
    const rows = buildReadableSheetRows("Tugas", [["Judul", "Status"], ["Rapat", "Pending"]], {
      generatedAt: "2026-08-24T00:00:00.000Z",
      generatedBy: "owner@example.com",
      tables: {},
    });
    expect(rows.slice(0, 6)).toEqual([
      ["PURI INTERGEN CHURCH — BACKUP DATA"],
      ["Laporan: Tugas"],
      ["Dibuat pada", "2026-08-24T00:00:00.000Z"],
      ["Dibuat oleh", "owner@example.com"],
      [],
      ["Judul", "Status"],
    ]);
    expect(rows[6]).toEqual(["Rapat", "Pending"]);
  });

  it("creates formatting requests for frozen headers, filters, wrapping, and column widths", () => {
    const requests = buildSheetFormattingRequests(42, "Tugas", 12, 14);
    expect(requests.some((request) => "setBasicFilter" in request)).toBe(true);
    expect(requests.some((request) => request.updateSheetProperties)).toBe(true);
    expect(requests.filter((request) => request.updateDimensionProperties).length).toBe(14);
    expect(requests.filter((request) => request.repeatCell).length).toBe(4);
  });

  it("maps task dates and keeps division separate from the description column", () => {
    expect(formatBackupDate("2026-08-24")).toBe("24/08/2026");
    const rows = buildTaskBackupRows([{
      title: "Rapat Mingguan",
      assigneeName: "Erwin",
      division: "Operation",
      dueDate: "2026-08-30",
      adminEstimatedDueDate: "2026-08-28",
      completedAt: "2026-08-27T09:15:00.000Z",
      description: "Catatan pekerjaan",
      status: "Selesai",
    }]);
    expect(rows[0].slice(7, 10)).toEqual(["Estimasi Selesai", "Deadline", "Selesai Aktual"]);
    expect(rows[1].slice(2, 10)).toEqual([
      "Operation", "", "", "medium", "Selesai",
      "28/08/2026", "30/08/2026", "27/08/2026 16:15",
    ]);
    expect(rows[1][11]).toBe("Catatan pekerjaan");
  });

  it("detects a disabled Sheets API without classifying Drive permission errors as fallback candidates", () => {
    expect(isGoogleSheetsApiDisabledError(new Error("Google Sheets API belum diaktifkan pada project Google Cloud akun layanan Anda"))).toBe(true);
    expect(isGoogleSheetsApiDisabledError(new Error("Google API gagal (403): The caller does not have permission"))).toBe(false);
  });

  it("extracts clean short IDs from Google Sheets or Drive URLs", () => {
    expect(extractGoogleId("https://docs.google.com/spreadsheets/d/1eO2El693cA3yKHtb_i4uk8g5A1k_7FQJcwfn79yGPmw/edit?usp=sharing")).toBe("1eO2El693cA3yKHtb_i4uk8g5A1k_7FQJcwfn79yGPmw");
    expect(extractGoogleId("https://drive.google.com/drive/folders/1ABC123xyz_-_7890abcdef")).toBe("1ABC123xyz_-_7890abcdef");
    expect(extractGoogleId("1eO2El693cA3yKHtb_i4uk8g5A1k_7FQJcwfn79yGPmw")).toBe("1eO2El693cA3yKHtb_i4uk8g5A1k_7FQJcwfn79yGPmw");
    expect(() => extractGoogleId("pembuka teks instruksi salah")).toThrow(/Format ID Google tidak valid/);
  });

  it("parses and normalizes a service account credential payload", () => {
    const credentials = parseServiceAccountCredentials(JSON.stringify({
      project_id: "example-project",
      client_email: "backup@example-project.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\\nexample\\n-----END PRIVATE KEY-----\\n",
    }));
    expect(credentials.client_email).toContain("@example-project.iam.gserviceaccount.com");
    expect(credentials.private_key).toContain("BEGIN PRIVATE KEY");
    expect(credentials.private_key).toContain("\n");
    expect(credentials.project_id).toBe("example-project");
  });
});
