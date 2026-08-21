export type StaffTaskDepartment = {
  id: number;
  name: string;
};

export function getStaffTaskDepartmentOptions(value: unknown): StaffTaskDepartment[] {
  if (!Array.isArray(value)) return [];

  return value.filter((department): department is StaffTaskDepartment => {
    if (!department || typeof department !== "object") return false;
    const candidate = department as Record<string, unknown>;
    return typeof candidate.id === "number" && Number.isInteger(candidate.id) && candidate.id > 0 && typeof candidate.name === "string" && candidate.name.trim().length > 0;
  });
}

export function parseStaffTaskDepartmentId(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function getStaffTaskDepartmentValidationMessage(value: string): string | null {
  return parseStaffTaskDepartmentId(value) ? null : "Pilih Bagian/Bidang tujuan review terlebih dahulu.";
}
