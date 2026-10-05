type StaffRecord = {
  personName?: string | null;
  name?: string | null;
  accessCode?: string | null;
};

const DEMO_STAFF_NAME = "staff demo";
const DEMO_STAFF_ACCESS_CODE = "emp-4n0w3n";

export function isDemoStaffRecord(record: StaffRecord): boolean {
  const name = String(record.personName ?? record.name ?? "").trim().toLowerCase();
  const accessCode = String(record.accessCode ?? "").trim().toLowerCase();
  return name === DEMO_STAFF_NAME || accessCode === DEMO_STAFF_ACCESS_CODE;
}

export function filterRealStaffRecords<T extends StaffRecord>(records: T[]): T[] {
  return records.filter((record) => !isDemoStaffRecord(record));
}

export function dedupeStaffProfiles<T extends StaffRecord>(records: T[]): T[] {
  const seenNames = new Set<string>();
  return records.filter((record) => {
    const name = String(record.personName ?? record.name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!name || seenNames.has(name)) return false;
    seenNames.add(name);
    return true;
  });
}

export function isDemoTask(task: { staffName?: string | null; staffId?: string | number | null }): boolean {
  const taskName = String(task.staffName ?? "").trim();
  // A legacy task may carry the former demo access code after the backend has
  // already canonicalized its name to a real employee (for example Owen).
  // Keep that real employee's task visible; only an explicit demo name, or an
  // unnamed record carrying the demo code, is considered demo data.
  if (isDemoStaffRecord({ personName: taskName })) return true;
  return !taskName && isDemoStaffRecord({ accessCode: String(task.staffId ?? "") });
}

export function filterAdminTaskReport<T extends { staffName?: string | null; staffId?: string | number | null }>(tasks: T[]): T[] {
  return tasks.filter((task) => !isDemoTask(task));
}

function normalizeIdentity(value: unknown): string {
  return String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function getOfficialStaffNameForTask(
  task: { staffName?: string | null; staffId?: string | number | null },
  staffProfiles: Array<{ personName?: string | null; name?: string | null; accessCode?: string | null; userId?: string | number | null; id?: string | number | null }>,
): string | null {
  const taskId = normalizeIdentity(task.staffId);
  const taskName = normalizeIdentity(task.staffName);
  const profile = staffProfiles.find((candidate) => {
    const profileCode = normalizeIdentity(candidate.accessCode);
    const profileUserId = normalizeIdentity(candidate.userId ?? candidate.id);
    const profileName = normalizeIdentity(candidate.personName ?? candidate.name);
    return Boolean(taskId && (taskId === profileCode || taskId === profileUserId)) || Boolean(taskName && taskName === profileName);
  });
  return profile ? String(profile.personName ?? profile.name ?? "").trim() || null : null;
}

export function taskMatchesOfficialStaff(
  task: { staffName?: string | null; staffId?: string | number | null },
  selectedStaffName: string,
  staffProfiles: Array<{ personName?: string | null; name?: string | null; accessCode?: string | null; userId?: string | number | null; id?: string | number | null }>,
): boolean {
  const selectedName = normalizeIdentity(selectedStaffName);
  const selectedProfile = staffProfiles.find((candidate) => normalizeIdentity(candidate.personName ?? candidate.name) === selectedName);
  if (!selectedProfile) return false;

  const taskId = normalizeIdentity(task.staffId);
  const taskName = normalizeIdentity(task.staffName);
  const selectedIds = [selectedProfile.accessCode, selectedProfile.userId, selectedProfile.id]
    .map(normalizeIdentity)
    .filter(Boolean);

  // Prefer the selected profile's own identifiers, while retaining a name
  // fallback for older task rows whose staffId was not stored consistently.
  return (Boolean(taskId) && selectedIds.includes(taskId)) || taskName === selectedName;
}
