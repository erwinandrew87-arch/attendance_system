export type DepartmentRecord = {
  id: number;
  name: string;
};

export type DepartmentOwnerRecord = {
  departmentId?: number | null;
  departmentIds?: string | number[] | null;
};

export function getDepartmentName(
  owner: DepartmentOwnerRecord | null | undefined,
  departments: DepartmentRecord[],
): string {
  if (!owner) return "Belum ditentukan";
  const ids: number[] = [];
  if (Array.isArray(owner.departmentIds)) {
    ids.push(...owner.departmentIds.map(Number));
  } else if (typeof owner.departmentIds === "string") {
    try {
      const parsed = JSON.parse(owner.departmentIds);
      if (Array.isArray(parsed)) ids.push(...parsed.map(Number));
    } catch {}
  }
  if (owner.departmentId && !ids.includes(Number(owner.departmentId))) {
    ids.push(Number(owner.departmentId));
  }

  const validIds = ids.filter((id) => Number.isInteger(id) && id > 0);
  if (validIds.length === 0) return "Belum ditentukan";

  const names = validIds
    .map((id) => departments.find((d) => d.id === id)?.name)
    .filter(Boolean);

  return names.length > 0 ? names.join(", ") : "Belum ditentukan";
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
