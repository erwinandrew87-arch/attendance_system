export type DepartmentRecord = {
  id: number;
  name: string;
};

export type DepartmentOwnerRecord = {
  departmentId?: number | null;
};

export function getDepartmentName(
  owner: DepartmentOwnerRecord | null | undefined,
  departments: DepartmentRecord[],
): string {
  if (!owner?.departmentId) return "Belum ditentukan";
  return departments.find((department) => department.id === owner.departmentId)?.name ?? "Belum ditentukan";
}

export function formatDepartmentOption(
  owner: DepartmentOwnerRecord,
  displayName: string,
  departments: DepartmentRecord[],
  fallback = "",
): string {
  const departmentName = getDepartmentName(owner, departments);
  return departmentName !== "Belum ditentukan" ? `${displayName} · ${departmentName}` : fallback ? `${displayName} (${fallback})` : displayName;
}
