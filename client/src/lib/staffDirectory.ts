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

export function isDemoTask(task: { staffName?: string | null; staffId?: string | number | null }): boolean {
  return isDemoStaffRecord({ personName: task.staffName, accessCode: String(task.staffId ?? "") });
}

export function filterAdminTaskReport<T extends { staffName?: string | null; staffId?: string | number | null }>(tasks: T[]): T[] {
  return tasks.filter((task) => !isDemoTask(task));
}
